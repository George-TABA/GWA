// Gift box lid artwork, 350 x 250 mm, one colour, text converted to outlines.
const opentype = require('opentype.js');
const fs = require('fs');
const path = require('path');

const F = 'node_modules/@fontsource/noto-serif-georgian/files/noto-serif-georgian-'; // npm i opentype.js @fontsource/noto-serif-georgian
const fonts = (w) => ['georgian', 'latin'].map(s => { const b = require('fs').readFileSync(`${F}${s}-${w}-normal.woff`); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); });
const BOLD = fonts(700), SEMI = fonts(600);

const W = 350, H = 250, INK = '#000';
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

// ---------- layout ----------
const cx = W / 2;

// Frame: outer thick line, inner thin line
const o = 10, i2 = 13.5;
out.push(`<rect x="${o}" y="${o}" width="${W - 2 * o}" height="${H - 2 * o}" fill="none" stroke="${INK}" stroke-width="1.2"/>`);
out.push(`<rect x="${i2}" y="${i2}" width="${W - 2 * i2}" height="${H - 2 * i2}" fill="none" stroke="${INK}" stroke-width="0.4"/>`);

// Corner ornaments: diamond rosette with small cross (Georgian motif)
function corner(x, y) {
  const s = 5.5;
  fill(`M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z`);
  out.push(`<path d="M${x} ${y - s * .6} L${x + s * .6} ${y} L${x} ${y + s * .6} L${x - s * .6} ${y} Z" fill="#fff" data-knockout="1"/>`);
  const c = 1.1, l = 2.6;
  fill(`M${x - c / 2} ${y - l} h${c} v${l - c / 2} h${l - c / 2} v${c} h${-(l - c / 2)} v${l - c / 2} h${-c} v${-(l - c / 2)} h${-(l - c / 2)} v${-c} h${l - c / 2} Z`);
}
[[o + 1.75, o + 1.75], [W - o - 1.75, o + 1.75], [o + 1.75, H - o - 1.75], [W - o - 1.75, H - o - 1.75]]
  .forEach(([x, y]) => corner(x, y));

// Medallion
const my = 88, R = 52;
circle(cx, my, R, 1.0);
circle(cx, my, R - 1.6, 0.35);
circle(cx, my, R - 11, 0.6);
// ring text
ringText(SEMI, 'ღვინის ალიანსი', cx, my, R - 8.6, 5.6, 0, 0.06);
ringTextBottom(SEMI, 'GEORGIA', cx, my, R - 4.0, 5.0, 0.28);
// separators on the ring (left & right)
[-90, 90].forEach(a => {
  const rad = a * Math.PI / 180, rr = R - 6.3;
  const x = cx + Math.sin(rad) * rr, y = my - Math.cos(rad) * rr;
  fill(`M${f(x)} ${f(y - 2)} L${f(x + 2)} ${f(y)} L${f(x)} ${f(y + 2)} L${f(x - 2)} ${f(y)} Z`);
});
[-118, 118, -62, 62].forEach(a => {
  const rad = a * Math.PI / 180, rr = R - 6.3;
  circle(cx + Math.sin(rad) * rr, my - Math.cos(rad) * rr, 0.7);
});

// Centre: grape cluster with two leaves and tendril
const gy = my - 5;
stroke(`M${cx} ${gy - 6} C${cx - 1} ${gy - 10} ${cx + 3} ${gy - 13} ${cx + 1} ${gy - 17}`, 1.0);
leaf(cx - 4, gy - 9, 15, -55);
leaf(cx + 4, gy - 10, 13, 50);
tendril(cx + 2, gy - 16, 4, 1, 1.5, 0.5);
grapes(cx, gy, 2.8);

// Side vines from medallion to the frame
function vine(dir) {
  const x0 = cx + dir * (R + 3), x1 = cx + dir * 150;
  const yb = my;
  let d = `M${f(x0)} ${yb}`;
  const N = 80, amp = 6, waves = 2;
  const pts = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const x = x0 + (x1 - x0) * t;
    const y = yb + Math.sin(t * waves * 2 * Math.PI) * amp * (1 - t * .35);
    pts.push([x, y]);
    if (k) d += ` L${f(x)} ${f(y)}`;
  }
  stroke(d, 0.9);
  // leaves at crests, tendrils at troughs, little grapes
  [[0.25, -1], [0.75, -1]].forEach(([t, side]) => {
    const [x, y] = pts[Math.round(t * N)];
    leaf(x, y - 0.5, 13 * (1 - t * .25), dir * (t < .5 ? -25 : 25));
  });
  [[0.5, 1], [0.98, 1]].forEach(([t]) => {
    const [x, y] = pts[Math.round(t * N)];
    tendril(x, y + 5, 3, dir, 1.4, 0.45);
  });
  [0.08, 0.58].forEach(t => {
    const [x, y] = pts[Math.round(t * N)];
    stroke(`M${f(x)} ${f(y)} L${f(x)} ${f(y + 3)}`, 0.5);
    grapes(x, y + 4.5, 1.3, [3, 3, 2, 1]);
  });
}
vine(-1); vine(1);

// Title block
text(BOLD, 'ღვინის ალიანსი', cx, 170, 17);
text(SEMI, 'GEORGIAN  WINE  ALLIANCE', cx, 186, 6.2, 0.22);

// Divider with small diamond
const dvY = 197;
stroke(`M${cx - 60} ${dvY} L${cx - 6} ${dvY} M${cx + 6} ${dvY} L${cx + 60} ${dvY}`, 0.5);
fill(`M${cx} ${dvY - 2.6} L${cx + 2.6} ${dvY} L${cx} ${dvY + 2.6} L${cx - 2.6} ${dvY} Z`);
circle(cx - 63, dvY, 0.9); circle(cx + 63, dvY, 0.9);

text(SEMI, '8000 წლის ტრადიცია', cx, 215, 7, 0.04);

// ---------- output ----------
const body = out.join('\n');
const svg = (bg, ink) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>GWA gift box lid 350x250 mm</title>
${bg}
<g>${body.replaceAll(INK, ink).replaceAll('"#fff"', `"${bg ? 'url(#wood)' : '#fff'}"`)}</g>
</svg>`;

const dest = process.argv[2];
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, 'gwa-box-lid-350x250.svg'), svg('', '#000'));
module.exports = { body, W, H };
