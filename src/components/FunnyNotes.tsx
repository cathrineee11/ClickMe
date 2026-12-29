import { useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, MailOpen, RefreshCw, Shuffle, Sparkles } from "lucide-react";
import { Modal } from "@/components/Modal";
import { celebrateBurst, celebrateTiny } from "@/lib/celebrate";
import { cn } from "@/utils/cn";

type NoteChoice = { label: string; quip: string };

type FunnyNote = {
  id: string;
  label: string;
  tease: string;
  accent: "blue" | "sky" | "gold" | "navy";
  question: string;
  choices: NoteChoice[];
  note: string;
};

/**
 * Ten birthday notes, each hidden behind a deeply serious question with three
 * not-so-serious answers. Any answer opens the note — the "correctness" of the
 * choice only decides how hard the verdict roasts him.
 */
const NOTES: FunnyNote[] = [
  {
    id: "date-reminder",
    label: "01",
    tease: "A reminder",
    accent: "blue",
    question: "How do we officially count down to your birthday?",
    choices: [
      { label: "One day closer to the date reminder", quip: "Correct. Calendar marketing has nothing on you." },
      { label: "Twenty-three days of errands", quip: "Wrong, and exhausting. Try again never." },
      { label: "It's just Tuesday", quip: "It is never just Tuesday. It is your eve." },
    ],
    note: "Happy one day closer to the date reminder.",
  },
  {
    id: "anniversary-of-life",
    label: "02",
    tease: "Very official",
    accent: "sky",
    question: "Today marks another full lap around the sun. What do we call it?",
    choices: [
      { label: "Anniversary of life", quip: "Exactly. Say it with your chest." },
      { label: "Annual subscription renewal", quip: "The premium plan, no ads. Also acceptable." },
      { label: "The doctor's follow-up", quip: "Please stop calling your birthday that." },
    ],
    note: "Happy anniversary of life.",
  },
  {
    id: "womb-eviction",
    label: "03",
    tease: "Real estate",
    accent: "gold",
    question: "Nine months of rent-free living ended with zero notice. What day is it?",
    choices: [
      { label: "Womb eviction day", quip: "Correct. No deposit returned, and you left the place a mess." },
      { label: "Moving day", quip: "Moving day implies boxes. You arrived with nothing but drama." },
      { label: "Lease termination", quip: "Cold. Accurate. Legal. Still wrong." },
    ],
    note: "Happy womb eviction day.",
  },
  {
    id: "download",
    label: "04",
    tease: "100% complete",
    accent: "navy",
    question: "Nine months to build a whole human. What do we call the day it finishes?",
    choices: [
      { label: "9-months download completion day", quip: "Correct. And no further updates pending — allegedly." },
      { label: "Installation day", quip: "Close, but that was the longest install in history." },
      { label: "Patch Tuesday", quip: "You're not a software update. You're the whole operating system." },
    ],
    note: "Happy 9-months download completion day.",
  },
  {
    id: "escape",
    label: "05",
    tease: "Great escape",
    accent: "blue",
    question: "You broke out of a warm room you'd lived in for nine months. Officially, this is…",
    choices: [
      { label: "Womb escape day", quip: "Correct. The greatest escape in history — and you couldn't even walk yet." },
      { label: "The great escape", quip: "Cinematic. Wrong, but cinematic." },
      { label: "Checkout day", quip: "No mini-bar, no bill, still a dramatic exit." },
    ],
    note: "Happy womb escape day.",
  },
  {
    id: "race",
    label: "06",
    tease: "The winner",
    accent: "sky",
    question: "Roughly 300 million swimmers entered. One winner. What do we say to him?",
    choices: [
      { label: "I'm glad you won the race", quip: "Correct. You beat 299,999,999 people and still act humble." },
      { label: "Congratulations on participating", quip: "Absolutely not. This was a race." },
      { label: "Second place is fine", quip: "There was no second place. There was one winner and a lot of water." },
    ],
    note: "I'm glad you won the race.",
  },
  {
    id: "login",
    label: "07",
    tease: "Account created",
    accent: "gold",
    question: "January 1, 2004. You logged in for the first time. Today is…",
    choices: [
      { label: "Happy log-in day", quip: "Correct. Twenty-three years and you still haven't read the terms and conditions." },
      { label: "Password reset day", quip: "Wrong. Your password is still 'guest'." },
      { label: "Account-created anniversary", quip: "Too corporate. Say it with cake." },
    ],
    note: "Happy log-in day.",
  },
  {
    id: "drama",
    label: "08",
    tease: "First review",
    accent: "navy",
    question: "Your first minutes on Earth: what did you bring with you?",
    choices: [
      { label: "Lungs and a scream", quip: "Correct. The doctor held you upside down and you have been dramatic ever since." },
      { label: "A five-year plan", quip: "You were zero minutes old. You had no plan." },
      { label: "Snacks", quip: "Wrong — but honestly, on brand." },
    ],
    note: "Happy first day on Earth. You arrived, you cried, and you got a party thrown for you every single year since. Strong start.",
  },
  {
    id: "fitted-sheet",
    label: "09",
    tease: "Life skills",
    accent: "blue",
    question: "Twenty-three years in — what's your proudest achievement?",
    choices: [
      { label: "Folding a fitted sheet", quip: "Nobody has ever done this. Stop lying." },
      { label: "Pretending to read the group chat", quip: "Correct. Museum-worthy talent." },
      { label: "Parallel parking", quip: "Bold claim for someone who needs two goes." },
    ],
    note: "Happy 23 years of pretending you know how to fold a fitted sheet.",
  },
  {
    id: "group-chat",
    label: "10",
    tease: "Rare event",
    accent: "sky",
    question: "On which day does the group chat actually reply on time?",
    choices: [
      { label: "Your birthday", quip: "Correct. Enjoy it — normal service resumes tomorrow." },
      { label: "Never", quip: "Usually true. Today is the exception." },
      { label: "When there's drama", quip: "Also true. But today it's love. Mostly." },
    ],
    note: "Happy birthday — the only day the group chat replies on time. Enjoy it; normal service resumes tomorrow.",
  },
  {
    id: "senior-discount",
    label: "11",
    tease: "Early bird perks",
    accent: "blue",
    question: "What is the real milestone you unlocked today?",
    choices: [
      { label: "Closer to the senior discount", quip: "Correct. Start practicing your 'is this on sale?' face." },
      { label: "Free coffee refills", quip: "Not quite yet, give it a few more decades." },
      { label: "Early dinner reservations", quip: "Honestly, 4:30 PM is starting to look elite." },
    ],
    note: "Happy \"Closer to the Senior Discount\" Day!",
  },
  {
    id: "earth-subscription",
    label: "12",
    tease: "Terms & conditions",
    accent: "sky",
    question: "Your free trial of being a newborn ended years ago. What happened today?",
    choices: [
      { label: "Annual Earth subscription renewal", quip: "Correct. Auto-pay enabled, no refunds." },
      { label: "Cancelled the plan", quip: "Nice try. Support ticket denied." },
      { label: "Downgraded to basic", quip: "No, you're still stuck on the deluxe tier." },
    ],
    note: "Happy Annual Earth Subscription Renewal! (Auto-pay enabled, no refunds.)",
  },
  {
    id: "extraction-day",
    label: "13",
    tease: "Field report",
    accent: "gold",
    question: "If a MedTech wrote your birth certificate in one phrase, what would it say?",
    choices: [
      { label: "Successful extraction", quip: "Correct. Clean pull, zero warranty." },
      { label: "Routine maintenance", quip: "More like an emergency dispatch." },
      { label: "Pending review", quip: "Still under observation." },
    ],
    note: "Happy Successful Extraction Day.",
  },
  {
    id: "knees-report",
    label: "14",
    tease: "Weather forecast",
    accent: "navy",
    question: "What becomes the main topic of every conversation before rain?",
    choices: [
      { label: "Only talking about your knees", quip: "Correct. Forecast: clicking with a chance of ibuprofen." },
      { label: "Your posture", quip: "Let's not bring posture into this." },
      { label: "Screen time", quip: "Muted." },
    ],
    note: "Happy \"One Year Closer to Only Talking About Your Knees\" Day!",
  },
  {
    id: "pension-watch",
    label: "15",
    tease: "Retirement math",
    accent: "blue",
    question: "How are we tracking the long-term retirement plan?",
    choices: [
      { label: "One step closer to a pension", quip: "Correct — assuming they still exist by then." },
      { label: "Retiring next week", quip: "Only if someone else pays the tab." },
      { label: "Manifesting a lottery win", quip: "Bold strategy." },
    ],
    note: "Congrats on moving one step closer to collecting a pension (if they still exist by then).",
  },
];

export function FunnyNotes() {
  const [opened, setOpened] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const active = useMemo(() => NOTES.find((note) => note.id === activeId) ?? null, [activeId]);
  const total = NOTES.length;
  const allOpened = opened.length === total;

  const openNote = (id: string) => {
    setActiveId(id);
    setPicked(null);
  };

  const closeNote = () => {
    setActiveId(null);
    setPicked(null);
  };

  const choose = (index: number) => {
    if (picked !== null || !active) return;
    setPicked(index);
    if (opened.includes(active.id)) return;
    const next = [...opened, active.id];
    setOpened(next);
    const rect = dialogRef.current?.getBoundingClientRect();
    const origin = rect
      ? {
          x: Math.min(0.9, Math.max(0.1, (rect.left + rect.width / 2) / window.innerWidth)),
          y: Math.min(0.85, Math.max(0.15, (rect.top + rect.height * 0.55) / window.innerHeight)),
        }
      : { x: 0.5, y: 0.5 };
    if (next.length === total) celebrateBurst(origin, 1.05);
    else celebrateTiny(origin);
  };

  const openRandom = () => {
    const remaining = NOTES.filter((note) => !opened.includes(note.id));
    const pool = remaining.length > 0 ? remaining : NOTES;
    openNote(pool[Math.floor(Math.random() * pool.length)].id);
  };

  return (
    <section id="notes" className="relative mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -left-24 -z-10 h-80 w-80 rounded-full bg-royal-500/15 blur-3xl"
      />

      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-skyblue-300/80">04 — Funny notes</p>
          <h2 className="section-title mt-4 max-w-2xl">
            Fifteen notes. One <em>very</em> lucky guy.
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-skyblue-200/60 sm:text-right">
          Every note asks a deeply serious question, then says something ridiculous. Open all
          fifteen — he has to laugh at least once. It&apos;s the law.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="notes-progress">
          <MailOpen size={13} aria-hidden="true" />
          {opened.length} of {total} unsealed
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={openRandom}>
          <Shuffle size={14} aria-hidden="true" />
          Surprise me
        </button>
        {allOpened && (
          <span className="notes-complete">
            <Sparkles size={13} aria-hidden="true" />
            All fifteen opened — he&apos;s officially laughing.
          </span>
        )}
      </div>

      <div className="notes-grid mt-6">
        {NOTES.map((note, index) => {
          const isOpen = opened.includes(note.id);
          return (
            <button
              key={note.id}
              type="button"
              className={cn(
                "note-card",
                `note-card--${note.accent}`,
                isOpen && "is-open",
                index % 2 === 1 && "is-alt",
              )}
              onClick={() => openNote(note.id)}
              aria-label={`Open note ${note.label}: ${note.tease}`}
            >
              <span aria-hidden="true" className="note-card__fold" />
              <span className="note-card__num">{note.label}</span>
              <span className="note-card__tease">{note.tease}</span>
              <span className="note-card__cta">
                {isOpen ? (
                  <>
                    <Check size={12} aria-hidden="true" />
                    Opened again
                  </>
                ) : (
                  <>
                    Open note
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-6 text-xs leading-relaxed text-skyblue-200/40">
        Friendly warning: the notes get progressively less dignified. Numbers 08 and 11–15 are
        basically roasts.
      </p>

      {active && (
        <Modal
          kicker={`Funny notes · ${active.label} of ${total}`}
          title="A note, just for you"
          onClose={closeNote}
          className="max-w-[600px]"
        >
          <div ref={dialogRef}>
            <p className="notes-q">{active.question}</p>

            <div className="mt-4 flex flex-col gap-2.5">
              {active.choices.map((choice, index) => (
                <button
                  key={choice.label}
                  type="button"
                  className={cn(
                    "quiz-option",
                    picked === index && "is-correct",
                    picked !== null && picked !== index && "is-muted",
                  )}
                  onClick={() => choose(index)}
                  disabled={picked !== null}
                  aria-pressed={picked === index}
                >
                  <span aria-hidden="true" className="quiz-option__badge">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="flex-1 text-left">{choice.label}</span>
                  {picked === index && <Check size={17} aria-hidden="true" className="shrink-0" />}
                </button>
              ))}
            </div>

            {picked !== null ? (
              <>
                <div role="status" className="note-reveal mt-4">
                  <p className="note-reveal__quip">{active.choices[picked].quip}</p>
                  <p className="note-reveal__note">&ldquo;{active.note}&rdquo;</p>
                </div>
                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm justify-center"
                    onClick={openRandom}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    Another note
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm justify-center"
                    onClick={closeNote}
                  >
                    Back to the party
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-5 text-center text-sm leading-relaxed text-skyblue-200/45">
                Pick an answer. Any answer. The note is the same and so is the damage.
              </p>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
