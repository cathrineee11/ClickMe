import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  type Group,
  type PointLight,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import gentilisBold from "three/examples/fonts/gentilis_bold.typeface.json";
import { Gamepad2, Rotate3d, RotateCcw, RotateCw, Sparkles, Star } from "lucide-react";
import { cn } from "@/utils/cn";

type BirthdayCakeProps = {
  lit: boolean;
  className?: string;
};

const TOP_TIER_RADIUS = 0.78;
const TOP_TIER_BASE = 1.02;
const TOP_TIER_HEIGHT = 0.84;
const CAKE_TOP = TOP_TIER_BASE + TOP_TIER_HEIGHT;
const DIGIT_HEIGHT = 0.68;
const WICK_TOP = CAKE_TOP + DIGIT_HEIGHT + 0.05;

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/*  Procedural textures                                                */
/* ------------------------------------------------------------------ */

/** Navy buttercream with spatula streaks — an albedo map plus a bump map. */
function makeButtercream(): { map: CanvasTexture; bump: CanvasTexture } {
  const size = 512;
  const color = document.createElement("canvas");
  color.width = size;
  color.height = size;
  const c = color.getContext("2d")!;
  c.fillStyle = "#0f1c38";
  c.fillRect(0, 0, size, size);

  const bump = document.createElement("canvas");
  bump.width = size;
  bump.height = size;
  const b = bump.getContext("2d")!;
  b.fillStyle = "#808080";
  b.fillRect(0, 0, size, size);

  const rand = seededRandom(11);
  for (let i = 0; i < 360; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 26 + rand() * 120;
    const angle = (rand() - 0.5) * 0.9 + (rand() > 0.5 ? 0 : Math.PI / 2);
    const bend = (rand() - 0.5) * 26;
    const light = rand() > 0.48;
    const width = 2 + rand() * 6;

    const draw = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(angle) * len * 0.5 - Math.sin(angle) * bend,
        y + Math.sin(angle) * len * 0.5 + Math.cos(angle) * bend,
        x + Math.cos(angle) * len,
        y + Math.sin(angle) * len,
      );
      ctx.stroke();
    };

    c.lineWidth = width;
    c.lineCap = "round";
    c.strokeStyle = light ? `rgba(88,116,178,${0.05 + rand() * 0.12})` : `rgba(2,7,18,${0.12 + rand() * 0.24})`;
    draw(c);

    b.lineWidth = width;
    b.lineCap = "round";
    b.strokeStyle = light ? `rgba(255,255,255,${0.1 + rand() * 0.18})` : `rgba(0,0,0,${0.1 + rand() * 0.2})`;
    draw(b);
  }

  const map = new CanvasTexture(color);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.repeat.set(2, 1);

  const bumpMap = new CanvasTexture(bump);
  bumpMap.wrapS = RepeatWrapping;
  bumpMap.wrapT = RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  return { map, bump: bumpMap };
}

/** Soft radial sprite: used for smoke puffs and halo glows. */
function makeSoftTexture(stops: Array<[number, string]>): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([offset, value]) => gradient.addColorStop(offset, value));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Geometry helpers                                                   */
/* ------------------------------------------------------------------ */

/** A softly rounded cylinder profile for LatheGeometry. */
function roundedCylinder(radius: number, height: number, edge: number, segments = 6): Vector2[] {
  const points: Vector2[] = [new Vector2(0, 0), new Vector2(radius - edge, 0)];
  for (let i = 0; i <= segments; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI / 2) * (i / segments);
    points.push(new Vector2(radius - edge + Math.cos(angle) * edge, edge + Math.sin(angle) * edge));
  }
  for (let i = 0; i <= segments; i += 1) {
    const angle = (Math.PI / 2) * (i / segments);
    points.push(
      new Vector2(radius - edge + Math.cos(angle) * edge, height - edge + Math.sin(angle) * edge),
    );
  }
  points.push(new Vector2(0, height));
  return points;
}

/** The icing ring that caps a tier and drips a little down its side. */
function icingRing(radius: number): Vector2[] {
  return [
    new Vector2(radius - 0.19, 0.022),
    new Vector2(radius - 0.1, 0.042),
    new Vector2(radius - 0.03, 0.044),
    new Vector2(radius + 0.014, 0.026),
    new Vector2(radius + 0.034, -0.018),
    new Vector2(radius + 0.038, -0.07),
    new Vector2(radius + 0.022, -0.104),
    new Vector2(radius + 0.004, -0.108),
  ];
}

/* ------------------------------------------------------------------ */
/*  Flame sprites (painted on canvas, animated in JS)                  */
/* ------------------------------------------------------------------ */

function drawTeardrop(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const cx = width / 2;
  ctx.beginPath();
  ctx.moveTo(cx, height * 0.985);
  ctx.bezierCurveTo(width * 0.06, height * 0.86, width * 0.2, height * 0.52, cx, height * 0.05);
  ctx.bezierCurveTo(width * 0.8, height * 0.52, width * 0.94, height * 0.86, cx, height * 0.985);
  ctx.closePath();
}

/** The outer flame: orange body, yellow heart, a hint of blue at the wick. */
function makeFlameOuterTexture(): CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  if ("filter" in ctx) ctx.filter = "blur(5px)";

  ctx.save();
  drawTeardrop(ctx, w, h);
  ctx.clip();

  const body = ctx.createLinearGradient(0, h, 0, 0);
  body.addColorStop(0, "#fff3c4");
  body.addColorStop(0.2, "#ffe08a");
  body.addColorStop(0.45, "#ffbe4a");
  body.addColorStop(0.72, "#ff9426");
  body.addColorStop(1, "#ff6a10");
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, w, h);

  const heart = ctx.createRadialGradient(w / 2, h * 0.76, 0, w / 2, h * 0.76, w * 0.62);
  heart.addColorStop(0, "rgba(255,255,246,0.98)");
  heart.addColorStop(0.55, "rgba(255,250,220,0.55)");
  heart.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = heart;
  ctx.fillRect(0, 0, w, h);

  const blue = ctx.createRadialGradient(w / 2, h * 0.97, 0, w / 2, h * 0.97, w * 0.42);
  blue.addColorStop(0, "rgba(128,172,255,0.7)");
  blue.addColorStop(1, "rgba(128,172,255,0)");
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft warm halo behind the flame. */
function makeFlameGlowTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size * 0.56, 0, size / 2, size * 0.56, size * 0.5);
  gradient.addColorStop(0, "rgba(255,206,120,0.85)");
  gradient.addColorStop(0.4, "rgba(255,170,80,0.34)");
  gradient.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A cool, whitish teardrop for the white-hot centre. */
function makeFlameCoreTexture(): CanvasTexture {
  const w = 96;
  const h = 176;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  if ("filter" in ctx) ctx.filter = "blur(4px)";
  ctx.save();
  drawTeardrop(ctx, w, h);
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, h, 0, 0);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.5, "rgba(255,252,232,0.95)");
  gradient.addColorStop(1, "rgba(255,226,150,0.5)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Candle (extruded numeral + wick + flame)                           */
/* ------------------------------------------------------------------ */

type CandleProps = {
  digit: string;
  font: ReturnType<FontLoader["parse"]>;
  position: [number, number, number];
  materials: [MeshPhysicalMaterial, MeshPhysicalMaterial];
  lit: boolean;
  flameSeed: number;
  flameOffsetX: number;
  wickMaterial: MeshBasicMaterial;
  flameOuter: MeshBasicMaterial;
  flameCore: MeshBasicMaterial;
  flameGlow: MeshBasicMaterial;
  turntable: React.RefObject<Group | null>;
  lightRef: React.RefObject<PointLight | null>;
  flameTilt: number;
};

/** One numeral candle: extruded wax digit, a wick and a living flame. */
function Candle({
  digit,
  font,
  position,
  materials,
  lit,
  flameSeed,
  flameOffsetX,
  wickMaterial,
  flameOuter,
  flameCore,
  flameGlow,
  turntable,
  lightRef,
  flameTilt,
}: CandleProps) {
  const outerRef = useRef<Mesh>(null);
  const coreRef = useRef<Mesh>(null);
  const glowRef = useRef<Mesh>(null);
  const litAmount = useRef(lit ? 1 : 0);
  const flameRootY = DIGIT_HEIGHT + 0.06;

  const geometry = useMemo(() => {
    const raw = new TextGeometry(digit, {
      font,
      size: 1,
      depth: 0.24,
      curveSegments: 12,
      bevelEnabled: true,
      bevelThickness: 0.034,
      bevelSize: 0.03,
      bevelOffset: 0,
      bevelSegments: 4,
    });
    raw.computeBoundingBox();
    const box = raw.boundingBox!;
    const scale = DIGIT_HEIGHT / (box.max.y - box.min.y);
    raw.scale(scale, scale, scale);
    raw.computeBoundingBox();
    const box2 = raw.boundingBox!;
    raw.translate(-(box2.min.x + box2.max.x) / 2, -box2.min.y, -(box2.min.z + box2.max.z) / 2);
    raw.computeBoundingBox();
    return raw;
  }, [digit, font]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Ease the flame in and out so lighting / blowing out feels physical.
    litAmount.current += ((lit ? 1 : 0) - litAmount.current) * Math.min(1, dt * 9);
    if (litAmount.current < 0.004 && !lit) litAmount.current = 0;
    const amount = litAmount.current;

    const yaw = turntable.current ? -turntable.current.rotation.y : 0;

    const outer = outerRef.current;
    const core = coreRef.current;
    const glow = glowRef.current;
    if (outer) {
      // Two out-of-phase waves make the flame lean and lick like real fire,
      // faster on the digit "2" than the digit "3" so they never sync up.
      const lean =
        (Math.sin(t * 5.1 + flameSeed) * 0.16 + Math.sin(t * 9.4 + flameSeed * 2.1) * 0.07) *
        -1;
      const stretch = 1 + Math.sin(t * 12.6 + flameSeed * 1.7) * 0.075;
      const thin = 1 - Math.sin(t * 8.2 + flameSeed) * 0.055;
      outer.visible = amount > 0.012;
      outer.position.set(flameOffsetX + Math.sin(t * 6.6 + flameSeed) * 0.006, flameRootY + 0.2, 0.03);
      outer.rotation.set(flameTilt, yaw, lean + flameTilt * 0.4);
      outer.scale.set(amount * thin, amount * stretch, amount);
    }
    if (core) {
      const leanCore =
        (Math.sin(t * 6.3 + flameSeed * 1.4) * 0.11 + Math.sin(t * 10.7 + flameSeed) * 0.05) * -1;
      const stretchCore = 1 + Math.sin(t * 14.2 + flameSeed * 0.6) * 0.09;
      core.visible = amount > 0.012;
      core.position.set(
        flameOffsetX + Math.sin(t * 6.6 + flameSeed) * 0.004,
        flameRootY + 0.135,
        0.045,
      );
      core.rotation.set(flameTilt, yaw, leanCore);
      core.scale.set(amount * 1, amount * stretchCore, amount);
    }
    if (glow) {
      const pulse = 1 + Math.sin(t * 7.8 + flameSeed) * 0.07;
      glow.visible = amount > 0.012;
      glow.position.set(flameOffsetX, flameRootY + 0.22, -0.02);
      glow.rotation.set(0, yaw, 0);
      glow.scale.set(amount * pulse, amount * pulse, amount);
    }
    if (lightRef.current) {
      const flicker =
        0.8 +
        0.12 * Math.sin(t * 12.7 + flameSeed * 4) +
        0.07 * Math.sin(t * 7.3 + flameSeed) +
        0.05 * Math.sin(t * 21.7 + flameSeed * 2);
      lightRef.current.intensity = 8.5 * amount * flicker;
    }
  });

  return (
    <group position={position}>
      <mesh geometry={geometry} material={materials} />
      <mesh position={[flameOffsetX, DIGIT_HEIGHT + 0.04, 0]} material={wickMaterial}>
        <cylinderGeometry args={[0.014, 0.017, 0.09, 8]} />
      </mesh>

      {/* halo, body, white-hot core — all billboarded toward the camera */}
      <mesh ref={glowRef} material={flameGlow} renderOrder={1}>
        <planeGeometry args={[0.46, 0.46]} />
      </mesh>
      <mesh ref={outerRef} material={flameOuter} renderOrder={3}>
        <planeGeometry args={[0.17, 0.4]} />
      </mesh>
      <mesh ref={coreRef} material={flameCore} renderOrder={4}>
        <planeGeometry args={[0.085, 0.19]} />
      </mesh>

      <pointLight
        ref={lightRef}
        position={[flameOffsetX, DIGIT_HEIGHT + 0.26, 0.18]}
        color="#ffb257"
        intensity={0}
        distance={3.6}
        decay={2}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Camera rig                                                         */
/* ------------------------------------------------------------------ */

function CameraRig() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
    const fov = 28;
    const halfTan = Math.tan((fov * Math.PI) / 360);
    const fitHeight = 3.82;
    const fitWidth = 3.05;
    const distance = Math.max(fitHeight / 2 / halfTan, fitWidth / 2 / (halfTan * aspect)) + 0.5;
    const targetY = 1.26;
    const elevation = 0.2;
    camera.position.set(0, targetY + Math.sin(elevation) * distance, Math.cos(elevation) * distance);
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/* ------------------------------------------------------------------ */
/*  Scene                                                              */
/* ------------------------------------------------------------------ */

type SpinState = { rot: number; vel: number; drag: boolean; touched: boolean };

function rotateY(x: number, z: number, angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + z * s, -x * s + z * c];
}

function CakeScene({
  lit,
  spin,
  reduceMotion,
}: {
  lit: boolean;
  spin: React.MutableRefObject<SpinState>;
  reduceMotion: boolean;
}) {
  const { gl, scene, camera } = useThree();

  const turntable = useRef<Group>(null);
  const lightA = useRef<PointLight>(null);
  const lightB = useRef<PointLight>(null);
  const puffsRef = useRef<Array<Mesh | null>>([]);
  const blowAt = useRef(-100);
  const wasLit = useRef(lit);

  /* Studio reflections via a procedural room environment. */
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.4;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const textures = useMemo(() => {
    const buttercream = makeButtercream();
    const smoke = makeSoftTexture([
      [0, "rgba(226,236,255,0.55)"],
      [0.45, "rgba(214,226,248,0.24)"],
      [1, "rgba(210,222,246,0)"],
    ]);
    const flameOuter = makeFlameOuterTexture();
    const flameCore = makeFlameCoreTexture();
    const flameGlow = makeFlameGlowTexture();
    return { ...buttercream, smoke, flameOuter, flameCore, flameGlow };
  }, []);

  useEffect(
    () => () => {
      textures.map.dispose();
      textures.bump.dispose();
      textures.smoke.dispose();
      textures.flameOuter.dispose();
      textures.flameCore.dispose();
      textures.flameGlow.dispose();
    },
    [textures],
  );

  /* ---------- materials ---------- */
  const materials = useMemo(() => {
    const butter = new MeshPhysicalMaterial({
      map: textures.map,
      bumpMap: textures.bump,
      bumpScale: 12,
      color: new Color("#a2b0cf"),
      roughness: 0.66,
      clearcoat: 0.24,
      clearcoatRoughness: 0.52,
      sheen: 0.32,
      sheenColor: new Color("#5f7ab8"),
      sheenRoughness: 0.75,
      envMapIntensity: 0.38,
    });
    // bump on a 0..1 scale: our texture is subtle, so allow a stronger effect
    butter.bumpScale = 0.042;

    const icing = new MeshPhysicalMaterial({
      color: new Color("#f9f4e7"),
      bumpMap: textures.bump,
      bumpScale: 0.01,
      roughness: 0.3,
      clearcoat: 0.85,
      clearcoatRoughness: 0.2,
      sheen: 0.45,
      sheenColor: new Color("#ffffff"),
      envMapIntensity: 0.55,
      side: DoubleSide,
    });

    const porcelain = new MeshPhysicalMaterial({
      color: new Color("#ccd8ea"),
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.9,
    });

    const gold = new MeshPhysicalMaterial({
      color: new Color("#d9a650"),
      metalness: 0.95,
      roughness: 0.24,
      envMapIntensity: 1.35,
    });

    const silver = new MeshPhysicalMaterial({
      color: new Color("#e9eef7"),
      metalness: 0.85,
      roughness: 0.3,
      envMapIntensity: 1.1,
    });

    const wax = new MeshPhysicalMaterial({
      color: new Color("#f6ecd6"),
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.4,
      sheen: 0.5,
      sheenColor: new Color("#fff5dc"),
      envMapIntensity: 0.6,
    });

    const goldWax = new MeshPhysicalMaterial({
      color: new Color("#d5a250"),
      metalness: 0.84,
      roughness: 0.28,
      envMapIntensity: 1.3,
    });

    const wick = new MeshBasicMaterial({ color: new Color("#1d150d") });

    const flameOuter = new MeshBasicMaterial({
      map: textures.flameOuter,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      color: new Color("#ffffff"),
      toneMapped: false,
    });
    const flameCore = new MeshBasicMaterial({
      map: textures.flameCore,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      color: new Color("#fff6e0"),
      toneMapped: false,
    });
    const flameGlow = new MeshBasicMaterial({
      map: textures.flameGlow,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      opacity: 0.75,
      color: new Color("#ffd9a0"),
      toneMapped: false,
    });

    return { butter, icing, porcelain, gold, silver, wax, goldWax, wick, flameOuter, flameCore, flameGlow };
  }, [textures]);

  useEffect(
    () => () => {
      Object.values(materials).forEach((material) => material.dispose());
    },
    [materials],
  );

  /* ---------- geometries ---------- */
  const geometries = useMemo(() => {
    const bottomTier = new LatheGeometry(roundedCylinder(1.1, 1.02, 0.075), 96);
    const topTier = new LatheGeometry(roundedCylinder(TOP_TIER_RADIUS, TOP_TIER_HEIGHT, 0.062), 96);
    const bottomIcing = new LatheGeometry(icingRing(1.1), 96);
    const topIcing = new LatheGeometry(icingRing(TOP_TIER_RADIUS), 96);

    const stand = new LatheGeometry(
      [
        new Vector2(0, 0),
        new Vector2(1.12, 0),
        new Vector2(1.3, 0.01),
        new Vector2(1.38, 0.034),
        new Vector2(1.41, 0.064),
        new Vector2(1.37, 0.086),
        new Vector2(1.14, 0.084),
        new Vector2(0.72, 0.056),
        new Vector2(0.42, 0.03),
        new Vector2(0.3, -0.08),
        new Vector2(0.28, -0.36),
        new Vector2(0.36, -0.46),
        new Vector2(0.48, -0.5),
        new Vector2(0.46, -0.54),
        new Vector2(0.32, -0.56),
        new Vector2(0, -0.56),
      ],
      96,
    );

    const starShape = new Shape();
    const outer = 0.05;
    const inner = 0.022;
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const star = new ExtrudeGeometry(starShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    star.translate(0, 0, -0.006);

    const pearlGeo = new SphereGeometry(0.026, 12, 10);
    const dripGeo = new CapsuleGeometry(1, 1, 6, 12);
    const smokePlane = new PlaneGeometry(1, 1);
    const flake = new CircleGeometry(0.04, 6);

    return { bottomTier, topTier, bottomIcing, topIcing, stand, star, pearlGeo, dripGeo, smokePlane, flake };
  }, []);

  useEffect(
    () => () => {
      Object.values(geometries).forEach((geometry) => geometry.dispose());
    },
    [geometries],
  );

  /* ---------- candles: extruded numerals ---------- */
  const font = useMemo(
    () => new FontLoader().parse(gentilisBold as unknown as Parameters<FontLoader["parse"]>[0]),
    [],
  );
  const candleMaterials = useMemo(
    () => [materials.wax, materials.goldWax] as [MeshPhysicalMaterial, MeshPhysicalMaterial],
    [materials],
  );

  /* ---------- butterfly-free random placements (deterministic) ---------- */
  const placements = useMemo(() => {
    const rand = seededRandom(20040101);

    const drips: Array<{ x: number; z: number; radius: number; length: number; ring: number }> = [];
    const buildDrips = (tierRadius: number, count: number, minLen: number, maxLen: number) => {
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.16;
        const radius = 0.03 + rand() * 0.018;
        const length = minLen + Math.pow(rand(), 1.6) * (maxLen - minLen);
        drips.push({
          x: Math.cos(angle) * (tierRadius + 0.012),
          z: Math.sin(angle) * (tierRadius + 0.012),
          radius,
          length,
          ring: tierRadius,
        });
      }
    };
    buildDrips(1.1, 34, 0.07, 0.34);
    buildDrips(TOP_TIER_RADIUS, 24, 0.05, 0.26);

    const pearls: Array<{ x: number; y: number; z: number; s: number }> = [];
    const pearlRing = (tierRadius: number, y: number, count: number, jitter = 0.004) => {
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.06;
        const radius = tierRadius + 0.008 + rand() * jitter;
        pearls.push({
          x: Math.cos(angle) * radius,
          y: y + (rand() - 0.5) * 0.01,
          z: Math.sin(angle) * radius,
          s: 0.8 + rand() * 0.5,
        });
      }
    };
    pearlRing(1.1, 0.03, 44);
    pearlRing(TOP_TIER_RADIUS, TOP_TIER_BASE + 0.03, 36);
    // scattered pearls on the exposed tops
    for (let i = 0; i < 22; i += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = 0.9 + rand() * 0.16;
      pearls.push({
        x: Math.cos(angle) * radius,
        y: 1.026 + rand() * 0.006,
        z: Math.sin(angle) * radius,
        s: 0.7 + rand() * 0.5,
      });
    }
    for (let i = 0; i < 30; i += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = 0.12 + rand() * 0.44;
      pearls.push({
        x: Math.cos(angle) * radius,
        y: TOP_TIER_BASE + TOP_TIER_HEIGHT + 0.024 + rand() * 0.005,
        z: Math.sin(angle) * radius,
        s: 0.7 + rand() * 0.45,
      });
    }

    const stars: Array<{ matrix: Matrix4 }> = [];
    const dummy = new Object3D();
    const addStar = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      scale: number,
    ) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      stars.push({ matrix: dummy.matrix.clone() });
    };
    // on the side walls
    for (let i = 0; i < 26; i += 1) {
      const onTopTier = rand() > 0.52;
      const radius = onTopTier ? TOP_TIER_RADIUS : 1.1;
      const angle = rand() * Math.PI * 2;
      const height = onTopTier ? 0.06 + rand() * 0.36 : 0.08 + rand() * 0.5;
      addStar(
        Math.cos(angle) * (radius + 0.004),
        (onTopTier ? TOP_TIER_BASE : 0) + height,
        Math.sin(angle) * (radius + 0.004),
        0,
        Math.atan2(Math.cos(angle), Math.sin(angle)) + Math.PI / 2,
        rand() * Math.PI * 2,
        0.75 + rand() * 0.7,
      );
    }
    // lying on the tops
    for (let i = 0; i < 16; i += 1) {
      const onTopTier = rand() > 0.4;
      const angle = rand() * Math.PI * 2;
      const radius = onTopTier ? 0.26 + rand() * 0.4 : 0.88 + rand() * 0.17;
      addStar(
        Math.cos(angle) * radius,
        (onTopTier ? TOP_TIER_BASE + TOP_TIER_HEIGHT : 1.02) + 0.03,
        Math.sin(angle) * radius,
        -Math.PI / 2,
        0,
        rand() * Math.PI * 2,
        0.65 + rand() * 0.6,
      );
    }

    const flakes: Array<{ matrix: Matrix4 }> = [];
    const addFlake = (x: number, y: number, z: number, ry: number, rz: number, sx: number, sy: number) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, rz);
      dummy.scale.set(sx, sy, 1);
      dummy.updateMatrix();
      flakes.push({ matrix: dummy.matrix.clone() });
    };
    for (let i = 0; i < 30; i += 1) {
      const onTopTier = rand() > 0.42;
      const radius = onTopTier ? TOP_TIER_RADIUS : 1.1;
      const angle = rand() * Math.PI * 2;
      const height = onTopTier
        ? 0.08 + rand() * 0.3
        : 0.12 + rand() * 0.44;
      addFlake(
        Math.cos(angle) * (radius + 0.006),
        (onTopTier ? TOP_TIER_BASE : 0) + height,
        Math.sin(angle) * (radius + 0.006),
        Math.PI / 2 - angle,
        rand() * Math.PI,
        1.3 + rand() * 1.5,
        0.45 + rand() * 0.45,
      );
    }
    // a few flakes lying on the exposed tops
    for (let i = 0; i < 8; i += 1) {
      const onTopTier = rand() > 0.4;
      const angle = rand() * Math.PI * 2;
      const radius = onTopTier ? 0.2 + rand() * 0.4 : 0.9 + rand() * 0.14;
      addFlake(
        Math.cos(angle) * radius,
        (onTopTier ? TOP_TIER_BASE + TOP_TIER_HEIGHT : 1.02) + 0.03,
        Math.sin(angle) * radius,
        rand() * Math.PI,
        rand() * Math.PI,
        1.2 + rand() * 1.2,
        0.5 + rand() * 0.4,
      );
    }

    return { drips, pearls, stars, flakes };
  }, []);

  /* ---------- set instanced matrices ---------- */
  const pearlsRef = useRef<InstancedMesh>(null);
  const starsRef = useRef<InstancedMesh>(null);
  const leavesRef = useRef<InstancedMesh>(null);
  const flakesRef = useRef<InstancedMesh>(null);

  useEffect(() => {
    const dummy = new Object3D();
    const pearls = pearlsRef.current;
    if (pearls) {
      placements.pearls.forEach((pearl, index) => {
        dummy.position.set(pearl.x, pearl.y, pearl.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pearl.s);
        dummy.updateMatrix();
        pearls.setMatrixAt(index, dummy.matrix);
      });
      pearls.instanceMatrix.needsUpdate = true;
    }
    const stars = starsRef.current;
    if (stars) {
      placements.stars.slice(0, 28).forEach((star, index) => {
        stars.setMatrixAt(index, star.matrix);
      });
      stars.instanceMatrix.needsUpdate = true;
    }
    const leaves = leavesRef.current;
    if (leaves) {
      placements.stars.slice(28).forEach((star, index) => {
        leaves.setMatrixAt(index, star.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
    }
    const flakes = flakesRef.current;
    if (flakes) {
      placements.flakes.forEach((flake, index) => {
        flakes.setMatrixAt(index, flake.matrix);
      });
      flakes.instanceMatrix.needsUpdate = true;
    }
  }, [placements]);

  /* ---------- smoke puffs ---------- */
  const puffData = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => ({
        flame: index % 2,
        delay: (index >> 1) * 0.16 + (index % 2) * 0.05,
        drift: (index % 3) * 0.05 + 0.04,
        phase: index * 1.7,
      })),
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    /* ---- rotation: drag, inertia, optional idle drift ---- */
    const s = spin.current;
    if (!s.drag) {
      s.rot += s.vel * dt;
      s.vel *= Math.exp(-dt * 2.4);
      if (!s.touched && !reduceMotion) s.rot += 0.085 * dt;
    }
    const table = turntable.current;
    if (table) table.rotation.y = s.rot;

    /* ---- smoke after the candles are blown out ---- */
    if (wasLit.current && !lit) blowAt.current = t;
    wasLit.current = lit;
    const age = t - blowAt.current;
    const flameSpots: Array<[number, number]> = [
      [-0.285, 0.05],
      [0.29, 0.065],
    ];
    puffData.forEach((puff, index) => {
      const mesh = puffsRef.current[index];
      if (!mesh) return;
      const life = 2.6;
      const local = age - puff.delay;
      if (lit || local < 0 || local > life) {
        mesh.visible = false;
        return;
      }
      const k = local / life;
      const spot = flameSpots[puff.flame];
      const [wx, wz] = rotateY(spot[0], spot[1], table ? table.rotation.y : 0);
      mesh.visible = true;
      mesh.position.set(
        wx + Math.sin(puff.phase + k * 4.2) * 0.1 * k + (puff.drift - 0.07) * k,
        WICK_TOP + k * 1.15 + k * k * 0.18,
        wz + Math.cos(puff.phase + k * 3.1) * 0.08 * k,
      );
      const scale = 0.14 + k * 0.62;
      mesh.scale.setScalar(scale);
      mesh.quaternion.copy(camera.quaternion);
      mesh.rotation.z = puff.phase * 0.6 + k * 0.9;
      const material = mesh.material as MeshBasicMaterial;
      material.opacity = 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k * 0.55);
    });
  });

  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.18} />
      <directionalLight position={[2.8, 5.4, 4.2]} intensity={2.35} color="#fff4e6" />
      <directionalLight position={[-4.2, 2.2, 2.6]} intensity={0.5} color="#cfd9ff" />
      <directionalLight position={[-1.6, 3.4, -4.6]} intensity={0.95} color="#c3d0f2" />
      <directionalLight position={[0, 3.2, -5]} intensity={0.5} color="#9db4e8" />

      <group ref={turntable}>
        {/* porcelain cake stand */}
        <mesh geometry={geometries.stand} material={materials.porcelain} />

        {/* bottom tier + icing */}
        <mesh geometry={geometries.bottomTier} material={materials.butter} />
        <mesh geometry={geometries.bottomIcing} material={materials.icing} position={[0, 1.02, 0]} />

        {/* top tier + icing */}
        <group position={[0, TOP_TIER_BASE, 0]}>
          <mesh geometry={geometries.topTier} material={materials.butter} />
          <mesh geometry={geometries.topIcing} material={materials.icing} position={[0, TOP_TIER_HEIGHT, 0]} />
        </group>

        {/* frosting drips */}
        {placements.drips.map((drip, index) => {
          // CapsuleGeometry(1, 1) is 3 units tall: scale y by total length / 3.
          const total = drip.length + drip.radius * 2;
          const topY = drip.ring > 1 ? 1.02 : TOP_TIER_BASE + TOP_TIER_HEIGHT;
          return (
            <mesh
              key={index}
              geometry={geometries.dripGeo}
              material={materials.icing}
              position={[drip.x, topY + 0.01 - total / 2, drip.z]}
              scale={[drip.radius, total / 3, drip.radius]}
            />
          );
        })}

        {/* gold pearls */}
        <instancedMesh
          ref={pearlsRef}
          args={[geometries.pearlGeo, materials.gold, placements.pearls.length]}
        />

        {/* gold + silver star sprinkles */}
        <instancedMesh ref={starsRef} args={[geometries.star, materials.gold, 28]} />
        <instancedMesh ref={leavesRef} args={[geometries.star, materials.silver, 14]} />

        {/* edible silver leaf flakes */}
        <instancedMesh
          ref={flakesRef}
          args={[geometries.flake, materials.silver, placements.flakes.length]}
        />

        {/* "23" number candles */}
        <Candle
          digit="2"
          font={font}
          position={[-0.25, CAKE_TOP - 0.012, 0.05]}
          materials={candleMaterials}
          lit={lit}
          flameSeed={4.2}
          flameOffsetX={-0.035}
          wickMaterial={materials.wick}
          flameOuter={materials.flameOuter}
          flameCore={materials.flameCore}
          flameGlow={materials.flameGlow}
          turntable={turntable}
          lightRef={lightA}
          flameTilt={-0.04}
        />
        <Candle
          digit="3"
          font={font}
          position={[0.26, CAKE_TOP - 0.012, 0.05]}
          materials={candleMaterials}
          lit={lit}
          flameSeed={9.7}
          flameOffsetX={0.03}
          wickMaterial={materials.wick}
          flameOuter={materials.flameOuter}
          flameCore={materials.flameCore}
          flameGlow={materials.flameGlow}
          turntable={turntable}
          lightRef={lightB}
          flameTilt={0.04}
        />
      </group>

      {/* smoke puffs live in world space so they stay upright and camera-facing */}
      {puffData.map((_, index) => (
        <mesh
          key={index}
          ref={(node) => {
            puffsRef.current[index] = node;
          }}
          geometry={geometries.smokePlane}
          visible={false}
          renderOrder={2}
        >
          <meshBasicMaterial
            map={textures.smoke}
            transparent
            opacity={0}
            depthWrite={false}
            color="#dbe6ff"
          />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Stage                                                              */
/* ------------------------------------------------------------------ */

/**
 * The birthday cake, as a real-time 3D object. Drag (or use the arrow keys)
 * to spin it a full 360° and inspect the back; tap "Blow out the candles" in
 * the hero to puff the flames out, then light them again. The two numeral
 * candles, the drips, pearls and sprinkles are all geometry, and the flames
 * are a small shader that sways, licks and flickers like real fire.
 */
export function BirthdayCake({ lit, className }: BirthdayCakeProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [spinning, setSpinning] = useState(false);

  const spin = useRef<SpinState>({ rot: 0, vel: 0, drag: false, touched: false });
  const gesture = useRef<{ id: number; x: number; time: number; moved: boolean } | null>(null);

  const [webgl] = useState(() => {
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  });
  const [reduceMotion] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "140px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // A drag shouldn't leave a focus ring around the whole stage; keyboard
    // users still get one because Tab focuses the element normally.
    if (event.pointerType === "mouse") event.preventDefault();
    gesture.current = { id: event.pointerId, x: event.clientX, time: performance.now(), moved: false };
    spin.current.drag = true;
    spin.current.touched = true;
    spin.current.vel = 0;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* optional */
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    if (!current.moved && Math.abs(dx) > 3) {
      current.moved = true;
      setSpinning(true);
    }
    const now = performance.now();
    const dt = Math.max(8, now - current.time) / 1000;
    const deltaRot = dx * 0.0105;
    spin.current.rot += deltaRot;
    spin.current.vel = Math.max(-8, Math.min(8, deltaRot / dt));
    current.x = event.clientX;
    current.time = now;
  };

  const endPointer = useCallback((event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;
    spin.current.drag = false;
    if (cancelled) spin.current.vel = 0;
    setSpinning(false);
  }, []);

  /** Buttons give the turntable a smooth, decaying push (about 60° a tap). */
  const nudge = (direction: 1 | -1) => {
    const s = spin.current;
    s.touched = true;
    s.drag = false;
    s.vel = Math.max(-8, Math.min(8, s.vel + direction * 3.1));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      s.rot += 0.38;
      s.vel = 0;
      s.touched = true;
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      s.rot -= 0.38;
      s.vel = 0;
      s.touched = true;
    } else if (event.key === "Home" || event.key === "r" || event.key === "R") {
      event.preventDefault();
      s.rot = 0;
      s.vel = 0;
      s.touched = true;
    }
  };

  return (
    <div className={cn("cake3", lit ? "is-lit" : "is-unlit", className)}>
      <div aria-hidden="true" className="cake3__glow" />
      <div aria-hidden="true" className="cake3__floor" />

      <div
        ref={stageRef}
        className={cn("cake3__stage", spinning && "is-spinning")}
        role="group"
        tabIndex={0}
        aria-roledescription="360 degree cake viewer"
        aria-label="A two-tier midnight-blue birthday cake in 3D with two number candles forming 23. Drag or swipe anywhere on the cake, use the spin buttons, or press the left and right arrow keys to turn it all the way around."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endPointer(event)}
        onPointerCancel={(event) => endPointer(event, true)}
        onLostPointerCapture={(event) => endPointer(event)}
        onKeyDown={onKeyDown}
        onDoubleClick={() => {
          spin.current.rot = 0;
          spin.current.vel = 0;
          spin.current.touched = true;
        }}
      >
        {webgl ? (
          <Canvas
            dpr={[1, 2]}
            frameloop={inView ? "always" : "never"}
            camera={{ position: [0, 2.9, 7.9], fov: 28, near: 0.1, far: 60 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              gl.toneMapping = ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
            }}
          >
            <CakeScene lit={lit} spin={spin} reduceMotion={reduceMotion} />
          </Canvas>
        ) : (
          <div className="cake3__fallback" role="img" aria-label="A two-tier blue birthday cake with 23 candles.">
            <span aria-hidden="true">🎂</span>
            <p>Your browser can&apos;t show the 3D cake, so here&apos;s the spirit of it: two tiers, 23 candles, zero adulting.</p>
          </div>
        )}

      </div>

      <div className="cake3__controls">
        <button
          type="button"
          className="cake3__spin"
          onClick={() => nudge(-1)}
          aria-label="Spin the cake to the left"
          title="Spin left"
        >
          <RotateCcw size={16} aria-hidden="true" />
        </button>
        <div className="cake3__drag" aria-hidden="true">
          <Rotate3d size={13} />
          <span>{spinning ? "360° — keep going" : "Drag to spin · 360°"}</span>
        </div>
        <button
          type="button"
          className="cake3__spin"
          onClick={() => nudge(1)}
          aria-label="Spin the cake to the right"
          title="Spin right"
        >
          <RotateCw size={16} aria-hidden="true" />
        </button>
      </div>

      <div aria-hidden="true" className="cake3__chip">
        <Gamepad2 size={14} className="text-skyblue-300" />
        <span>Level 23 unlocked</span>
      </div>

      <div aria-hidden="true" className="cake3__wish">
        <Sparkles size={13} className="text-champagne" />
        <span>
          make a
          <br />
          big wish
        </span>
        <Star size={10} className="text-skyblue-200/70" />
      </div>

      <span aria-hidden="true" className="cake3__spark cake3__spark--1">
        ✦
      </span>
      <span aria-hidden="true" className="cake3__spark cake3__spark--2">
        ✦
      </span>
      <span aria-hidden="true" className="cake3__spark cake3__spark--3">
        ✦
      </span>
      <span aria-hidden="true" className="cake3__spark cake3__spark--4">
        ✦
      </span>
    </div>
  );
}
