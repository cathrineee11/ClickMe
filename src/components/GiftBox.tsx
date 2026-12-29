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
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  type BufferAttribute,
  type Group,
  type MeshBasicMaterial,
  type PointLight,
  type Points,
  type PointsMaterial,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RotateCcw, Sparkles } from "lucide-react";
import giftPhoto from "@/assets/gift-real.webp";
import { cn } from "@/utils/cn";

type GiftBoxProps = {
  opened: boolean;
  onOpen: () => void;
  onRewrap: () => void;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const clamp01 = (value: number) => clamp(value, 0, 1);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/* ------------------------------------------------------------------ */
/*  Procedural textures (all made on a canvas — nothing to download)  */
/* ------------------------------------------------------------------ */

/** Fine monochrome grain used as a bump map for the paper. */
function makeGrainTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 118 + Math.random() * 60;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3.2, 3.2);
  return texture;
}

/** Soft radial gradient (sparkle dots, contact shadow, light pool, glow). */
function makeRadialTexture(stops: Array<[number, string]>): CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Materials                                                          */
/* ------------------------------------------------------------------ */

const GOLD = {
  color: "#dfae5f",
  metalness: 0.78,
  roughness: 0.24,
  clearcoat: 1,
  clearcoatRoughness: 0.2,
  sheen: 1,
  sheenColor: "#ffe6b8",
  sheenRoughness: 0.28,
  envMapIntensity: 1.5,
} as const;

const PAPER = {
  color: "#0a1c40",
  metalness: 0.05,
  roughness: 0.64,
  clearcoat: 0.22,
  clearcoatRoughness: 0.52,
  sheen: 0.55,
  sheenColor: "#6f95e8",
  sheenRoughness: 0.7,
  envMapIntensity: 1.0,
} as const;

const SPARK_COUNT = 44;

/* ------------------------------------------------------------------ */
/*  Scene                                                              */
/* ------------------------------------------------------------------ */

type ViewRef = { current: { y: number; x: number } };

/**
 * Frames the box the same way on every screen: the camera backs off just far
 * enough that the present (and the lid, once it is tossed up) fits both the
 * width and height of the stage, whatever its aspect ratio.
 */
function CameraRig() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
    const fov = 28;
    const halfTan = Math.tan((fov * Math.PI) / 360);
    const fitHeight = 2.95;
    const fitWidth = 3.0;
    // +1.3 keeps the front face of the box (which sits closer than the focal
    // plane) and the lid resting beside it inside the frame.
    const distance =
      Math.max(fitHeight / 2 / halfTan, fitWidth / 2 / (halfTan * aspect)) + 1.3;
    const targetY = 1.22;
    const elevation = 0.17;
    camera.position.set(
      0,
      targetY + Math.sin(elevation) * distance,
      Math.cos(elevation) * distance,
    );
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function GiftScene({
  opened,
  view,
  reduceMotion,
}: {
  opened: boolean;
  view: ViewRef;
  reduceMotion: boolean;
}) {
  const { gl, scene } = useThree();

  const rootRef = useRef<Group>(null);
  const lidRef = useRef<Group>(null);
  const glowMatRef = useRef<MeshBasicMaterial>(null);
  const glowLightRef = useRef<PointLight>(null);
  const sparksRef = useRef<Points>(null);
  const sparksMatRef = useRef<PointsMaterial>(null);

  const progress = useRef(0);

  /* A neutral studio "room" baked into an environment map gives the gold
     ribbon and paper real reflections without loading an HDR file. */
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const textures = useMemo(() => {
    const grain = makeGrainTexture();
    const glow = makeRadialTexture([
      [0, "rgba(255,214,148,1)"],
      [0.3, "rgba(255,184,96,0.72)"],
      [0.62, "rgba(255,150,64,0.26)"],
      [1, "rgba(255,140,50,0)"],
    ]);
    const shadow = makeRadialTexture([
      [0, "rgba(0,0,0,0.66)"],
      [0.5, "rgba(0,0,0,0.3)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    const spark = makeRadialTexture([
      [0, "rgba(255,255,255,1)"],
      [0.32, "rgba(255,232,186,0.92)"],
      [0.68, "rgba(255,196,116,0.3)"],
      [1, "rgba(255,180,90,0)"],
    ]);
    return { grain, glow, shadow, spark };
  }, []);

  useEffect(
    () => () => {
      Object.values(textures).forEach((texture) => texture.dispose());
    },
    [textures],
  );

  const geometries = useMemo(
    () => ({
      base: new RoundedBoxGeometry(2.0, 1.5, 2.0, 5, 0.07),
      lid: new RoundedBoxGeometry(2.14, 0.5, 2.14, 5, 0.055),
      interior: new RoundedBoxGeometry(1.62, 0.02, 1.62, 3, 0.04),
    }),
    [],
  );

  useEffect(
    () => () => {
      geometries.base.dispose();
      geometries.lid.dispose();
      geometries.interior.dispose();
    },
    [geometries],
  );

  const sparks = useMemo(() => {
    const positions = new Float32Array(SPARK_COUNT * 3);
    const startX = new Float32Array(SPARK_COUNT);
    const startZ = new Float32Array(SPARK_COUNT);
    const offset = new Float32Array(SPARK_COUNT);
    const speed = new Float32Array(SPARK_COUNT);
    const seed = new Float32Array(SPARK_COUNT);
    for (let i = 0; i < SPARK_COUNT; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.2 + Math.random() * 0.9;
      startX[i] = Math.cos(angle) * radius;
      startZ[i] = Math.sin(angle) * radius;
      offset[i] = Math.random();
      speed[i] = 0.18 + Math.random() * 0.32;
      seed[i] = Math.random() * Math.PI * 2;
    }
    return { positions, startX, startZ, offset, speed, seed };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;

    /* ---- lid launch / return ---- */
    const target = opened ? 1 : 0;
    progress.current += (target - progress.current) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(target - progress.current) < 0.0012) progress.current = target;
    const travel = easeOut(clamp01(progress.current));

    const lid = lidRef.current;
    if (lid) {
      // Hop up, drift right, then come to rest leaning on the side of the box
      // so the "lid is off" story stays visible next to the voucher.
      const hop = Math.sin(Math.PI * clamp01(travel * 0.92)) * 0.5;
      lid.position.set(1.3 * travel, 1.735 + hop - 0.7 * travel, 0.22 * travel);
      lid.rotation.set(-0.26 * travel, 0.14 * travel, 1.16 * travel);
      lid.scale.setScalar(1);
    }

    /* ---- light spilling out of the box ---- */
    const glowAmount = easeOut(clamp01((progress.current - 0.08) * 1.55));
    if (glowMatRef.current) glowMatRef.current.opacity = glowAmount * 0.72;
    if (glowLightRef.current) glowLightRef.current.intensity = glowAmount * 17;

    /* ---- rising golden sparks ---- */
    const points = sparksRef.current;
    if (points) {
      const attribute = points.geometry.getAttribute("position") as BufferAttribute;
      const array = attribute.array as Float32Array;
      for (let i = 0; i < SPARK_COUNT; i += 1) {
        const rise = (sparks.offset[i] + time * sparks.speed[i]) % 1;
        const y = 2.02 + rise * 1.35;
        const wobble = rise * 0.5;
        array[i * 3] = sparks.startX[i] + Math.sin(time * 0.8 + sparks.seed[i]) * 0.1 + wobble;
        array[i * 3 + 1] = y;
        array[i * 3 + 2] = sparks.startZ[i] + Math.cos(time * 0.7 + sparks.seed[i]) * 0.1;
      }
      attribute.needsUpdate = true;
    }
    if (sparksMatRef.current) {
      sparksMatRef.current.opacity = easeOut(clamp01((progress.current - 0.2) * 1.6)) * 0.92;
    }

    /* ---- gentle turntable sway + pointer-driven spin ---- */
    const root = rootRef.current;
    if (root) {
      const sway = reduceMotion ? 0 : Math.sin(time * 0.42) * 0.15;
      const targetY = view.current.y + sway;
      const targetX = clamp(view.current.x, -0.2, 0.32);
      root.rotation.y += (targetY - root.rotation.y) * Math.min(1, dt * 5.5);
      root.rotation.x += (targetX - root.rotation.x) * Math.min(1, dt * 5.5);
      root.position.y = reduceMotion ? 0 : Math.sin(time * 0.85) * 0.012;
    }
  });

  const band = (key: string, position: [number, number, number], size: [number, number, number]) => (
    <mesh key={key} position={position}>
      <boxGeometry args={size} />
      <meshPhysicalMaterial {...GOLD} />
    </mesh>
  );

  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.2} />
      <directionalLight position={[-3.4, 5.2, 4.2]} intensity={2.1} color="#fff3e2" />
      <directionalLight position={[4.2, 2.4, 2.6]} intensity={0.55} color="#9dbdff" />
      <directionalLight position={[0, 3.2, -4.4]} intensity={0.85} color="#6f9cff" />
      <pointLight position={[-2.6, 1.4, 3.4]} intensity={4} distance={9} decay={2} color="#ffd9a6" />

      {/* ---- soft contact shadow under the box ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[4.2, 4.2]} />
        <meshBasicMaterial map={textures.shadow} transparent opacity={0.92} depthWrite={false} />
      </mesh>

      <group ref={rootRef}>
        {/* ---------- box base ---------- */}
        <mesh geometry={geometries.base} position={[0, 0.75, 0]}>
          <meshPhysicalMaterial {...PAPER} bumpMap={textures.grain} bumpScale={0.11} />
        </mesh>

        {/* ribbon running down all four sides of the base */}
        {band("base-front", [0, 0.78, 1.006], [0.31, 1.38, 0.014])}
        {band("base-back", [0, 0.78, -1.006], [0.31, 1.38, 0.014])}
        {band("base-right", [1.006, 0.78, 0], [0.014, 1.38, 0.31])}
        {band("base-left", [-1.006, 0.78, 0], [0.014, 1.38, 0.31])}

        {/* ---------- the dark opening + warm glow inside ---------- */}
        <mesh geometry={geometries.interior} position={[0, 1.503, 0]}>
          <meshStandardMaterial color="#040d1c" roughness={0.9} metalness={0} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.512, 0]}>
          <planeGeometry args={[2.0, 2.0]} />
          <meshBasicMaterial
            ref={glowMatRef}
            map={textures.glow}
            transparent
            opacity={0}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </mesh>

        <pointLight
          ref={glowLightRef}
          position={[0, 2.45, 0.55]}
          intensity={0}
          distance={7}
          decay={2}
          color="#ffd08a"
        />

        {/* ---------- lid (flies off when the box opens) ---------- */}
        <group ref={lidRef} position={[0, 1.735, 0]}>
          <mesh geometry={geometries.lid}>
            <meshPhysicalMaterial {...PAPER} bumpMap={textures.grain} bumpScale={0.11} />
          </mesh>

          {/* ribbon on the four sides of the lid */}
          {band("lid-front", [0, 0, 1.076], [0.31, 0.46, 0.014])}
          {band("lid-back", [0, 0, -1.076], [0.31, 0.46, 0.014])}
          {band("lid-right", [1.076, 0, 0], [0.014, 0.46, 0.31])}
          {band("lid-left", [-1.076, 0, 0], [0.014, 0.46, 0.31])}

          {/* ribbon crossing the top */}
          {band("lid-top-a", [0, 0.2585, 0], [0.31, 0.011, 2.13])}
          {band("lid-top-b", [0, 0.265, 0], [2.13, 0.011, 0.31])}

          {/* ---------- the bow ---------- */}
          <group position={[0, 0.272, 0]}>
            {([-1, 1] as const).map((side) => (
              <mesh
                key={`loop-${side}`}
                position={[side * 0.35, 0.235, 0.03]}
                rotation={[0.36, side * -0.46, side * -0.52]}
                scale={[1.1, 0.58, 1.05]}
              >
                <torusGeometry args={[0.34, 0.128, 20, 56]} />
                <meshPhysicalMaterial {...GOLD} />
              </mesh>
            ))}

            {([-1, 1] as const).map((side) => (
              <mesh
                key={`tail-${side}`}
                position={[side * 0.2, 0.263, 0.34]}
                rotation={[-Math.PI / 2 + 0.05, side * 0.24, side * 0.05]}
              >
                <boxGeometry args={[0.17, 0.44, 0.02]} />
                <meshPhysicalMaterial {...GOLD} />
              </mesh>
            ))}

            <mesh position={[0, 0.2, 0.05]} scale={[0.2, 0.17, 0.2]}>
              <sphereGeometry args={[1, 32, 24]} />
              <meshPhysicalMaterial {...GOLD} />
            </mesh>

            <mesh position={[0, 0.2, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.85, 1]}>
              <torusGeometry args={[0.2, 0.036, 14, 40]} />
              <meshPhysicalMaterial {...GOLD} />
            </mesh>


          </group>
        </group>

        {/* ---------- rising sparkles ---------- */}
        <points ref={sparksRef} frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[sparks.positions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            ref={sparksMatRef}
            size={0.14}
            map={textures.spark}
            transparent
            opacity={0}
            depthWrite={false}
            blending={AdditiveBlending}
            sizeAttenuation
            color="#ffe2ac"
            toneMapped={false}
          />
        </points>
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  The stage                                                          */
/* ------------------------------------------------------------------ */

export function GiftBox({ opened, onOpen, onRewrap }: GiftBoxProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [spinning, setSpinning] = useState(false);

  const [webgl] = useState(() => {
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  });

  const [reduceMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const view = useRef({ y: 0, x: 0 });
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean; time: number } | null>(
    null,
  );

  // Only run the render loop while the stage is (nearly) on screen.
  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "180px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      time: Date.now(),
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* optional */
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.moved && Math.hypot(dx, dy) > 7) {
      current.moved = true;
      setSpinning(true);
    }
    if (!current.moved) return;
    view.current.y += dx * 0.0085;
    view.current.x = clamp(view.current.x + dy * 0.004, -0.2, 0.32);
    current.x = event.clientX;
    current.y = event.clientY;
  };

  const finishPointer = useCallback(
    (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      gesture.current = null;
      setSpinning(false);
      if (cancelled) return;
      if (!current.moved && Date.now() - current.time < 650 && !opened) onOpen();
    },
    [onOpen, opened],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!opened) onOpen();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      view.current.y -= 0.24;
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      view.current.y += 0.24;
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      view.current.x = clamp(view.current.x + 0.08, -0.2, 0.32);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      view.current.x = clamp(view.current.x - 0.08, -0.2, 0.32);
    }
  };

  return (
    <div className="gift3d">
      <div
        ref={stageRef}
        className={cn("gift3d__stage", opened && "is-open", spinning && "is-spinning")}
        role="button"
        tabIndex={0}
        aria-expanded={opened}
        aria-label={
          opened
            ? "Opened gift box. Drag or use the arrow keys to spin it."
            : "Open your gift box. Drag to spin it first, or tap to unwrap."
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishPointer(event)}
        onPointerCancel={(event) => finishPointer(event, true)}
        onKeyDown={handleKeyDown}
      >
        <div aria-hidden="true" className="gift3d__glow" />
        <div aria-hidden="true" className="gift3d__shadow" />

        {webgl ? (
          <Canvas
            dpr={[1, 2]}
            frameloop={inView ? "always" : "never"}
            camera={{ position: [0, 2.6, 9.5], fov: 28, near: 0.1, far: 60 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
              gl.toneMapping = ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.0;
            }}
          >
            <GiftScene opened={opened} view={view} reduceMotion={reduceMotion} />
          </Canvas>
        ) : (
          <img className="gift3d__fallbackimg" src={giftPhoto} alt="" draggable={false} />
        )}

        <div className="gift3d__dim" aria-hidden="true" />

        <div className="gift3d__hint" aria-hidden="true">
          <Sparkles size={12} />
          <span>Tap to unwrap · drag to spin</span>
        </div>

        <div className="gift3d__card" aria-hidden={!opened}>
          <div className="gift3d__cardinner">
            <span className="g3d-icon" aria-hidden="true">
              <Sparkles size={17} />
            </span>
            <p className="g3d-kicker">Your gift · one voucher</p>
            <p className="g3d-script">a little something</p>
            <h3 className="g3d-title">One adventure.</h3>
            <p className="g3d-copy">
              I made this for you to make you special, and I hope you feel the same way as how I
              think I can make you feel special.
            </p>
            <p className="g3d-fine">Redeemable whenever · Expires never · Socks not included</p>
          </div>
        </div>
      </div>

      <div className="gift3d__caption">
        {opened ? (
          <>
            <p className="text-sm text-skyblue-200/70">Surprise — and it&apos;s not returnable.</p>
            <button type="button" onClick={onRewrap} className="gift-rewrap">
              <RotateCcw size={13} aria-hidden="true" />
              Wrap it again
            </button>
          </>
        ) : (
          <p className="text-sm text-skyblue-200/55">
            Psst — the box opens. You can spin it first, though.
          </p>
        )}
      </div>
    </div>
  );
}
