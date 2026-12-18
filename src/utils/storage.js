// Safe LocalStorage wrappers: missing / corrupt / wrong-typed data falls back to defaults.
const KS = 'realpool3d.settings.v1', KT = 'realpool3d.stats.v1';
export const DEFAULT_SETTINGS = { sfx: 0.8, music: 0.25, mute: false, camera: 'top', rule: '8ball', difficulty: 'medium', names: ['Player 1', 'Player 2'], aimGuide: true };
export const DEFAULT_STATS = { matches: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, twoPlayerMatches: 0, practiceShots: 0, practicePotted: 0 };
const ENUMS = { camera: ['top', 'angle', 'shot'], rule: ['8ball', '9ball'], difficulty: ['easy', 'medium', 'hard'] };

export function sanitize(o, def) {
  const out = JSON.parse(JSON.stringify(def));
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  for (const k of Object.keys(def)) {
    const v = o[k], d = def[k];
    if (Array.isArray(d)) { if (Array.isArray(v) && v.length === d.length && v.every((s) => typeof s === 'string')) out[k] = v.map((s) => s.trim().slice(0, 16) || 'Player'); }
    else if (typeof d === 'number') { if (typeof v === 'number' && Number.isFinite(v)) out[k] = def === DEFAULT_SETTINGS ? Math.min(1, Math.max(0, v)) : Math.max(0, Math.floor(v)); }
    else if (typeof v === typeof d) { if (!ENUMS[k] || ENUMS[k].includes(v)) out[k] = v; }
  }
  return out;
}
const read = (key, def) => { try { return sanitize(JSON.parse(localStorage.getItem(key)), def); } catch { return sanitize(null, def); } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full / disabled */ } };
export const loadSettings = () => read(KS, DEFAULT_SETTINGS);
export const saveSettings = (s) => write(KS, s);
export const loadStats = () => read(KT, DEFAULT_STATS);
export const saveStats = (s) => write(KT, s);

// Campaign progress: { stars: { [level]: 1..3 }, xp }
const KP = 'realpool3d.progress.v1';
export const loadProgress = () => {
  try {
    const o = JSON.parse(localStorage.getItem(KP)), stars = {};
    if (o && typeof o.stars === 'object' && o.stars) for (const [k, v] of Object.entries(o.stars)) if (+k >= 1 && +k <= 30 && [1, 2, 3].includes(v)) stars[+k] = v;
    return { stars, xp: Number.isFinite(o?.xp) ? Math.max(0, Math.floor(o.xp)) : 0 };
  } catch { return { stars: {}, xp: 0 }; }
};
export const saveProgress = (p) => write(KP, p);
