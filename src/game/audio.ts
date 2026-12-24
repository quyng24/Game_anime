// Procedural Web Audio API sound effects tailored for crisp anime/manga tactile feedback

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  options: {
    type?: OscillatorType;
    volume?: number;
    endFreq?: number;
    delay?: number;
  } = {}
): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + (options.delay ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = options.type ?? 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, options.endFreq), now + duration);
  }

  const vol = options.volume ?? 0.08;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFX = {
  select(muted: boolean) {
    if (muted) return;
    playTone(520, 0.055, { type: 'sine', volume: 0.045, endFreq: 610 });
  },
  place(muted: boolean, combo = 1) {
    if (muted) return;
    const pitchBoost = Math.min(combo - 1, 7) * 28;
    playTone(440 + pitchBoost, 0.09, { type: 'triangle', volume: 0.09, endFreq: 560 + pitchBoost });
  },
  note(muted: boolean) {
    if (muted) return;
    playTone(720, 0.045, { type: 'sine', volume: 0.04, endFreq: 640 });
  },
  erase(muted: boolean) {
    if (muted) return;
    playTone(300, 0.08, { type: 'triangle', volume: 0.06, endFreq: 190 });
  },
  mistake(muted: boolean) {
    if (muted) return;
    playTone(190, 0.14, { type: 'sawtooth', volume: 0.075, endFreq: 120 });
    playTone(145, 0.18, { type: 'sawtooth', volume: 0.06, endFreq: 95, delay: 0.09 });
  },
  hint(muted: boolean) {
    if (muted) return;
    playTone(587.33, 0.12, { type: 'triangle', volume: 0.075 });
    playTone(880, 0.18, { type: 'sine', volume: 0.075, delay: 0.08 });
  },
  unitComplete(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      playTone(n, 0.16, { type: 'triangle', volume: 0.075, delay: i * 0.055 });
    });
  },
  victory(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.36 : 0.15, {
        type: 'triangle',
        volume: 0.095,
        delay: i * 0.085,
      });
    });
  },
  defeat(muted: boolean) {
    if (muted) return;
    const notes = [330, 293.66, 246.94, 196];
    notes.forEach((n, i) => {
      playTone(n, 0.22, { type: 'sawtooth', volume: 0.05, delay: i * 0.1 });
    });
  },
  achievement(muted: boolean) {
    if (muted) return;
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      playTone(n, 0.18, { type: 'sine', volume: 0.065, delay: i * 0.06 });
    });
  },
  click(muted: boolean) {
    if (muted) return;
    playTone(420, 0.04, { type: 'triangle', volume: 0.045, endFreq: 480 });
  },
};
