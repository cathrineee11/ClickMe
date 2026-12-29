import { useId } from "react";
import { Mail, MailOpen } from "lucide-react";
import { cn } from "@/utils/cn";

type EnvelopeProps = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
};

/**
 * A printed blue botanical illustration, used as stationery artwork on the
 * letter. Drawn as SVG so it stays crisp at any size and weighs nothing.
 */
function FloralArt({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const petal = `petal-${uid}`;
  const leaf = `leaf-${uid}`;

  const bloom = (x: number, y: number, scale: number, rotation: number, petals = 6) => (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
      {Array.from({ length: petals }).map((_, index) => (
        <g key={index} transform={`rotate(${(360 / petals) * index})`}>
          <path
            d="M0 4 C -20 -16, -25 -52, -4 -80 C 3 -89, 11 -89, 17 -80 C 38 -52, 32 -16, 0 4 Z"
            fill={`url(#${petal})`}
            stroke="rgba(24,52,108,0.34)"
            strokeWidth="1.3"
          />
          <path
            d="M3 -12 C 5 -32, 5 -52, 6 -70"
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M-4 -22 C -10 -38, -12 -50, -8 -58 M10 -26 C 16 -40, 17 -50, 14 -62"
            fill="none"
            stroke="rgba(28,66,140,0.26)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle r="11" fill={`url(#${leaf})`} />
      {Array.from({ length: 6 }).map((_, index) => {
        const angle = (index / 6) * Math.PI * 2;
        return (
          <circle
            key={index}
            cx={Math.cos(angle) * 7.5}
            cy={Math.sin(angle) * 7.5}
            r="2.4"
            fill="#f2d79f"
          />
        );
      })}
    </g>
  );

  return (
    <svg className={className} viewBox="0 0 220 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={petal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2edff" />
          <stop offset="42%" stopColor="#93b5f4" />
          <stop offset="100%" stopColor="#3a66c2" />
        </linearGradient>
        <linearGradient id={leaf} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7fa4e8" />
          <stop offset="100%" stopColor="#234a92" />
        </linearGradient>
      </defs>

      {/* stems and leaves */}
      <g fill={`url(#${leaf})`} opacity="0.92">
        <path d="M112 200 C 104 168, 92 150, 78 128 C 98 140, 112 154, 124 182 Z" />
        <path d="M134 200 C 140 172, 156 156, 174 142 C 170 162, 158 180, 142 198 Z" />
        <path d="M92 172 C 68 164, 48 158, 28 162 C 50 142, 78 146, 96 166 Z" />
        <path d="M150 180 C 166 164, 186 152, 208 150 C 196 170, 174 184, 152 188 Z" />
        <path d="M100 128 C 88 112, 72 102, 52 104 C 68 88, 92 98, 104 122 Z" />
        <path d="M164 108 C 176 92, 192 84, 210 84 C 198 100, 180 112, 164 114 Z" />
      </g>

      {/* sprig of berries */}
      <g fill="#2f5db4" opacity="0.85">
        <circle cx="44" cy="82" r="4.5" />
        <circle cx="56" cy="70" r="3.6" />
        <circle cx="66" cy="84" r="3.2" />
        <circle cx="36" cy="68" r="3" />
      </g>
      <g fill="none" stroke="#2f5db4" strokeWidth="1.8" strokeLinecap="round" opacity="0.6">
        <path d="M44 130 C 42 110, 44 96, 50 84" />
        <path d="M52 104 C 50 92, 50 84, 54 74" />
      </g>

      {bloom(112, 118, 0.92, 14)}
      {bloom(62, 138, 0.6, -24, 6)}
      {bloom(170, 92, 0.52, 38, 5)}
    </svg>
  );
}

/**
 * The birthday letter. A realistic paper envelope with a wax "23" seal opens
 * its flap (in 3D) and the letter rises out of it like real stationery.
 */
export function Envelope({ open, onOpen, onClose }: EnvelopeProps) {
  return (
    <div className={cn("lv", open && "is-open")}>
      {/* -------- the letter, tucked behind the envelope -------- */}
      <div className="lv__slot" aria-hidden={!open}>
        <div className="lv__clip">
          <div className="lv__pad">
            <article className="sheet">
              <header className="sheet__head">
                <FloralArt className="sheet__sprig" />
                <div className="sheet__stamp" aria-hidden="true">
                  <span className="sheet__stamp-in">
                    <FloralArt className="sheet__stamp-art" />
                    <strong>23</strong>
                    <span>MAKE A WISH</span>
                  </span>
                </div>

                <div className="sheet__titlewrap">
                  <h3 className="sheet__logo">Love-Letter&apos;s</h3>
                  <span className="sheet__sparkles" aria-hidden="true">
                    <i>✦</i>
                    <i>✧</i>
                  </span>
                  <span className="sheet__for">for you</span>
                </div>
              </header>

              <p className="sheet__to">To Anuragi…</p>

              <div className="sheet__body">
                <p className="sheet__hello">Hey yo!</p>

                <p>
                  I know it&apos;s been months since I last checked up on you to see how you are
                  doing. Sometimes, it&apos;s bad to realize that I&apos;ve been checking up on
                  others while I haven&apos;t been checking up on you. I don&apos;t want to be a
                  person who only wants to be there during good times, but rather, someone
                  who&apos;s also there during times when we can have a conversation and talk about
                  how life has been going.
                </p>
                <p>
                  You&apos;re such a good person, I know that. When you know about something, like
                  when I&apos;m having a problem, you sound a bit worried about me or idk. 😐 And
                  yeah, I see that in you. Maybe it&apos;s just unfair sometimes, I guess, when I
                  don&apos;t do the same for you? Or maybe I just forget? 😅 Well, I don&apos;t
                  remember doing it anyway, so let me just apologize for that when it comes to you.
                  I&apos;m not always there to check up on you or show enough interest to know about
                  your situation at the moment (sometimes).
                </p>
                <p>
                  So yeah, let me ask you. How&apos;s your life been going? I really, really hope
                  that everything&apos;s okay. I hope that life isn&apos;t too hard for you to the
                  point where you feel lonely and like no one&apos;s there for you when you need
                  someone. And I hope, too, that if things ever feel too hard for you, there&apos;s
                  someone you can lean on and talk to when everything feels heavy. A person you can
                  trust with all your heart, someone you have no doubts about trusting.
                </p>
                <p>
                  I hope, too, that your family is kind towards you. I hope that everything you
                  want, not just what you need, will be given to you, as a way of appreciating you
                  for simply existing in their lives.
                </p>
                <p>
                  And also, I&apos;ve been thinking that another reason I should apologize is that I
                  didn&apos;t do this for you last year, which was 2026 (I can&apos;t remember,
                  though, if I actually did). If you&apos;re going to say to me, &ldquo;No,
                  it&apos;s okay,&rdquo; then no. It&apos;s honestly not okay because I gave Rahi
                  something like this, which makes it unfair to you. I don&apos;t know why I
                  didn&apos;t do the same for you, and that&apos;s why I&apos;m asking for your
                  forgiveness.
                </p>
                <p>
                  You know what? You are such a good man, and I know that. I know that from what
                  I&apos;ve felt towards you, especially in the way you handle and communicate with
                  me and with other people. And I hope you&apos;ll continue to become the person you
                  want yourself to be. I can also see that you&apos;re just a calm person, and I
                  want to thank you for being like that. 😌
                </p>
                <p>
                  If ever you feel unappreciated, please just come back here, read every word
                  I&apos;ve said to you, and remember that it&apos;s all coming from the heart. I
                  want you to understand that whatever negative things you might think about
                  yourself aren&apos;t true at all.
                </p>
                <p>
                  I even made this especially for you to make you feel special on your birthday and
                  on New Year&apos;s Day. And I hope you never forget my words. I really made sure
                  that everything I put into this would make you feel appreciated, loved, make you
                  laugh, and make you happy to receive such a simple gift from me.
                </p>
                <p>
                  I also made sure that you&apos;d love the color theme I used and that every click
                  would make you feel amazed each time. Just to make you laugh.
                </p>
                <p>
                  If you&apos;re asking why you should feel special, well, I still remember little
                  things about you. I remember that you cook at home since you&apos;re the eldest
                  sibling among the two of you (which I find kyut about you 😁).
                </p>
                <p>
                  You&apos;re a polyglot person! 😱 I&apos;m still literally amazed by what you can
                  do. 🥹 I still remember how amazed I was when I first learned something about you.
                </p>
                <p>
                  You&apos;re a smart person! 😀🥰😱 Still the same, I&apos;m amazed whenever I
                  remember how I first found out about it, like when you told me that you always
                  ranked number one in class. Danggggggggggggggggggggggg!
                </p>
                <p>
                  I&apos;m so proud to have a friend such as you. To the point that I&apos;m also
                  happy and proud to tell my friends that I have a friend like you who can do all
                  those things. 🤠 I don&apos;t know if I&apos;m just too talkative or what, but
                  I&apos;m just happy. But don&apos;t worry, yo, I keep your name hidden for
                  privacy.
                </p>
                <p>
                  Well, and that&apos;s why I believe in you. You can do that. Don&apos;t worry too
                  much about yourself. You can handle it. I don&apos;t know if you see what I see in
                  you, but I hope you do.
                </p>
                <p>
                  For everything I&apos;ve said, I just want to greet you a Happy, Happy Birthday,
                  Anuragi, on New Year&apos;s Day.
                </p>
              </div>

              <div className="sheet__sign">
                <p className="sheet__lead">HAPPY BIRTHDAY!</p>
                <p className="sheet__name">
                  And at the same time, Happy New Year&apos;s Day to you! I hope you enjoy your
                  special day. ☺️😌
                </p>
              </div>

              <FloralArt className="sheet__art sheet__art--bl" />
              <FloralArt className="sheet__art sheet__art--br" />
            </article>
          </div>
        </div>
      </div>

      {/* -------- the envelope (folds away once opened) -------- */}
      <div className="lv__envwrap" aria-hidden={open}>
        <div aria-hidden="true" className="env__cast" />

        <button
          type="button"
          className={cn("env", open && "is-open")}
          onClick={open ? onClose : onOpen}
          aria-expanded={open}
          aria-label={
            open ? "Fold the letter back into the envelope" : "Open the envelope to read your letter"
          }
        >
          <span aria-hidden="true" className="env__body">
            <svg className="env__seams" viewBox="0 0 552 320" preserveAspectRatio="none">
              <path d="M0 320 L276 172 L552 320" fill="none" stroke="rgba(88,60,28,0.4)" strokeWidth="2" />
              <path
                d="M0 317.4 L276 169.4 L552 317.4"
                fill="none"
                stroke="rgba(255,255,255,0.5)"
                strokeWidth="1.4"
              />
              <path d="M0 6 L552 6" fill="none" stroke="rgba(88,60,28,0.25)" strokeWidth="2" />
            </svg>
          </span>

          <span aria-hidden="true" className="env__flapshadow" />
          <span aria-hidden="true" className="env__flap" />
          <span aria-hidden="true" className="env__lip" />

          <span aria-hidden="true" className="env__address">
            to the birthday boy
          </span>

          <span aria-hidden="true" className="env__stamp">
            <span className="env__stamp-in">
              <strong>23</strong>
              <span>
                HAPPY
                <br />
                DAY
              </span>
            </span>
          </span>

          <span aria-hidden="true" className="env__seal">
            23
          </span>
          <span aria-hidden="true" className="env__shine" />
        </button>
      </div>

      <div className="lv__hint">
        {open ? (
          <button type="button" onClick={onClose} className="lv__hintbtn">
            <MailOpen size={14} aria-hidden="true" />
            Fold it back up
          </button>
        ) : (
          <p>
            <Mail size={13} aria-hidden="true" />
            Tap the envelope to break the seal
          </p>
        )}
      </div>
    </div>
  );
}
