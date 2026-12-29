import { useMemo } from "react";
import { cn } from "@/utils/cn";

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

type StarFieldProps = {
  count?: number;
  seed?: number;
  className?: string;
};

/** Deterministic scatter of tiny twinkling stars. */
export function StarField({ count = 48, seed = 23, className }: StarFieldProps) {
  const stars = useMemo(() => {
    const rand = seededRandom(seed);
    return Array.from({ length: count }, (_, index) => {
      const big = index % 9 === 0;
      return {
        id: index,
        left: rand() * 100,
        top: rand() * 100,
        size: big ? 2.6 + rand() * 1.4 : 1 + rand() * 1.4,
        opacity: 0.25 + rand() * 0.55,
        delay: rand() * 6,
        duration: 3.4 + rand() * 4.6,
        big,
      };
    });
  }, [count, seed]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {stars.map((star) => (
        <span
          key={star.id}
          className={cn("star absolute rounded-full bg-skyblue-200", star.big && "bg-white")}
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
            boxShadow: star.big ? "0 0 10px 2px rgba(200, 221, 255, 0.85)" : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** Three tiny bouncing bars that signal music is playing. */
export function EqualizerBars() {
  return (
    <span aria-hidden="true" className="eq" >
      <span className="eq-bar" style={{ animationDelay: "0ms" }} />
      <span className="eq-bar" style={{ animationDelay: "140ms" }} />
      <span className="eq-bar" style={{ animationDelay: "280ms" }} />
    </span>
  );
}
