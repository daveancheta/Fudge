let ctx: AudioContext | null = null;

export let soundEnabled = true;

function tone(from: number, to: number, dur = 0.14, vol = 0.12) {
  // Exponential ramps require a strictly positive target. A zero setting
  // should mute the sound entirely instead of passing 0 to the Web Audio API.
  if (typeof window === "undefined" || vol <= 0) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const playExpand = (volume = 90) => {
  if (!soundEnabled) return;
  tone(420, 760, 0.14, 0.45 * Math.max(0, Math.min(100, volume)) / 100);
};

export const playCollapse = (volume = 90) => {
  if (!soundEnabled) return;
  tone(760, 380, 0.11, 0.36 * Math.max(0, Math.min(100, volume)) / 100);
};

export const playNavigate = (volume = 90) => {
  if (!soundEnabled) return;
  const level = Math.max(0, Math.min(100, volume)) / 100;
  tone(520, 880, 0.12, 0.3 * level);
  window.setTimeout(() => tone(880, 1120, 0.1, 0.22 * level), 65);
};

export const playRestComplete = (volume = 90) => {
  if (!soundEnabled) return;
  const level = Math.max(0, Math.min(100, volume)) / 100;
  tone(660, 880, 0.2, 0.38 * level);
  window.setTimeout(() => tone(880, 1175, 0.24, 0.3 * level), 110);
};
