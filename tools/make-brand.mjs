// CUE MASTER 3D brand asset generator. Run: npm i --no-save opentype.js sharp @fontsource/rajdhani @fontsource/orbitron && node tools/make-brand.mjs public/branding
import opentype from 'opentype.js'; import sharp from 'sharp'; import fs from 'fs';
const OUT = process.argv[2] || 'public/branding'; fs.mkdirSync(OUT, { recursive: true });
const F = (p) => { const b = fs.readFileSync(`node_modules/@fontsource/${p}`); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const RAJ = F('rajdhani/files/rajdhani-latin-700-normal.woff'), RAJ6 = F('rajdhani/files/rajdhani-latin-600-normal.woff'), ORB = F('orbitron/files/orbitron-latin-800-normal.woff');
const K = '#101318', G = '#D5A84B', I = '#F4F4F0', GR = '#145A3A', GY = '#858B95';
const tp = (font, text, x, y, size, ls = 0) => { let d = '', cx = x; for (const ch of text) { const g = font.charToGlyph(ch); d += g.getPath(cx, y, size).toPathData(2); cx += (g.advanceWidth * size) / font.unitsPerEm + ls; } return { d, w: cx - x - ls }; };
const eight = (() => { const g = ORB.charToGlyph('8'), bb = g.getPath(0, 0, 50).getBoundingBox(); return g.getPath(256 - (bb.x1 + bb.x2) / 2, 256 - (bb.y1 + bb.y2) / 2, 50).toPathData(2); })();
const defs = `<defs><radialGradient id="bg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${GR}" stop-opacity=".75"/><stop offset="1" stop-color="${K}"/></radialGradient>
<radialGradient id="ball" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#5a606b"/><stop offset=".35" stop-color="#1b1f26"/><stop offset="1" stop-color="#050607"/></radialGradient>
<linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfcfc6"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0CF85"/><stop offset=".5" stop-color="${G}"/><stop offset="1" stop-color="#A9812F"/></linearGradient></defs>`;
const cue = (a) => `<g transform="translate(256 256) rotate(${a})"><polygon points="-210,-13 210,-5.5 210,5.5 -210,13" fill="url(#shaft)"/><polygon points="-210,-13 -112,-10.6 -112,10.6 -210,13"  fill="#1c2027" stroke="url(#gold)" stroke-width="2"/><rect x="-146" y="-11.8" width="9" height="23.6" fill="url(#gold)"/><rect x="-120" y="-11" width="5" height="22" fill="url(#gold)"/><rect x="196" y="-5.6" width="14" height="11.2" rx="2" fill="${GY}"/></g>`;
const icon = `<circle cx="256" cy="256" r="244" fill="url(#bg)" stroke="url(#gold)" stroke-width="10"/><circle cx="256" cy="256" r="226" fill="none" stroke="${G}" stroke-opacity=".45" stroke-width="2"/>${cue(-45)}${cue(-135)}
<circle cx="256" cy="256" r="92" fill="${K}"/><circle cx="256" cy="256" r="86" fill="url(#ball)" stroke="url(#gold)" stroke-width="3"/><circle cx="256" cy="256" r="34" fill="${I}"/><path d="${eight}" fill="${K}"/>`;
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${icon}</svg>`;
const svgApp = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${defs}<rect width="1024" height="1024" fill="${K}"/><rect width="1024" height="1024" fill="url(#bg)" opacity=".55"/><g transform="translate(128 128) scale(1.5)">${icon}</g></svg>`;
const svgFav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0CF85"/><stop offset="1" stop-color="#B58A30"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="${K}" stroke="url(#g)" stroke-width="4"/><path d="M13 13L51 51M51 13L13 51" stroke="url(#g)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="15" fill="#050607" stroke="url(#g)" stroke-width="2"/><circle cx="32" cy="32" r="6.5" fill="${I}"/></svg>`;
// full logo
const t1 = tp(RAJ, 'CUE MASTER', 430, 218, 170, 6), t3 = tp(ORB, '3D', 462, 332, 50, 2), tag = tp(RAJ6, 'AIM. STRIKE. MASTER.', 470 + t3.w + 56, 332, 44, 6);
const W = Math.ceil(Math.max(430 + t1.w, 470 + t3.w + 56 + tag.w) + 40);
const svgFull = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 400">${defs}<g transform="translate(24 20) scale(.7421875)">${icon}</g><path d="${t1.d}" fill="${I}"/><rect x="430" y="272" width="${t3.w + 64}" height="76" rx="12" fill="url(#gold)"/><path d="${tp(ORB, '3D', 462, 331, 50, 2).d}" fill="${K}"/><path d="${tag.d}" fill="${GY}"/></svg>`;
for (const [n, s] of [['logo-icon', svgIcon], ['logo-full', svgFull], ['app-icon', svgApp], ['favicon', svgFav]]) fs.writeFileSync(`${OUT}/${n}.svg`, s);
const png = (s, w, f) => sharp(Buffer.from(s), { density: 300 }).resize({ width: w }).png().toFile(`${OUT}/${f}`);
await Promise.all([png(svgFull, 2400, 'logo-full.png'), png(svgIcon, 1024, 'logo-icon.png'), png(svgApp, 1024, 'app-icon.png'), png(svgApp, 180, 'apple-touch-icon.png'), png(svgFav, 32, 'favicon-32.png'), png(svgFav, 192, 'favicon-192.png')]);
console.log('done', W);
