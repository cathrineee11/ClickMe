import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Flower2, Heart, Maximize2, Sparkles } from "lucide-react";
import bouquetReal from "@/assets/bouquet-real.webp";
import { cn } from "@/utils/cn";

const MIN_SCALE = 1;
const MAX_SCALE = 3.2;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Point = { x: number; y: number };

/**
 * The bouquet: a realistic all-blue arrangement the birthday boy can inspect
 * up close. Zoom with the slider/buttons, pinch, double-tap or ⌘/Ctrl + wheel,
 * then drag (or swipe) to look around. Plain wheel/touch scrolling still
 * scrolls the page while the view is at 1×.
 */
export function Bouquet() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState<Point>({ x: 0, y: 0 });
  const [gesturing, setGesturing] = useState(false);

  const live = useRef({ scale: 1, pos: { x: 0, y: 0 } });
  live.current = { scale, pos };

  const pointers = useRef(new Map<number, Point>());
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const pinch = useRef<{ dist: number; scale: number; pos: Point; mid: Point } | null>(null);
  const lastTap = useRef({ time: 0, x: 0, y: 0 });

  const clampPos = useCallback((x: number, y: number, nextScale: number): Point => {
    const element = stageRef.current;
    const width = element ? element.clientWidth : 0;
    const height = element ? element.clientHeight : 0;
    const overshoot = Math.max(0, nextScale - 1) / 2;
    return {
      x: clamp(x, -overshoot * width, overshoot * width),
      y: clamp(y, -overshoot * height, overshoot * height),
    };
  }, []);

  const zoomTo = useCallback(
    (next: number) => {
      const safe = clamp(next, MIN_SCALE, MAX_SCALE);
      setScale(safe);
      setPos((previous) => clampPos(previous.x, previous.y, safe));
    },
    [clampPos],
  );

  const reset = useCallback(() => {
    pinch.current = null;
    drag.current = null;
    setGesturing(false);
    setScale(1);
    setPos({ x: 0, y: 0 });
  }, []);

  // ⌘/Ctrl + wheel (including trackpad pinch) zooms the photo. A plain wheel
  // scrolls the page as usual so the viewer never traps the page scroll.
  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      zoomTo(live.current.scale * Math.exp(-event.deltaY * 0.0022));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  const distance = (a: Point, b: Point) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is a nice-to-have */
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size === 1) {
      if (live.current.scale > 1.02) {
        drag.current = {
          px: event.clientX,
          py: event.clientY,
          x: live.current.pos.x,
          y: live.current.pos.y,
        };
        setGesturing(true);
      }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        dist: distance(a, b),
        scale: live.current.scale,
        pos: live.current.pos,
        mid: midpoint(a, b),
      };
      drag.current = null;
      setGesturing(true);
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const start = pinch.current;
      const nextScale = clamp((start.scale * distance(a, b)) / start.dist, MIN_SCALE, MAX_SCALE);
      const mid = midpoint(a, b);
      setScale(nextScale);
      setPos(
        clampPos(
          start.pos.x + (mid.x - start.mid.x),
          start.pos.y + (mid.y - start.mid.y),
          nextScale,
        ),
      );
      return;
    }

    const current = drag.current;
    if (!current) return;
    setPos(
      clampPos(
        current.x + (event.clientX - current.px),
        current.y + (event.clientY - current.py),
        live.current.scale,
      ),
    );
  };

  const endPointer = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = pointers.current.get(event.pointerId);
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(event.pointerId);

    if (pinch.current && pointers.current.size < 2) {
      pinch.current = null;
      const rest = [...pointers.current.values()][0];
      drag.current =
        rest && live.current.scale > 1.02
          ? { px: rest.x, py: rest.y, x: live.current.pos.x, y: live.current.pos.y }
          : null;
      if (!rest) setGesturing(false);
      return;
    }

    if (pointers.current.size > 0) return;

    drag.current = null;
    setGesturing(false);
    if (cancelled || !wasSingle || !start) return;

    // Double-tap to snap between 1× and 2.2× on touch screens.
    if (event.pointerType !== "mouse") {
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 14) return;
      const now = Date.now();
      const withinTime = now - lastTap.current.time < 320;
      const withinRange =
        Math.hypot(event.clientX - lastTap.current.x, event.clientY - lastTap.current.y) < 32;
      if (withinTime && withinRange) {
        lastTap.current = { time: 0, x: 0, y: 0 };
        if (live.current.scale > 1.05) reset();
        else {
          setScale(2.2);
          setPos({ x: 0, y: 0 });
        }
        return;
      }
      lastTap.current = { time: now, x: event.clientX, y: event.clientY };
    }
  };

  const onDoubleClick = () => {
    if (live.current.scale > 1.05) reset();
    else {
      setScale(2.2);
      setPos({ x: 0, y: 0 });
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = 34;
    const { scale: currentScale, pos: currentPos } = live.current;
    switch (event.key) {
      case "+":
      case "=":
        event.preventDefault();
        zoomTo(currentScale + 0.3);
        break;
      case "-":
      case "_":
        event.preventDefault();
        zoomTo(currentScale - 0.3);
        break;
      case "0":
      case "Home":
        event.preventDefault();
        reset();
        break;
      case "ArrowLeft":
        event.preventDefault();
        setPos(clampPos(currentPos.x + step, currentPos.y, currentScale));
        break;
      case "ArrowRight":
        event.preventDefault();
        setPos(clampPos(currentPos.x - step, currentPos.y, currentScale));
        break;
      case "ArrowUp":
        event.preventDefault();
        setPos(clampPos(currentPos.x, currentPos.y + step, currentScale));
        break;
      case "ArrowDown":
        event.preventDefault();
        setPos(clampPos(currentPos.x, currentPos.y - step, currentScale));
        break;
      default:
        break;
    }
  };

  const zoomed = scale > 1.02;

  return (
    <div className="bloom">
      <div aria-hidden="true" className="bloom__halo" />

      <div
        ref={stageRef}
        className={cn(
          "bloom__stage",
          zoomed && "is-zoomed",
          gesturing && "is-gesturing is-dragging",
        )}
        role="group"
        tabIndex={0}
        aria-label="Blue bouquet viewer. Zoom with the plus and minus keys, the slider, or pinch. Drag or use the arrow keys to look around."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endPointer(event)}
        onPointerCancel={(event) => endPointer(event, true)}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
      >
        <div aria-hidden="true" className="bloom__view">
          <img
            className="bloom__img"
            src={bouquetReal}
            alt="A luxurious all-blue bouquet of lilies, roses, thistles and baby's breath wrapped in black paper with a blue satin ribbon"
            draggable={false}
            style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${scale})` }}
          />
          <div className="bloom__shade" />
        </div>

        <span className="bloom__zoom" aria-hidden="true">
          {scale.toFixed(1)}×
        </span>

        <div className="bloom__tag" aria-hidden="true">
          <span>Something blue</span>
          <strong>for the birthday boy</strong>
        </div>

        <span className="bloom__tip" aria-hidden="true">
          <Maximize2 size={12} />
          Tap or pinch to zoom
        </span>
      </div>

      <p className="bloom__hint">
        Tap or pinch to zoom · drag to look around.
      </p>

      <div className="bloom__notes">
        <span className="bloom__chip">
          <Flower2 size={14} aria-hidden="true" />
          Real flowers wilt. This one has commitment issues solved.
        </span>
        <span className="bloom__chip">
          <Heart size={14} aria-hidden="true" />
          Chosen for you, blue as promised.
        </span>
        <span className="bloom__chip">
          <Sparkles size={14} aria-hidden="true" />
          Zero pollen. Zero watering. 100% yours.
        </span>
      </div>
    </div>
  );
}
