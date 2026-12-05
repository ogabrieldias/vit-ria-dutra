type WebkitWindow = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

let audioContext: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState = false;
let lastTickAt = 0;
let unlockListenersAttached = false;

const MIN_TICK_INTERVAL_MS = 28;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as WebkitWindow;
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
  if (audioContext) return audioContext;
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;

  try {
    audioContext = new AudioCtx();
    return audioContext;
  } catch {
    return null;
  }
}

function getOrCreateNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }

  const durationSeconds = 0.06;
  const frameCount = Math.floor(ctx.sampleRate * durationSeconds);
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Slightly smoothed white noise for warm, paper/foil tactile grain
  let prev = 0;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    prev = prev * 0.35 + white * 0.65;
    data[i] = prev;
  }

  noiseBuffer = buffer;
  return buffer;
}

/**
 * Unlocks the Web Audio API context safely on iOS/Safari and Chrome.
 * Call during a user gesture or rely on initScratchAudio() listeners.
 */
export async function unlockAudioContext(): Promise<AudioContext | null> {
  const ctx = getOrCreateContext();
  if (!ctx) return null;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return ctx;
    }
  }

  // Trigger a silent 1-sample buffer to satisfy strict iOS Safari unlock rules
  try {
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = silent;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore if already unlocked or unavailable
  }

  return ctx;
}

/**
 * Registers one-time global gesture listeners to unlock AudioContext
 * on the visitor's first interaction (safe to call multiple times).
 */
export function initScratchAudio(): () => void {
  if (typeof window === "undefined" || unlockListenersAttached) {
    return () => {};
  }

  unlockListenersAttached = true;

  const handleUnlock = () => {
    void unlockAudioContext().then((ctx) => {
      if (ctx && ctx.state === "running") {
        cleanup();
      }
    });
  };

  const cleanup = () => {
    window.removeEventListener("pointerdown", handleUnlock);
    window.removeEventListener("touchstart", handleUnlock);
    window.removeEventListener("keydown", handleUnlock);
    unlockListenersAttached = false;
  };

  window.addEventListener("pointerdown", handleUnlock, { passive: true });
  window.addEventListener("touchstart", handleUnlock, { passive: true });
  window.addEventListener("keydown", handleUnlock, { passive: true });

  return cleanup;
}

export function isMuted(): boolean {
  return mutedState;
}

export function setMuted(muted: boolean): void {
  mutedState = muted;
}

export function toggleMuted(): boolean {
  mutedState = !mutedState;
  return mutedState;
}

/**
 * Plays a soft, tactile scratch grain modulated by pointer velocity.
 * @param velocity Normalized movement speed (0..1; values > 1 are clamped)
 */
export function playScratchTick(velocity = 0.5): void {
  if (mutedState) return;

  const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (nowMs - lastTickAt < MIN_TICK_INTERVAL_MS) return;
  lastTickAt = nowMs;

  const ctx = getOrCreateContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  if (ctx.state !== "running") return;

  const normVelocity = clamp(Number.isFinite(velocity) ? velocity : 0.5, 0.08, 1);
  const now = ctx.currentTime;
  const duration = 0.042;

  const source = ctx.createBufferSource();
  source.buffer = getOrCreateNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(2.4, now);
  filter.frequency.setValueAtTime(1150 + normVelocity * 2150, now);

  const gain = ctx.createGain();
  const peakGain = 0.02 + normVelocity * 0.085;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start(now);
  source.stop(now + duration + 0.01);
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = "sine",
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2600, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Plays a short, warm, welcoming two-note chime when a puzzle step unlocks.
 */
export function playStepUnlock(): void {
  if (mutedState) return;

  void unlockAudioContext().then((ctx) => {
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    // Warm rising fifth (E5 -> B5) with subtle triangle harmonic body
    playTone(ctx, 659.25, now, 0.28, 0.075, "sine");
    playTone(ctx, 659.25, now, 0.22, 0.02, "triangle");
    playTone(ctx, 987.77, now + 0.09, 0.36, 0.08, "sine");
    playTone(ctx, 987.77, now + 0.09, 0.28, 0.018, "triangle");
  });
}

/**
 * Plays a soft, resonant major-9th chord when all scratch puzzle steps are completed.
 */
export function playFinalReveal(): void {
  if (mutedState) return;

  void unlockAudioContext().then((ctx) => {
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    // Cmaj9 gentle arpeggiated bloom (C5, E5, G5, B5, D6)
    const chord: ReadonlyArray<{ freq: number; offset: number; dur: number; gain: number }> = [
      { freq: 523.25, offset: 0.0, dur: 1.35, gain: 0.06 },
      { freq: 659.25, offset: 0.065, dur: 1.3, gain: 0.055 },
      { freq: 783.99, offset: 0.13, dur: 1.25, gain: 0.05 },
      { freq: 987.77, offset: 0.195, dur: 1.2, gain: 0.045 },
      { freq: 1174.66, offset: 0.26, dur: 1.15, gain: 0.04 },
    ];

    for (const note of chord) {
      playTone(ctx, note.freq, now + note.offset, note.dur, note.gain, "sine");
      playTone(ctx, note.freq * 0.5, now + note.offset, note.dur * 0.85, note.gain * 0.25, "triangle");
    }
  });
}

export const scratchSound = {
  init: initScratchAudio,
  unlock: unlockAudioContext,
  isMuted,
  setMuted,
  toggleMuted,
  playScratchTick,
  playStepUnlock,
  playFinalReveal,
} as const;
