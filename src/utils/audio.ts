let audioCtx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.3): void {
  if (!enabled) return;
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function playMatchSound(): void {
  playTone(523, 0.15, 'sine', 0.25);
  setTimeout(() => playTone(659, 0.15, 'sine', 0.25), 80);
}

export function playSwapSound(): void {
  playTone(880, 0.08, 'square', 0.15);
}

export function playComboSound(comboCount: number): void {
  const baseFreq = 440 + comboCount * 80;
  playTone(baseFreq, 0.2, 'sine', 0.3);
  setTimeout(() => playTone(baseFreq * 1.25, 0.2, 'sine', 0.3), 100);
}

export function playPrajnaSound(): void {
  if (!enabled) return;
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.4);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.4);
}

export function playLevelClearSound(): void {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.25, 'sine', 0.3), i * 150);
  });
}

export function playLevelFailSound(): void {
  playTone(440, 0.3, 'sine', 0.3);
  setTimeout(() => playTone(349, 0.3, 'sine', 0.3), 250);
  setTimeout(() => playTone(262, 0.5, 'sine', 0.3), 500);
}

export function setAudioEnabled(e: boolean): void {
  enabled = e;
}

export function isAudioEnabled(): boolean {
  return enabled;
}
