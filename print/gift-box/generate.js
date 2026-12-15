// Gift box lid artwork, 350 x 250 mm, one colour, text converted to outlines.
const opentype = require('opentype.js');
const fs = require('fs');
const path = require('path');

const F = 'node_modules/@fontsource/noto-serif-georgian/files/noto-serif-georgian-';
const fonts = (w) => ['georgian', 'latin'].map(s => { const b = require('fs').readFileSync(`${F}${s}-${w}-normal.woff`); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); });
const BOLD = fonts(700), SEMI = fonts(600);

const W = 300, H = 350, INK = '#000';
const out = [];
const f = (n) => +n.toFixed(3);

function pick(fs, ch) {
  for (const ft of fs) if (ft.charToGlyphIndex(ch) > 0) return ft;
  return fs[0];
}
// Width of a string in mm at a given size (mm per em), with letter spacing (em)
function measure(fs, str, size, track = 0) {
  let w = 0;
  for (const ch of str) {
    const ft = pick(fs, ch);
    w += ft.charToGlyph(ch).advanceWidth / ft.unitsPerEm * size + track * size;
  }
  return w - track * size;
}
// Straight text centred on cx, baseline y
function text(fs, str, cx, y, size, track = 0) {
  let x = cx - measure(fs, str, size, track) / 2;
  let d = '';
  for (const ch of str) {
    const ft = pick(fs, ch);
    const g = ft.charToGlyph(ch);
    d += g.getPath(x, y, size).toPathData(3);
    x += g.advanceWidth / ft.unitsPerEm * size + track * size;
  }
  out.push(`<path d="${d}" fill="${INK}"/>`);
}
// Text around a circle (clockwise, upright on top), centred at angle a0 (deg, 0 = top)
function ringText(fs, str, cx, cy, r, size, a0, track = 0) {
  const total = measure(fs, str, size, track);
  let s = -total / 2;
  for (const ch of str) {
    const ft = pick(fs, ch);
    const g = ft.charToGlyph(ch);
    const adv = g.advanceWidth / ft.unitsPerEm * size;
    const mid = s + adv / 2;
    const ang = a0 + (mid / r) * 180 / Math.PI;
    const d = g.getPath(-adv / 2, 0, size).toPathData(3);
    if (d) out.push(`<path transform="translate(${f(cx)} ${f(cy)}) rotate(${f(ang)}) translate(0 ${f(-r)})" d="${d}" fill="${INK}"/>`);
    s += adv + track * size;
  }
}
// Bottom arc text, readable (counter-clockwise), centred at bottom
function ringTextBottom(fs, str, cx, cy, r, size, track = 0) {
  const total = measure(fs, str, size, track);
  let s = -total / 2;
  for (const ch of str) {
    const ft = pick(fs, ch);
    const g = ft.charToGlyph(ch);
    const adv = g.advanceWidth / ft.unitsPerEm * size;
    const mid = s + adv / 2;
    const ang = -(mid / r) * 180 / Math.PI;
    const d = g.getPath(-adv / 2, 0, size).toPathData(3);
    if (d) out.push(`<path transform="translate(${f(cx)} ${f(cy)}) rotate(${f(ang)}) translate(0 ${f(r)})" d="${d}" fill="${INK}"/>`);
    s += adv + track * size;
  }
}
const stroke = (d, w = 0.6, extra = '') => out.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
const fill = (d, extra = '') => out.push(`<path d="${d}" fill="${INK}" ${extra}/>`);
const circle = (cx, cy, r, w) => w ? out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${INK}" stroke-width="${w}"/>`)
                                  : out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${INK}"/>`);

// ---------- motifs ----------
// Grape leaf, stem at origin, pointing "up" (−y), height ~ 1 unit before scale
const LEAF = 'M0 0 C-.05 -.12 -.18 -.18 -.32 -.16 C-.42 -.2 -.5 -.3 -.46 -.42 C-.56 -.46 -.62 -.58 -.52 -.68 C-.5 -.8 -.36 -.84 -.28 -.76 C-.26 -.9 -.16 -1 0 -1.02 C.16 -1 .26 -.9 .28 -.76 C.36 -.84 .5 -.8 .52 -.68 C.62 -.58 .56 -.46 .46 -.42 C.5 -.3 .42 -.2 .32 -.16 C.18 -.18 .05 -.12 0 0 Z';
const LEAF_VEINS = 'M0 0 L0 -.86 M0 -.12 L-.38 -.58 M0 -.12 L.38 -.58 M0 -.04 L-.3 -.2 M0 -.04 L.3 -.2';
function leaf(x, y, s, rot) {
  out.push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s)})">` +
    `<path d="${LEAF}" fill="${INK}"/>` +
    `<path d="${LEAF_VEINS}" fill="none" stroke="#fff" stroke-width="${f(0.45 / s)}" stroke-linecap="round" data-knockout="1"/></g>`);
}
// Grape cluster, top at (x,y), berry radius r
function grapes(x, y, r, rows = [4, 5, 4, 3, 2, 1]) {
  const dy = r * 1.72;
  rows.forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      const bx = x + (k - (n - 1) / 2) * r * 2.02;
      const by = y + i * dy;
      circle(bx, by, r);
      // small highlight knocked out for depth
      out.push(`<circle cx="${f(bx - r * .35)}" cy="${f(by - r * .35)}" r="${f(r * .22)}" fill="#fff" data-knockout="1"/>`);
    }
  });
}
// Spiral tendril starting at (x,y)
function tendril(x, y, r, dir = 1, turns = 1.6, w = 0.45) {
  let d = `M${f(x)} ${f(y)}`;
  const N = 60;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const a = t * turns * 2 * Math.PI;
    const rr = r * (1 - t * .8);
    d += ` L${f(x + dir * (Math.sin(a) * rr))} ${f(y - r + Math.cos(a) * rr)}`;
  }
  stroke(d, w);
}

// ---------- layout (portrait 300 x 350 mm) ----------
const cx = W / 2;

// Frame
const o = 10, i2 = 13.5;
out.push(`<rect x="${o}" y="${o}" width="${W - 2 * o}" height="${H - 2 * o}" fill="none" stroke="${INK}" stroke-width="1.2"/>`);
out.push(`<rect x="${i2}" y="${i2}" width="${W - 2 * i2}" height="${H - 2 * i2}" fill="none" stroke="${INK}" stroke-width="0.4"/>`);
function corner(x, y) {
  const s = 5.5;
  fill(`M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z`);
  out.push(`<path d="M${x} ${y - s * .6} L${x + s * .6} ${y} L${x} ${y + s * .6} L${x - s * .6} ${y} Z" fill="#fff" data-knockout="1"/>`);
  const c = 1.1, l = 2.6;
  fill(`M${x - c / 2} ${y - l} h${c} v${l - c / 2} h${l - c / 2} v${c} h${-(l - c / 2)} v${l - c / 2} h${-c} v${-(l - c / 2)} h${-(l - c / 2)} v${-c} h${l - c / 2} Z`);
}
[[o + 1.75, o + 1.75], [W - o - 1.75, o + 1.75], [o + 1.75, H - o - 1.75], [W - o - 1.75, H - o - 1.75]]
  .forEach(([x, y]) => corner(x, y));

// Logo (traced from the supplied GWA logo), centred
const logoSvg = fs.readFileSync(process.argv[3], 'utf8');
const vb = +logoSvg.match(/viewBox="0 0 ([\d.]+)/)[1];
const inner = logoSvg.slice(logoSvg.indexOf('<g'), logoSvg.lastIndexOf('</g>') + 4)
  .replace(/fill="#000000"/, `fill="${INK}"`);
const D = 182, ly = 152;
out.push(`<g transform="translate(${cx - D / 2} ${ly - D / 2}) scale(${f(D / vb)})">${inner}</g>`);

// Vine garland: symmetric wave from centre outwards at height y
function garland(y, flip) {
  const sgn = flip ? -1 : 1;
  for (const dir of [-1, 1]) {
    const x0 = cx + dir * 8, x1 = cx + dir * 118;
    const N = 80, amp = 5, waves = 1.5, pts = [];
    let d = '';
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const x = x0 + (x1 - x0) * t;
      const yy = y + sgn * Math.sin(t * waves * 2 * Math.PI) * amp * (1 - t * .4);
      pts.push([x, yy]);
      d += (k ? ' L' : 'M') + `${f(x)} ${f(yy)}`;
    }
    stroke(d, 0.9);
    [0.18, 0.52, 0.85].forEach((t, i) => {
      const [x, yy] = pts[Math.round(t * N)];
      leaf(x, yy - sgn * 0.5, 12 * (1 - t * .3), (flip ? 180 : 0) + dir * (i % 2 ? 30 : -30));
    });
    [0.36, 0.99].forEach(t => {
      const [x, yy] = pts[Math.round(t * N)];
      tendril(x, yy + sgn * 4.5, 2.8, dir, 1.4, 0.45);
    });
    [0.68].forEach(t => {
      const [x, yy] = pts[Math.round(t * N)];
      stroke(`M${f(x)} ${f(yy)} L${f(x)} ${f(yy + 3)}`, 0.5);
      grapes(x, yy + 4.5, 1.3, [3, 3, 2, 1]);
    });
  }
  // centre: grape cluster with leaves
  leaf(cx - 3, y - 1, 11, -50);
  leaf(cx + 3, y - 1, 11, 50);
  grapes(cx, y + 3, 2.2, [4, 3, 2, 1]);
}
garland(42, false);

// Tagline block
const dvY = 264;
stroke(`M${cx - 70} ${dvY} L${cx - 6} ${dvY} M${cx + 6} ${dvY} L${cx + 70} ${dvY}`, 0.5);
fill(`M${cx} ${dvY - 2.6} L${cx + 2.6} ${dvY} L${cx} ${dvY + 2.6} L${cx - 2.6} ${dvY} Z`);
circle(cx - 73, dvY, 0.9); circle(cx + 73, dvY, 0.9);
text(SEMI, '8000 წლის ტრადიცია', cx, 284, 9, 0.04);

garland(312, false);

// ---------- output ----------
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>GWA gift box lid ${W}x${H} mm</title>
<g>${out.join('\n')}</g>
</svg>`;
fs.mkdirSync(process.argv[2], { recursive: true });
fs.writeFileSync(path.join(process.argv[2], `gwa-box-lid-${W}x${H}.svg`), svg);
