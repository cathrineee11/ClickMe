import { CalendarDays, Sparkles } from "lucide-react";
import { cn } from "@/utils/cn";

/** The birthday boy arrived on January 1, 2004; celebrating 23 in 2027. */
const BIRTH_MONTH = 0; // January
const BIRTH_DAY = 1;
const BIRTH_YEAR = 2004;
const CELEBRATION_YEAR = 2027;

const WEEKDAYS = [
  { short: "S", long: "Sunday" },
  { short: "M", long: "Monday" },
  { short: "T", long: "Tuesday" },
  { short: "W", long: "Wednesday" },
  { short: "T", long: "Thursday" },
  { short: "F", long: "Friday" },
  { short: "S", long: "Saturday" },
];

/**
 * The birthday-month calendar: January 2027 (vintage 2004), with the
 * 1st circled in gold.
 */
export function CalendarCard() {
  const monthName = new Date(CELEBRATION_YEAR, BIRTH_MONTH, 1).toLocaleString("en-US", { month: "long" });
  const daysInMonth = new Date(CELEBRATION_YEAR, BIRTH_MONTH + 1, 0).getDate();
  const firstWeekday = new Date(CELEBRATION_YEAR, BIRTH_MONTH, 1).getDay();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <section id="calendar" className="relative mx-auto max-w-6xl px-6 py-14 lg:px-8 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -right-24 -z-10 h-80 w-80 rounded-full bg-royal-500/15 blur-3xl"
      />

      <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-12">
        <div className="text-center lg:text-left">
          <p className="eyebrow text-skyblue-300/80">02 — Save the date</p>
          <h2 className="section-title mt-4">
            The 1st is <em>circled.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[15px] leading-[1.75] text-skyblue-200/65 lg:mx-0">
            January 1, 2004 to January 1, 2027. The day the world got considerably funnier — and
            every New Year&apos;s firework since has technically been for you. The 1st is circled in
            gold. The rest of the month is just going to have to deal with it.
          </p>

          <div className="day-facts">
            <div className="day-fact">
              <strong>01</strong>
              <span>The big day</span>
            </div>
            <div className="day-fact">
              <strong>2004–2027</strong>
              <span>Vintage to now</span>
            </div>
            <div className="day-fact">
              <strong>23</strong>
              <span>Years of you</span>
            </div>
          </div>

          <p className="mx-auto mt-5 flex max-w-md items-start justify-center gap-2.5 text-left text-[12.5px] leading-relaxed text-skyblue-200/45 lg:mx-0 lg:justify-start">
            <CalendarDays size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-skyblue-300" />
            <span>
              Born January 1, 2004 — celebrating 23 in 2027. A New Year&apos;s baby who has been
              stealing the spotlight ever since. You arrived on a public holiday and honestly, it
              shows.
            </span>
          </p>
        </div>

        <div className="cal-wrap">
          <div className="cal">
            <header className="cal__head">
              <div>
                <p className="cal__kicker">The birthday month</p>
                <p className="cal__month">
                  {monthName}
                  <span className="cal__year">{CELEBRATION_YEAR}</span>
                </p>
              </div>
              <span className="cal__badge" aria-hidden="true">
                01
              </span>
            </header>

            <div className="cal__grid cal__grid--dow" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day.long} className="cal__dow" title={day.long}>
                  {day.short}
                </span>
              ))}
            </div>

            <ol
              className="cal__grid"
              aria-label={`${monthName} ${CELEBRATION_YEAR} calendar. The 1st is the birthday.`}
            >
              {cells.map((day, index) => {
                if (day === null) {
                  return (
                    <li key={`blank-${index}`} className="cal__day cal__day--blank" aria-hidden="true" />
                  );
                }
                const weekday = (firstWeekday + day - 1) % 7;
                const isBig = day === BIRTH_DAY;
                return (
                  <li
                    key={day}
                    className={cn(
                      "cal__day",
                      isBig && "is-big",
                      (weekday === 0 || weekday === 6) && "is-weekend",
                    )}
                    aria-label={isBig ? "January 1, 2027 — the big day (born 2004)" : undefined}
                  >
                    {day}
                    {isBig && (
                      <i className="cal__star" aria-hidden="true">
                        ✦
                      </i>
                    )}
                  </li>
                );
              })}
            </ol>

            <footer className="cal__foot">
              <Sparkles size={14} aria-hidden="true" />
              <p>
                Circled in gold: the 1st. No meetings, no errands, no excuses — just cake. And yes,
                we know you had no say in the date. You still get presents.
              </p>
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
