// Ember Reach — tiny WebAudio bleeps. Everything is guarded: no audio context is
// created until the first user gesture, and headless runs stay silent.
let context = null;

function getContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch (err) {
    context = null;
  }
  return context;
}

export function unlockAudio() {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function beep(freq, durationMs, type, gainValue) {
  try {
    const ctx = getContext();
    if (!ctx || ctx.state !== 'running') return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue || 0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch (err) {
    // Audio is decoration; never let it break the game.
  }
}

export const sfx = {
  scanTick() { beep(880, 60, 'sine', 0.03); },
  scanDone() { beep(660, 90, 'sine', 0.05); beep(990, 140, 'sine', 0.05); },
  mine() { beep(220, 80, 'square', 0.04); },
  dock() { beep(523, 120, 'sine', 0.05); beep(784, 180, 'sine', 0.05); },
  damage() { beep(140, 160, 'sawtooth', 0.06); },
  alarm() { beep(440, 120, 'square', 0.05); },
};
