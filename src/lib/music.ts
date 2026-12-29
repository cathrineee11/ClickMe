/**
 * A tiny, dependency-free music box that plays an instrumental arrangement of
 * "Happy Birthday to You" with the Web Audio API. No lyrics, no audio files.
 *
 * The melody is in the public domain. The arrangement here is original and
 * intentionally soft: a music-box lead over a warm pad and a harp-like
 * arpeggio, with a touch of synthesized reverb.
 */

const BPM = 100;
const BEAT = 60 / BPM;

/** Midi numbers for the tune (key of C major). */
const G4 = 67;
const A4 = 69;
const B4 = 71;
const C3 = 48;
const D3 = 50;
const F3 = 53;
const G3 = 55;
const C4 = 60;
const D4 = 62;
const E4 = 64;
const F4 = 65;
const C5 = 72;
const D5 = 74;
const E5 = 76;
const F5 = 77;
const G5 = 79;

type MelodyNote = { beat: number; dur: number; midi: number };

/** "Happy birthday to you..." — pickup eighth notes and dotted values included. */
const MELODY: MelodyNote[] = [
  // phrase 1
  { beat: 0, dur: 0.75, midi: G4 },
  { beat: 0.75, dur: 0.25, midi: G4 },
  { beat: 1, dur: 1, midi: A4 },
  { beat: 2, dur: 1, midi: G4 },
  { beat: 3, dur: 1, midi: C5 },
  { beat: 4, dur: 2, midi: B4 },
  // phrase 2
  { beat: 6, dur: 0.75, midi: G4 },
  { beat: 6.75, dur: 0.25, midi: G4 },
  { beat: 7, dur: 1, midi: A4 },
  { beat: 8, dur: 1, midi: G4 },
  { beat: 9, dur: 1, midi: D5 },
  { beat: 10, dur: 2, midi: C5 },
  // phrase 3 ("Happy birthday dear birthday boy")
  { beat: 12, dur: 0.75, midi: G4 },
  { beat: 12.75, dur: 0.25, midi: G4 },
  { beat: 13, dur: 1, midi: G5 },
  { beat: 14, dur: 1, midi: E5 },
  { beat: 15, dur: 1, midi: C5 },
  { beat: 16, dur: 1, midi: B4 },
  { beat: 17, dur: 1, midi: A4 },
  // phrase 4
  { beat: 18, dur: 0.75, midi: F5 },
  { beat: 18.75, dur: 0.25, midi: F5 },
  { beat: 19, dur: 1, midi: E5 },
  { beat: 20, dur: 1, midi: C5 },
  { beat: 21, dur: 1, midi: D5 },
  { beat: 22, dur: 2, midi: C5 },
];

const CHORDS: { beat: number; notes: number[] }[] = [
  { beat: 0, notes: [C3, G3] },
  { beat: 3, notes: [G3, D3 + 12] },
  { beat: 6, notes: [C3, G3] },
  { beat: 9, notes: [G3, D3 + 12] },
  { beat: 12, notes: [C3, G3] },
  { beat: 15, notes: [F3, C4] },
  { beat: 18, notes: [F3, C4] },
  { beat: 21, notes: [G3, D4] },
  { beat: 24, notes: [C3, G3] },
];

const ARPS: Record<string, number[]> = {
  C: [C4, E4, G4, C5, G4, E4],
  G: [G3, D4, G4, B4, G4, D4],
  F: [F3, C4, F4, A4, F4, C4],
};

function chordAt(beat: number): { root: number; kind: keyof typeof ARPS } {
  if (beat < 3) return { root: 0, kind: "C" };
  if (beat < 6) return { root: 3, kind: "G" };
  if (beat < 9) return { root: 6, kind: "C" };
  if (beat < 12) return { root: 9, kind: "G" };
  if (beat < 15) return { root: 12, kind: "C" };
  if (beat < 18) return { root: 15, kind: "F" };
  if (beat < 21) return { root: 18, kind: "F" };
  if (beat < 24) return { root: 21, kind: "G" };
  return { root: 24, kind: "C" };
}

const LOOP_BEATS = 28;
const LOOP_SECONDS = LOOP_BEATS * BEAT;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

type Sfx = "wish" | "pop" | "tada";

class BirthdayMusicEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private scheduler: number | null = null;
  private nextLoopAt = 0;
  private supported =
    typeof window !== "undefined" &&
    Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);

  isPlaying = false;

  get isSupported() {
    return this.supported;
  }

  /** Must be called from a user gesture (click / key press) at least once. */
  async play(): Promise<boolean> {
    if (!this.supported) return false;
    try {
      if (!this.ctx) this.build();
      const ctx = this.ctx!;
      if (ctx.state === "suspended") await ctx.resume();
      if (this.scheduler === null) {
        const start = ctx.currentTime + 0.18;
        this.nextLoopAt = start;
        this.scheduler = window.setInterval(() => this.fillSchedule(), 180);
        this.fillSchedule();
      }
      this.isPlaying = true;
      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  async pause(): Promise<void> {
    this.isPlaying = false;
    if (!this.ctx) return;
    try {
      await this.ctx.suspend();
    } catch {
      /* ignore */
    }
  }

  /** Used when the tab goes to the background: freezes audio, keeps the
   *  "music is on" state so it can pick up again on return. */
  suspend(): void {
    if (!this.ctx || this.ctx.state !== "running") return;
    void this.ctx.suspend().catch(() => undefined);
  }

  /** Resumes if music was on and the browser still allows playback. */
  resume(): void {
    if (!this.isPlaying || !this.ctx) return;
    void this.ctx.resume().catch(() => undefined);
  }

  /** Short celebratory sound effect, played on the shared context. */
  async sfx(kind: Sfx): Promise<void> {
    if (!this.supported) return;
    try {
      if (!this.ctx) this.build();
      const ctx = this.ctx!;
      if (ctx.state === "suspended") await ctx.resume();
      const now = ctx.currentTime + 0.02;
      if (kind === "wish") {
        // A breathy whoosh followed by a tiny sparkle.
        const buffer = this.noiseBuffer(ctx, 0.55);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1200, now);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.5);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.6);
        [84, 88, 91].forEach((m, i) => {
          this.bell(ctx, midiToFreq(m), now + 0.36 + i * 0.07, 0.035, 0.9);
        });
      } else if (kind === "pop") {
        this.bell(ctx, 880, now, 0.035, 0.25);
        this.bell(ctx, 1320, now + 0.04, 0.02, 0.25);
      } else {
        [72, 76, 79, 84].forEach((m, i) => {
          this.bell(ctx, midiToFreq(m), now + i * 0.06, 0.055, 1.8);
        });
      }
    } catch {
      /* Sound is a bonus — never break the party for it. */
    }
  }

  private noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
    }
    return buffer;
  }

  private build() {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio is not supported in this browser.");
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    master.gain.linearRampToValueAtTime(0.82, ctx.currentTime + 1.6);

    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(master);
    this.bus = bus;

    // A synthesized room: decaying stereo noise as an impulse response.
    const seconds = 2.4;
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    const wetSum = ctx.createGain();
    wetSum.gain.value = 1;
    bus.connect(convolver).connect(wet).connect(wetSum).connect(master);
  }

  private fillSchedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    // If the tab was asleep, jump over whole loops we missed instead of
    // squeezing them all into the present.
    if (this.nextLoopAt < ctx.currentTime - 0.05) {
      const skipped = Math.ceil((ctx.currentTime - this.nextLoopAt) / LOOP_SECONDS);
      this.nextLoopAt += skipped * LOOP_SECONDS;
    }
    let guard = 0;
    while (this.nextLoopAt < ctx.currentTime + 1.4 && guard < 4) {
      this.scheduleLoop(this.nextLoopAt);
      this.nextLoopAt += LOOP_SECONDS;
      guard += 1;
    }
  }

  private scheduleLoop(start: number) {
    // Melody on a glassy music box.
    for (const note of MELODY) {
      const t = start + note.beat * BEAT;
      const ring = Math.max(0.7, note.dur * BEAT * 1.5 + 0.35);
      this.bell(this.ctx!, midiToFreq(note.midi), t, 0.17, ring);
      // A quiet octave sparkle gives the lead its music-box shimmer.
      this.bell(this.ctx!, midiToFreq(note.midi + 12), t + 0.012, 0.028, ring * 0.75, "sine");
    }

    // Warm pad, one quiet chord per 3-beat bar.
    for (const chord of CHORDS) {
      const t = start + chord.beat * BEAT;
      const dur = (chord.beat === 24 ? 2.6 : 2.7) * BEAT;
      chord.notes.forEach((midi, i) => {
        this.pad(this.ctx!, midiToFreq(midi), t, dur, i === 0 ? 0.05 : 0.037);
      });
    }

    // Harp-like arpeggio, eighth notes through each bar.
    const totalEighths = 8 * 6; // 8 bars × 6 eighths
    for (let i = 0; i < totalEighths; i += 1) {
      const beat = i * 0.5;
      const { kind } = chordAt(beat);
      const tones = ARPS[kind];
      const midi = tones[i % tones.length];
      const t = start + beat * BEAT;
      this.pluck(this.ctx!, midiToFreq(midi), t, 0.036, 0.55);
    }

    // Final flourish / cadence on the last chord.
    const cadence: { beat: number; midi: number; gain: number }[] = [
      { beat: 24, midi: C4, gain: 0.05 },
      { beat: 24.25, midi: E4, gain: 0.05 },
      { beat: 24.5, midi: G4, gain: 0.05 },
      { beat: 24.75, midi: C5, gain: 0.06 },
      { beat: 25, midi: E5, gain: 0.055 },
      { beat: 25.25, midi: G5, gain: 0.05 },
      { beat: 26, midi: C5, gain: 0.035 },
    ];
    for (const n of cadence) {
      this.bell(this.ctx!, midiToFreq(n.midi), start + n.beat * BEAT, n.gain, 2.6);
    }
  }

  /** A soft bell / music-box voice. */
  private bell(ctx: AudioContext, freq: number, when: number, gain: number, decay: number, type: OscillatorType = "triangle") {
    if (!this.bus) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const partial = ctx.createOscillator();
    partial.type = "sine";
    partial.frequency.value = freq * 2.01;
    const g = ctx.createGain();
    const pGain = ctx.createGain();
    const end = when + Math.max(0.3, decay);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    pGain.gain.setValueAtTime(0.0001, when);
    pGain.gain.exponentialRampToValueAtTime(gain * 0.22, when + 0.006);
    pGain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.2, decay * 0.45));
    osc.connect(g).connect(this.bus);
    partial.connect(pGain).connect(this.bus);
    osc.start(when);
    partial.start(when);
    osc.stop(end + 0.05);
    partial.stop(end + 0.05);
  }

  /** A short plucked string, used for the arpeggio. */
  private pluck(ctx: AudioContext, freq: number, when: number, gain: number, decay: number) {
    if (!this.bus) return;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    osc.connect(g).connect(this.bus);
    osc.start(when);
    osc.stop(when + decay + 0.05);
  }

  /** Slow, breathy pad. */
  private pad(ctx: AudioContext, freq: number, when: number, dur: number, gain: number) {
    if (!this.bus) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq;
    osc2.detune.value = 5;
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    const attack = 0.9;
    const release = 1.5;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    g.gain.setValueAtTime(gain, when + Math.max(attack + 0.1, dur - 0.2));
    g.gain.linearRampToValueAtTime(0.0001, when + dur + release);
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.linearRampToValueAtTime(gain * 0.35, when + attack * 1.2);
    g2.gain.setValueAtTime(gain * 0.35, when + Math.max(attack + 0.1, dur - 0.2));
    g2.gain.linearRampToValueAtTime(0.0001, when + dur + release);
    osc.connect(g).connect(this.bus);
    osc2.connect(g2).connect(this.bus);
    const stopAt = when + dur + release + 0.1;
    osc.start(when);
    osc2.start(when);
    osc.stop(stopAt);
    osc2.stop(stopAt);
  }
}

export const birthdayMusic = new BirthdayMusicEngine();
