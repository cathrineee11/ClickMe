import confetti from "canvas-confetti";

const BLUES = ["#5b9bff", "#9cc4ff", "#c8ddff", "#ffffff", "#f2d79f", "#2055b8"];

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Big, two-sided burst for the unlock moment. */
export function celebrateUnlock() {
  if (prefersReducedMotion()) return;
  const end = Date.now() + 960;
  const shoot = () => {
    confetti({
      particleCount: 46,
      spread: 72,
      startVelocity: 46,
      origin: { x: 0.08, y: 0.72 },
      angle: 58,
      colors: BLUES,
      scalar: 0.95,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 46,
      spread: 72,
      startVelocity: 46,
      origin: { x: 0.92, y: 0.72 },
      angle: 122,
      colors: BLUES,
      scalar: 0.95,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) window.setTimeout(shoot, 260);
  };
  shoot();
  window.setTimeout(() => {
    confetti({
      particleCount: 72,
      spread: 110,
      startVelocity: 36,
      origin: { x: 0.5, y: 0.36 },
      colors: BLUES,
      scalar: 0.9,
      disableForReducedMotion: true,
    });
  }, 220);
}

/** Medium burst for gifts, wishes and good quiz scores. */
export function celebrateBurst(origin: { x: number; y: number } = { x: 0.5, y: 0.5 }, power = 1) {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: Math.round(70 * power),
    spread: 78,
    startVelocity: 42,
    origin,
    colors: BLUES,
    scalar: 0.9,
    ticks: 180,
    disableForReducedMotion: true,
  });
  window.setTimeout(() => {
    confetti({
      particleCount: Math.round(36 * power),
      spread: 115,
      startVelocity: 28,
      origin: { x: origin.x, y: origin.y + 0.03 },
      colors: BLUES,
      scalar: 0.72,
      ticks: 160,
      disableForReducedMotion: true,
    });
  }, 150);
}

/** Gentle paper-coloured flutter for the envelope and small moments. */
export function celebratePaper(origin: { x: number; y: number } = { x: 0.5, y: 0.55 }) {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: 30,
    spread: 62,
    startVelocity: 26,
    gravity: 0.7,
    origin,
    colors: ["#f7f2e6", "#c8ddff", "#f2d79f", "#9cc4ff"],
    scalar: 0.7,
    ticks: 150,
    disableForReducedMotion: true,
  });
}

/** A couple of loose sparkles for tiny wins. */
export function celebrateTiny(origin: { x: number; y: number } = { x: 0.5, y: 0.5 }) {
  if (prefersReducedMotion()) return;
  confetti({
    particleCount: 16,
    spread: 52,
    startVelocity: 22,
    origin,
    colors: BLUES,
    scalar: 0.7,
    ticks: 110,
    disableForReducedMotion: true,
  });
}
