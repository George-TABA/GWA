// Clean outline drawing of the Uplistsikhe Estate chateau, in sketch pixel coords (x 0..640, y ~40..262)
module.exports = function chateau() {
  const L = []; // [d, weight] weight: 1 main, 0.7 detail
  const P = (d, w = 1) => L.push([d, w]);
  const rect = (x1, y1, x2, y2, w) => P(`M${x1} ${y1} H${x2} V${y2} H${x1} Z`, w);
  const line = (x1, y1, x2, y2, w) => P(`M${x1} ${y1} L${x2} ${y2}`, w);

  // occluders for background lines
  const occ = [[46,132,156,200],[163,96,247,200],[223,131,322,200],[316,133,534,200],[391,41,462,200],
               [438,57,482,200],[540,52,562,200],[531,116,619,200],[150,140,170,200],[200,138,228,200]];
  const hidden = (x, y) => occ.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  function bgLine(fy, x0, x1, w = 0.6) {
    let d = '', on = false;
    for (let x = x0; x <= x1; x += 2) {
      const y = fy(x);
      if (hidden(x, y)) { on = false; continue; }
      d += (on ? ' L' : ' M') + `${x} ${y.toFixed(1)}`; on = true;
    }
    if (d) P(d.trim(), w);
  }
  // distant hills
  bgLine(x => 92 + 18 * Math.sin(x / 120) - x * 0.03, 30, 625, 0.75);
  bgLine(x => 118 + 10 * Math.sin(x / 80 + 1) - x * 0.02, 40, 625, 0.55);

  // ground
  line(30, 198, 632, 198, 1.1);

  // left gazebo
  P('M50 166 Q101 136 152 166 Z'); rect(50, 166, 152, 170, 0.8);
  line(101, 141, 101, 135, 0.8); P('M101 133.5 m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0', 0.7);
  [68, 84, 118, 134].forEach(x => line(101, 142, x, 166, 0.6));
  [56, 74, 92, 110, 128, 146].forEach(x => P(`M${x} 170 V196`, 0.9));
  line(56, 184, 146, 184, 0.6); rect(52, 195, 150, 198, 0.8);

  // small firs
  const fir = (x, top, base, hw) => {
    let d = `M${x} ${top}`; const n = 4;
    for (let i = 1; i <= n; i++) { const y = top + (base - top) * i / n, w = hw * i / n;
      d += ` L${x + w} ${y} L${x + w * 0.45} ${y - (base - top) / n * 0.35}`; }
    d += ` L${x - hw * 0.45} ${base - (base - top) / n * 0.35}`;
    for (let i = n; i >= 1; i--) { const y = top + (base - top) * i / n, w = hw * i / n;
      d += ` L${x - w} ${y}` + (i > 1 ? ` L${x - w * 0.45 * (i - 1) / i * 1.2} ${y - (base - top) / n}` : ''); }
    P(d + ' Z', 0.7); line(x, base, x, 198, 0.7);
  };
  fir(160, 150, 193, 8); fir(214, 146, 192, 10);

  // left two-storey block + rooftop pergola
  P('M165 198 V115 H225 V135'); rect(185, 130, 199, 151, 0.8); line(192, 130, 192, 151, 0.5);
  rect(185, 170, 199, 188, 0.8); line(192, 170, 192, 188, 0.5);
  rect(163, 98, 245, 101, 0.8);
  [168, 194, 220].forEach(x => line(x, 101, x, 115, 0.8)); line(242, 101, 242, 135, 0.8);
  [176, 186, 202, 212, 230].forEach(x => line(x, 98, x, 101, 0.5));
  // masonry hints
  [[170,123,178],[205,126,214],[170,160,180],[206,178,216],[172,193,182]].forEach(([a,y,b]) => line(a, y, b, y, 0.45));

  // lower wall with door and arched gate
  P('M225 135 H322'); rect(234, 160, 254, 198, 0.9); [241, 247].forEach(x => line(x, 160, x, 198, 0.45));
  P('M274 198 V180 A20 20 0 0 1 314 180 V198');
  P('M278 198 V180 A16 16 0 0 1 310 180 V198', 0.6); line(294, 164, 294, 198, 0.6);
  [[260,145,270],[300,150,310],[258,185,268]].forEach(([a,y,b]) => line(a, y, b, y, 0.45));
  rect(316, 128, 322, 198, 0.8);

  // veranda building: upper railings, eave, columns
  const rail = (x1, x2) => { line(x1, 137, x2, 137, 0.8); line(x1, 140, x2, 140, 0.5);
    for (let x = x1 + 4; x < x2; x += 4.5) line(x, 140, x, 152, 0.45); };
  rail(322, 395); rail(460, 527);
  rect(318, 152, 532, 158, 0.9);
  [326, 344, 364, 384, 404, 424, 446, 468, 490, 510, 528].forEach(x => line(x, 158, x, 197, 0.85));
  [[332,340],[350,360],[370,380],[410,420],[430,440]].forEach(([a, b]) => { // doors/windows behind
    P(`M${a} 197 V172 Q${(a + b) / 2} 166 ${b} 172 V197`, 0.5); });
  line(320, 164, 530, 164, 0.45);
  // qvevri jars in front
  const qv = (x, h) => P(`M${x - 4} ${198 - h} Q${x - 9} ${198 - h * .55} ${x - 2} 198 H${x + 2} Q${x + 9} ${198 - h * .55} ${x + 4} ${198 - h} Z`, 0.75);
  qv(452, 16); qv(477, 13); qv(498, 11);

  // tower
  P('M395 137 V45 H437 L458 137'); rect(392, 42, 440, 45, 0.8);
  rect(409, 68, 421, 90, 0.85); rect(409, 115, 421, 137, 0.85);
  [[400,58,410],[425,100,435],[399,105,407],[428,62,434]].forEach(([a,y,b]) => line(a, y, b, y, 0.45));
  // stacked balcony frame
  P('M441 61 H479 V152', 0.9); line(441, 65, 479, 65, 0.6);
  [100, 104].forEach(y => line(449, y, 479, y, 0.6)); line(452, 126, 479, 126, 0.6);
  line(470, 65, 470, 152, 0.6);
  for (let x = 458; x < 479; x += 4) line(x, 104, x, 115, 0.4);

  // chimney
  rect(504, 122, 512, 137, 0.8); rect(502, 119, 514, 122, 0.8);

  // cypress
  P('M551 54 C557 85 560 115 559 142 L543 142 C542 115 545 85 551 54 Z', 0.85);
  P('M551 62 C549 90 548 115 548 140', 0.4); P('M552 70 C555 100 556 120 555 140', 0.4);

  // right gazebo
  P('M533 152 Q575 124 617 152 Z'); rect(533, 152, 617, 156, 0.8);
  line(575, 128, 575, 121, 0.8); P('M575 119.5 m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0', 0.7);
  [552, 564, 586, 598].forEach(x => line(575, 128, x, 152, 0.55));
  [540, 556, 594, 610].forEach(x => line(x, 156, x, 197, 0.85));
  line(540, 184, 610, 184, 0.55);

  // vineyard rows (perspective: wider spacing further down)
  [[209, 46, 618, 13, 7], [228, 36, 624, 16, 9], [250, 26, 630, 20, 11]].forEach(([y, x0, x1, step, h]) => {
    line(x0, y, x1, y, 0.7);
    let d = '';
    for (let x = x0; x + step <= x1 + .1; x += step) {
      line(x, y, x, y - h, 0.55);
      d += `${d ? '' : `M${x} ${y - h * .55}`} Q${x + step / 2} ${y - h * 1.15} ${x + step} ${y - h * .55}`;
    }
    P(d, 0.6);
  });
  return L;
};
