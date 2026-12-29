import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Check,
  Clock,
  Gamepad2,
  Gift,
  Grid3x3,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { celebrateBurst, celebrateTiny } from "@/lib/celebrate";
import { cn } from "@/utils/cn";

type GameId = "quiz" | "grab" | "words" | "fortune";

const MODAL_META: Record<GameId, { kicker: string; title: string }> = {
  quiz: { kicker: "Party arcade · Birthday trivia", title: "So you think you're 23?" },
  grab: { kicker: "Party arcade · Reflex test", title: "Gift grab" },
  words: { kicker: "Party arcade · Word hunt", title: "Birthday word hunt" },
  fortune: { kicker: "Party arcade · Luck check", title: "Pick a card" },
};

/* ------------------------------------------------------------------ */
/*                              QUIZ GAME                             */
/* ------------------------------------------------------------------ */

type QuizOption = { label: string; note: string; correct?: boolean };
type QuizQuestion = { prompt: string; options: QuizOption[] };

const QUESTIONS: QuizQuestion[] = [
  {
    prompt: "It's 11:58 pm on your birthday. What's the correct move?",
    options: [
      {
        label: "Bed. Like a responsible 23-year-old.",
        note: "Responsible? On your birthday? Absolutely not. Hand over the cake and nobody gets hurt.",
      },
      {
        label: "Sing 'Happy Birthday' to yourself. Twice.",
        note: "Correct. Slightly unhinged, completely valid. The candle-relighting ceremony begins now.",
        correct: true,
      },
      {
        label: "Text the group chat: 'am I old?'",
        note: "They left you on read and screenshotted it. That's love, in its own way.",
      },
    ],
  },
  {
    prompt: "What's the official legal maximum number of candles on a 23rd birthday cake?",
    options: [
      {
        label: "Exactly 23. No exceptions.",
        note: "Technically correct, spiritually disappointing. Where's the fire hazard?",
      },
      {
        label: "23, plus a few for luck.",
        note: "The fire department has been notified and is, frankly, excited.",
      },
      {
        label: "Let the fire department find out.",
        note: "Correct. A true birthday maximalist. We respect the commitment to chaos.",
        correct: true,
      },
    ],
  },
  {
    prompt: "You're officially 23. What's the biggest upgrade?",
    options: [
      {
        label: "Back pain with no backstory.",
        note: "Correct. Your warranty just expired and customer service has closed for the day.",
        correct: true,
      },
      {
        label: "A personality built entirely on iced coffee.",
        note: "That's not a 23 thing. That's a lifetime commitment.",
      },
      {
        label: "Saying 'I'm too old for this' at 9 pm.",
        note: "Correct. Nothing good happens after 9 pm anyway — except cake.",
        correct: true,
      },
    ],
  },
];

function quizResult(score: number) {
  if (score >= 3) {
    return {
      badge: "Perfect score",
      title: "Certified birthday genius.",
      note: "You're not just turning 23 — you're basically the official spokesperson. Please don't let it go to your head.",
    };
  }
  if (score === 2) {
    return {
      badge: "Very respectable",
      title: "Certified good sport.",
      note: "You're 23% more legendary than the average birthday boy. We had that audited.",
    };
  }
  return {
    badge: "Participation pending",
    title: "Certified, technically.",
    note: "Good news: you're turning 23, not being examined on it. Have some cake and let's never speak of the quiz again.",
  };
}

function QuizGame({
  onPlayed,
  onClose,
}: {
  onPlayed: (id: GameId) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[index];
  const isLast = index === QUESTIONS.length - 1;
  const result = quizResult(score);

  const choose = (optionIndex: number) => {
    if (selected !== null) return;
    setSelected(optionIndex);
    if (question.options[optionIndex].correct) {
      setScore((value) => value + 1);
    }
  };

  const next = () => {
    if (selected === null) return;
    if (isLast) {
      setFinished(true);
      onPlayed("quiz");
      if (score >= 2) celebrateBurst({ x: 0.5, y: 0.46 }, 0.8);
      else celebrateTiny({ x: 0.5, y: 0.5 });
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
  };

  const retake = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div>
        <div className="quiz-result">
          <div className="quiz-result__ring" aria-hidden="true">
            <span className="quiz-result__score">
              {score}
              <small>/3</small>
            </span>
            <span className="quiz-result__ring-label">winging it</span>
          </div>
          <div>
            <p className="eyebrow text-skyblue-300/75">{result.badge}</p>
            <h3 className="mt-2 font-display text-[1.9rem] leading-tight font-medium tracking-[-0.02em] text-cream sm:text-[2.2rem]">
              {result.title}
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-skyblue-200/70">{result.note}</p>
          </div>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary btn-sm" onClick={retake}>
            <RefreshCw size={15} aria-hidden="true" />
            Play again
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Back to the party
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <span className="text-[11px] font-semibold tracking-[0.2em] text-skyblue-200/50 uppercase">
          Question {index + 1} of {QUESTIONS.length}
        </span>
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {QUESTIONS.map((_, dot) => (
            <span
              key={dot}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                dot < index && "w-7 bg-skyblue-300",
                dot === index && "w-9 bg-cream/85",
                dot > index && "w-5 bg-white/10",
              )}
            />
          ))}
        </span>
      </div>

      <h3 className="max-w-[34rem] font-display text-[1.55rem] leading-snug font-normal tracking-[-0.01em] text-cream sm:text-[1.8rem]">
        {question.prompt}
      </h3>

      <div className="mt-5 flex flex-col gap-2.5">
        {question.options.map((option, optionIndex) => {
          const state =
            selected === null
              ? "idle"
              : option.correct
                ? "correct"
                : selected === optionIndex
                  ? "wrong"
                  : "muted";
          return (
            <button
              key={option.label}
              type="button"
              className={cn("quiz-option", `is-${state}`)}
              onClick={() => choose(optionIndex)}
              disabled={selected !== null}
              aria-pressed={selected === optionIndex}
            >
              <span aria-hidden="true" className="quiz-option__badge">
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="flex-1 text-left">{option.label}</span>
              {state === "correct" && <Check size={17} aria-hidden="true" className="shrink-0" />}
              {state === "wrong" && <X size={17} aria-hidden="true" className="shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div role="status" className="feedback-panel mt-4">
          <span aria-hidden="true" className="feedback-panel__icon">
            <Sparkles size={15} />
          </span>
          <p>{question.options[selected].note}</p>
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-center text-xs leading-relaxed text-skyblue-200/40 sm:text-left">
          {selected === null ? "Pick one. Trust your gut." : "Instant judgment delivered above."}
        </span>
        <button
          type="button"
          className="btn btn-primary btn-sm justify-center"
          onClick={next}
          disabled={selected === null}
        >
          {isLast ? "See my result" : "Next question"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*                             GIFT GRAB                              */
/* ------------------------------------------------------------------ */

type Target = { id: number; type: "gift" | "sock"; x: number; y: number };
type Pop = { id: number; text: string; kind: "gift" | "sock"; x: number; y: number };

const GRAB_SECONDS = 20;

function grabNote(score: number) {
  if (score >= 12) {
    return "Certified gift detective. Reflexes: 23 years young. Socks: humiliated.";
  }
  if (score >= 7) {
    return "Strong work. The presents are secured and the socks have been mostly contained. Mostly.";
  }
  if (score >= 2) {
    return "You caught some presents and only a few socks. That's basically adulthood in one score.";
  }
  return "The socks won. In fairness, they trained for this. Rematch?";
}

function GiftGrab({
  onPlayed,
  onBest,
  onClose,
}: {
  onPlayed: (id: GameId) => void;
  onBest: (score: number) => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GRAB_SECONDS);
  const [targets, setTargets] = useState<Target[]>([]);
  const [pops, setPops] = useState<Pop[]>([]);

  const targetId = useRef(0);
  const popId = useRef(0);
  const scoreRef = useRef(0);
  const timerIds = useRef<number[]>([]);
  const reported = useRef(false);

  const clearTimers = useCallback(() => {
    timerIds.current.forEach((id) => window.clearTimeout(id));
    timerIds.current = [];
  }, []);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Spawn presents and socks while the clock runs.
  useEffect(() => {
    if (phase !== "playing") return;
    const spawn = () => {
      const id = targetId.current + 1;
      targetId.current = id;
      const isSock = Math.random() < 0.27;
      const target: Target = {
        id,
        type: isSock ? "sock" : "gift",
        x: 11 + Math.random() * 68,
        y: 14 + Math.random() * 64,
      };
      setTargets((previous) => [...previous.slice(-11), target]);
      const removeAt = window.setTimeout(() => {
        setTargets((previous) => previous.filter((item) => item.id !== id));
        timerIds.current = timerIds.current.filter((timer) => timer !== removeAt);
      }, isSock ? 1320 : 1180);
      timerIds.current.push(removeAt);
    };
    spawn();
    const spawnInterval = window.setInterval(spawn, 540);
    return () => window.clearInterval(spawnInterval);
  }, [phase]);

  // Countdown.
  useEffect(() => {
    if (phase !== "playing") return;
    const endAt = Date.now() + GRAB_SECONDS * 1000;
    setTimeLeft(GRAB_SECONDS);
    const tick = window.setInterval(() => {
      const remaining = Math.max(0, (endAt - Date.now()) / 1000);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(tick);
        setTargets([]);
        setPhase("over");
      }
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase]);

  // Hand out the score and the joke when time is up.
  useEffect(() => {
    if (phase !== "over") return;
    clearTimers();
    setPops([]);
    if (reported.current) return;
    reported.current = true;
    const finalScore = scoreRef.current;
    onPlayed("grab");
    onBest(finalScore);
    if (finalScore >= 7) celebrateBurst({ x: 0.5, y: 0.46 }, 0.75);
    else celebrateTiny({ x: 0.5, y: 0.46 });
  }, [clearTimers, onBest, onPlayed, phase]);

  const begin = () => {
    clearTimers();
    reported.current = false;
    targetId.current = 0;
    popId.current = 0;
    scoreRef.current = 0;
    setScore(0);
    setTargets([]);
    setPops([]);
    setTimeLeft(GRAB_SECONDS);
    setPhase("playing");
  };

  const grab = (target: Target) => {
    if (phase !== "playing") return;
    setTargets((previous) => previous.filter((item) => item.id !== target.id));
    const change = target.type === "gift" ? 1 : -1;
    const nextScore = Math.max(0, scoreRef.current + change);
    scoreRef.current = nextScore;
    setScore(nextScore);

    const pop: Pop = {
      id: popId.current + 1,
      text: change > 0 ? "+1" : "−1",
      kind: target.type,
      x: target.x,
      y: target.y,
    };
    popId.current = pop.id;
    setPops((previous) => [...previous.slice(-5), pop]);
    const removePopAt = window.setTimeout(() => {
      setPops((previous) => previous.filter((item) => item.id !== pop.id));
      timerIds.current = timerIds.current.filter((timer) => timer !== removePopAt);
    }, 760);
    timerIds.current.push(removePopAt);
  };

  const secondsLeft = Math.ceil(timeLeft);

  return (
    <div>
      {phase === "idle" ? (
        <div className="mb-3 h-[42px]" aria-hidden="true" />
      ) : (
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="grab-stat">
            <Gift size={14} className="text-skyblue-300" aria-hidden="true" />
            <span className="hidden sm:inline">Gifts caught</span>
            <span className="sm:hidden">Gifts</span>
            <strong>{score}</strong>
          </div>
          <div className={cn("grab-timer", secondsLeft <= 5 && phase === "playing" && "is-low")}>
            <Clock size={14} aria-hidden="true" />
            <span className="tabular-nums">{secondsLeft}s</span>
          </div>
        </div>
      )}

      <div className="grab-playfield">
        {phase === "idle" && (
          <>
            <span aria-hidden="true" className="grab-float grab-float--one">
              🎁
            </span>
            <span aria-hidden="true" className="grab-float grab-float--two">
              🧦
            </span>
            <span aria-hidden="true" className="grab-float grab-float--three">
              🎁
            </span>

            <div className="grab-idle">
              <span aria-hidden="true" className="grab-idle__icon">
                <Gift size={26} />
              </span>
              <h3 className="font-display text-[1.65rem] leading-tight font-medium tracking-[-0.02em] text-cream sm:text-3xl">
                Twenty seconds. Zero mercy.
              </h3>
              <p className="mt-2 max-w-[24rem] text-sm leading-relaxed text-skyblue-200/65">
                Tap the presents before they disappear. Let the socks go by. They are not your
                friends.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="rounded-full border border-skyblue-300/25 bg-skyblue-400/10 px-3 py-1.5 text-skyblue-100/85">
                  🎁 Present · +1
                </span>
                <span className="rounded-full border border-amber-200/20 bg-amber-200/[0.06] px-3 py-1.5 text-amber-100/70">
                  🧦 Sock · −1
                </span>
              </div>
              <button type="button" onClick={begin} className="btn btn-primary btn-sm mt-5">
                <Play size={15} aria-hidden="true" />
                Start grabbing
              </button>
            </div>
          </>
        )}

        {phase !== "idle" &&
          targets.map((target) => (
            <button
              key={target.id}
              type="button"
              className={cn("grab-target", `grab-target--${target.type}`)}
              style={{ left: `${target.x}%`, top: `${target.y}%` }}
              onClick={() => grab(target)}
              disabled={phase !== "playing"}
              aria-label={target.type === "gift" ? "Catch the present" : "Dodge the sock"}
            >
              <span aria-hidden="true" className="grab-target__inner">
                {target.type === "gift" ? "🎁" : "🧦"}
              </span>
            </button>
          ))}

        {pops.map((pop) => (
          <span
            key={pop.id}
            aria-hidden="true"
            className={cn("grab-pop", pop.kind === "sock" && "is-sock")}
            style={{ left: `${pop.x}%`, top: `${pop.y}%` }}
          >
            {pop.text}
          </span>
        ))}

        {phase === "over" && (
          <div className="grab-overlay">
            <p className="eyebrow text-skyblue-300/75">Time&apos;s up</p>
            <p className="mt-2 font-display text-[2.6rem] leading-none font-medium tracking-[-0.03em] text-cream">
              {score} <span className="text-lg font-normal text-skyblue-200/60">gifts caught</span>
            </p>
            <p className="mt-3 max-w-[26rem] text-[15px] leading-relaxed text-skyblue-200/75">
              {grabNote(score)}
            </p>
            <div className="mt-5 flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row">
              <button type="button" onClick={begin} className="btn btn-secondary btn-sm justify-center">
                <RefreshCw size={15} aria-hidden="true" />
                Play again
              </button>
              <button type="button" onClick={onClose} className="btn btn-primary btn-sm justify-center">
                Back to the party
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {phase !== "over" && (
        <p className="mt-4 text-center text-xs leading-relaxed text-skyblue-200/40">
          {phase === "idle"
            ? "Score doesn't matter. Bragging rights absolutely do."
            : "Eyes on the presents. The socks can smell hesitation."}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*                             FORTUNE CARDS                          */
/* ------------------------------------------------------------------ */

const FORTUNES = [
  "You will find money in a jacket you haven't worn since last winter. It's yours now. Act surprised.",
  "Someone will guess you're 21 this year. You won't correct them. You'll just smile and let them believe.",
  "A great year for your career. Also for fried food at 1 am. Balance is everything.",
  "Your metabolism will send you a polite but firm email. Reply with cake.",
  "Adventure is closer than you think. So is your laundry. Handle the adventure first.",
  "Three good things are coming your way. One of them is definitely a nap.",
];

function drawThree() {
  const deck = [...FORTUNES];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3);
}

function FortuneCards({
  onPlayed,
  onClose,
}: {
  onPlayed: (id: GameId) => void;
  onClose: () => void;
}) {
  const [cards, setCards] = useState<string[]>(() => drawThree());
  const [picked, setPicked] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  const pick = (cardIndex: number) => {
    if (picked !== null) return;
    setPicked(cardIndex);
    onPlayed("fortune");
    celebrateTiny({ x: 0.25 + cardIndex * 0.25, y: 0.45 });
  };

  const drawAgain = () => {
    setCards(drawThree());
    setPicked(null);
    setRound((value) => value + 1);
  };

  return (
    <div>
      <p className="text-sm leading-relaxed text-skyblue-200/65">
        Three cards, three questionable fortunes. Pick one. It definitely knows something about
        you. Probably.
      </p>

      <div className="fortune-grid mt-5">
        {cards.map((_, cardIndex) => (
          <button
            key={`${round}-${cardIndex}`}
            type="button"
            className={cn(
              "fortune-card",
              picked === cardIndex && "is-picked",
              picked !== null && picked !== cardIndex && "is-muted",
            )}
            onClick={() => pick(cardIndex)}
            disabled={picked !== null}
            aria-label={
              picked === cardIndex ? "Chosen card, fortune revealed below" : `Draw card ${cardIndex + 1}`
            }
          >
            <span className="fortune-card__inner">
              <span aria-hidden="true" className="fortune-face fortune-face--back">
                <span className="fortune-back__ring">
                  <Sparkles size={17} />
                </span>
                <span className="fortune-back__num">23</span>
                <span className="fortune-back__label">pick me</span>
              </span>
              <span aria-hidden="true" className="fortune-face fortune-face--front">
                <Sparkles size={22} />
                <span>Ooh.</span>
              </span>
            </span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="min-h-[8.25rem]">
        {picked === null ? (
          <p className="mt-6 text-center text-sm text-skyblue-200/45">
            Trust your gut. Or your lucky number. Or just point at one.
          </p>
        ) : (
          <div className="fortune-note mt-5">
            <p className="eyebrow text-skyblue-300/70">The card says</p>
            <p className="mt-2 font-display text-[1.35rem] leading-snug text-cream sm:text-[1.55rem]">
              “{cards[picked]}”
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-secondary btn-sm justify-center" onClick={drawAgain}>
          <RefreshCw size={15} aria-hidden="true" />
          Draw three more
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm justify-center"
          onClick={onClose}
          disabled={picked === null}
        >
          Back to the party
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}


/* ------------------------------------------------------------------ */
/*                          WORD HUNT GAME                            */
/* ------------------------------------------------------------------ */

const WH_ROWS = 10;
const WH_COLS = 10;
const WH_WORDS = ["SUCCESSFUL", "BIRTHDAY", "CANDLES", "LEGEND", "GOLDEN", "LAUGH", "WISH", "CAKE"];
const WH_DIRS: Array<[number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

type WordPuzzle = { letters: string[]; placements: Record<string, number[]> };

function whRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tryPuzzle(seed: number): WordPuzzle | null {
  const rand = whRandom(seed);
  const grid = new Array<string>(WH_ROWS * WH_COLS).fill("");
  const placements: Record<string, number[]> = {};
  const words = [...WH_WORDS].sort((a, b) => b.length - a.length);

  for (const word of words) {
    let placed = false;
    for (let attempt = 0; attempt < 2500 && !placed; attempt += 1) {
      const [dr, dc] = WH_DIRS[Math.floor(rand() * WH_DIRS.length)];
      const r0 = Math.floor(rand() * WH_ROWS);
      const c0 = Math.floor(rand() * WH_COLS);
      const cells: number[] = [];
      let ok = true;
      for (let i = 0; i < word.length; i += 1) {
        const row = r0 + dr * i;
        const col = c0 + dc * i;
        if (row < 0 || row >= WH_ROWS || col < 0 || col >= WH_COLS) {
          ok = false;
          break;
        }
        const existing = grid[row * WH_COLS + col];
        if (existing && existing !== word[i]) {
          ok = false;
          break;
        }
        cells.push(row * WH_COLS + col);
      }
      if (!ok) continue;
      word.split("").forEach((ch, i) => {
        grid[cells[i]] = ch;
      });
      placements[word] = cells;
      placed = true;
    }
    if (!placed) return null;
  }

  const pool = WH_WORDS.join("");
  for (let i = 0; i < grid.length; i += 1) {
    if (!grid[i]) grid[i] = pool[Math.floor(rand() * pool.length)];
  }
  return { letters: grid, placements };
}

/** Solvable last resort: one word per row, the rest noise. */
function handPuzzle(): WordPuzzle {
  const grid = new Array<string>(WH_ROWS * WH_COLS).fill("");
  const placements: Record<string, number[]> = {};
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  WH_WORDS.forEach((word, row) => {
    const cells: number[] = [];
    for (let i = 0; i < word.length; i += 1) {
      grid[row * WH_COLS + i] = word[i];
      cells.push(row * WH_COLS + i);
    }
    placements[word] = cells;
  });
  for (let i = 0; i < grid.length; i += 1) {
    if (!grid[i]) grid[i] = alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return { letters: grid, placements };
}

function makePuzzle(seedBase: number): WordPuzzle {
  for (let k = 0; k < 120; k += 1) {
    const puzzle = tryPuzzle(seedBase + k * 7919);
    if (puzzle) return puzzle;
  }
  return handPuzzle();
}

/** The straight run of cells between two cells (or null when they aren't in line). */
function lineBetween(a: number, b: number): number[] | null {
  const ar = Math.floor(a / WH_COLS);
  const ac = a % WH_COLS;
  const br = Math.floor(b / WH_COLS);
  const bc = b % WH_COLS;
  const sameRow = ar === br;
  const sameCol = ac === bc;
  const diagonal = Math.abs(br - ar) === Math.abs(bc - ac);
  if (!sameRow && !sameCol && !diagonal) return null;
  const length = Math.max(Math.abs(br - ar), Math.abs(bc - ac)) + 1;
  const dr = Math.sign(br - ar);
  const dc = Math.sign(bc - ac);
  const cells: number[] = [];
  for (let i = 0; i < length; i += 1) cells.push((ar + dr * i) * WH_COLS + (ac + dc * i));
  return cells;
}

function WordHunt({ onPlayed, onClose }: { onPlayed: (id: GameId) => void; onClose: () => void }) {
  const [seed, setSeed] = useState(() => 20040101 + Math.floor(Math.random() * 900000));
  const puzzle = useMemo(() => makePuzzle(seed), [seed]);
  const [found, setFound] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [missed, setMissed] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  const anchorRef = useRef<number | null>(null);
  const focusRef = useRef<number | null>(null);
  const dragging = useRef(false);
  const tapEnd = useRef(false);
  const missTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (missTimer.current) window.clearTimeout(missTimer.current);
    },
    [],
  );

  const total = WH_WORDS.length;

  const foundCells = useMemo(() => {
    const cells = new Set<number>();
    found.forEach((word) => (puzzle.placements[word] ?? []).forEach((cell) => cells.add(cell)));
    return cells;
  }, [found, puzzle]);

  const clearSelection = () => {
    anchorRef.current = null;
    focusRef.current = null;
    setAnchor(null);
    setFocus(null);
  };

  const evaluate = (line: number[]) => {
    const text = line.map((cell) => puzzle.letters[cell]).join("");
    const reversed = text.split("").reverse().join("");
    const match = WH_WORDS.find(
      (word) => !found.includes(word) && (word === text || word === reversed),
    );
    if (match) {
      const next = [...found, match];
      setFound(next);
      celebrateTiny({ x: 0.5, y: 0.48 });
      if (next.length === total) {
        setDone(true);
        onPlayed("words");
        celebrateBurst({ x: 0.5, y: 0.44 }, 1);
      }
    } else if (line.length >= 3) {
      setMissed(line);
      if (missTimer.current) window.clearTimeout(missTimer.current);
      missTimer.current = window.setTimeout(() => setMissed([]), 400);
    }
    clearSelection();
  };

  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const cell = el ? (el.closest("[data-cell]") as HTMLElement | null) : null;
    if (!cell || cell.dataset.cell === undefined) return null;
    const index = Number(cell.dataset.cell);
    return Number.isFinite(index) ? index : null;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (done) return;
    const index = cellAt(event.clientX, event.clientY);
    if (index === null) return;
    const previous = anchorRef.current;
    if (previous === index) {
      clearSelection();
      return;
    }
    if (previous !== null && lineBetween(previous, index)) {
      focusRef.current = index;
      setFocus(index);
      dragging.current = false;
      tapEnd.current = true;
      return;
    }
    anchorRef.current = index;
    focusRef.current = index;
    setAnchor(index);
    setFocus(index);
    dragging.current = true;
    tapEnd.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (done || tapEnd.current || !dragging.current || anchorRef.current === null) return;
    const index = cellAt(event.clientX, event.clientY);
    if (index === null || index === focusRef.current) return;
    if (!lineBetween(anchorRef.current, index)) return;
    focusRef.current = index;
    setFocus(index);
  };

  const onPointerUp = () => {
    const start = anchorRef.current;
    const end = focusRef.current;
    if (!done && start !== null && end !== null && start !== end) {
      const line = lineBetween(start, end);
      if (line) evaluate(line);
    }
    dragging.current = false;
    tapEnd.current = false;
  };

  // Keyboard / screen-reader path: buttons fire click with detail 0.
  const tapCell = (index: number) => {
    if (done) return;
    const previous = anchorRef.current;
    if (previous === null) {
      anchorRef.current = index;
      focusRef.current = index;
      setAnchor(index);
      setFocus(index);
      return;
    }
    if (previous === index) {
      clearSelection();
      return;
    }
    const line = lineBetween(previous, index);
    if (line) {
      evaluate(line);
    } else {
      anchorRef.current = index;
      focusRef.current = index;
      setAnchor(index);
      setFocus(index);
    }
  };

  const newGrid = () => {
    setSeed(20040101 + Math.floor(Math.random() * 900000));
    setFound([]);
    setDone(false);
    setMissed([]);
    clearSelection();
  };

  const selection = useMemo(() => {
    if (anchor === null) return [] as number[];
    if (focus === null || focus === anchor) return [anchor];
    return lineBetween(anchor, focus) ?? [anchor];
  }, [anchor, focus]);
  const selectionSet = useMemo(() => new Set(selection), [selection]);
  const missedSet = useMemo(() => new Set(missed), [missed]);

  if (done) {
    return (
      <div>
        <div className="wh-result">
          <div className="wh-result__ring" aria-hidden="true">
            <span>{found.length}</span>
            <small>of {total}</small>
          </div>
          <div>
            <p className="eyebrow text-skyblue-300/75">Every word found</p>
            <h3 className="mt-2 font-display text-[1.9rem] leading-tight font-medium tracking-[-0.02em] text-cream sm:text-[2.15rem]">
              Certified word wizard.
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-skyblue-200/70">
              You found SUCCESSFUL in a grid of pure nonsense. Imagine what you&apos;ll do with the
              rest of your twenties.
            </p>
          </div>
        </div>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary btn-sm justify-center" onClick={newGrid}>
            <RefreshCw size={15} aria-hidden="true" />
            New grid
          </button>
          <button type="button" className="btn btn-primary btn-sm justify-center" onClick={onClose}>
            Back to the party
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="grab-stat">
          <Grid3x3 size={14} className="text-skyblue-300" aria-hidden="true" />
          <span>Words found</span>
          <strong>
            {found.length}/{total}
          </strong>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={newGrid}>
          <RefreshCw size={14} aria-hidden="true" />
          New grid
        </button>
      </div>

      <p className="text-sm leading-relaxed text-skyblue-200/65">
        Eight words are hiding across, down and diagonally (forwards only). No clues, no hints —
        just you, the letters and a word that starts with S-U-C-C…
      </p>

      <div className="wh-words" aria-label="Words to find">
        {WH_WORDS.map((word) => {
          const isFound = found.includes(word);
          return (
            <span key={word} className={cn("wh-word", isFound && "is-found")}>
              {isFound && <Check size={12} aria-hidden="true" />}
              {word}
            </span>
          );
        })}
      </div>

      <div
        className="wh-grid"
        role="group"
        aria-label="Word search grid. Select the first letter and then the last letter of a word, or drag across it."
        style={{ gridTemplateColumns: `repeat(${WH_COLS}, minmax(0, 1fr))` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {puzzle.letters.map((letter, index) => {
          const isFound = foundCells.has(index);
          const isSelected = selectionSet.has(index);
          const isAnchor = anchor === index;
          return (
            <button
              key={index}
              type="button"
              data-cell={index}
              className={cn(
                "wh-cell",
                isFound && "is-found",
                isSelected && "is-selected",
                isAnchor && "is-anchor",
                missedSet.has(index) && "is-miss",
              )}
              onClick={(event) => {
                if (event.detail === 0) tapCell(index);
              }}
              aria-label={`Row ${Math.floor(index / WH_COLS) + 1}, column ${(index % WH_COLS) + 1}: ${letter}`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-skyblue-200/40">
        Drag from the first letter to the last. On a phone, tap the first letter then the last one.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*                          ARCADE SECTION                            */
/* ------------------------------------------------------------------ */

const CARD_DATA = [
  {
    id: "quiz" as GameId,
    number: "01",
    icon: Brain,
    title: "So you think you're 23?",
    meta: "Quiz · 3 questions",
    blurb:
      "Three extremely official questions. Zero studying required. At least one of them has a correct answer.",
    cta: "Start the quiz",
    tone: "one",
  },
  {
    id: "grab" as GameId,
    number: "02",
    icon: Gift,
    title: "Gift grab",
    meta: "Arcade · 20 seconds",
    blurb:
      "Catch the presents. Dodge the socks. Your reflexes are on trial, and the socks are not sorry.",
    cta: "Play now",
    tone: "two",
  },
  {
    id: "words" as GameId,
    number: "03",
    icon: Grid3x3,
    title: "Birthday word hunt",
    meta: "Word find · 8 words",
    blurb:
      "Eight words are hiding in the grid — SUCCESSFUL included. No clues, no hints, no mercy.",
    cta: "Find the words",
    tone: "three",
  },
  {
    id: "fortune" as GameId,
    number: "04",
    icon: Shuffle,
    title: "Pick a card",
    meta: "Luck · 1 click",
    blurb:
      "Three cards, three questionable fortunes. One is weirdly accurate. The other two are just weird.",
    cta: "Draw a card",
    tone: "four",
  },
];

export function PartyArcade() {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [played, setPlayed] = useState<Set<GameId>>(() => new Set());
  const [bestGrab, setBestGrab] = useState<number | null>(null);

  const closeModal = useCallback(() => setActiveGame(null), []);
  const markPlayed = useCallback((id: GameId) => {
    setPlayed((previous) => {
      if (previous.has(id)) return previous;
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  }, []);
  const updateBest = useCallback((score: number) => {
    setBestGrab((previous) => (previous === null ? score : Math.max(previous, score)));
  }, []);

  const meta = activeGame ? MODAL_META[activeGame] : null;

  return (
    <section id="arcade" className="relative mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 -left-24 -z-10 h-80 w-80 rounded-full bg-royal-500/15 blur-3xl"
      />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-skyblue-300/80">03 — Party arcade</p>
          <h2 className="section-title mt-4 max-w-2xl">
            Four games. One very <em>good sport.</em>
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-skyblue-200/60 sm:text-right">
          No prizes. Just bragging rights, eternal glory and a joke at your expense — lovingly,
          of course.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {CARD_DATA.map((game) => {
          const Icon = game.icon;
          const isPlayed = played.has(game.id);
          return (
            <button
              key={game.id}
              type="button"
              className={cn("arcade-card group", `arcade-card--${game.tone}`)}
              onClick={() => setActiveGame(game.id)}
              aria-label={`Play ${game.title}`}
            >
              <span aria-hidden="true" className="arcade-card__number">
                {game.number}
              </span>
              <span className="arcade-card__top">
                <span aria-hidden="true" className="arcade-card__icon">
                  <Icon size={22} strokeWidth={1.7} />
                </span>
                <span className="arcade-card__meta">
                  {game.id === "grab" && bestGrab !== null ? `Best run · ${bestGrab}` : game.meta}
                </span>
              </span>
              <span className="arcade-card__title">{game.title}</span>
              <span className="arcade-card__blurb">{game.blurb}</span>
              <span className="arcade-card__bottom">
                <span className="arcade-card__cta">
                  {game.cta}
                  <span aria-hidden="true" className="arcade-card__arrow">
                    <ArrowUpRight size={17} />
                  </span>
                </span>
                {isPlayed && (
                  <span className="arcade-done">
                    <Check size={12} aria-hidden="true" />
                    Played
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-6 flex items-center gap-2 text-xs leading-relaxed text-skyblue-200/40">
        <Gamepad2 size={13} aria-hidden="true" />
        Play all four and you&apos;re officially a great sport. We don&apos;t make the rules. (We
        do, and we&apos;re insufferable about it.)
      </p>

      {activeGame && meta && (
        <Modal
          key={activeGame}
          kicker={meta.kicker}
          title={meta.title}
          onClose={closeModal}
          className={activeGame === "grab" ? "max-w-[680px]" : "max-w-[640px]"}
        >
          {activeGame === "quiz" && <QuizGame onPlayed={markPlayed} onClose={closeModal} />}
          {activeGame === "grab" && (
            <GiftGrab onPlayed={markPlayed} onBest={updateBest} onClose={closeModal} />
          )}
          {activeGame === "words" && <WordHunt onPlayed={markPlayed} onClose={closeModal} />}
          {activeGame === "fortune" && <FortuneCards onPlayed={markPlayed} onClose={closeModal} />}
        </Modal>
      )}
    </section>
  );
}
