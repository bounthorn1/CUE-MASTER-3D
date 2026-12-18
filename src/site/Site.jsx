import { createContext, useContext, useEffect, useState } from 'react';
import { Play, Users, Target, Zap, Video, Cpu, Smartphone, Gift, Settings as Cog, Menu, X, Languages, Trophy, Mail, RotateCcw } from 'lucide-react';
import { useGame } from '../store/useGame.js';
import { LEVELS, TIERS, playerLevel } from '../game/levels.js';
import { Logo, ModeCard } from '../components/ui.jsx';
import { Setup, SettingsPanel, BallDot } from '../components/Menus.jsx';

const CONTACT_EMAIL = 'your-email@example.com'; // TODO: put your real contact email here
const Lang = createContext({ lang: 'km' });
const useT = () => { const { lang } = useContext(Lang); return (a) => a[lang === 'km' ? 1 : 0]; };
const A = ({ to, className, children }) => <a href={`#/${to}`} className={className}>{children}</a>;
const NAV = [['home', ['Home', 'ទំព័រដើម']], ['play', ['Play', 'លេង']], ['levels', ['Levels', 'កម្រិត']], ['modes', ['Modes', 'ប្រភេទហ្គេម']], ['how', ['How to Play', 'របៀបលេង']], ['rules', ['Rules', 'ច្បាប់']], ['stats', ['Stats', 'ស្ថិតិ']], ['faq', ['FAQ', 'សំណួរ']]];
const MODES = [
  ['levels', Trophy, ['Campaign · 30 Levels', 'ដំណើរផ្សងព្រេង ៣០ កម្រិត'], ['Beat 30 opponents, earn stars and XP, unlock harder bots.', 'យកឈ្នះគូប្រកួត ៣០ នាក់ ប្រមូលផ្កាយ និង XP ដើម្បីដោះសោ Bot ពិបាកជាងមុន។']],
  ['bot', Target, ['Player vs Bot', 'លេងជាមួយ Bot'], ['Pick easy, medium or hard and build your win streak.', 'ជ្រើសកម្រិតងាយ មធ្យម ឬពិបាក ហើយបង្កើនឈុតឈ្នះជាប់គ្នា។']],
  ['two', Users, ['Two Player', 'លេង ២ នាក់'], ['Challenge a friend on the same device.', 'ប្រកួតជាមួយមិត្តលើឧបករណ៍តែមួយ។']],
  ['practice', Play, ['Practice', 'ហាត់លេង'], ['No fouls or penalties. The table re-racks when cleared.', 'គ្មានកំហុស គ្មានទោស។ បាល់ត្រូវរៀបឡើងវិញពេលអស់។']],
];

function PageHead({ k, h, p }) {
  const t = useT();
  return <header className="phead"><span className="kick">{t(k)}</span><h1>{t(h)}</h1>{p && <p>{t(p)}</p>}</header>;
}

function TableArt() {
  const C = ['#f2c500', '#1747c9', '#d92b2b', '#5b1f8f', '#f07a10', '#0c7a3a', '#7a1c1c', '#111'];
  const balls = []; let k = 0;
  for (let c = 0; c < 5; c++) for (let r = 0; r <= c; r++) balls.push([430 + c * 25, 170 + (r - c / 2) * 28, C[k++ % 8]]);
  return (
    <svg viewBox="0 0 640 340" className="tsvg" role="img" aria-label="Pool table">
      <defs>
        <linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a2b" /><stop offset="1" stopColor="#3d2410" /></linearGradient>
        <radialGradient id="ft" cx=".45" cy=".4" r=".8"><stop offset="0" stopColor="#1c7a4d" /><stop offset="1" stopColor="#145A3A" /></radialGradient>
        <linearGradient id="cu" x1="0" x2="1"><stop offset="0" stopColor="#c89b5e" /><stop offset="1" stopColor="#f4e2bd" /></linearGradient>
      </defs>
      <rect width="640" height="340" rx="28" fill="url(#wd)" /><rect x="26" y="26" width="588" height="288" rx="10" fill="url(#ft)" stroke="#0b3322" strokeWidth="4" />
      {[[26, 26], [614, 26], [26, 314], [614, 314], [320, 22], [320, 318]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="17" fill="#04070a" />)}
      <line x1="170" y1="170" x2="404" y2="170" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeDasharray="7 7" /><circle cx="412" cy="170" r="13" fill="none" stroke="#fff" strokeOpacity=".6" strokeDasharray="3 3" />
      <line x1="150" y1="173" x2="20" y2="214" stroke="url(#cu)" strokeWidth="8" strokeLinecap="round" />
      {balls.map(([x, y, c], i) => <g key={i}><circle cx={x} cy={y} r="12.5" fill={c} /><circle cx={x} cy={y} r="5" fill="#f6f4ee" /><circle cx={x - 4} cy={y - 4} r="3" fill="#fff" fillOpacity=".45" /></g>)}
      <circle cx="170" cy="170" r="12.5" fill="#fafafa" /><circle cx="166" cy="166" r="3" fill="#fff" />
    </svg>
  );
}

function Ticker() {
  const t = useT();
  const it = [['8-BALL', '8-BALL'], ['9-BALL', '9-BALL'], ['30 LEVELS', '៣០ កម្រិត'], ['FREE TO PLAY', 'លេងឥតគិតថ្លៃ'], ['REAL 3D PHYSICS', 'រូបវិទ្យា 3D ពិត'], ['VS BOT', 'ប្រឆាំង BOT'], ['2 PLAYERS', 'លេង ២ នាក់']];
  return <div className="ticker"><div className="track">{[0, 1].map((n) => <div key={n}>{it.map((x) => <span key={x[0] + n}>◆ {t(x)}</span>)}</div>)}</div></div>;
}

function Home() {
  const t = useT(); const s = useGame((x) => x.stats);
  const feats = [
    [Zap, ['Real Physics', 'រូបវិទ្យាពិតប្រាកដ'], ['Ball collisions, cushion bounce and rolling friction at 480 Hz.', 'ការបុកគ្នា ការលោតរបង និងការរមៀលបាល់ ដោយ 480 Hz។']],
    [Video, ['3 Camera Views', 'កាមេរ៉ា ៣ ទិដ្ឋភាព'], ['Overhead, angled 3D and shot cam.', 'ពីលើ 3D ជ្រុង និងកាមេរ៉ាតាមការវាយ។']],
    [Cpu, ['Smart Bot AI', 'Bot ឆ្លាតវៃ'], ['Three levels that plan real shots.', '៣ កម្រិត ដែលគណនាការវាយពិតៗ។']],
    [Users, ['2 Players', 'លេង ២ នាក់'], ['Pass the device and play locally.', 'លេងជាមួយមិត្តលើឧបករណ៍តែមួយ។']],
    [Smartphone, ['Mobile Ready', 'ត្រូវនឹងទូរស័ព្ទ'], ['Touch controls for phone, tablet and PC.', 'ប្រើបានលើទូរស័ព្ទ ថេប្លេត និងកុំព្យូទ័រ។']],
    [Gift, ['100% Free', 'ឥតគិតថ្លៃ ១០០%'], ['No account. No install.', 'មិនបាច់ចុះឈ្មោះ មិនបាច់ដំឡើង។']],
  ];
  const strip = [[['Matches', 'ប្រកួត'], s.matches], [['Wins', 'ឈ្នះ'], s.wins], [['Win rate', 'អត្រាឈ្នះ'], s.matches ? Math.round((100 * s.wins) / s.matches) + '%' : '–'], [['Best streak', 'ឈ្នះជាប់គ្នាខ្ពស់បំផុត'], s.bestStreak]];
  return <>
    <section className="hero">
      <div className="hero-txt">
        <span className="kick">{t(['AIM. STRIKE. MASTER.', 'AIM. STRIKE. MASTER.'])}</span>
        <h1 className="glow">CUE MASTER <b>3D</b></h1>
        <h2 className="tag2">{t(['Every Shot Has a Strategy.', 'រាល់ការវាយ សុទ្ធតែមានយុទ្ធសាស្ត្រ។'])}</h2>
        <p>{t(['Realistic 8-Ball & 9-Ball with real physics. Beat the bot, challenge a friend or sharpen your aim.', 'ហ្គេមប៊ីយ៉ា 8-Ball និង 9-Ball ជាក់ស្តែង ដោយប្រើរូបវិទ្យាពិត។ យកឈ្នះ Bot ប្រកួតជាមួយមិត្ត ឬហាត់ឱ្យប៉ិនប្រសប់។'])}</p>
        <div className="cta"><A to="play" className="gbtn"><Play size={20} /> {t(['PLAY NOW', 'លេងឥឡូវនេះ'])}</A><A to="how" className="gbtn alt">{t(['How to play', 'របៀបលេង'])}</A></div>
      </div>
      <div className="hero-art"><div className="ring" /><div className="ring r2" /><div className="tbl3d"><TableArt /></div>
        {[1, 3, 9, 11, 14, 5].map((n, i) => <span key={n} className={`fl f${i}`}><BallDot id={n} size={38} /></span>)}</div>
    </section>
    <Ticker />
    <section className="strip">{strip.map(([l, v]) => <div key={l[0]}><b>{v}</b><span>{t(l)}</span></div>)}</section>
    <section className="sec"><h2>{t(['WHY PLAYERS LOVE IT', 'ហេតុអ្វីអ្នកលេងស្រលាញ់'])}</h2>
      <div className="grid">{feats.map(([I, h, p]) => <div className="card" key={h[0]}><I className="ico" size={30} /><h3>{t(h)}</h3><p>{t(p)}</p></div>)}</div></section>
    <section className="sec"><h2>{t(['CHOOSE YOUR GAME', 'ជ្រើសរើសហ្គេម'])}</h2>
      <div className="grid">{MODES.map(([k, I, h, p]) => <A to="play" key={k} className="card hov"><I className="ico" size={30} /><h3>{t(h)}</h3><p>{t(p)}</p></A>)}</div></section>
    <section className="sec"><h2>{t(['3 STEPS TO VICTORY', '៣ ជំហានទៅរកជ័យជម្នះ'])}</h2>
      <div className="grid">{[[['Choose', 'ជ្រើសរើស'], ['Pick a mode or jump into the campaign.', 'ជ្រើសរបៀប ឬចូលដំណើរផ្សងព្រេង។']], [['Aim & Power', 'ទិស និងកម្លាំង'], ['Drag to aim, pull back to set power.', 'អូសដើម្បីចាប់ទិស ទាញថយក្រោយដើម្បីកំណត់កម្លាំង។']], [['Pot & Win', 'ដាក់បាល់ និងឈ្នះ'], ['Clear the table, earn stars and XP.', 'ដាក់បាល់ឱ្យអស់ ទទួលផ្កាយ និង XP។']]].map(([h, p], i) => <div className="card step" key={h[0]}><i>0{i + 1}</i><h3>{t(h)}</h3><p>{t(p)}</p></div>)}</div></section>
    <section className="sec"><h2>{t(['CAMPAIGN RANKS', 'ឋានៈដំណើរផ្សងព្រេង'])}</h2>
      <div className="ranks">{TIERS.map((tr, i) => <A to="levels" key={tr[0]} className={`rk r${i}`}><b>{i * 5 + 1}–{i * 5 + 5}</b><span>{t(tr)}</span></A>)}</div></section>
    <section className="sec banner"><h2>{t(['READY TO BREAK?', 'ត្រៀមវាយបើកហើយឬនៅ?'])}</h2><A to="play" className="gbtn"><Play size={20} /> {t(['START GAME', 'ចាប់ផ្តើមលេង'])}</A></section>
  </>;
}

function PlayPage() {
  const t = useT(); const [mode, setMode] = useState(null);
  return <>
    <PageHead k={['ARENA', 'សង្វៀន']} h={['Start a Match', 'ចាប់ផ្តើមប្រកួត']} p={['Pick a mode, choose 8-Ball or 9-Ball and play.', 'ជ្រើសរបៀប 8-Ball ឬ 9-Ball ហើយចាប់ផ្តើមលេង។']} />
    {mode ? <div className="center"><Setup mode={mode} onBack={() => setMode(null)} /></div> :
      <div className="grid">{MODES.map(([k, I, h, p]) => <ModeCard key={k} icon={I} title={t(h)} desc={t(p)} cta={t(['SELECT', 'ជ្រើសរើស'])} onClick={() => (k === 'levels' ? (location.hash = '#/levels') : setMode(k))} />)}</div>}
    <p className="note">{t(['Tip: use a computer with Chrome for the smoothest 3D. On phones, rotate to landscape.', 'គន្លឹះ៖ ប្រើកុំព្យូទ័រជាមួយ Chrome ដើម្បីបានរលូនបំផុត។ លើទូរស័ព្ទ សូមបង្វិលឆ្លងអេក្រង់។'])}</p>
  </>;
}

function Levels() {
  const t = useT(); const { progress: p, startLevel } = useGame();
  const [sel, setSel] = useState(() => LEVELS.find((L) => !p.stars[L.n])?.n || 30);
  const pl = playerLevel(p.xp), total = Object.values(p.stars).reduce((a, b) => a + b, 0), open = (n) => n === 1 || p.stars[n - 1] > 0, L = LEVELS[sel - 1];
  return <>
    <PageHead k={['CAMPAIGN', 'ដំណើរផ្សងព្រេង']} h={['30 Levels', '៣០ កម្រិត']} p={['Win to unlock the next level. Fewer fouls = more stars.', 'ឈ្នះដើម្បីដោះសោកម្រិតបន្ទាប់។ កំហុសកាន់តែតិច ផ្កាយកាន់តែច្រើន។']} />
    <div className="xp"><div className="lv">LV <b>{pl.level}</b></div><div className="bar"><i style={{ width: `${(100 * pl.cur) / pl.need}%` }} /></div><span>{pl.cur}/{pl.need} XP · ★ {total}/90</span></div>
    <div className="card lvpanel"><div><span className="kick">{t(TIERS[L.tier])} · {L.rule === '8ball' ? '8-BALL' : '9-BALL'}</span><h3>{t(['Level', 'កម្រិត'])} {L.n} — {L.opp}</h3>
      <div className="skill"><span>{t(['Bot skill', 'ជំនាញ Bot'])}</span><div className="bar sm"><i style={{ width: `${(100 * L.n) / 30}%` }} /></div></div>
      <p>★★★ {t(['no fouls', 'គ្មានកំហុស'])} · ★★ {t(['up to 2 fouls', 'កំហុសមិនលើស ២'])} · ★ {t(['win', 'ឈ្នះ'])}</p></div>
      <button className="gbtn" onClick={() => startLevel(L.n)}><Play size={18} /> {t(['START', 'ចាប់ផ្តើម'])}</button></div>
    {TIERS.map((tr, ti) => <section key={tr[0]} className="tier"><h3>{t(tr)}</h3><div className="lvgrid">{LEVELS.filter((x) => x.tier === ti).map((x) =>
      <button key={x.n} disabled={!open(x.n)} className={`lvbtn ${sel === x.n ? 'sel' : ''}`} onClick={() => setSel(x.n)}><b>{open(x.n) ? x.n : '🔒'}</b><span className="st">{[1, 2, 3].map((i) => <i key={i} className={i <= (p.stars[x.n] || 0) ? 'on' : ''}>★</i>)}</span></button>)}</div></section>)}
  </>;
}

function Modes() {
  const t = useT();
  const cards = [...MODES, ['8', Trophy, ['8-Ball', '8-Ball'], ['Solids vs stripes. Clear your group, then sink the 8.', 'បាល់ពណ៌ពេញ ទល់នឹងបាល់ឆ្នូត។ ដាក់ក្រុមខ្លួនឱ្យអស់ ហើយបញ្ចប់ដោយបាល់ 8។']], ['9', Trophy, ['9-Ball', '9-Ball'], ['Hit the lowest ball first. Sink the 9 to win.', 'វាយបាល់លេខតូចបំផុតមុន។ ដាក់បាល់ 9 ដើម្បីឈ្នះ។']]];
  return <><PageHead k={['MODES', 'ប្រភេទ']} h={['Game Modes', 'ប្រភេទហ្គេម']} p={['Three ways to play, two rule sets.', 'បីរបៀបលេង ច្បាប់ពីរប្រភេទ។']} />
    <div className="grid">{cards.map(([k, I, h, p]) => <div className="card" key={k}><I className="ico" size={30} /><h3>{t(h)}</h3><p>{t(p)}</p></div>)}</div>
    <div className="center"><A to="play" className="gbtn"><Play size={20} /> {t(['PLAY', 'លេង'])}</A></div></>;
}

function How() {
  const t = useT();
  const rows = [
    [['Aim', 'ចាប់ទិស'], ['Press and drag on the table · ← → fine adjust', 'ចុចហើយអូសលើតារាង · ← → កែតិចៗ'], ['Touch and drag on the table', 'ប៉ះហើយអូសលើតារាង']],
    [['Power', 'កម្លាំង'], ['Power slider · ↑ ↓ · hold Space', 'របារកម្លាំង · ↑ ↓ · សង្កត់ Space'], ['Power slider', 'របារកម្លាំង']],
    [['Shoot', 'វាយ'], ['Drag back from the cue ball · Enter · Shoot button', 'អូសថយក្រោយពីបាល់ស · Enter · ប៊ូតុង Shoot'], ['Drag back or Shoot button', 'អូសថយក្រោយ ឬចុច Shoot']],
    [['Ball in hand', 'ដាក់បាល់ស'], ['Move mouse, click to drop', 'រំកិលកណ្តុរ ចុចដើម្បីដាក់'], ['Drag and release', 'អូសហើយលែង']],
    [['Camera', 'កាមេរ៉ា'], ['Camera buttons · C · wheel to zoom', 'ប៊ូតុងកាមេរ៉ា · C · កង់ដើម្បីពង្រីក'], ['Camera buttons', 'ប៊ូតុងកាមេរ៉ា']],
    [['Pause', 'ផ្អាក'], ['Esc or P', 'Esc ឬ P'], ['Pause button', 'ប៊ូតុងផ្អាក']],
  ];
  return <><PageHead k={['GUIDE', 'ការណែនាំ']} h={['How to Play', 'របៀបលេង']} p={['Learn the controls in a minute.', 'រៀនការគ្រប់គ្រងក្នុងមួយនាទី។']} />
    <div className="tblwrap"><table className="tbl"><thead><tr><th /><th>🖥 PC</th><th>📱 Mobile</th></tr></thead>
      <tbody>{rows.map(([a, d, m]) => <tr key={a[0]}><td>{t(a)}</td><td>{t(d)}</td><td>{t(m)}</td></tr>)}</tbody></table></div>
    <div className="center"><A to="play" className="gbtn"><Play size={20} /> {t(['TRY IT NOW', 'សាកល្បងឥឡូវ'])}</A></div></>;
}

function Rules() {
  const t = useT();
  const sets = [
    [['8-Ball', '8-Ball'], [['Open table after the break; the first legally pocketed ball assigns solids (1–7) or stripes (9–15).', 'បន្ទាប់ពីវាយបើក តារាងនៅចំហ។ បាល់ដំបូងដែលចូលត្រឹមត្រូវកំណត់ក្រុម បាល់ពណ៌ពេញ (1–7) ឬឆ្នូត (9–15)។'], ['Hit your own group first; the 8 only after your group is cleared.', 'វាយបាល់ក្រុមខ្លួនមុន។ បាល់ 8 បានតែក្រោយពេលក្រុមខ្លួនអស់។'], ['Sink the 8 legally to win. Sinking it early loses.', 'ដាក់បាល់ 8 ត្រឹមត្រូវដើម្បីឈ្នះ។ ដាក់មុនកំណត់គឺចាញ់។']]],
    [['9-Ball', '9-Ball'], [['Always hit the lowest-numbered ball first.', 'ត្រូវវាយបាល់លេខតូចបំផុតមុនជានិច្ច។'], ['Sink the 9 legally at any time (even on the break) to win.', 'ដាក់បាល់ 9 ត្រឹមត្រូវពេលណាក៏ឈ្នះ (សូម្បីពេលវាយបើក)។'], ['A 9 pocketed on a foul is re-spotted.', 'បាល់ 9 ដែលចូលពេលមានកំហុសត្រូវដាក់ត្រឡប់មកវិញ។']]],
    [['Fouls', 'កំហុស'], [['Scratch (cue ball pocketed)', 'បាល់សធ្លាក់ចូលរន្ធ'], ['Cue ball hits nothing · wrong first contact', 'បាល់សមិនប៉ះអ្វី · ប៉ះបាល់ខុសមុន'], ['No ball reaches a cushion after contact · illegal break', 'គ្មានបាល់ប៉ះរបងក្រោយការប៉ះ · វាយបើកខុសច្បាប់'], ['Result: the opponent gets ball-in-hand anywhere on the table.', 'លទ្ធផល៖ គូប្រកួតបានដាក់បាល់សគ្រប់កន្លែងលើតារាង។']]],
  ];
  return <><PageHead k={['RULEBOOK', 'សៀវភៅច្បាប់']} h={['Game Rules', 'ច្បាប់ហ្គេម']} />
    <div className="grid">{sets.map(([h, li]) => <div className="card" key={h[0]}><h3>{t(h)}</h3><ul>{li.map((x) => <li key={x[0]}>{t(x)}</li>)}</ul></div>)}</div></>;
}

function Stats() {
  const t = useT(); const { stats: s, resetStats } = useGame();
  const ranks = [[0, ['Rookie', 'អ្នកចាប់ផ្តើម']], [3, ['Hustler', 'អ្នកប៉ិនប្រសប់']], [10, ['Shark', 'ត្រីឆ្លាម']], [25, ['Champion', 'ម្ចាស់ជើងឯក']]];
  const rank = [...ranks].reverse().find(([n]) => s.wins >= n);
  const ach = [[['First win', 'ឈ្នះលើកដំបូង'], s.wins >= 1], [['3-win streak', 'ឈ្នះជាប់គ្នា ៣'], s.bestStreak >= 3], [['10 wins', 'ឈ្នះ ១០ ដង'], s.wins >= 10], [['Practice: 50 balls', 'ហាត់៖ ដាក់បាល់ ៥០'], s.practicePotted >= 50], [['Played a friend', 'លេងជាមួយមិត្ត'], s.twoPlayerMatches >= 1]];
  const rows = [[['Matches vs Bot', 'ប្រកួតជាមួយ Bot'], s.matches], [['Wins', 'ឈ្នះ'], s.wins], [['Losses', 'ចាញ់'], s.losses], [['Current streak', 'ឈ្នះជាប់គ្នា'], s.streak], [['Best streak', 'ខ្ពស់បំផុត'], s.bestStreak], [['Two-player matches', 'ប្រកួត ២ នាក់'], s.twoPlayerMatches], [['Practice shots', 'ការវាយហាត់'], s.practiceShots], [['Balls potted (practice)', 'បាល់ដាក់ចូល (ហាត់)'], s.practicePotted]];
  return <><PageHead k={['PROFILE', 'ប្រវត្តិរូប']} h={['Your Stats', 'ស្ថិតិរបស់អ្នក']} p={['Saved in this browser only.', 'រក្សាទុកក្នុង Browser នេះប៉ុណ្ណោះ។']} />
    <div className="rank"><Trophy size={40} /><div><span>{t(['RANK', 'ឋានៈ'])}</span><b>{t(rank[1])}</b></div></div>
    <div className="grid">{rows.map(([l, v]) => <div className="card stat" key={l[0]}><b>{v}</b><span>{t(l)}</span></div>)}</div>
    <h2 className="sec-h">{t(['ACHIEVEMENTS', 'សមិទ្ធផល'])}</h2>
    <div className="chips">{ach.map(([l, ok]) => <span key={l[0]} className={ok ? 'chip on' : 'chip'}>{ok ? '🏆' : '🔒'} {t(l)}</span>)}</div>
    <div className="center"><button className="gbtn alt" onClick={resetStats}><RotateCcw size={16} /> {t(['Reset stats', 'កំណត់ស្ថិតិឡើងវិញ'])}</button></div></>;
}

function SettingsPage() {
  return <><PageHead k={['OPTIONS', 'ជម្រើស']} h={['Settings', 'ការកំណត់']} /><div className="center"><div className="panel"><SettingsPanel /></div></div></>;
}

function FAQ() {
  const t = useT();
  const q = [
    [['Is it really free?', 'ឥតគិតថ្លៃពិតមែនទេ?'], ['Yes. No account, no install, no payment.', 'ពិតមែន។ មិនបាច់ចុះឈ្មោះ មិនបាច់ដំឡើង មិនបាច់បង់ប្រាក់។']],
    [['Where are my stats saved?', 'ស្ថិតិរក្សាទុកនៅឯណា?'], ['In your browser (LocalStorage). Clearing browser data resets them.', 'ក្នុង Browser របស់អ្នក (LocalStorage)។ ការលុបទិន្នន័យ Browser នឹងកំណត់ឡើងវិញ។']],
    [['Does it work on phones?', 'លេងលើទូរស័ព្ទបានទេ?'], ['Yes. Landscape mode gives the best view.', 'បាន។ ដាក់ឆ្លងអេក្រង់ទើបមើលឃើញច្បាស់បំផុត។']],
    [['The game is slow or black. What now?', 'ហ្គេមយឺត ឬអេក្រង់ខ្មៅ?'], ['The game needs WebGL. Use an up-to-date Chrome, close heavy tabs and refresh.', 'ហ្គេមត្រូវការ WebGL។ ប្រើ Chrome ថ្មី បិទផ្ទាំងធ្ងន់ៗ រួច Refresh។']],
    [['Can I play online with friends?', 'លេងអនឡាញជាមួយមិត្តបានទេ?'], ['Not yet. Two Player mode is local on one device.', 'មិនទាន់បានទេ។ របៀប ២ នាក់ លេងលើឧបករណ៍តែមួយ។']],
  ];
  return <><PageHead k={['HELP', 'ជំនួយ']} h={['FAQ', 'សំណួរដែលសួរញឹកញាប់']} />
    <div className="faq">{q.map(([a, b]) => <details key={a[0]}><summary>{t(a)}</summary><p>{t(b)}</p></details>)}</div></>;
}

const DOCS = {
  about: [['ABOUT', 'អំពី'], ['About CUE MASTER 3D', 'អំពី CUE MASTER 3D'], [['CUE MASTER 3D is a free browser-based billiards game built with React and Three.js.', 'CUE MASTER 3D គឺជាហ្គេមប៊ីយ៉ាឥតគិតថ្លៃលើ Browser ដែលបង្កើតដោយ React និង Three.js។'], ['It features 8-Ball and 9-Ball with a custom physics engine, a bot that plans real shots, and sound generated in the browser.', 'វាមាន 8-Ball និង 9-Ball ជាមួយម៉ាស៊ីនរូបវិទ្យាផ្ទាល់ខ្លួន Bot ដែលគណនាការវាយពិតៗ និងសំឡេងបង្កើតក្នុង Browser។']]],
  privacy: [['LEGAL', 'ផ្លូវច្បាប់'], ['Privacy Policy', 'គោលការណ៍ឯកជនភាព'], [['We do not collect personal data. There are no accounts.', 'យើងមិនប្រមូលទិន្នន័យផ្ទាល់ខ្លួនទេ។ មិនមានគណនីទេ។'], ['Settings and stats are stored only in your own browser (LocalStorage) and never sent to a server.', 'ការកំណត់ និងស្ថិតិ រក្សាទុកក្នុង Browser របស់អ្នកប៉ុណ្ណោះ ហើយមិនផ្ញើទៅ Server ទេ។']]],
  terms: [['LEGAL', 'ផ្លូវច្បាប់'], ['Terms of Use', 'លក្ខខណ្ឌប្រើប្រាស់'], [['The game is provided free and as-is, without warranty.', 'ហ្គេមនេះផ្តល់ជូនដោយឥតគិតថ្លៃ និងតាមស្ថានភាពដែលមាន គ្មានការធានា។'], ['By playing you agree to use it for personal, lawful entertainment only.', 'ដោយលេង អ្នកយល់ព្រមប្រើសម្រាប់ការកម្សាន្តផ្ទាល់ខ្លួន និងស្របច្បាប់ប៉ុណ្ណោះ។']]],
};
function Doc({ id }) {
  const t = useT(); const [k, h, ps] = DOCS[id];
  return <><PageHead k={k} h={h} /><div className="doc">{ps.map((p) => <p key={p[0]}>{t(p)}</p>)}</div></>;
}

function Contact() {
  const t = useT(); const [n, setN] = useState(''), [m, setM] = useState('');
  const send = (e) => { e.preventDefault(); location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('CUE MASTER 3D – ' + n)}&body=${encodeURIComponent(m)}`; };
  return <><PageHead k={['CONTACT', 'ទំនាក់ទំនង']} h={['Contact Us', 'ទាក់ទងយើង']} p={['Bug, idea or feedback? Send us a message.', 'មានបញ្ហា គំនិត ឬមតិយោបល់? សូមផ្ញើមក។']} />
    <div className="center"><form className="panel" onSubmit={send}>
      <input className="txt" required value={n} onChange={(e) => setN(e.target.value)} placeholder={t(['Your name', 'ឈ្មោះរបស់អ្នក'])} />
      <textarea className="txt" required rows={5} value={m} onChange={(e) => setM(e.target.value)} placeholder={t(['Message', 'សារ'])} />
      <button className="gbtn" type="submit"><Mail size={18} /> {t(['SEND', 'ផ្ញើ'])}</button></form></div></>;
}

const PAGES = { home: Home, play: PlayPage, levels: Levels, modes: Modes, how: How, rules: Rules, stats: Stats, settings: SettingsPage, faq: FAQ, contact: Contact, about: () => <Doc id="about" />, privacy: () => <Doc id="privacy" />, terms: () => <Doc id="terms" /> };

export default function Site() {
  const get = () => location.hash.replace(/^#\/?/, '') || 'home';
  const [route, setRoute] = useState(get), [open, setOpen] = useState(false);
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('rp.lang') || 'km'; } catch { return 'km'; } });
  useEffect(() => { const h = () => { setRoute(get()); setOpen(false); document.querySelector('.site')?.scrollTo(0, 0); }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  useEffect(() => { document.documentElement.lang = lang; try { localStorage.setItem('rp.lang', lang); } catch { /* ignore */ } }, [lang]);
  const Page = PAGES[route];
  const t = (a) => a[lang === 'km' ? 1 : 0];
  return (
    <Lang.Provider value={{ lang }}>
      <div className="site">
        <div className="aurora"><span /><span /></div>
        <nav className="nav"><A to="home" className="brand"><Logo variant="icon" size={38} />CUE MASTER <b>3D</b></A>
          <div className={`links ${open ? 'open' : ''}`}>{NAV.map(([k, l]) => <A key={k} to={k} className={route === k ? 'on' : ''}>{t(l)}</A>)}</div>
          <A to="settings" className="gear"><Cog size={18} /></A>
          <button className="lang" onClick={() => setLang(lang === 'km' ? 'en' : 'km')}><Languages size={16} /> {lang === 'km' ? 'EN' : 'ខ្មែរ'}</button>
          <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></nav>
        <main className="main">{Page ? <Page /> : <><PageHead k={['404', '404']} h={['Page not found', 'រកមិនឃើញទំព័រ']} /><div className="center"><A to="home" className="gbtn">{t(['Back home', 'ត្រឡប់ទៅទំព័រដើម'])}</A></div></>}</main>
        <footer className="foot"><div className="fgrid">
          <div><div className="brand"><Logo variant="icon" size={38} />CUE MASTER <b>3D</b></div><p>{t(['Free 3D pool in your browser. No download, no signup.', 'ប៊ីយ៉ា 3D ឥតគិតថ្លៃលើ Browser។ មិនបាច់ទាញយក មិនបាច់ចុះឈ្មោះ។'])}</p></div>
          <div><h4>{t(['PLAY', 'លេង'])}</h4>{[['play', ['Play now', 'លេងឥឡូវ']], ['levels', ['Campaign', 'ដំណើរផ្សងព្រេង']], ['modes', ['Modes', 'ប្រភេទ']], ['how', ['How to play', 'របៀបលេង']]].map(([k, l]) => <A key={k} to={k}>{t(l)}</A>)}</div>
          <div><h4>{t(['INFO', 'ព័ត៌មាន'])}</h4>{[['about', ['About', 'អំពី']], ['faq', ['FAQ', 'សំណួរ']], ['contact', ['Contact', 'ទំនាក់ទំនង']], ['settings', ['Settings', 'ការកំណត់']], ['privacy', ['Privacy', 'ឯកជនភាព']], ['terms', ['Terms', 'លក្ខខណ្ឌ']]].map(([k, l]) => <A key={k} to={k}>{t(l)}</A>)}</div>
        </div><p className="copy">© 2026 CUE MASTER 3D</p></footer>
      </div>
    </Lang.Provider>
  );
}
