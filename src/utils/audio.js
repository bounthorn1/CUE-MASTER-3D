// Procedural WebAudio sound effects + ambient music (no audio files, nothing to license).
let ctx = null, sfxG = null, musG = null, musTimer = null;
let vol = { sfx: 0.8, music: 0.25, mute: false };
const last = {};

function ac() {
  if (!ctx) {
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C(); sfxG = ctx.createGain(); musG = ctx.createGain();
      sfxG.connect(ctx.destination); musG.connect(ctx.destination); apply();
    } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function apply() {
  if (!ctx) return;
  sfxG.gain.value = vol.mute ? 0 : vol.sfx;
  musG.gain.value = vol.mute ? 0 : vol.music * 0.5;
}
export function setAudio(s) { vol = { sfx: s.sfx, music: s.music, mute: s.mute }; apply(); }

function tone(type, f0, f1, dur, gain, delay = 0) {
  const c = ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.02);
}
function click(dur, gain, freq) {
  const c = ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = gain; s.buffer = buf;
  s.connect(f); f.connect(g); g.connect(sfxG); s.start();
}
export function play(type, v = 1) {
  if (vol.mute || vol.sfx <= 0 || !ac()) return;
  const now = performance.now();
  if (now - (last[type] || 0) < 35) return; last[type] = now;
  const k = Math.min(1, 0.15 + v / 4);
  switch (type) {
    case 'ball': click(0.03, 0.9 * k, 2800); tone('sine', 1800, 900, 0.06, 0.25 * k); break;
    case 'rail': tone('triangle', 170, 70, 0.12, 0.5 * k); click(0.02, 0.3 * k, 900); break;
    case 'pocket': tone('sine', 140, 45, 0.3, 0.6); click(0.05, 0.3, 500); break;
    case 'cue': click(0.025, 0.8 * k, 1500); tone('sine', 700, 350, 0.05, 0.3 * k); break;
    case 'turn': tone('sine', 660, 660, 0.12, 0.2); tone('sine', 880, 880, 0.16, 0.2, 0.12); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.35, 0.3, i * 0.14)); break;
    case 'lose': [440, 370, 311, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.4, 0.25, i * 0.2)); break;
    default:
  }
}
const CH = [[110, 165, 220], [98, 147, 196], [87, 131, 175], [98, 147, 196]];
export function startMusic() {
  if (musTimer || !ac()) return;
  let i = 0;
  const pad = () => {
    const t = ctx.currentTime;
    CH[i++ % CH.length].forEach((f) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 4.2);
      o.connect(g); g.connect(musG); o.start(t); o.stop(t + 4.3);
    });
  };
  pad(); musTimer = setInterval(pad, 4000);
}
export function stopMusic() { clearInterval(musTimer); musTimer = null; }
