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

// ---------- Uplistsikhe Estate lid, portrait 300 x 350 mm ----------
const load = (p) => { const b = fs.readFileSync(p); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const MARC = [load('node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff')];
const CIN = [load('node_modules/@fontsource/cinzel/files/cinzel-latin-400-normal.woff')];
const CINB = [load('node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff')];
const GEO = SEMI;
const cx = W / 2;
const [birdFile, sceneFile, dest] = process.argv.slice(2);

function embed(file, x, y, w) {
  const s = fs.readFileSync(file, 'utf8');
  const [, , vw, vh] = s.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const inner = s.slice(s.indexOf('<g'), s.lastIndexOf('</g>') + 4).replace(/fill="#000000"/, `fill="${INK}"`);
  const k = w / vw;
  out.push(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${inner}</g>`);
  return vh * k;
}

// Frame
const o = 10, i2 = 13.5;
out.push(`<rect x="${o}" y="${o}" width="${W - 2 * o}" height="${H - 2 * o}" fill="none" stroke="${INK}" stroke-width="1"/>`);
out.push(`<rect x="${i2}" y="${i2}" width="${W - 2 * i2}" height="${H - 2 * i2}" fill="none" stroke="${INK}" stroke-width="0.35"/>`);
[[o, o], [W - o, o], [o, H - o], [W - o, H - o]].forEach(([x, y]) => {
  const s = 4;
  fill(`M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z`);
  out.push(`<circle cx="${x}" cy="${y}" r="1.3" fill="#fff"/>`);
});

text(MARC, 'ESTATE BOTTLED', cx, 36, 5.5, 0.2);

// Bird (traced from label) + feather knock-out lines to echo the original detail
const bw = 46, bx = cx - bw / 2, by = 43;
const bh = embed(birdFile, bx, by, bw);
const P = (u, v) => `${f(bx + u * bw)} ${f(by + v * bh)}`;
const ko = (d, w = 0.55) => out.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/>`);
const hub = [0.66, 0.66];
[[0.50, 0.30], [0.58, 0.16], [0.70, 0.12], [0.82, 0.16], [0.92, 0.30]].forEach(([u, v]) =>
  ko(`M${P(hub[0] + (u - hub[0]) * .25, hub[1] + (v - hub[1]) * .25)} L${P(hub[0] + (u - hub[0]) * .9, hub[1] + (v - hub[1]) * .9)}`));
ko(`M${P(0.66, 0.62)} C${P(0.75, 0.50)} ${P(0.90, 0.48)} ${P(0.95, 0.58)}`, 0.5);
ko(`M${P(0.30, 0.52)} C${P(0.36, 0.72)} ${P(0.50, 0.86)} ${P(0.66, 0.84)}`, 0.6);
circle(bx + 0.14 * bw, by + 0.13 * bh, 0); // placeholder no-op
text(CINB, 'MMXX', cx, by + bh + 9, 8.5, 0.06);

text(MARC, 'UPLISTSIKHE ESTATE', cx, 108, 15, 0.09);
text(GEO, 'ტანა ქვევრის', cx, 124, 9.5);
text(CIN, 'TANA QVEVRI', cx, 137, 8, 0.08);

// Estate illustration (traced from label)
const sw = 262;
embed(sceneFile, cx - sw / 2, 142, sw);

text(GEO, 'ქარვისფერი მშრალი', cx, 283, 8.5);
text(CIN, 'DRY AMBER WINE', cx, 297, 7, 0.12);
const dvY = 307;
stroke(`M${cx - 45} ${dvY} L${cx - 5} ${dvY} M${cx + 5} ${dvY} L${cx + 45} ${dvY}`, 0.4);
fill(`M${cx} ${dvY - 2} L${cx + 2} ${dvY} L${cx} ${dvY + 2} L${cx - 2} ${dvY} Z`);
text(MARC, 'PRODUCT OF GEORGIA', cx, 322, 5.5, 0.25);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>Uplistsikhe Estate gift box lid ${W}x${H} mm</title>
<g>${out.join('\n').replace(/<circle[^>]*r="0"\/>/, '')}</g>
</svg>`;
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, `uplistsikhe-box-lid-${W}x${H}.svg`), svg);
