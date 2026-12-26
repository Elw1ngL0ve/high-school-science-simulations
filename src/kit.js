// Drawing tools for the plain left-hand page of the practical file. The page is always 800 wide and 450 high.
// Common options: fill, color (outline, null for none), w (line width), dash, alpha.
export const W = 800, H = 450;
export const C = {
  ink: '#1b2f8a', lead: '#3a3f47', soft: '#6f7884', faint: '#d3dae1', paper: '#fbfcfa', white: '#ffffff', black: '#20242a',
  glass: '#e6f1f6', water: '#b9dcee', wood: '#dcbd8f', metal: '#b9c2cc', brass: '#c99a3b', copper: '#b8693d',
  red: '#c8324b', orange: '#e07b2a', yellow: '#f2c53d', green: '#2f8f5b', blue: '#2f6fd0', violet: '#7a4fb5', pink: '#e27aa8',
};
const rad = d => (d * Math.PI) / 180;
const near = (q, step) => Math.abs(q / step - Math.round(q / step)) < 1e-6;
const short = q => String(+q.toPrecision(4));

export function kit(c) {
  const paint = (o, outline = C.lead) => {
    if (o.fill) { c.globalAlpha = o.alpha ?? 1; c.fillStyle = o.fill; c.fill(); c.globalAlpha = 1; }
    const color = o.color === undefined ? outline : o.color;
    if (color) { c.strokeStyle = color; c.lineWidth = o.w ?? 2; c.setLineDash(o.dash ?? []); c.stroke(); c.setLineDash([]); }
  };
  const k = { C, W, H, rad };

  // Basic marks. Angles are in degrees, clockwise from the right.
  k.text = (t, x, y, o = {}) => {
    c.save(); c.translate(x, y); if (o.angle) c.rotate(rad(o.angle));
    c.font = `${o.bold ? 600 : 400} ${o.size ?? 17}px "Segoe UI", "Noto Sans", system-ui, sans-serif`;
    c.textAlign = o.align ?? 'left'; c.textBaseline = 'middle'; c.fillStyle = o.color ?? C.lead; c.fillText(String(t), 0, 0); c.restore();
  };
  k.poly = (pts, o = {}) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (o.close) c.closePath(); c.lineJoin = 'round'; c.lineCap = 'round'; paint(o); };
  k.line = (x1, y1, x2, y2, o = {}) => k.poly([[x1, y1], [x2, y2]], o);
  k.rect = (x, y, w, h, o = {}) => { c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 0); paint(o); };
  k.circle = (x, y, r, o = {}) => { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); paint(o); };
  k.ellipse = (x, y, rx, ry, o = {}) => { c.beginPath(); c.ellipse(x, y, rx, ry, rad(o.angle ?? 0), 0, 2 * Math.PI); paint(o); };
  k.arc = (x, y, r, from, to, o = {}) => { c.beginPath(); c.arc(x, y, r, rad(from), rad(to), !!o.back); paint(o); };
  k.arrow = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1), n = o.head ?? 11, color = o.color ?? C.ink;
    if (Math.hypot(x2 - x1, y2 - y1) < 1) return;
    k.line(x1, y1, x2, y2, { ...o, color });
    k.poly([[x2, y2], [x2 - n * Math.cos(a - 0.4), y2 - n * Math.sin(a - 0.4)], [x2 - n * Math.cos(a + 0.4), y2 - n * Math.sin(a + 0.4)]], { close: true, fill: color, color: null });
  };
  // A name with a thin pointer to a part of the apparatus.
  k.label = (t, x, y, toX, toY, o = {}) => { const left = toX < x; k.line(x + (left ? -5 : 5), y, toX, toY, { color: C.soft, w: 1 }); k.text(t, x, y, { align: left ? 'left' : 'right', color: C.soft, ...o }); };
  k.inside = (x, y, w, h, draw) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(); c.restore(); };
  // Magnifying glass: shows what draw() puts around (px, py), enlarged, in a circle at (x, y).
  k.zoom = (x, y, r, times, px, py, draw) => {
    k.circle(x, y, r, { fill: C.paper, color: null });
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.clip(); c.translate(x, y); c.scale(times, times); c.translate(-px, -py); draw(); c.restore();
    k.circle(x, y, r, { w: 4, color: C.soft });
  };

  // Scales and meters. The student reads these, so never print the value beside them.
  // min may be larger than max, for a scale that starts at the top.
  k.scale = (x, y, len, min, max, o = {}) => {
    const step = o.step ?? 1, big = o.big ?? step * 10, side = o.side ?? 1, v = o.vertical, thick = o.thick ?? (v ? 46 : 34);
    const at = q => (v ? y + len - ((q - min) / (max - min)) * len : x + ((q - min) / (max - min)) * len);
    if (o.body !== null) v ? k.rect(side > 0 ? x : x - thick, y, thick, len, { fill: o.body ?? '#f5e7c8', w: 1 }) : k.rect(x, side > 0 ? y : y - thick, len, thick, { fill: o.body ?? '#f5e7c8', w: 1 });
    for (let i = 0; i <= Math.round(Math.abs(max - min) / step); i++) {
      const q = min + i * step * Math.sign(max - min), n = near(q, big) ? 14 : near(q, big / 2) ? 10 : 6, p = at(q);
      v ? k.line(x, p, x + side * n, p, { w: 1 }) : k.line(p, y, p, y + side * n, { w: 1 });
      if (near(q, big)) v ? k.text(short(q), x + side * 17, p, { size: 14, align: side > 0 ? 'left' : 'right' }) : k.text(short(q), p, y + side * 24, { size: 14, align: 'center' });
    }
    return at;
  };
  // Close-up of an upright scale with the liquid level or pointer at value.
  k.eyepiece = (x, y, r, value, o = {}) => {
    const step = o.step ?? 0.1, big = o.big ?? step * 10, span = o.span ?? step * 9, down = o.down ? 1 : -1, py = q => y + down * ((q - value) / span) * r;
    k.circle(x, y, r, { fill: C.white, color: null });
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.clip();
    if (o.liquid) k.rect(x - r, y, 2 * r, r, { fill: o.liquid, color: null, alpha: 0.55 });
    for (let i = Math.floor((value - span) / step); i <= Math.ceil((value + span) / step); i++) {
      const q = i * step, n = near(q, big) ? 34 : near(q, big / 2) ? 24 : 15;
      if (q < (o.min ?? -Infinity) - 1e-9) continue;
      k.line(x - r * 0.45, py(q), x - r * 0.45 + n, py(q), { w: 1.5 });
      if (near(q, big)) k.text(short(q), x - r * 0.45 + 42, py(q), { size: 17, bold: true });
    }
    k.line(x - r, y, x + r, y, { color: C.red, w: 1.5 });
    c.restore(); k.circle(x, y, r, { w: 4, color: C.soft });
  };
  // Dial meter centred at (x, y).
  k.meter = (x, y, value, max, unit, o = {}) => {
    const r = o.r ?? 66, min = o.min ?? 0, div = o.div ?? 5, sub = o.sub ?? 5, py = y + r * 0.5;
    const a = q => rad(210 + (120 * (q - min)) / (max - min)), P = (q, d) => [x + d * Math.cos(a(q)), py + d * Math.sin(a(q))];
    k.rect(x - r - 14, y - r * 0.85, 2 * r + 28, r * 1.75, { fill: C.white, r: 8 });
    for (let i = 0; i <= div * sub; i++) {
      const q = min + ((max - min) * i) / (div * sub), main = i % sub === 0;
      k.line(...P(q, r), ...P(q, r - (main ? 12 : 7)), { w: main ? 2 : 1 });
      if (main) k.text(short(q), ...P(q, r - 23), { size: 14, align: 'center' });
    }
    k.line(x, py, ...P(Math.max(min - (max - min) * 0.03, Math.min(max * 1.03, value)), r - 4), { color: C.red, w: 2 });
    k.circle(x, py, 5, { fill: C.lead }); k.text(unit, x, py + 14, { align: 'center', bold: true });
    return { left: [x - r - 14, y], right: [x + r + 14, y] };
  };
  k.digital = (x, y, value, unit = '', o = {}) => { const w = o.width ?? 120; k.rect(x - w / 2, y - 20, w, 40, { fill: '#dfe9d8', r: 6 }); k.text(`${value} ${unit}`.trim(), x, y, { size: 21, bold: true, align: 'center', color: C.black }); };
  k.clock = (x, y, seconds, o = {}) => {
    const r = o.r ?? 42; k.rect(x - 6, y - r - 14, 12, 14, { fill: C.metal }); k.circle(x, y, r, { fill: C.white, w: 3 });
    for (let i = 0; i < 12; i++) k.line(x + (r - 7) * Math.cos(rad(i * 30)), y + (r - 7) * Math.sin(rad(i * 30)), x + (r - 2) * Math.cos(rad(i * 30)), y + (r - 2) * Math.sin(rad(i * 30)), { w: 1 });
    k.line(x, y, x + (r - 10) * Math.cos(rad(seconds * 6 - 90)), y + (r - 10) * Math.sin(rad(seconds * 6 - 90)), { color: C.red });
    k.digital(x, y + r + 26, seconds.toFixed(o.dp ?? 1), 's', { width: 100 });
  };
  k.thermometer = (x, y, h, value, min, max, o = {}) => {
    const at = q => y + h - 26 - ((q - min) / (max - min)) * (h - 40), top = at(Math.max(min, Math.min(max, value)));
    k.rect(x - 7, y, 14, h - 14, { fill: C.white, r: 7 }); k.rect(x - 2.5, top, 5, y + h - 14 - top, { fill: C.red, color: null }); k.circle(x, y + h - 10, 11, { fill: C.red });
    const step = o.step ?? 2, big = o.big ?? 20;
    for (let i = 0; i <= Math.round((max - min) / step); i++) { const q = min + i * step; k.line(x + 7, at(q), x + (near(q, big) ? 17 : 12), at(q), { w: 1 }); if (near(q, big)) k.text(short(q), x + 21, at(q), { size: 14 }); }
  };
  // Vernier callipers, reading in mm, least count 0.1 mm. px = screen size of 1 mm.
  k.vernier = (x, y, reading, o = {}) => {
    const px = o.px ?? 22, from = Math.max(0, Math.floor(reading) - 3), n = o.count ?? 18, X = q => x + (q - from) * px;
    k.rect(x - 12, y - 46, n * px + 24, 46, { fill: '#e7ebef' });
    for (let i = 0; i <= n; i++) { const q = from + i, big = q % 10 === 0; k.line(X(q), y, X(q), y - (big ? 24 : q % 5 === 0 ? 18 : 12), { w: 1.5 }); if (big) k.text(q / 10, X(q), y - 34, { size: 16, align: 'center', bold: true }); }
    k.text('cm', X(Math.ceil(from / 10) * 10 + 5), y - 34, { size: 14, align: 'center' }); // half-way between two numbers, so it never covers one
    k.rect(X(reading) - 8, y, 9 * px + 16, 42, { fill: '#f6f8fa' });
    for (let i = 0; i <= 10; i++) { const p = X(reading + i * 0.9); k.line(p, y, p, y + (i % 5 ? 11 : 17), { w: 1.5 }); if (i % 5 === 0) k.text(i, p, y + 29, { size: 15, align: 'center' }); }
  };
  // Screw gauge, reading in mm, pitch 1 mm, 100 divisions, least count 0.01 mm.
  k.screw = (x, y, reading, o = {}) => {
    const px = o.px ?? 26, from = Math.max(0, Math.floor(reading) - 4), X = q => x + 20 + (q - from) * px, edge = X(Math.max(from, reading)), turn = ((reading % 1) + 1) % 1 * 100;
    k.rect(x, y - 28, edge - x, 56, { fill: '#e7ebef' }); k.line(x, y, edge, y, { w: 1.5 });
    for (let q = from; q <= reading + 1e-9; q++) { k.line(X(q), y, X(q), y - (q % 5 ? 10 : 16), { w: 1.5 }); if (q % 5 === 0) k.text(q, X(q), y + 13, { size: 15, align: 'center' }); }
    k.rect(edge, y - 62, 118, 124, { fill: '#f6f8fa', r: 4 });
    k.inside(edge, y - 60, 118, 120, () => { for (let i = Math.floor(turn) - 7; i <= turn + 7; i++) { const p = y - (i - turn) * 9.5, d = ((i % 100) + 100) % 100; k.line(edge, p, edge + (d % 5 ? 13 : 22), p, { w: 1.5 }); if (d % 5 === 0) k.text(d, edge + 28, p, { size: 16 }); } });
  };

  // Glassware and heat. (x, y) is the bottom centre. level is 0 to 1.
  k.beaker = (x, y, w, h, o = {}) => {
    const l = (o.level ?? 0) * (h - 8);
    if (l > 0) k.rect(x - w / 2 + 2, y - l - 2, w - 4, l, { fill: o.liquid ?? C.water, color: null, alpha: o.alpha ?? 0.85 });
    k.poly([[x - w / 2 - 5, y - h], [x - w / 2, y - h + 7], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h]]);
    if (o.label) k.text(o.label, x, y + 17, { align: 'center' });
  };
  k.flask = (x, y, size, o = {}) => {
    const n = size * 0.14, top = y - size, neck = y - size * 0.68, b = size * 0.42, l = Math.min(0.95, o.level ?? 0) * (y - neck), half = b - (b - n) * (l / (y - neck));
    if (l > 0) k.poly([[x - b, y], [x - half, y - l], [x + half, y - l], [x + b, y]], { close: true, fill: o.liquid ?? C.water, color: null, alpha: 0.85 });
    k.poly([[x - n, top], [x - n, neck], [x - b, y], [x + b, y], [x + n, neck], [x + n, top]]);
    if (o.label) k.text(o.label, x, y + 17, { align: 'center' });
  };
  k.tube = (x, y, h, o = {}) => {
    const r = o.r ?? 14, l = (o.level ?? 0) * (h - r);
    const body = (top, opt) => { c.beginPath(); c.moveTo(x - r, top); c.lineTo(x - r, y - r); c.arc(x, y - r, r, Math.PI, 0, true); c.lineTo(x + r, top); paint(opt); };
    if (l > 0) body(y - r - l, { fill: o.liquid ?? C.water, color: null, alpha: 0.85 });
    if (o.solid) { c.beginPath(); c.arc(x, y - r, r - 1, 0, Math.PI); paint({ fill: o.solid, color: null }); }
    body(y - h, {}); if (o.label) k.text(o.label, x, y + 17, { align: 'center' });
  };
  // Burette with zero at the top. used = mL run out.
  k.burette = (x, y, h, used, o = {}) => {
    const max = o.max ?? 50, at = q => y + 12 + (q / max) * (h - 60);
    k.rect(x - 9, at(Math.min(used, max)), 18, y + h - 46 - at(Math.min(used, max)), { fill: o.liquid ?? C.water, color: null, alpha: 0.9 });
    k.poly([[x - 9, y], [x - 9, y + h - 42], [x - 3, y + h - 34], [x - 3, y + h]]); k.poly([[x + 9, y], [x + 9, y + h - 42], [x + 3, y + h - 34], [x + 3, y + h]]);
    for (let q = 0; q <= max; q += 2) { k.line(x + 9, at(q), x + (q % 10 ? 3 : -2), at(q), { w: 1 }); if (q % 10 === 0) k.text(q, x + 14, at(q), { size: 14 }); }
    k.rect(x - 13, y + h - 30, 26, 8, { fill: C.brass }); return at;
  };
  k.flame = (x, y, size = 40, t = 0) => { const f = size * (1 + 0.06 * Math.sin(t * 11)); for (const [n, color] of [[1, '#5a8fe0'], [0.55, '#cfe2ff']]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - f * 0.42 * n, y - f * 0.35 * n, x, y - f * n); c.quadraticCurveTo(x + f * 0.42 * n, y - f * 0.35 * n, x, y); paint({ fill: color, color: null }); } };
  k.burner = (x, y, on, t = 0) => { k.rect(x - 24, y - 8, 48, 8, { fill: C.metal }); k.rect(x - 7, y - 46, 14, 38, { fill: C.metal }); if (on) k.flame(x, y - 46, 42, t); };

  // Stands, mechanics, circuits and optics.
  k.bench = (y = 410) => { k.rect(-4, y, W + 8, H - y + 8, { fill: '#e4ddd0', color: null }); k.line(0, y, W, y, { w: 2 }); };
  k.stand = (x, top, base, armTo, armY = top + 12) => { k.rect(x - 42, base - 10, 84, 10, { fill: C.metal }); k.rect(x - 4, top, 8, base - top - 10, { fill: C.metal }); if (armTo !== undefined) k.rect(Math.min(x, armTo), armY - 4, Math.abs(armTo - x), 8, { fill: C.metal }); };
  k.spring = (x1, y1, x2, y2, turns = 10, width = 12, o = {}) => { const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), pts = [[x1, y1]]; for (let i = 0; i < turns * 2; i++) { const d = (L * (i + 0.5)) / (turns * 2), side = i % 2 ? width : -width; pts.push([x1 + d * Math.cos(a) - side * Math.sin(a), y1 + d * Math.sin(a) + side * Math.cos(a)]); } k.poly([...pts, [x2, y2]], o); };
  k.weight = (x, y, w, h, label, o = {}) => { k.rect(x - w / 2, y, w, h, { fill: o.fill ?? C.brass, r: 3 }); if (label) k.text(label, x, y + h / 2, { align: 'center', size: 15, color: o.text ?? C.black }); };
  k.wire = (pts, o = {}) => k.poly(pts, { color: C.lead, w: 2, ...o });
  k.cell = (x, y, label) => { k.rect(x - 12, y - 14, 24, 28, { fill: C.paper, color: null }); k.line(x - 7, y - 18, x - 7, y + 18); k.line(x + 7, y - 9, x + 7, y + 9, { w: 5 }); k.wire([[x - 12, y], [x - 7, y]]); k.wire([[x + 7, y], [x + 12, y]]); k.text('+', x - 17, y - 14, { align: 'center', size: 15 }); if (label) k.text(label, x, y + 31, { align: 'center' }); };
  k.resistor = (x, y, label, o = {}) => { const w = o.width ?? 64; k.rect(x - w / 2, y - 10, w, 20, { fill: o.fill ?? C.white }); if (label) k.text(label, x, y - 23, { align: 'center' }); };
  k.key = (x, y, closed, label = 'K') => { k.rect(x - 22, y - 12, 44, 24, { fill: C.paper, color: null }); k.circle(x - 16, y, 4, { fill: C.lead }); k.circle(x + 16, y, 4, { fill: C.lead }); k.line(x - 16, y, x + 15, closed ? y : y - 18, { w: 3 }); k.text(label, x, y + 20, { align: 'center' }); };
  k.bulb = (x, y, glow = 0) => { if (glow > 0) k.circle(x, y, 26, { fill: C.yellow, color: null, alpha: Math.min(0.75, glow * 0.75) }); k.circle(x, y, 15, { fill: glow > 0 ? '#fff3b0' : C.white }); k.line(x - 10, y - 10, x + 10, y + 10, { w: 1.5 }); k.line(x - 10, y + 10, x + 10, y - 10, { w: 1.5 }); };
  k.lens = (x, y, h, kind = 'convex') => { const b = Math.min(18, h * 0.16) * (kind === 'convex' ? 1 : -1), e = kind === 'convex' ? 2 : 12; c.beginPath(); c.moveTo(x - e, y - h / 2); c.lineTo(x + e, y - h / 2); c.quadraticCurveTo(x + e + b, y, x + e, y + h / 2); c.lineTo(x - e, y + h / 2); c.quadraticCurveTo(x - e - b, y, x - e, y - h / 2); paint({ fill: C.glass }); };
  // Mirror facing left. The hatched side is the back.
  k.mirror = (x, y, h, kind = 'concave') => { const b = kind === 'plane' ? 0 : (kind === 'concave' ? 1 : -1) * h * 0.14, X = q => x - b * q * q; for (const back of [1, 0]) { c.beginPath(); for (let i = -10; i <= 10; i++) { const q = i / 10; i === -10 ? c.moveTo(X(q) + back * 5, y + (q * h) / 2) : c.lineTo(X(q) + back * 5, y + (q * h) / 2); } paint(back ? { color: C.soft, w: 5, dash: [2, 5] } : { w: 3 }); } };
  k.ray = (pts, o = {}) => { const color = o.color ?? C.red; k.poly(pts, { w: 2, ...o, color }); if (o.arrow !== false) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 30) k.arrow(m[0], m[1], m[0] + ((b[0] - a[0]) / L) * 9, m[1] + ((b[1] - a[1]) / L) * 9, { color, w: 1 }); } };

  // Axes. Returns helpers that take real values, not pixels.
  k.graph = (x, y, w, h, o) => {
    const { xmin, xmax, ymin, ymax } = o, X = q => x + ((q - xmin) / (xmax - xmin)) * w, Y = q => y + h - ((q - ymin) / (ymax - ymin)) * h, nx = o.nx ?? 5, ny = o.ny ?? 4;
    k.rect(x, y, w, h, { fill: C.white, color: null });
    for (let i = 0; i <= nx; i++) { const q = xmin + ((xmax - xmin) * i) / nx; k.line(X(q), y, X(q), y + h, { color: C.faint, w: 1 }); if (o.numbers !== false) k.text(short(q), X(q), y + h + 13, { size: 14, align: 'center' }); }
    for (let i = 0; i <= ny; i++) { const q = ymin + ((ymax - ymin) * i) / ny; k.line(x, Y(q), x + w, Y(q), { color: C.faint, w: 1 }); if (o.numbers !== false) k.text(short(q), x - 7, Y(q), { size: 14, align: 'right' }); }
    const x0 = X(Math.max(xmin, Math.min(xmax, 0))), y0 = Y(Math.max(ymin, Math.min(ymax, 0)));
    k.line(x0, y, x0, y + h); k.line(x, y0, x + w, y0);
    if (o.xlabel) k.text(o.xlabel, x + w / 2, y + h + 33, { align: 'center', size: 15 }); if (o.ylabel) k.text(o.ylabel, x, y - 14, { size: 15 });
    const cut = f => k.inside(x, y, w, h, f), pts = (f, a, b) => { const list = []; for (let i = 0; i <= 160; i++) { const q = a + ((b - a) * i) / 160, v = f(q); if (Number.isFinite(v)) list.push([X(q), Math.max(y - 2000, Math.min(y + h + 2000, Y(v)))]); } return list; };
    return {
      X, Y,
      plot: (f, p = {}, a = xmin, b = xmax) => cut(() => k.poly(pts(f, a, b), { color: C.ink, ...p })),
      area: (f, a, b, p = {}) => cut(() => k.poly([[X(a), Y(0)], ...pts(f, a, b), [X(b), Y(0)]], { close: true, fill: C.water, color: null, alpha: 0.6, ...p })),
      line: (list, p = {}) => cut(() => k.poly(list.map(([a, b]) => [X(a), Y(b)]), { color: C.ink, ...p })),
      dot: (a, b, p = {}) => k.circle(X(a), Y(b), p.r ?? 5, { fill: C.red, color: null, ...p }),
    };
  };
  // Turns [x, y, z] into a page position, for solids and space geometry.
  k.space = (ox, oy, size, turn = 30, tilt = 20) => ([a, b, z]) => { const t = rad(turn), u = rad(tilt), p = a * Math.cos(t) - b * Math.sin(t), q = a * Math.sin(t) + b * Math.cos(t); return [ox + size * p, oy - size * (z * Math.cos(u) + q * Math.sin(u))]; };
  return k;
}
