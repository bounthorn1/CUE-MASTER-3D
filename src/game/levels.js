// Campaign: 30 levels in 6 tiers. Bot aim error shrinks smoothly from level 1 (sloppy) to level 30 (near-perfect).
export const LEVEL_COUNT = 30;
export const TIERS = [['Rookie', 'អ្នកចាប់ផ្តើម'], ['Amateur', 'អ្នកស្ម័គ្រលេង'], ['Semi-Pro', 'ពាក់កណ្តាលអាជីព'], ['Pro', 'អាជីព'], ['Expert', 'អ្នកជំនាញ'], ['Master', 'ម្ចាស់ជើងឯក']];
const NAMES = ['Rusty', 'Cue Kid', 'Chalky', 'Lucky Lee', 'Dara', 'Sokha', 'Ace', 'Spinner', 'Rocky', 'Bank Shot', 'Viper', 'Neon', 'Blaze', 'Ghost', 'Razor', 'Titan', 'Cobra', 'Phantom', 'Striker', 'Hawk', 'Shadow', 'Nova', 'Reaper', 'Zeus', 'Apex', 'Cyber', 'Dragon', 'The Boss', 'Legend', 'KING 8'];
export const LEVELS = NAMES.map((opp, i) => ({
  n: i + 1, opp, tier: Math.floor(i / 5), rule: (i + 1) % 3 === 0 ? '9ball' : '8ball',
  difficulty: i < 10 ? 'easy' : i < 20 ? 'medium' : 'hard', sigma: +(0.05 * Math.pow(0.003 / 0.05, i / 29)).toFixed(4),
}));
export const starsFor = (fouls) => (fouls === 0 ? 3 : fouls <= 2 ? 2 : 1);
export const xpFor = (n, won, stars) => (won ? 20 + n * 3 + stars * 10 : 5);
export const playerLevel = (xp) => { let l = 1; while (xp >= 50 * l * l) l++; const base = l > 1 ? 50 * (l - 1) * (l - 1) : 0; return { level: l, cur: xp - base, need: 50 * l * l - base }; };
