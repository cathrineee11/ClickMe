import { useCallback, useEffect, useState } from "react";
import { Delete, LockKeyhole, LockOpen, RotateCcw, Sparkles } from "lucide-react";
import { StarField } from "@/components/Decor";
import { cn } from "@/utils/cn";

const PASSCODE = "0023";

type LockScreenProps = {
  /** True while the screen is fading away; keeps the exit animation in the DOM. */
  exiting: boolean;
  /** Called from the same user gesture that entered the correct code. */
  onUnlock: () => void;
};

export function LockScreen({ exiting, onUnlock }: LockScreenProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  const pressDigit = useCallback(
    (digit: string) => {
      if (unlocked || exiting) return;
      const next = (code + digit).slice(0, 4);
      setCode(next);
      setError(false);
      if (next.length === 4) {
        if (next === PASSCODE) {
          setUnlocked(true);
          setMessage("Unlocked — let's go!");
          onUnlock();
        } else {
          setCode("");
          setError(true);
          setHintOpen(true);
          setMessage("Not quite — add two zeros before your new age.");
        }
      } else if (message) {
        setMessage("");
      }
    },
    [code, exiting, message, onUnlock, unlocked],
  );

  const goBack = useCallback(() => {
    if (unlocked || exiting) return;
    setCode((previous) => previous.slice(0, -1));
    setError(false);
    setMessage("");
  }, [exiting, unlocked]);

  const clearCode = useCallback(() => {
    if (unlocked || exiting) return;
    setCode("");
    setError(false);
    setMessage("");
  }, [exiting, unlocked]);

  useEffect(() => {
    if (unlocked || exiting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        pressDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        goBack();
      } else if (event.key === "Escape") {
        clearCode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearCode, exiting, goBack, pressDigit, unlocked]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-title"
      className={cn("lock-screen", exiting && "is-exiting")}
    >
      <div aria-hidden="true" className="lock-bg" />
      <StarField count={52} seed={7} className="opacity-70" />
      <div aria-hidden="true" className="lock-deco">
        <div className="lock-orb lock-orb--one" />
        <div className="lock-orb lock-orb--two" />
      </div>

      <div className="lock-shell relative z-10 mx-auto flex min-h-full w-full max-w-6xl flex-col px-5 pb-5 pt-6 sm:px-8 lg:px-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="logo-badge">23</span>
            <span className="text-[11px] font-medium tracking-[0.22em] text-skyblue-200/70 uppercase">
              A birthday surprise
            </span>
          </div>
          <span className="hidden text-[11px] tracking-[0.24em] text-skyblue-200/40 uppercase sm:block">
            Invitation only
          </span>
        </div>

        <div className="grid flex-1 items-center gap-5 py-5 sm:gap-8 sm:py-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:py-12">
          <section className="lock-intro text-center lg:text-left">
            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-skyblue-300/20 bg-skyblue-300/[0.06] px-3.5 py-1.5 text-skyblue-200/80">
              <Sparkles size={12} aria-hidden="true" />
              Private party
            </p>

            <h1
              id="lock-title"
              className="lock-title mt-4 leading-[1.02] font-display font-medium tracking-[-0.03em] text-cream sm:mt-5"
            >
              <span className="lg:hidden">
                Your birthday surprise is <span className="text-skyblue-300 italic">locked.</span>
              </span>
              <span className="hidden lg:inline">
                Something good is waiting on the{" "}
                <span className="text-skyblue-300 italic">other side.</span>
              </span>
            </h1>

            <p className="mx-auto mt-5 hidden max-w-md text-[15px] leading-relaxed text-skyblue-200/65 lg:block">
              It&apos;s your birthday, so we kept the guest list short: you, a cake, a letter, a
              couple of games and one very blue present. Pop in the passcode to come in.
            </p>

            <div className="mt-8 hidden items-center gap-5 text-[11px] tracking-[0.2em] text-skyblue-200/45 uppercase lg:flex">
              <span>23 candles</span>
              <span className="h-1 w-1 rounded-full bg-skyblue-300/50" />
              <span>3 games</span>
              <span className="h-1 w-1 rounded-full bg-skyblue-300/50" />
              <span>1 gift</span>
            </div>
          </section>

          <section aria-label="Passcode lock" className="lock-card mx-auto w-full max-w-[420px]">
            <div className={cn("lock-badge", unlocked && "is-open")}>
              <span aria-hidden="true" className="lock-ring" />
              {unlocked ? (
                <LockOpen size={26} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <LockKeyhole size={25} strokeWidth={1.8} aria-hidden="true" />
              )}
            </div>

            <p className="eyebrow mt-5 text-center text-skyblue-300/75">Passcode required</p>
            <h2 className="mt-2 text-center font-display text-[1.75rem] leading-tight font-medium tracking-[-0.02em] text-cream">
              {unlocked ? "You're in. Welcome to 23." : "Let's get this party started."}
            </h2>
            <p className="mx-auto mt-2 max-w-[19rem] text-center text-sm leading-relaxed text-skyblue-200/60">
              {unlocked
                ? "Unlocking the good stuff…"
                : "Tap in the four-digit code to open your surprise."}
            </p>

            <div
              className={cn("passcode-slots mt-5", error && "is-shaking")}
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((index) => {
                const digit = code[index];
                return (
                  <span
                    key={index}
                    className={cn(
                      "passcode-slot",
                      digit && "is-filled",
                      error && "is-error",
                      unlocked && "is-success",
                    )}
                  >
                    {digit ?? <span className="passcode-dot" />}
                  </span>
                );
              })}
            </div>
            <p className="sr-only" role="status" aria-live="polite">
              {unlocked
                ? "Passcode accepted. Unlocking your birthday surprise."
                : message || `${code.length} of 4 digits entered.`}
            </p>

            <div className="keypad mt-5" role="group" aria-label="Numeric keypad">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className="keypad-key"
                  onClick={() => pressDigit(digit)}
                  aria-label={`Digit ${digit}`}
                  disabled={unlocked || exiting}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                className="keypad-key keypad-key--soft"
                onClick={clearCode}
                aria-label="Clear passcode"
                disabled={unlocked || exiting}
              >
                <RotateCcw size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="keypad-key"
                onClick={() => pressDigit("0")}
                aria-label="Digit 0"
                disabled={unlocked || exiting}
              >
                0
              </button>
              <button
                type="button"
                className="keypad-key keypad-key--soft"
                onClick={goBack}
                aria-label="Delete last digit"
                disabled={unlocked || exiting}
              >
                <Delete size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 min-h-[3.25rem] text-center">
              {message ? (
                <p
                  aria-live="polite"
                  className={cn(
                    "text-[13px] leading-snug",
                    unlocked ? "text-skyblue-200" : "text-amber-200/90",
                  )}
                >
                  {message}
                </p>
              ) : hintOpen ? (
                <p className="text-[13px] leading-snug text-skyblue-200/70">
                  The code is <span className="font-semibold text-cream">two zeros</span> before
                  your new age.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setHintOpen(true)}
                  className="text-[12px] font-medium tracking-[0.04em] text-skyblue-200/55 underline decoration-skyblue-300/30 underline-offset-4 transition hover:text-skyblue-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-skyblue-300"
                >
                  Need a hint?
                </button>
              )}
              {hintOpen && !message && !unlocked && (
                <p className="mt-1 text-[11px] text-skyblue-200/35">
                  Tip: you can also type it on your keyboard.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="lock-foot flex items-center justify-between gap-4 text-[10px] tracking-[0.22em] text-skyblue-200/30 uppercase">
          <span>23 · Est. 01.01.2004</span>
          <span className="hidden sm:inline">Something blue · something sweet</span>
          <span>Tap the keys</span>
        </div>
      </div>
    </div>
  );
}
