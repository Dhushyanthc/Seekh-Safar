// Aman's voice: one utterance per line; a line is done only when its audio has ended (brief §4.4).
// Order of sources: an audio URL (Sarvam, phase 3) → browser speechSynthesis (hi-IN) → a timer (captions only).

/** Estimated length of a line in ms (prototype est()). */
export function estimateMs(hi: string, text: string): number {
  return Math.max(1400, (hi || text || '').length * 62 + 400);
}

export interface TalkHooks {
  /** The voice actually started (or the timer fallback took over). */
  onStart: () => void;
  /** The line is over. Called exactly once unless the talk was cancelled. */
  onDone: () => void;
}

/** Optional source of recorded audio for a Devanagari line (Sarvam TTS through the backend). */
export type AudioSource = (hi: string) => Promise<string | null>;

const START_TIMEOUT_MS = 2500;
const POLL_MS = 250;

export class Talker {
  private tok = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private poll: ReturnType<typeof setInterval> | null = null;
  private audio: HTMLAudioElement | null = null;
  private voice: SpeechSynthesisVoice | null = null;
  audioSource: AudioSource | null = null;
  private prefetched = new Set<string>();
  private prefetchQueue: Promise<unknown> = Promise.resolve();
  private prefetchGen = 0;
  voiceName = '';

  constructor() {
    const ss = synth();
    if (!ss) return;
    const pick = () => {
      let vs: SpeechSynthesisVoice[] = [];
      try {
        vs = ss.getVoices() || [];
      } catch {
        vs = [];
      }
      const hiV = vs.filter((v) => /^hi/i.test(v.lang || ''));
      this.voice = hiV.find((v) => /google/i.test(v.name)) || hiV[0] || null;
      this.voiceName = this.voice?.name ?? '';
    };
    pick();
    try {
      ss.addEventListener('voiceschanged', pick);
    } catch {
      ss.onvoiceschanged = pick;
    }
  }

  /** Speak one line. Returns the estimate in ms. `sound=false` runs captions on the timer only. */
  talk(hi: string, text: string, sound: boolean, hooks: TalkHooks): number {
    this.hush();
    const my = ++this.tok;
    const est = estimateMs(hi, text);
    let fired = false;
    let started = false;
    const start = () => {
      if (my !== this.tok || started) return;
      started = true;
      hooks.onStart();
    };
    const done = () => {
      if (my !== this.tok || fired) return;
      fired = true;
      this.clear();
      hooks.onDone();
    };
    const timerOnly = () => {
      start();
      this.later(done, est);
    };

    if (!sound || !hi) {
      timerOnly();
      return est;
    }

    // hard cap: never wait forever, but never cut a line early either
    this.later(done, est * 2.5 + 6000);
    // recorded audio that is late is dropped (the browser voice speaks instead), so two voices never overlap
    let waitingAudio = !!this.audioSource;
    const timerFallback = () => {
      if (!started && my === this.tok) {
        start();
        this.later(done, est);
      }
    };
    // if nothing starts within 2.5 s, fall back: recorded audio → browser voice → the timer
    this.later(() => {
      if (started || my !== this.tok) return;
      if (waitingAudio) {
        waitingAudio = false;
        speakBrowser();
        this.later(timerFallback, START_TIMEOUT_MS);
      } else timerFallback();
    }, START_TIMEOUT_MS);

    const speakBrowser = () => {
      const ss = synth();
      if (my !== this.tok) return;
      if (!ss || !this.voice) return; // the 2.5 s fallback takes over
      const u = new SpeechSynthesisUtterance(hi);
      u.lang = 'hi-IN';
      u.voice = this.voice;
      u.rate = 1.0;
      u.onstart = () => start();
      u.onend = () => {
        if (started) done();
      };
      u.onerror = (e) => {
        if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
        done();
      };
      this.later(() => {
        if (my !== this.tok) return;
        try {
          ss.speak(u);
        } catch {
          done();
        }
      }, 80);
      this.poll = setInterval(() => {
        if (my !== this.tok) return;
        if (started && !ss.speaking && !ss.pending) done();
      }, POLL_MS);
    };

    if (this.audioSource) {
      const fallback = () => {
        if (!waitingAudio) return; // the browser voice already took over
        waitingAudio = false;
        speakBrowser();
      };
      this.audioSource(hi)
        .then((url) => {
          if (my !== this.tok || !waitingAudio) return;
          if (!url) return fallback();
          waitingAudio = false;
          const a = new Audio(url);
          this.audio = a;
          a.onplaying = () => start();
          a.onended = () => done();
          a.onerror = () => {
            if (!started) speakBrowser();
            else done();
          };
          a.play().catch(() => speakBrowser());
        })
        .catch(fallback);
    } else {
      speakBrowser();
    }
    return est;
  }

  /**
   * Fetch recorded audio for lines that are likely next, one at a time, while the current line plays.
   * The audio source keeps what it fetched, so the line starts at once when its turn comes.
   */
  prefetch(lines: string[]): void {
    const src = this.audioSource;
    if (!src) return;
    for (const hi of lines) {
      if (!hi || this.prefetched.has(hi)) continue;
      this.prefetched.add(hi);
      const gen = this.prefetchGen;
      this.prefetchQueue = this.prefetchQueue
        .then(() => (gen === this.prefetchGen ? src(hi) : null))
        .then((url) => {
          if (!url) this.prefetched.delete(hi); // failed or stopped: try again when it comes up
        })
        .catch(() => {
          this.prefetched.delete(hi);
        });
    }
  }

  /** Drop what is still waiting in the prefetch queue (the screen is going away). */
  stopPrefetch(): void {
    this.prefetchGen++;
    this.prefetched.clear();
  }

  /** Stop the current line without calling its onDone. */
  hush(): void {
    this.tok++;
    this.clear();
    try {
      synth()?.cancel();
    } catch {
      /* ignore */
    }
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }
  }

  private later(fn: () => void, ms: number) {
    this.timers.push(setTimeout(fn, ms));
  }

  private clear() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (this.poll) clearInterval(this.poll);
    this.poll = null;
  }
}

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
}

let unlocked = false;
let armed = false;
/** Mobile browsers only allow speech after a user gesture: the first tap unlocks it. */
export function unlockAudioOnFirstTap(): void {
  if (unlocked || armed || typeof document === 'undefined') return;
  armed = true;
  const go = () => {
    unlocked = true;
    document.removeEventListener('pointerdown', go, true);
    try {
      const ss = synth();
      if (ss) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        ss.speak(u);
      }
    } catch {
      /* ignore */
    }
  };
  document.addEventListener('pointerdown', go, true);
}
