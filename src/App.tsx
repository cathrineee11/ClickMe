import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  Flame,
  Flower2,
  Gift,
  Heart,
  Mail,
  PartyPopper,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BirthdayCake } from "@/components/BirthdayCake";
import { Bouquet } from "@/components/Bouquet";
import { CalendarCard } from "@/components/CalendarCard";
import { EqualizerBars, StarField } from "@/components/Decor";
import { FunnyNotes } from "@/components/FunnyNotes";
import { Envelope } from "@/components/Envelope";
import { GiftBox } from "@/components/GiftBox";
import { LockScreen } from "@/components/LockScreen";
import { PartyArcade } from "@/components/PartyArcade";
import { celebrateBurst, celebratePaper, celebrateUnlock } from "@/lib/celebrate";
import { birthdayMusic } from "@/lib/music";
import { cn } from "@/utils/cn";

type Stage = "locked" | "unlocking" | "entered";

function originOf(element: HTMLElement | null, yBias = 0.5) {
  if (!element) return { x: 0.5, y: 0.5 };
  const rect = element.getBoundingClientRect();
  const clamp = (value: number) => Math.min(0.92, Math.max(0.08, value));
  return {
    x: clamp((rect.left + rect.width / 2) / window.innerWidth),
    y: clamp((rect.top + rect.height * yBias) / window.innerHeight),
  };
}

export default function App() {
  const [stage, setStage] = useState<Stage>("locked");
  const [musicOn, setMusicOn] = useState(false);
  const [lit, setLit] = useState(true);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);

  const cakeAreaRef = useRef<HTMLDivElement>(null);
  const envAreaRef = useRef<HTMLDivElement>(null);
  const giftAreaRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const musicSupported = birthdayMusic.isSupported;

  /** setTimeout that cleans itself up if the page goes away. */
  const later = (callback: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((timer) => timer !== id);
      callback();
    }, ms);
    timers.current.push(id);
  };

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  // Don't play to an empty room: pause the tune while the tab is hidden.
  useEffect(() => {
    if (!musicOn) return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") birthdayMusic.suspend();
      else birthdayMusic.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [musicOn]);

  // Keep the page still while the lock screen is up.
  useEffect(() => {
    if (stage === "entered") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [stage]);

  const handleUnlock = () => {
    if (stage !== "locked") return;
    setStage("unlocking");
    // Start audio from this exact click/keypress so browsers allow it.
    void birthdayMusic.play().then((ok) => {
      if (ok) setMusicOn(true);
    });
    later(() => celebrateUnlock(), 140);
    later(() => setStage("entered"), 1080);
  };

  const toggleMusic = async () => {
    if (!musicSupported) return;
    if (musicOn) {
      await birthdayMusic.pause();
      setMusicOn(false);
      return;
    }
    const ok = await birthdayMusic.play();
    setMusicOn(ok);
  };

  const handleBlow = () => {
    if (!lit) {
      setLit(true);
      void birthdayMusic.sfx("pop");
      return;
    }
    setLit(false);
    void birthdayMusic.sfx("wish");
    const smallScreen = window.matchMedia("(max-width: 1023px)").matches;
    if (smallScreen) {
      cakeAreaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    later(
      () => celebrateBurst(originOf(cakeAreaRef.current, 0.32), 1.05),
      smallScreen ? 480 : 70,
    );
  };

  const handleOpenEnvelope = () => {
    if (envelopeOpen) return;
    setEnvelopeOpen(true);
    later(() => celebratePaper(originOf(envAreaRef.current, 0.4)), 680);
  };

  const handleOpenGift = () => {
    if (giftOpen) return;
    setGiftOpen(true);
    void birthdayMusic.sfx("tada");
    later(() => celebrateBurst(originOf(giftAreaRef.current, 0.5), 1.1), 460);
  };

  const handleRewrap = () => {
    setGiftOpen(false);
  };

  const showPage = stage !== "locked";
  const showLock = stage !== "entered";
  const revealVar = (delay: string) => ({ "--d": delay }) as CSSProperties;

  return (
    <>
      {showLock && <LockScreen exiting={stage === "unlocking"} onUnlock={handleUnlock} />}

      {showPage && (
        <div id="top" className="relative min-h-screen overflow-x-clip">
          {/* Fixed atmosphere behind the page */}
          <div aria-hidden="true" className="page-bg fixed inset-0 z-0 overflow-hidden">
            <div className="page-bg__glow page-bg__glow--one" />
            <div className="page-bg__glow page-bg__glow--two" />
            <StarField count={70} seed={31} className="opacity-60" />
            <div className="page-bg__grain" />
          </div>

          <div className="page-enter relative z-10">
            {/* ------------------------------------------------------------ */}
            {/*                            HEADER                           */}
            {/* ------------------------------------------------------------ */}
            <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#050d1a]/70 backdrop-blur-xl">
              <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-6 lg:px-8">
                <a
                  href="#top"
                  className="group flex items-center gap-3 rounded-full"
                  aria-label="Level 23 — back to the top"
                >
                  <span className="logo-badge">23</span>
                  <span className="hidden flex-col leading-tight sm:flex">
                    <span className="font-display text-[17px] font-medium tracking-[-0.01em] text-cream">
                      The birthday edition
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium tracking-[0.2em] text-skyblue-200/45 uppercase">
                      Level 23 · unlocked
                    </span>
                  </span>
                </a>

                <nav className="top-nav" aria-label="Party sections">
                  <a href="#letter">The letter</a>
                  <a href="#calendar">The 1st</a>
                  <a href="#arcade">Games</a>
                  <a href="#notes">Notes</a>
                  <a href="#flowers">Flowers</a>
                  <a href="#gift">Gift</a>
                </nav>

                <div className="flex items-center gap-3">
                  <span className="hidden text-[10.5px] font-medium tracking-[0.22em] text-skyblue-200/40 uppercase xl:block">
                    For the birthday boy
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void toggleMusic();
                    }}
                    disabled={!musicSupported}
                    aria-pressed={musicOn}
                    aria-label={
                      musicSupported
                        ? musicOn
                          ? "Turn birthday music off"
                          : "Turn birthday music on"
                        : "Background music is not supported in this browser"
                    }
                    title={musicSupported ? undefined : "Background music isn't supported here"}
                    className={cn("music-toggle", musicOn && "is-on")}
                  >
                    {musicOn ? (
                      <Volume2 size={15} aria-hidden="true" />
                    ) : (
                      <VolumeX size={15} aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {musicSupported ? (musicOn ? "Music on" : "Music off") : "No audio"}
                    </span>
                    {musicOn && <EqualizerBars />}
                  </button>
                </div>
              </div>
            </header>

            <main>
              {/* ---------------------------------------------------------- */}
              {/*                            HERO                          */}
              {/* ---------------------------------------------------------- */}
              <section className="relative mx-auto max-w-6xl px-6 pt-6 pb-14 sm:pt-10 lg:px-8 lg:pt-12 lg:pb-20">
                <div aria-hidden="true" className="hero-watermark">
                  23
                </div>

                <div className="hero-grid relative">
                  <div className="hero-head relative z-10 text-center lg:text-left">
                    <p
                      className="hero-reveal inline-flex items-center gap-2 rounded-full border border-skyblue-300/20 bg-skyblue-300/[0.06] px-4 py-1.5 text-[10.5px] font-semibold tracking-[0.22em] text-skyblue-200/80 uppercase"
                      style={revealVar("0.1s")}
                    >
                      <Sparkles size={12} aria-hidden="true" />
                      A little something for your 23rd
                    </p>

                    <h1 className="hero-title hero-reveal mt-4 sm:mt-5" style={revealVar("0.2s")}>
                      <span className="block">Happy</span>
                      <span className="block">Birthday</span>
                      <em className="hero-title__accent block">Anuragi</em>
                    </h1>
                  </div>

                  <div ref={cakeAreaRef} className="hero-cake relative">
                    <BirthdayCake lit={lit} />
                    <div className="-mt-1 flex justify-center">
                      <span aria-live="polite" className="status-pill">
                        <Sparkles size={13} aria-hidden="true" className="text-champagne" />
                        {lit ? "23 candles · one wish" : "Wish received — make it a big one"}
                      </span>
                    </div>
                  </div>

                  <div className="hero-copy relative z-10 text-center lg:text-left">
                    <p
                      className="hero-reveal mx-auto mt-3 max-w-[30rem] text-[15.5px] leading-[1.75] text-skyblue-200/70 sm:mt-4 lg:mx-0 lg:mt-6"
                      style={revealVar("0.34s")}
                    >
                      Since January 1, 2004: twenty-three years of good jokes, questionable
                      decisions and showing up when it actually counts. Today&apos;s agenda: cake,
                      a letter, a bouquet and absolutely zero adulting.
                    </p>

                    <div
                      className="hero-reveal mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start"
                      style={revealVar("0.44s")}
                    >
                      <button type="button" onClick={handleBlow} className="btn btn-primary justify-center">
                        <Flame size={17} aria-hidden="true" />
                        {lit ? "Blow out the candles" : "Light them again"}
                      </button>
                      <a href="#letter" className="btn btn-secondary justify-center">
                        Read your letter
                        <ArrowDown size={16} aria-hidden="true" />
                      </a>
                    </div>

                    <p
                      className="hero-reveal mt-6 flex items-center justify-center gap-2 text-[12.5px] leading-relaxed text-skyblue-200/45 lg:justify-start"
                      style={revealVar("0.52s")}
                    >
                      <Gift size={14} aria-hidden="true" className="shrink-0" />
                      P.S. There&apos;s a present at the end. Try to act surprised.
                    </p>
                  </div>
                </div>
              </section>

              {/* ---------------------------------------------------------- */}
              {/*                         ENVELOPE                          */}
              {/* ---------------------------------------------------------- */}
              <section id="letter" className="relative mx-auto max-w-6xl px-6 pt-2 pb-10 lg:px-8 lg:pt-4 lg:pb-14">
                <div className="panel-shell relative overflow-hidden rounded-[34px] border border-white/10 px-6 py-10 sm:px-10 lg:px-14 lg:py-16">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-royal-500/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-skyblue-400/10 blur-3xl"
                  />

                  <div className="relative grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-12">
                    <div className="mx-auto max-w-md text-center lg:mx-0 lg:text-left">
                      <p className="eyebrow text-skyblue-300/80">01 — A little note</p>
                      <h2 className="section-title mt-4">
                        This one&apos;s <em>for you.</em>
                      </h2>
                      <p className="mt-5 text-[15px] leading-[1.75] text-skyblue-200/65">
                        No long speech. Just a letter with a few things worth saying out loud — and
                        a wax seal that has seen better days. Go ahead, break it.
                      </p>

                      <div className="mt-7 hidden items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4 text-left lg:flex">
                        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-skyblue-400/10 text-skyblue-200">
                          <Mail size={16} aria-hidden="true" />
                        </span>
                        <p className="text-[13px] leading-relaxed text-skyblue-200/55">
                          <span className="font-semibold text-cream/85">Sealed with wax.</span> Well,
                          a wax-stamp lookalike with a &ldquo;23&rdquo; on it. It&apos;s official
                          enough for us.
                        </p>
                      </div>

                      <div className="mt-8 hidden space-y-3.5 text-left text-[13px] leading-relaxed text-skyblue-200/60 lg:block">
                        <p className="flex items-start gap-2.5">
                          <Sparkles size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-champagne" />
                          Something worth saying out loud.
                        </p>
                        <p className="flex items-start gap-2.5">
                          <Heart size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-skyblue-300" />
                          A reminder that you matter. (Cringe, but true.)
                        </p>
                        <p className="flex items-start gap-2.5">
                          <Gift size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-skyblue-300" />
                          Zero advice about your twenties. Promise.
                        </p>
                      </div>
                    </div>

                    <div ref={envAreaRef} className="min-w-0">
                      <Envelope
                        open={envelopeOpen}
                        onOpen={handleOpenEnvelope}
                        onClose={() => setEnvelopeOpen(false)}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* ---------------------------------------------------------- */}
              {/*                         CALENDAR                          */}
              {/* ---------------------------------------------------------- */}
              <CalendarCard />

              {/* ---------------------------------------------------------- */}
              {/*                          ARCADE                           */}
              {/* ---------------------------------------------------------- */}
              <PartyArcade />

              {/* ---------------------------------------------------------- */}
              {/*                       FUNNY NOTES                         */}
              {/* ---------------------------------------------------------- */}
              <FunnyNotes />

              {/* ---------------------------------------------------------- */}
              {/*                         BOUQUET                           */}
              {/* ---------------------------------------------------------- */}
              <section id="flowers" className="relative mx-auto max-w-6xl px-6 pt-4 pb-14 lg:px-8 lg:pt-6 lg:pb-24">
                <div className="grid gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:items-center lg:gap-12">
                  <div className="text-center lg:text-left">
                    <p className="eyebrow text-skyblue-300/80">05 — Something blue</p>
                    <h2 className="section-title mt-4">
                      Something blue, <em>something bloom.</em>
                    </h2>
                    <p className="mx-auto mt-5 max-w-md text-[15px] leading-[1.75] text-skyblue-200/65 lg:mx-0">
                      Lilies, roses, thistles and a frankly excessive amount of ribbon — picked to
                      match the cake. It won&apos;t wilt, it won&apos;t need water, and it is
                      entirely yours.
                    </p>
                    <p className="mx-auto mt-4 max-w-md text-[15px] leading-[1.75] text-skyblue-200/65 lg:mx-0">
                      Go on — get a closer look. Zoom right in, drag around, count the petals.
                      We won&apos;t tell anyone you spent your own party inspecting a bouquet.
                    </p>
                    <p className="mx-auto mt-6 flex max-w-md items-start justify-center gap-2.5 text-left text-[12.5px] leading-relaxed text-skyblue-200/45 lg:mx-0 lg:justify-start">
                      <Flower2 size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-skyblue-300" />
                      <span>
                        Tap or pinch to zoom. Drag to look around. It&apos;s
                        the only thing on this page that gets bigger the more you stare at it.
                      </span>
                    </p>
                  </div>

                  <Bouquet />
                </div>
              </section>

              {/* ---------------------------------------------------------- */}
              {/*                           GIFT                            */}
              {/* ---------------------------------------------------------- */}
              <section id="gift" className="relative mx-auto max-w-6xl px-6 pt-2 pb-20 lg:px-8 lg:pb-28">
                <div className="panel-shell relative overflow-hidden rounded-[34px] border border-white/10 px-4 py-12 text-center sm:px-10 lg:px-14 lg:py-16">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-royal-500/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-skyblue-400/10 blur-3xl"
                  />

                  <div className="relative">
                    <p className="eyebrow inline-flex items-center gap-2 text-skyblue-300/80">
                      <PartyPopper size={12} aria-hidden="true" />
                      06 — One last thing
                    </p>
                    <h2 className="section-title mt-4">
                      Your gift is in <em>the box.</em>
                    </h2>
                    <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-skyblue-200/60">
                      Go on. It won&apos;t open itself. (We tried.) Spin it first if you like — the
                      lid doesn&apos;t see it coming.
                    </p>

                    <div ref={giftAreaRef} className="relative mt-3 sm:mt-5">
                      <GiftBox
                        opened={giftOpen}
                        onOpen={handleOpenGift}
                        onRewrap={handleRewrap}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* -------------------------------------------------------------- */}
            {/*                            FOOTER                              */}
            {/* -------------------------------------------------------------- */}
            <footer className="relative mx-auto max-w-6xl px-6 pb-10 lg:px-8">
              <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-7 text-center text-xs leading-relaxed text-skyblue-200/40 sm:flex-row sm:text-left">
                <p className="flex items-center gap-2.5">
                  <span className="logo-badge logo-badge--sm">23</span>
                  Happy birthday, birthday boy. Make it a good one.
                </p>
                <p>Built with cake, confetti, three dimensions &amp; a little too much blue.</p>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
