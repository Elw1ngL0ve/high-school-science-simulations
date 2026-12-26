const { PI, cos, sin, sqrt, hypot, atan2 } = Math;
const mean = list => list.reduce((t, v) => t + v, 0) / list.length;
export const page = (p, a, d) => [p[0] + d * cos((a * PI) / 180), p[1] + d * sin((a * PI) / 180)];
export const toward = (p, q) => (atan2(q[1] - p[1], q[0] - p[0]) * 180) / PI;
const bend = (a, p, b) => ((toward(p, b) - toward(p, a) + 540) % 360) - 180;
export const angle = (a, p, b) => Math.abs(bend(a, p, b));

// Ruler in mm with its zero at p, lying along page angle a. side 1 or -1 is the side its body lies on. px = screen size of 1 cm.
export const ruler = (k, p, a, px, cm, side = 1) => {
  const P = (d, h) => page(page(p, a, d), a + 90 * side, h), flip = cos((a * PI) / 180) < -0.01 ? 180 : 0;
  k.poly([P(-8, 0), P(cm * px + 8, 0), P(cm * px + 8, 34), P(-8, 34)], { close: true, fill: '#f5e7c8', alpha: 0.88, w: 1 });
  for (let i = 0; i <= cm * 10; i++) k.poly([P((i * px) / 10, 0), P((i * px) / 10, i % 10 ? (i % 5 ? 6 : 10) : 14)], { w: 1 });
  for (let i = 0; i <= cm; i++) k.text(i, ...P(i * px, 24), { size: 14, align: 'center', angle: a + flip });
};
// Protractor centred on p with its zero line along pa, and a magnifying glass where pb crosses the scale.
export const protractor = (k, a, p, b, glass, r = 118) => {
  const from = toward(p, a), turn = bend(a, p, b), way = turn < 0 ? -1 : 1, on = q => from + way * q;
  const scale = (every, size, w) => {
    const rim = []; for (let q = 0; q <= 180; q += 3) rim.push(page(p, on(q), r));
    k.poly(rim, { close: true, fill: k.C.glass, alpha: 0.55, w });
    for (let q = 0; q <= 180; q++) k.poly([page(p, on(q), r), page(p, on(q), r - (q % 10 ? (q % 5 ? 5 : 8) : 12))], { w });
    for (let q = 0; q <= 180; q += every) k.text(q, ...page(p, on(q), r - 23), { size, align: 'center' });
    for (const t of [from, from + turn]) k.poly([p, page(p, t, r + 12)], { color: k.C.red, w: w * 1.4 });
  };
  scale(20, 14, 1);
  k.zoom(...glass, 62, 3.2, ...page(p, from + turn, r - 10), () => scale(10, 5.4, 0.35));
};
// A paper piece ruled in unit squares, w by h units.
const sheet = (k, x, y, w, h, px, fill) => {
  k.rect(x, y, w * px, h * px, { fill, color: null });
  for (let i = 1; i < w; i++) k.line(x + i * px, y, x + i * px, y + h * px, { color: k.C.soft, w: 1 });
  for (let i = 1; i < h; i++) k.line(x, y + i * px, x + w * px, y + i * px, { color: k.C.soft, w: 1 });
  k.rect(x, y, w * px, h * px);
};
const TINT = { a: '#b9dcee', ab: '#f7dc8a', b: '#f0b7cd', c: '#c5e3c4', bc: '#d9c8ee', ca: '#f4c49b' };

const rays = n => { const list = [[1, 0]]; for (let i = 1; i < n; i++) { const [x, y] = list.at(-1), d = hypot(x, y); list.push([x - y / d, y + x / d]); } return list; };

// Solid blocks { at: [x, y, z], size: [l, m, n], fill } ruled in unit cubes. We see the top, the front (small y) and the left side (small x).
export const block = (k, P, { at: [x, y, z], size: [l, m, n], fill }) => {
  const face = (o, i, j, dark) => {
    const S = [l, m, n], Q = (u, v) => { const q = [...o]; q[i] += u; q[j] += v; return P(q); }, rim = [Q(0, 0), Q(S[i], 0), Q(S[i], S[j]), Q(0, S[j])];
    k.poly(rim, { close: true, fill, color: null }); if (dark) k.poly(rim, { close: true, fill: k.C.black, alpha: dark, color: null });
    for (let u = 1; u < S[i]; u++) k.poly([Q(u, 0), Q(u, S[j])], { color: k.C.soft, w: 1 });
    for (let v = 1; v < S[j]; v++) k.poly([Q(0, v), Q(S[i], v)], { color: k.C.soft, w: 1 });
    k.poly(rim, { close: true });
  };
  face([x, y, z + n], 0, 1, 0); face([x, y, z], 0, 2, 0.08); face([x, y, z], 1, 2, 0.18);
};
const behind = (A, B) => A.at[0] >= B.at[0] + B.size[0] - 1e-9 || A.at[1] >= B.at[1] + B.size[1] - 1e-9 || A.at[2] + A.size[2] <= B.at[2] + 1e-9;
// Draws the far blocks first, so near ones cover them.
const solids = (k, P, boxes) => {
  const left = [...boxes];
  while (left.length) block(k, P, left.splice(Math.max(0, left.findIndex(A => left.every(B => A === B || !behind(B, A) || behind(A, B)))), 1)[0]);
};
// m9a-10: the edges [length, breadth, height] of the two blocks that can be turned.
const yellow = ({ a, b, t2 }) => ({ 'Way 1': [a - b, b, a], 'Way 2': [a, a - b, b], 'Way 3': [a, b, a - b] })[t2];
const pink = ({ a, b, t3 }) => (t3 === 'Way 1' ? [b, a - b, b] : [b, b, a - b]);

// Marks the angle a-p-b with a small arc, or a small square for a right angle.
export const mark = (k, a, p, b, r = 26, o = {}) => {
  const from = toward(p, a), t = bend(a, p, b), square = Math.abs(Math.abs(t) - 90) < 0.01, c = page(p, from, 13), e = page(p, from + t, 13);
  k.poly(square ? [c, [c[0] + e[0] - p[0], c[1] + e[1] - p[1]], e] : Array.from({ length: 13 }, (_, i) => page(p, from + (t * i) / 12, r)), { color: k.C.red, w: 2.5, ...o });
};
const PLACES = ['First quadrant', 'Second quadrant', 'Third quadrant', 'Fourth quadrant', 'On the x-axis', 'On the y-axis', 'At the origin'];
const place = (x, y) => PLACES[x && y ? (y > 0 ? (x > 0 ? 0 : 1) : x < 0 ? 2 : 3) : x ? 4 : y ? 5 : 6];
const signed = v => String(v).replace('-', '−');

// Corners of the hidden pictures, joined in order.
const PICTURES = {
  House: [[-4, -4], [-4, 1], [-5, 1], [0, 5], [5, 1], [4, 1], [4, -4], [1, -4], [1, -1], [-1, -1], [-1, -4]],
  'Sailing boat': [[-5, -1], [-3, -4], [3, -4], [5, -1], [0, -1], [0, 5], [-4, 0], [0, 0], [0, -1]],
  Fish: [[-5, 0], [-1, 3], [3, 1], [5, 3], [5, -3], [3, -1], [-1, -3]],
  Arrow: [[-5, 1], [0, 1], [0, 4], [5, 0], [0, -4], [0, -1], [-5, -1]],
  Star: [[0, 5], [1, 2], [5, 2], [2, -1], [3, -5], [0, -2], [-3, -5], [-2, -1], [-5, 2], [-1, 2]],
  Rocket: [[0, 6], [2, 3], [2, -2], [4, -5], [1, -4], [-1, -4], [-4, -5], [-2, -2], [-2, 3]],
  Tree: [[0, 5], [3, 2], [1, 2], [4, -1], [1, -1], [1, -4], [-1, -4], [-1, -1], [-4, -1], [-1, 2], [-3, 2]],
  Crown: [[-5, -3], [-5, 3], [-2, 0], [0, 4], [2, 0], [5, 3], [5, -3]],
};

// What is given in each test, and the length to measure (from, to).
const TESTS = {
  SSS: { say: 'AB, BC and CA are given', sides: ['AB', 'BC', 'CA'], angles: [], part: 'Height from C', line: 'FC' },
  SAS: { say: 'AB, angle A and AC are given', sides: ['AB', 'CA'], angles: ['BAC'], part: 'Side BC', line: 'BC' },
  ASA: { say: 'Angle A, AB and angle B are given', sides: ['AB'], angles: ['BAC', 'ABC'], part: 'Side AC', line: 'AC' },
  RHS: { say: 'Right angle B, longest side AC and BC are given', sides: ['CA', 'BC'], angles: ['ABC'], part: 'Side AB', line: 'AB' },
  SSA: { say: 'AC, BC and angle A (not between them) are given', sides: ['CA', 'BC'], angles: ['BAC'], part: 'Side AB', line: 'AB' },
};
// Corners in cm, with A at (0, 0) and B on the x-axis. The second way of drawing is a mirror image, except in SSA.
const corners = (s, other) => {
  const right = s.test === 'RHS', C = right ? [sqrt(s.hyp ** 2 - s.leg ** 2), s.leg] : [s.b * cos((s.A * PI) / 180), s.b * sin((s.A * PI) / 180)];
  const half = right ? 0 : sqrt(s.a ** 2 - C[1] ** 2);
  return { A: [0, 0], B: [C[0] + (other && s.test === 'SSA' ? -half : half), 0], C, F: [C[0], 0] };
};
const partOf = (s, other) => { const T = corners(s, other), [p, q] = TESTS[s.test].line; return +hypot(T[p][0] - T[q][0], T[p][1] - T[q][1]).toFixed(1); };
// m9a-13: the ends of the two lines. C moves on the top edge, AB has this student's own tilt.
const cross = s => { const O = [305, 232], C = [120 + s.c * 36, 44], back = toward(C, O); return { O, C, A: page(O, 180 + s.tilt, 225), B: page(O, s.tilt, 225), D: page(O, back, 178 / sin((back * PI) / 180)) }; };

// Figures measured with a protractor, also used by m9b and m10b. figure(s) gives the points by name, arms says which three points make each angle.
export const angleLab = ({ figure, arms, moves, begin, scene, calc = [], from = [], say = [], glass = [690, 340], extra = [], ...lab }) => {
  const names = Object.keys(arms), size = (s, n) => { const P = figure(s); return angle(...arms[n].map(q => P[q])); };
  return {
    setup: r => ({ ...begin(r), at: names[0] }),
    controls: [...moves, { key: 'at', label: 'Protractor on angle', options: names }, ...extra],
    draw: (k, s) => {
      const P = figure(s), all = Object.values(P), c = [mean(all.map(p => p[0])), mean(all.map(p => p[1]))];
      scene(k, s, P); protractor(k, ...arms[s.at].map(q => P[q]), glass);
      for (const [n, p] of Object.entries(P)) { const d = hypot(p[0] - c[0], p[1] - c[1]) || 1, o = n === 'O' ? [0, 16] : [((p[0] - c[0]) / d) * 19, ((p[1] - c[1]) / d) * 17]; k.circle(...p, 4, { fill: k.C.ink, color: null }); k.text(n, p[0] + o[0], p[1] + o[1], { align: 'center', bold: true, color: k.C.ink }); }
      say.forEach((t, i) => k.text(t, 575, 30 + i * 24, { size: 15 }));
    },
    columns: [...from, ...names.map(n => ({ key: n, label: `Angle ${n}`, unit: '°', read: s => Math.round(size(s, n)), tol: 1 })), ...calc],
    ...lab,
  };
};
// A slice of a circle, for corners cut from a figure.
const slice = (k, p, from, turn, r, fill) => k.poly([p, ...Array.from({ length: 21 }, (_, i) => page(p, from + (turn * i) / 20, r))], { close: true, fill });
// The corners of a figure laid side by side round the point p.
const together = (k, p, from, turns, fills) => turns.reduce((a, t, i) => { slice(k, p, a, t, 62, fills[i]); return a + t; }, from);
const tear = { extra: [{ label: 'Tear off the corners and join them', act: s => { s.torn = true; }, when: s => !s.torn }], change: (s, key) => { if (key !== 'at') s.torn = false; } };
const apex = [{ key: 'x', label: 'Move A sideways', min: 0, max: 10, step: 1 }, { key: 'y', label: 'Move A up', min: 4, max: 8, step: 1 }];

export default [
  {
    id: 'm9a-1',
    aim: 'Build a square root spiral from right triangles, measure its rays and find the length of the nth ray.',
    idea: 'Each new right triangle stands on the last ray and has an outer side of 1 unit. By Pythagoras, (new ray)² = (last ray)² + 1². So the squares of the rays should go up by 1 each time.',
    needs: ['Drawing sheet', 'Set square', 'Ruler marked in millimetres', 'Pencil'],
    steps: ['Choose how many centimetres you will call one unit.', 'Add a triangle. The ruler lies along the newest ray with its zero at O.', 'Read the length of the ray in centimetres.', 'Repeat for at least six rays and look at the last column.', 'Use the pattern to work out a ray you did not draw.'],
    care: ['Read the ruler at the end of the ray, to the nearest millimetre.', 'A small error is carried from each triangle to the next, so draw every right angle with a set square.'],
    setup: () => ({ unit: 2, n: 1 }),
    controls: [
      { key: 'unit', label: 'One unit', min: 1.5, max: 2.5, step: 0.5, unit: 'cm' },
      { label: 'Add a triangle', act: s => { s.n++; }, when: s => s.n < 10 },
      { label: 'Start again', act: s => { s.n = 1; }, when: s => s.n > 1 },
    ],
    draw: (k, s) => {
      const O = [430, 282], px = 40, u = s.unit * px, t = (43 * PI) / 180;
      const pts = rays(s.n).map(([x, y]) => [O[0] + u * (x * cos(t) + y * sin(t)), O[1] - u * (y * cos(t) - x * sin(t))]);
      pts.forEach((p, i) => { if (i) k.poly([O, pts[i - 1], p], { close: true, fill: i % 2 ? TINT.a : TINT.ab }); });
      k.line(...O, ...pts[0]); k.line(...O, ...pts.at(-1), { color: k.C.red, w: 3 });
      ruler(k, O, toward(O, pts.at(-1)), px, Math.ceil(s.unit * sqrt(s.n) + 0.2), -1);
      k.circle(...O, 4, { fill: k.C.ink }); k.text('O', O[0] + 10, O[1] + 16, { bold: true });
      k.text('Red line:', 640, 40); k.text(`ray number ${s.n}`, 640, 64); k.text('Every outer side', 640, 100, { color: k.C.soft }); k.text('is 1 unit', 640, 124, { color: k.C.soft });
    },
    columns: [
      { key: 'n', label: 'Ray number n', from: s => s.n },
      { key: 'unit', label: 'One unit', unit: 'cm', from: s => s.unit },
      { key: 'd', label: 'Length of the ray', unit: 'cm', read: s => +(s.unit * sqrt(s.n)).toFixed(1), tol: 0.1 },
      { key: 'x', label: 'Length', unit: 'units', calc: r => r.d / r.unit, dp: 2 },
      { key: 'x2', label: 'Length squared', calc: r => (r.d / r.unit) ** 2, dp: 1 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'n', y: 'x2', fit: 'origin' },
    results: [
      { ask: 'Length of ray number 17', unit: 'units', from: (rows, line) => sqrt(17 * line.m), true: () => sqrt(17), tol: 0.02 },
      { ask: 'The length of the nth ray is', pick: ['n units', '√n units', 'n² units', '√(n + 1) units'], answer: () => '√n units' },
    ],
    why: 'The square of the nth ray is n, so its length is √n. This gives a way to draw √2, √3, √5 and every other square root with only a ruler and a set square.',
    trials: [{ set: { unit: 2.5 }, do: ['Add a triangle'] }, ...Array.from({ length: 7 }, () => ({ do: ['Add a triangle'] }))],
    viva: [
      ['Which rays have a whole number of units?', 'Rays 1, 4, 9, 16 and so on, because their numbers are perfect squares.'],
      ['Does each new triangle turn through the same angle?', 'No. The outer side stays 1 unit but the ray grows, so the angle at O gets smaller.'],
      ['Is √2 exactly 1.4?', 'No. 1.4² is 1.96. The decimal form of √2 never ends and never repeats.'],
    ],
  },
  {
    id: 'm9a-2',
    aim: 'Mark irrational numbers such as √2 and √5 on the number line with a right triangle and a compass.',
    idea: 'A right triangle with short sides a and b has a longest side of √(a² + b²). If one end of that side is at 0, a compass can swing the other end down to the number line without changing its length.',
    needs: ['Number line on a sheet', 'Set square', 'Compass', 'Magnifying glass'],
    steps: ['Choose the base a and the height b of the right triangle.', 'Swing the compass from the top corner down to the line.', 'Read where the arc meets the line at P. In the magnifying glass each small mark is 0.02.', 'Do this for at least five triangles.', 'Compare the square of your reading with a² + b².'],
    care: ['Keep the compass point fixed at 0 while it swings.', 'Estimate between two small marks to get two decimal places.'],
    setup: () => ({ a: 1, b: 1, t: 0, on: false }),
    controls: [
      { key: 'a', label: 'Base a', min: 1, max: 4, step: 1, unit: 'units' },
      { key: 'b', label: 'Height b', min: 1, max: 2, step: 1, unit: 'units' },
      { label: 'Swing the compass', act: s => { s.t = 0; s.on = true; }, when: s => s.t < 1 },
    ],
    change: s => { s.t = 0; s.on = false; },
    tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      const x0 = 90, y0 = 266, px = 122, X = q => x0 + q * px, len = hypot(s.a, s.b), from = -atan2(s.b, s.a) * 180 / PI, tip = page([x0, y0], from * (1 - s.t), len * px);
      k.poly([[x0, y0], [X(s.a), y0], [X(s.a), y0 - s.b * px]], { close: true, fill: TINT.a });
      k.poly([[X(s.a) - 14, y0], [X(s.a) - 14, y0 - 14], [X(s.a), y0 - 14]], { w: 1 });
      k.text('a', X(s.a / 2), y0 - 14, { align: 'center', bold: true }); k.text('b', X(s.a) - 16, y0 - (s.b * px) / 2, { align: 'center', bold: true });
      const line = (size, w, fine) => {
        k.line(x0 - 20, y0, X(5) + 25, y0, { w: w * 2 });
        for (let i = 0; i <= (fine ? 250 : 50); i++) { const q = fine ? i / 50 : i / 10, n = fine ? i % 5 === 0 : true; k.line(X(q), y0, X(q), y0 + (n ? (fine || i % 10 ? 8 : 13) : 4.5), { w }); }
        for (let i = 0; i <= (fine ? 50 : 5); i++) k.text(fine ? (i / 10).toFixed(1) : i, X(fine ? i / 10 : i), y0 + (fine ? 12 : 25), { size, align: 'center' });
        if (s.t > 0) k.arc(x0, y0, len * px, from, from * (1 - s.t), { color: k.C.red, w: w * 2 });
      };
      line(16, 1, false); k.line(x0, y0, ...tip, { color: k.C.red, w: 3 });
      if (s.t >= 1) { k.text('P', X(len) + 9, y0 - 14, { bold: true, color: k.C.red }); k.zoom(650, 366, 68, 5, X(len), y0 + 5, () => line(3.4, 0.4, true)); k.label('The line near P', 470, 380, 582, 372); }
      k.text('Compass point at 0', 60, 330, { color: k.C.soft }); k.arrow(84, 318, 89, 304, { color: k.C.soft, w: 1, head: 7 });
    },
    columns: [
      { key: 'a', label: 'Base a', from: s => s.a },
      { key: 'b', label: 'Height b', from: s => s.b },
      { key: 'n', label: 'a² + b²', calc: r => r.a ** 2 + r.b ** 2, dp: 0 },
      { key: 'P', label: 'Place of P on the line', read: s => +hypot(s.a, s.b).toFixed(2), tol: 0.02, when: s => s.t >= 1 || 'Swing the compass down to the line first.' },
      { key: 'P2', label: 'P × P', calc: r => r.P ** 2, dp: 2 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'n', y: 'P2', fit: 'origin' },
    results: [
      { ask: 'Where √12 lies on the number line', from: (rows, line) => sqrt(12 * line.m), true: () => sqrt(12), tol: 0.015 },
      { ask: 'Which short sides would you draw to mark √34?', pick: ['5 and 3', '17 and 2', '30 and 4', '17 and 17'], answer: () => '5 and 3' },
    ],
    why: 'P × P equals a² + b², so P is at √(a² + b²). Numbers such as √2 cannot be written as a fraction, yet each one has its own exact point on the number line.',
    trials: [[1, 1], [2, 1], [3, 1], [2, 2], [3, 2], [4, 2]].map(([a, b]) => ({ set: { a, b }, do: ['Swing the compass'], wait: 2 })),
    viva: [
      ['What is an irrational number?', 'A number that cannot be written as p/q with whole numbers p and q, where q is not zero.'],
      ['How can you mark √3, since 3 is not the sum of two whole squares?', 'First mark √2, then draw a triangle with base √2 and height 1. Its longest side is √3.'],
      ['Is √4 irrational?', 'No. √4 is 2, which is a rational number.'],
    ],
  },
  {
    id: 'm9a-3',
    aim: 'Cut a square of side a + b into four pieces and find what (a + b)² is made of.',
    idea: 'A square of side a + b has area (a + b)². Two straight cuts divide it into one a × a square, one b × b square and some a × b strips. The pieces together must have the same area as the whole.',
    needs: ['Two equal squares of ruled paper', 'Scissors', 'Coloured pencils'],
    steps: ['Choose a and b.', 'Count the unit squares in the sheet that is not cut.', 'Pull the pieces of the other sheet apart and count the unit squares in each kind.', 'Do this for at least four pairs of numbers.', 'Say how many strips are needed and write the rule.'],
    care: ['To count quickly, count one row and multiply by the number of rows.', 'Cut exactly along the ruled lines.'],
    setup: () => ({ a: 5, b: 2, gap: 0 }),
    controls: [
      { key: 'a', label: 'a', min: 3, max: 8, step: 1, unit: 'units' },
      { key: 'b', label: 'b', min: 1, max: 4, step: 1, unit: 'units' },
      { key: 'gap', label: 'Pull the pieces apart', min: 0, max: 100, step: 10, unit: '%' },
    ],
    draw: (k, s) => {
      const px = 25, { a, b } = s, x = 60, y = 70, g = s.gap * 0.36, far = a * px + g;
      sheet(k, x, y, a, a, px, TINT.a); sheet(k, x + far, y, b, a, px, TINT.ab); sheet(k, x, y + far, a, b, px, TINT.ab); sheet(k, x + far, y + far, b, b, px, TINT.b);
      k.text('a', x + (a * px) / 2, y - 16, { bold: true, align: 'center' }); k.text('b', x + far + (b * px) / 2, y - 16, { bold: true, align: 'center' });
      k.text('a', x - 18, y + (a * px) / 2, { bold: true, align: 'center' }); k.text('b', x - 18, y + far + (b * px) / 2, { bold: true, align: 'center' });
      sheet(k, 450, y, a + b, a + b, px, k.C.white); k.text('a + b', 450 + ((a + b) * px) / 2, y - 16, { bold: true, align: 'center' });
      k.text('Sheet cut into four', x, 428); k.text('Same sheet, not cut', 450, 428);
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a },
      { key: 'b', label: 'b', from: s => s.b },
      { key: 'whole', label: 'Whole sheet', unit: 'squares', read: s => (s.a + s.b) ** 2, tol: 0.4 },
      { key: 'big', label: 'Blue piece', unit: 'squares', read: s => s.a ** 2, tol: 0.4 },
      { key: 'strip', label: 'One yellow strip', unit: 'squares', read: s => s.a * s.b, tol: 0.4 },
      { key: 'small', label: 'Pink piece', unit: 'squares', read: s => s.b ** 2, tol: 0.4 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: '(Whole − blue − pink) ÷ one strip, average', from: rows => mean(rows.map(r => (r.whole - r.big - r.small) / r.strip)), true: () => 2, tol: 0.01 },
      { ask: '(a + b)² is equal to', pick: ['a² + b²', 'a² + ab + b²', 'a² + 2ab + b²', '2a² + 2b²'], answer: () => 'a² + 2ab + b²' },
    ],
    why: 'The whole is always blue + pink + two strips, so (a + b)² = a² + 2ab + b². Writing only a² + b² leaves the two strips out.',
    trials: [[5, 2], [4, 3], [6, 1], [7, 4], [8, 3]].map(([a, b]) => ({ set: { a, b, gap: 100 } })),
    viva: [
      ['When is (a + b)² equal to a² + b²?', 'Only when a or b is zero, because then the strips have no area.'],
      ['Use the rule to work out 103².', '100² + 2 × 100 × 3 + 3² = 10000 + 600 + 9 = 10609.'],
      ['Does the picture work if a and b are not whole numbers?', 'Yes. The cuts are the same for any two lengths. Whole numbers only make the counting easy.'],
    ],
  },
  {
    id: 'm9a-4',
    aim: 'Cut strips from a square of side a until a square of side a − b is left, and find the rule for (a − b)².',
    idea: 'Start with an a × a sheet and a b × b sheet joined to its corner. The total area is a² + b². Now two strips, each a long and b wide, can be cut off without overlapping.',
    needs: ['One a × a sheet and one b × b sheet', 'Sticky tape', 'Scissors', 'Ruler marked in millimetres'],
    steps: ['Choose a and b.', 'Press Next cut three times: join the small sheet, then cut off the first strip and the second strip.', 'Read the side of the blue square that is left.', 'Compare its area with a² + b² − 2ab in your table.', 'Repeat for at least four pairs.'],
    care: ['Each strip must be a full a long. That is why the small sheet is needed.', 'Read the ruler to the nearest millimetre.'],
    setup: () => ({ a: 8, b: 2, cut: 0 }),
    controls: [
      { key: 'a', label: 'a', min: 6, max: 10, step: 0.5, unit: 'cm' },
      { key: 'b', label: 'b', min: 1, max: 3, step: 0.5, unit: 'cm' },
      { label: 'Next cut', act: s => { s.cut++; }, when: s => s.cut < 3 },
      { label: 'New sheets', act: s => { s.cut = 0; }, when: s => s.cut > 0 },
    ],
    change: s => { s.cut = 0; },
    draw: (k, s) => {
      const px = 30, a = s.a * px, b = s.b * px, x = 190, y = 50, c = a - b, blue = { fill: TINT.a }, strip = (sx, n) => { k.rect(sx, y, b, a, { fill: TINT.ab }); k.text(`strip ${n}`, sx + b / 2, y + a / 2, { align: 'center', angle: 90 }); };
      const cutLine = (...q) => k.line(...q, { color: k.C.red, dash: [7, 5] });
      if (s.cut === 0) { k.rect(x, y, a, a, blue); k.rect(60, 250, b, b, { fill: TINT.b }); k.text('b', 60 + b / 2, 236, { bold: true, align: 'center' }); }
      else {
        if (s.cut < 3) { k.rect(x, y, s.cut === 1 ? a : c, a, blue); k.rect(x - b, y, b, b, { fill: TINT.b }); cutLine(x, y + b, x + c, y + b); cutLine(x + c, y, x + c, y + a); } else k.rect(x, y + b, c, c, blue);
        if (s.cut > 1) strip(545, 1); if (s.cut > 2) strip(565 + b, 2);
      }
      if (s.cut < 2) k.text('a', x + a / 2, y - 16, { bold: true, align: 'center' }); else k.text('a', 530, y + a / 2, { bold: true, align: 'center' });
      if (s.cut === 3) ruler(k, [x, y + a], 0, px, 10);
      k.text(['Two sheets: a × a and b × b', 'The small sheet is joined to the corner', 'One strip, a long and b wide, is cut off', 'Two strips are cut off and a square is left'][s.cut], 190, 425);
    },
    columns: [
      { key: 'a', label: 'a', unit: 'cm', from: s => s.a },
      { key: 'b', label: 'b', unit: 'cm', from: s => s.b },
      { key: 'side', label: 'Side of the square left', unit: 'cm', read: s => s.a - s.b, tol: 0.1, when: s => s.cut === 3 || 'Make all the cuts first.' },
      { key: 'left', label: 'Area left', unit: 'cm²', calc: r => r.side ** 2, dp: 2 },
      { key: 'rule', label: 'a² + b² − 2ab', unit: 'cm²', calc: r => r.a ** 2 + r.b ** 2 - 2 * r.a * r.b, dp: 2 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Area left ÷ (a² + b² − 2ab), average', from: rows => mean(rows.map(r => r.left / r.rule)), true: () => 1, tol: 0.03 },
      { ask: '(a − b)² is equal to', pick: ['a² − b²', 'a² − 2ab + b²', 'a² − 2ab − b²', 'a² + 2ab + b²'], answer: () => 'a² − 2ab + b²' },
    ],
    why: 'We start with a² + b² and take away two strips of area ab, and what is left is a square of side a − b. So (a − b)² = a² − 2ab + b².',
    trials: [[8, 2], [9.5, 2.5], [6, 1.5], [10, 3], [7, 3]].map(([a, b]) => ({ set: { a, b }, do: ['Next cut', 'Next cut', 'Next cut'] })),
    viva: [
      ['Why is b² added in the rule?', 'Two full strips overlap in a b × b corner of the big square. Adding b² pays for the corner that would be taken away twice.'],
      ['Use the rule to work out 98².', '(100 − 2)² = 10000 − 400 + 4 = 9604.'],
      ['Is (a − b)² the same as (b − a)²?', 'Yes. a − b and b − a differ only in sign, and squaring removes the sign.'],
    ],
  },
  {
    id: 'm9a-5',
    aim: 'Cut a small square from a big one, rearrange the rest into a rectangle and find the rule for a² − b².',
    idea: 'When a b × b square is cut from the corner of an a × a square, an L shape of area a² − b² is left. A slanting cut makes two equal pieces, and turning one over joins them into a rectangle with the same area.',
    needs: ['Ruled sheet with 1 cm squares', 'Scissors', 'Ruler marked in millimetres'],
    steps: ['Choose a and b.', 'Count the squares in the L shape. Two half squares on the cut make one.', 'Turn over the yellow piece fully, so that a rectangle forms.', 'Read the length and the breadth on the two rulers.', 'Repeat for at least four pairs and compare length and breadth with a and b.'],
    care: ['Count the L shape before you turn the piece over.', 'Each ruler starts from zero at a corner of the rectangle.'],
    setup: () => ({ a: 7, b: 3, turn: 0 }),
    controls: [
      { key: 'a', label: 'a', min: 5, max: 9, step: 1, unit: 'cm' },
      { key: 'b', label: 'b', min: 1, max: 4, step: 1, unit: 'cm' },
      { key: 'turn', label: 'Turn over the yellow piece', min: 0, max: 100, step: 5, unit: '%' },
    ],
    change: (s, key) => { if (key !== 'turn') s.turn = 0; },
    draw: (k, s) => {
      const { a, b } = s, px = 29, x0 = 210, y0 = 340, P = ([x, y]) => [x0 + x * px, y0 - y * px], c = a - b, f = cos((PI * s.turn) / 100);
      const flip = ([x, y]) => { const m = ((x + y - c) / 2) * (f - 1); return P([x + m, y + m]); };
      for (let i = -5; i <= 10; i++) k.line(...P([i, 0]), ...P([i, 10]), { color: k.C.faint, w: 1 }); for (let i = 0; i <= 10; i++) k.line(...P([-5, i]), ...P([10, i]), { color: k.C.faint, w: 1 });
      const still = [[0, 0], [a, 0], [a, c], [c, c]].map(P), moving = [[0, 0], [c, c], [c, a], [0, a]].map(flip);
      k.poly(still, { close: true, fill: TINT.a }); k.poly(moving, { close: true, fill: TINT.ab });
      for (let i = 1; i < 10; i++) { if (i < a) k.line(...P([i, 0]), ...P([i, Math.min(i, c)]), { color: k.C.soft, w: 1 }); if (i < c) k.line(...P([i, i]), ...P([a, i]), { color: k.C.soft, w: 1 }); }
      for (let i = 1; i < 10; i++) { if (i < c) k.line(...flip([i, i]), ...flip([i, a]), { color: k.C.soft, w: 1 }); if (i < a) k.line(...flip([0, i]), ...flip([Math.min(i, c), i]), { color: k.C.soft, w: 1 }); }
      if (s.turn === 100) { ruler(k, P([-b, 0]), 0, px, a + b); ruler(k, P([a, 0]), -90, px, Math.max(c, 3), 1); }
      else { k.rect(...P([c, a]), b * px, b * px, { dash: [5, 5], color: k.C.soft }); k.text('b × b', ...P([a - b / 2, a + 0.4]), { align: 'center' }); k.text('cut away', ...P([a + 0.3, a - b / 2])); k.text('a', ...P([a / 2, -0.6]), { bold: true, align: 'center' }); }
      k.text('Each square', 620, 50, { color: k.C.soft }); k.text('is 1 cm²', 620, 74, { color: k.C.soft });
    },
    columns: [
      { key: 'a', label: 'a', unit: 'cm', from: s => s.a },
      { key: 'b', label: 'b', unit: 'cm', from: s => s.b },
      { key: 'L', label: 'Squares in the L shape', unit: 'cm²', read: s => s.a ** 2 - s.b ** 2, tol: 0.4 },
      { key: 'l', label: 'Length of the rectangle', unit: 'cm', read: s => s.a + s.b, tol: 0.1, when: s => s.turn === 100 || 'Turn the yellow piece over fully to make the rectangle.' },
      { key: 'w', label: 'Breadth of the rectangle', unit: 'cm', read: s => s.a - s.b, tol: 0.1 },
      { key: 'area', label: 'Length × breadth', unit: 'cm²', calc: r => r.l * r.w, dp: 1 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Area of the rectangle ÷ area of the L shape, average', from: rows => mean(rows.map(r => r.area / r.L)), true: () => 1, tol: 0.02 },
      { ask: 'a² − b² is equal to', pick: ['(a − b)²', '(a + b)(a − b)', '(a + b)²', 'a² + b² − 2ab'], answer: () => '(a + b)(a − b)' },
    ],
    why: 'The rectangle is a + b long and a − b wide, and no paper was lost, so a² − b² = (a + b)(a − b).',
    trials: [[7, 3], [6, 2], [8, 1], [9, 4], [5, 2]].map(([a, b]) => ({ set: { a, b, turn: 100 } })),
    viva: [
      ['Why must the yellow piece be turned over and not only turned round?', 'The two pieces are mirror images of each other. Only a turned-over piece has its slanting edge facing the right way.'],
      ['Use the rule to work out 52 × 48.', '(50 + 2)(50 − 2) = 2500 − 4 = 2496.'],
      ['What happens to the rectangle when b gets close to a?', 'It becomes long and very thin, and its area comes close to zero.'],
    ],
  },
  {
    id: 'm9a-6',
    aim: 'Fill a square board of side a + b + c with tiles and find what (a + b + c)² is made of.',
    idea: 'The board has area (a + b + c)². The three squares a × a, b × b and c × c lie along one diagonal. The rest must be filled by a × b, b × c and c × a tiles with no gap and nothing left over.',
    needs: ['Ruled square board', 'Square tiles of sides a, b and c', 'Rectangular tiles a × b, b × c and c × a'],
    steps: ['Choose a, b and c.', 'Choose how many tiles of each kind to use, until the board is full and no tile is left over.', 'Count the unit squares on the whole board and on one tile of each kind.', 'Repeat for at least four sets of numbers.', 'Compare the board with the sum in the last column.'],
    care: ['A tile may be turned to fit its place.', 'White squares show a gap. Tiles beside the board are left over.'],
    setup: () => ({ a: 5, b: 3, c: 2, ab: 1, bc: 1, ca: 1 }),
    controls: [
      { key: 'a', label: 'a', min: 4, max: 6, step: 1, unit: 'units' }, { key: 'b', label: 'b', min: 2, max: 4, step: 1, unit: 'units' }, { key: 'c', label: 'c', min: 1, max: 3, step: 1, unit: 'units' },
      { key: 'ab', label: 'Tiles a × b', min: 0, max: 3, step: 1 }, { key: 'bc', label: 'Tiles b × c', min: 0, max: 3, step: 1 }, { key: 'ca', label: 'Tiles c × a', min: 0, max: 3, step: 1 },
    ],
    draw: (k, s) => {
      const { a, b, c } = s, px = 27, x = 62, y = 60, n = a + b + c, put = (u, v, w, h, fill) => sheet(k, x + u * px, y + v * px, w, h, px, fill);
      put(0, 0, n, n, k.C.white); put(0, 0, a, a, TINT.a); put(a, a, b, b, TINT.b); put(a + b, a + b, c, c, TINT.c);
      if (s.ab > 0) put(a, 0, b, a, TINT.ab); if (s.ab > 1) put(0, a, a, b, TINT.ab);
      if (s.bc > 0) put(a + b, a, c, b, TINT.bc); if (s.bc > 1) put(a, a + b, b, c, TINT.bc);
      if (s.ca > 0) put(a + b, 0, c, a, TINT.ca); if (s.ca > 1) put(0, a + b, a, c, TINT.ca);
      for (const [name, u, w] of [['a', 0, a], ['b', a, b], ['c', a + b, c]]) { k.text(name, x + (u + w / 2) * px, y - 15, { bold: true, align: 'center' }); k.text(name, x - 18, y + (u + w / 2) * px, { bold: true, align: 'center' }); }
      k.text('Beside the board:', 480, 45); if (s.ab < 3 && s.bc < 3 && s.ca < 3) k.text('nothing', 480, 72, { color: k.C.soft });
      if (s.ab > 2) sheet(k, 480, 65, a, b, px, TINT.ab); if (s.bc > 2) sheet(k, 480, 190, b, c, px, TINT.bc); if (s.ca > 2) sheet(k, 480, 290, a, c, px, TINT.ca);
      [['a × b', TINT.ab], ['b × c', TINT.bc], ['c × a', TINT.ca]].forEach(([t, fill], i) => { k.rect(690, 70 + i * 34, 22, 22, { fill }); k.text(t, 722, 81 + i * 34); });
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a }, { key: 'b', label: 'b', from: s => s.b }, { key: 'c', label: 'c', from: s => s.c },
      { key: 'board', label: 'Whole board', unit: 'squares', read: s => (s.a + s.b + s.c) ** 2, tol: 0.4, when: s => (s.ab === 2 && s.bc === 2 && s.ca === 2) || 'The board has a gap, or a tile is left over. Change the number of tiles.' },
      { key: 'ab', label: 'One a × b tile', unit: 'squares', read: s => s.a * s.b, tol: 0.4 },
      { key: 'bc', label: 'One b × c tile', unit: 'squares', read: s => s.b * s.c, tol: 0.4 },
      { key: 'ca', label: 'One c × a tile', unit: 'squares', read: s => s.c * s.a, tol: 0.4 },
      { key: 'sum', label: 'a² + b² + c² + all the tiles', unit: 'squares', calc: r => r.a ** 2 + r.b ** 2 + r.c ** 2 + 2 * (r.ab + r.bc + r.ca), dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: '(Board − a² − b² − c²) ÷ (ab + bc + ca), average', from: rows => mean(rows.map(r => (r.board - r.a ** 2 - r.b ** 2 - r.c ** 2) / (r.ab + r.bc + r.ca))), true: () => 2, tol: 0.01 },
      { ask: '(a + b + c)² is equal to', pick: ['a² + b² + c²', 'a² + b² + c² + ab + bc + ca', 'a² + b² + c² + 2ab + 2bc + 2ca', 'a² + b² + c² + 2abc'], answer: () => 'a² + b² + c² + 2ab + 2bc + 2ca' },
    ],
    why: 'The board needs one square of each size and two rectangles of each kind, so (a + b + c)² = a² + b² + c² + 2ab + 2bc + 2ca.',
    trials: [[5, 3, 2], [4, 3, 1], [6, 2, 3], [6, 4, 3], [4, 2, 1]].map(([a, b, c]) => ({ set: { a, b, c, ab: 2, bc: 2, ca: 2 } })),
    viva: [
      ['How many pieces fill the board?', 'Nine: three squares and six rectangles.'],
      ['What does the rule become when c = 0?', 'a² + b² + 2ab, which is the rule for (a + b)².'],
      ['Use the rule to work out 111².', 'With 100, 10 and 1: 10000 + 100 + 1 + 2(1000 + 10 + 100) = 12321.'],
    ],
  },
  {
    id: 'm9a-7',
    aim: 'Build a cube of edge a + b from smaller blocks and find what (a + b)³ is made of.',
    idea: 'A cube of edge a + b can be built from one a × a × a cube, one b × b × b cube, some flat slabs a × a × b and some rods a × b × b. The volumes of all the blocks must add up to (a + b)³.',
    needs: ['Wooden cubes of edges a and b', 'Slabs of size a × a × b', 'Rods of size a × b × b'],
    steps: ['Choose a and b.', 'Choose the number of slabs and rods. Set the gap to 0% to see if they make a full cube.', 'Pull the blocks apart and count the unit cubes in one yellow slab and in one orange rod.', 'Close the gap and count the units along one edge of the finished cube.', 'Repeat for at least four pairs of numbers.'],
    care: ['Volume of a block = units along its length × breadth × height.', 'Look at the cube from the outside: a hole or a block left beside it means the numbers are wrong.'],
    setup: () => ({ a: 4, b: 2, slabs: 1, rods: 1, gap: 100 }),
    controls: [
      { key: 'a', label: 'a', min: 3, max: 5, step: 1, unit: 'units' }, { key: 'b', label: 'b', min: 1, max: 2, step: 1, unit: 'units' },
      { key: 'slabs', label: 'Slabs a × a × b', min: 0, max: 4, step: 1 }, { key: 'rods', label: 'Rods a × b × b', min: 0, max: 4, step: 1 },
      { key: 'gap', label: 'Gap between the blocks', min: 0, max: 100, step: 10, unit: '%' },
    ],
    draw: (k, s) => {
      const { a, b } = s, f = b + s.gap * 0.03, t = a + s.gap * 0.03, S = TINT.ab, R = TINT.ca;
      const slabs = [[[f, f, t], [a, a, b]], [[f, 0, 0], [a, b, a]], [[0, f, 0], [b, a, a]]], rods = [[[0, 0, 0], [b, b, a]], [[f, 0, t], [a, b, b]], [[0, f, t], [b, a, b]]];
      const boxes = [{ at: [f, f, 0], size: [a, a, a], fill: TINT.a }, { at: [0, 0, t], size: [b, b, b], fill: TINT.b }];
      slabs.slice(0, s.slabs).forEach(([at, size]) => boxes.push({ at, size, fill: S })); rods.slice(0, s.rods).forEach(([at, size]) => boxes.push({ at, size, fill: R }));
      solids(k, k.space(200, 425, 25), boxes);
      k.text('Left over', 640, 200, { align: 'center' }); if (s.slabs < 4 && s.rods < 4) k.text('nothing', 640, 226, { align: 'center', color: k.C.soft });
      if (s.slabs > 3) block(k, k.space(575, 410, 20), { at: [0, 0, 0], size: [b, a, a], fill: S }); if (s.rods > 3) block(k, k.space(690, 410, 20), { at: [0, 0, 0], size: [b, b, a], fill: R });
      [['a × a × a', TINT.a], ['a × a × b slab', S], ['a × b × b rod', R], ['b × b × b', TINT.b]].forEach(([name, fill], i) => { k.rect(600, 30 + i * 32, 20, 20, { fill }); k.text(name, 630, 40 + i * 32); });
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a }, { key: 'b', label: 'b', from: s => s.b },
      { key: 'slab', label: 'One slab', unit: 'cubes', read: s => s.a * s.a * s.b, tol: 0.4, when: s => (s.slabs === 3 && s.rods === 3) || 'The big cube has a hole, or a block is left over. Change the number of blocks.' },
      { key: 'rod', label: 'One rod', unit: 'cubes', read: s => s.a * s.b * s.b, tol: 0.4 },
      { key: 'edge', label: 'Edge of the finished cube', unit: 'units', read: s => s.a + s.b, tol: 0.4 },
      { key: 'cube', label: 'Finished cube', unit: 'cubes', calc: r => r.edge ** 3, dp: 0 },
      { key: 'sum', label: 'All the blocks', unit: 'cubes', calc: r => r.a ** 3 + 3 * r.slab + 3 * r.rod + r.b ** 3, dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'All the blocks ÷ finished cube, average', from: rows => mean(rows.map(r => r.sum / r.cube)), true: () => 1, tol: 0.01 },
      { ask: '(a + b)³ is equal to', pick: ['a³ + b³', 'a³ + 3a²b + 3ab² + b³', 'a³ + 2a²b + 2ab² + b³', 'a³ + a²b + ab² + b³'], answer: () => 'a³ + 3a²b + 3ab² + b³' },
    ],
    why: 'Three slabs cover three faces of the blue cube, three rods fill the edges between them and one small cube fills the last corner. So (a + b)³ = a³ + 3a²b + 3ab² + b³.',
    trials: [[4, 2], [3, 1], [5, 1], [5, 2], [3, 2]].map(([a, b]) => ({ set: { a, b, slabs: 3, rods: 3, gap: 0 } })),
    viva: [
      ['How many blocks make the big cube?', 'Eight: one large cube, three slabs, three rods and one small cube.'],
      ['Use the rule to work out 11³.', '10³ + 3 × 100 × 1 + 3 × 10 × 1 + 1 = 1000 + 300 + 30 + 1 = 1331.'],
      ['Why are there exactly three slabs?', 'The large cube grows in three directions: length, breadth and height. Each direction needs one slab.'],
    ],
  },
  {
    id: 'm9a-8',
    aim: 'Take blocks away from a cube of edge a until a cube of edge a − b is left, and find the rule for (a − b)³.',
    idea: 'A cube of edge a can be cut into a cube of edge a − b, a cube of edge b, and three equal bricks that measure a by b by a − b. If you remove the small cube and the bricks, what is left has volume (a − b)³.',
    needs: ['Cube of edge a cut into five blocks', 'Squared paper', 'Table to lay the blocks on'],
    steps: ['Choose a and b.', 'Take the blocks away one at a time until only the blue cube is left.', 'Count the unit cubes in one yellow brick.', 'Count the units along one edge of the blue cube.', 'Repeat for at least four pairs and compare the last two columns.'],
    care: ['Volume of a brick = units along its length × breadth × height.', 'All three bricks are the same size, although they lie in different directions in the cube.'],
    setup: () => ({ a: 5, b: 2, off: 0 }),
    controls: [
      { key: 'a', label: 'a', min: 4, max: 6, step: 1, unit: 'units' }, { key: 'b', label: 'b', min: 1, max: 3, step: 1, unit: 'units' },
      { label: 'Take away a block', act: s => { s.off++; }, when: s => s.off < 4 },
      { label: 'Put them back', act: s => { s.off = 0; }, when: s => s.off > 0 },
    ],
    change: s => { s.off = 0; },
    draw: (k, s) => {
      const { a, b } = s, p = a - b, Y = TINT.ab;
      const inside = [{ at: [0, 0, p], size: [p, a, b], fill: Y }, { at: [p, 0, 0], size: [b, p, a], fill: Y }, { at: [p, p, p], size: [b, b, b], fill: TINT.b }, { at: [0, p, 0], size: [a, b, p], fill: Y }];
      solids(k, k.space(140, 400, 30), [{ at: [0, 0, 0], size: [p, p, p], fill: TINT.a }, ...inside.slice(s.off)]);
      const out = k.space(440, 415, 19), bricks = [0, 1, 3].filter(i => i < s.off).length;
      solids(k, out, Array.from({ length: bricks }, (_, i) => ({ at: [i * (p + 1), 0, 0], size: [p, b, a], fill: Y })));
      if (s.off > 2) block(k, k.space(690, 190, 19), { at: [0, 0, 0], size: [b, b, b], fill: TINT.b });
      k.text(s.off < 4 ? `Cube of edge a, with ${s.off} of 4 blocks taken away` : 'Only the blue cube is left', 40, 34); k.text('Blocks taken away', 480, 34);
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a }, { key: 'b', label: 'b', from: s => s.b },
      { key: 'brick', label: 'One yellow brick', unit: 'cubes', read: s => s.a * s.b * (s.a - s.b), tol: 0.4, when: s => s.off === 4 || 'Take away all four blocks first.' },
      { key: 'edge', label: 'Edge of the blue cube', unit: 'units', read: s => s.a - s.b, tol: 0.4 },
      { key: 'left', label: 'Blue cube', unit: 'cubes', calc: r => r.edge ** 3, dp: 0 },
      { key: 'rule', label: 'a³ − b³ − 3 bricks', unit: 'cubes', calc: r => r.a ** 3 - r.b ** 3 - 3 * r.brick, dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: '(a³ − b³ − 3 bricks) ÷ blue cube, average', from: rows => mean(rows.map(r => r.rule / r.left)), true: () => 1, tol: 0.01 },
      { ask: '(a − b)³ is equal to', pick: ['a³ − b³', 'a³ − 3a²b − 3ab² − b³', 'a³ − 3a²b + 3ab² − b³', 'a³ − 3a²b + 3ab² + b³'], answer: () => 'a³ − 3a²b + 3ab² − b³' },
    ],
    why: 'The blue cube is a³ − b³ − 3ab(a − b). Opening the bracket gives (a − b)³ = a³ − 3a²b + 3ab² − b³.',
    trials: [[5, 2], [4, 1], [6, 2], [6, 3], [5, 1]].map(([a, b]) => ({ set: { a, b }, do: Array(4).fill('Take away a block') })),
    viva: [
      ['What is the volume of one brick in letters?', 'Its sides are a, b and a − b, so its volume is ab(a − b).'],
      ['Use the rule to work out 9³ as (10 − 1)³.', '1000 − 300 + 30 − 1 = 729.'],
      ['Why is (a − b)³ not a³ − b³?', 'Besides the small cube, three bricks of volume ab(a − b) must also be taken away.'],
    ],
  },
  {
    id: 'm9a-9',
    aim: 'Find the total volume of two cubes with water, restack them as two towers of equal height and find the rule for a³ + b³.',
    idea: 'Cutting and stacking does not change volume. The large cube can be cut so that, with the small cube, it makes two towers of the same height. Then total volume = height × total area of the two tops.',
    needs: ['Two sets of cubes with edges a and b, one set of soft clay', 'Overflow can', 'Measuring cylinder', 'Knife and thread'],
    steps: ['Choose a and b.', 'Lower both cubes into the full can and read the water that spills into the cylinder. 1 mL is 1 cm³.', 'Look at the second set: first the two cubes, then the cut pieces, then the two towers.', 'Count the units in the height of a tower, and the squares on the tops of both towers together.', 'Repeat for at least four pairs of numbers.'],
    care: ['Read the cylinder at the level of the water in the magnified view.', 'Fill the can up to the spout before lowering the cubes.'],
    setup: () => ({ a: 5, b: 2, show: 'Two cubes', in: false, t: 0 }),
    controls: [
      { key: 'a', label: 'a', min: 4, max: 6, step: 1, unit: 'cm' }, { key: 'b', label: 'b', min: 1, max: 3, step: 1, unit: 'cm' },
      { label: 'Lower the cubes', act: s => { s.in = true; }, when: s => !s.in },
      { key: 'show', label: 'Second set', options: ['Two cubes', 'Cut pieces', 'Two towers'] },
    ],
    change: (s, key) => { if (key !== 'show') { s.in = false; s.t = 0; } },
    tick: (s, dt) => { if (s.in) s.t = Math.min(1, s.t + dt / 2); },
    draw: (k, s) => {
      const { a, b } = s, p = a - b, A = TINT.a, Y = TINT.ab, O = TINT.ca, small = { at: [a + 2, 0, 0], size: [b, b, b], fill: TINT.b };
      solids(k, k.space(105, 410, 24), {
        'Two cubes': [{ at: [0, 0, 0], size: [a, a, a], fill: A }, small],
        'Cut pieces': [{ at: [0, b + 1, 0], size: [a, p, a], fill: A }, { at: [0, 0, b + 1], size: [a, b, p], fill: Y }, { at: [0, 0, 0], size: [a, b, b], fill: O }, small],
        'Two towers': [{ at: [0, 0, 0], size: [a, p, a], fill: A }, { at: [0, 0, a], size: [a, p, b], fill: Y }, { at: [a + 2, 0, 0], size: [b, b, a], fill: O }, { at: [a + 2, 0, a], size: [b, b, b], fill: TINT.b }],
      }[s.show]);
      const u = 10.5, drop = 130 * Math.min(1, s.t * 2), v = (a ** 3 + b ** 3) * s.t, bottom = 260 + drop, y = 40, h = 350;
      k.rect(442, 290, 108, 110, { fill: k.C.water, color: null }); k.poly([[442, 270], [442, 400], [550, 400], [550, 300], [606, 312]], { w: 3 }); k.line(550, 290, 550, 270, { w: 3 }); k.line(550, 290, 606, 302, { w: 3 });
      for (const [x, n, fill] of [[446, a, A], [450 + a * u, b, TINT.b]]) { k.line(x + (n * u) / 2, 40, x + (n * u) / 2, bottom - n * u, { w: 1 }); k.rect(x, bottom - n * u, n * u, n * u, { fill }); }
      const at = q => y + h - (q / 250) * h; k.rect(600, at(v), 56, y + h - at(v), { fill: k.C.water, color: null }); k.poly([[600, y - 8], [600, y + h], [656, y + h], [656, y - 8]]);
      k.scale(600, y, h, 0, 250, { vertical: true, step: 5, big: 50, body: null }); k.text('mL', 628, y - 22, { align: 'center', size: 15 });
      if (s.t >= 1) { k.eyepiece(730, 150, 58, v, { step: 2, big: 10, span: 12, min: 0, liquid: k.C.water }); k.line(672, 150, 658, at(v), { color: k.C.soft, w: 1 }); k.text('1 mark = 2 mL', 730, 226, { align: 'center', size: 15, color: k.C.soft }); }
      k.text('Overflow can', 496, 422, { align: 'center' }); k.text(s.show, 40, 34);
    },
    columns: [
      { key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => s.b },
      { key: 'v', label: 'Water spilt', unit: 'mL', read: s => s.a ** 3 + s.b ** 3, tol: 2, when: s => s.t >= 1 || 'Lower the cubes into the can and wait for the water.' },
      { key: 'h', label: 'Height of a tower', unit: 'cm', read: s => s.a + s.b, tol: 0.4, when: s => s.show === 'Two towers' || 'Stack the second set as two towers first.' },
      { key: 'top', label: 'Tops of both towers', unit: 'cm²', read: s => s.a ** 2 - s.a * s.b + s.b ** 2, tol: 0.4 },
      { key: 'V', label: 'Height × tops', unit: 'cm³', calc: r => r.h * r.top, dp: 0 },
      { key: 'q', label: 'a² − ab + b²', unit: 'cm²', calc: r => r.a ** 2 - r.a * r.b + r.b ** 2, dp: 0 },
    ],
    unique: true,
    rows: 4,
    graph: { x: 'V', y: 'v', fit: 'origin' },
    results: [
      { ask: 'Water spilt ÷ (height × tops), from the graph', from: (rows, line) => line.m, true: () => 1, tol: 0.03 },
      { ask: 'a³ + b³ is equal to', pick: ['(a + b)³', '(a + b)(a² + ab + b²)', '(a + b)(a² − ab + b²)', '(a − b)(a² + ab + b²)'], answer: () => '(a + b)(a² − ab + b²)' },
    ],
    why: 'Both towers are a + b high. Their tops measure a(a − b) and b², which is a² − ab + b² together. So a³ + b³ = (a + b)(a² − ab + b²).',
    trials: [[5, 2], [4, 1], [6, 3], [6, 1], [5, 3]].map(([a, b]) => ({ set: { a, b, show: 'Two towers' }, do: ['Lower the cubes'], wait: 3 })),
    viva: [
      ['Why does the spilt water give the volume of the cubes?', 'A solid that is fully under water pushes out its own volume of water.'],
      ['How many pieces is the large cube cut into?', 'Three. One goes into the first tower alone, one is laid on top of it and one goes under the small cube.'],
      ['Factorise x³ + 27.', '27 is 3³, so x³ + 27 = (x + 3)(x² − 3x + 9).'],
    ],
  },
  {
    id: 'm9a-10',
    aim: 'Remove a small cube from the corner of a big one, lay the rest out as one flat layer and find the rule for a³ − b³.',
    idea: 'When a cube of edge b is cut from the corner of a cube of edge a, the volume left is a³ − b³. Two cuts divide it into three blocks. If all three can lie with the same height, volume = height × total area of their tops.',
    needs: ['Clay or thermocol cube of edge a with a corner cube removed', 'Knife', 'Squared paper'],
    steps: ['Choose a and b, and look at the cube with its corner missing.', 'Cut it into three blocks and put them side by side.', 'Turn the yellow and pink blocks until all three have the same height.', 'Count the units in the height, and the squares on the three tops together.', 'Repeat for at least four pairs of numbers.'],
    care: ['Turning a block changes its height but not its volume.', 'Count the squares on the tops only, not on the sides.'],
    setup: () => ({ a: 5, b: 2, show: 'Corner missing', t2: 'Way 1', t3: 'Way 1' }),
    controls: [
      { key: 'a', label: 'a', min: 4, max: 6, step: 1, unit: 'units' }, { key: 'b', label: 'b', min: 1, max: 3, step: 1, unit: 'units' },
      { key: 'show', label: 'Blocks', options: ['Corner missing', 'Cut into three', 'Side by side'] },
      { key: 't2', label: 'Turn the yellow block', options: ['Way 1', 'Way 2', 'Way 3'] }, { key: 't3', label: 'Turn the pink block', options: ['Way 1', 'Way 2'] },
    ],
    draw: (k, s) => {
      const { a, b } = s, p = a - b, g = s.show === 'Corner missing' ? 0 : 1.5, A = TINT.a, Y = TINT.ab, R = TINT.b;
      if (s.show !== 'Side by side') {
        solids(k, k.space(330, 400, 27), [{ at: [0, 0, 0], size: [a, a, p], fill: A }, { at: [b + g, 0, p + g], size: [p, a, b], fill: Y }, { at: [0, b, p + g], size: [b, p, b], fill: R }]);
        k.text(g ? 'Two cuts give three blocks' : 'A cube of edge b is missing from the near corner', 40, 34);
      } else {
        const two = yellow(s), three = pink(s);
        solids(k, k.space(130, 405, 27), [{ at: [0, 0, 0], size: [a, a, p], fill: A }, { at: [a + 1, 0, 0], size: two, fill: Y }, { at: [a + two[0] + 2, 0, 0], size: three, fill: R }]);
        k.text('The three blocks side by side', 40, 34);
      }
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a }, { key: 'b', label: 'b', from: s => s.b },
      { key: 'h', label: 'Height of the layer', unit: 'units', read: s => s.a - s.b, tol: 0.4, when: s => s.show !== 'Side by side' ? 'Put the blocks side by side first.' : (yellow(s)[2] === s.a - s.b && pink(s)[2] === s.a - s.b) || 'The blocks do not have the same height yet. Turn them.' },
      { key: 'top', label: 'Tops of the three blocks', unit: 'squares', read: s => s.a ** 2 + s.a * s.b + s.b ** 2, tol: 0.4 },
      { key: 'V', label: 'Height × tops', unit: 'cubes', calc: r => r.h * r.top, dp: 0 },
      { key: 'd', label: 'a³ − b³', unit: 'cubes', calc: r => r.a ** 3 - r.b ** 3, dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: '(Height × tops) ÷ (a³ − b³), average', from: rows => mean(rows.map(r => r.V / r.d)), true: () => 1, tol: 0.01 },
      { ask: 'a³ − b³ is equal to', pick: ['(a − b)³', '(a − b)(a² − ab + b²)', '(a − b)(a² + ab + b²)', '(a + b)(a² − ab + b²)'], answer: () => '(a − b)(a² + ab + b²)' },
    ],
    why: 'Every block can lie with height a − b. The tops are then a², ab and b², so a³ − b³ = (a − b)(a² + ab + b²).',
    trials: [[5, 2], [4, 1], [6, 2], [6, 3], [5, 1]].map(([a, b]) => ({ set: { a, b, show: 'Side by side', t2: 'Way 3', t3: 'Way 2' } })),
    viva: [
      ['What are the three edges of the yellow block?', 'a, b and a − b.'],
      ['Factorise 8x³ − 1.', '(2x)³ − 1³ = (2x − 1)(4x² + 2x + 1).'],
      ['Is a³ − b³ larger than (a − b)³ when a > b > 0?', 'Yes. a³ − b³ − (a − b)³ = 3ab(a − b), which is positive.'],
    ],
  },
  {
    id: 'm9a-11',
    aim: 'Read the coordinates of points on a graph and see how their signs depend on the quadrant.',
    idea: 'The x-coordinate of a point is its distance from the y-axis, positive to the right and negative to the left. The y-coordinate is its distance from the x-axis, positive above and negative below. We write the point as (x, y).',
    needs: ['Graph sheet with both axes', 'Set of marked points', 'Ruler'],
    steps: ['Choose a point.', 'Switch on the guide lines if you need help to reach the axes.', 'Read x along the x-axis, then y along the y-axis. Some points lie halfway between two lines.', 'Say where the point lies.', 'Do this for all eight points.'],
    care: ['Read x first and y second. (2, 5) and (5, 2) are different points.', 'Do not forget the minus sign to the left of the y-axis and below the x-axis.'],
    setup: r => {
      const sign = [[1, 1], [-1, 1], [-1, -1], [1, -1]], far = r(0, 3, 1), list = sign.map(([p, q]) => [p * r(1, 2.5, 0.5), q * r(1, 5.5, 0.5)]);
      for (const i of [far, (far + r(1, 3, 1)) % 4]) list.push([sign[i][0] * r(3.5, 5.5, 0.5), sign[i][1] * r(1, 5.5, 0.5)]);
      list.push([r([-1, 1]) * r(3, 5, 0.5), 0], [0, r([-1, 1]) * r(1, 5, 0.5)]);
      const order = list.map(p => [r(0, 1), p]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
      return { point: 'A', guide: 'Off', at: Object.fromEntries(order.map((p, i) => ['ABCDEFGH'[i], p])) };
    },
    controls: [{ key: 'point', label: 'Point', options: [...'ABCDEFGH'] }, { key: 'guide', label: 'Guide lines', options: ['Off', 'On'] }],
    draw: (k, s) => {
      const g = k.graph(80, 20, 384, 384, { xmin: -6, xmax: 6, ymin: -6, ymax: 6, nx: 12, ny: 12 }), [x, y] = s.at[s.point];
      if (s.guide === 'On') { g.line([[x, 0], [x, y]], { color: k.C.red, dash: [6, 5] }); g.line([[0, y], [x, y]], { color: k.C.red, dash: [6, 5] }); }
      for (const [name, [p, q]] of Object.entries(s.at)) { const on = name === s.point; g.dot(p, q, { fill: on ? k.C.red : k.C.ink, r: on ? 7 : 5 }); k.text(name, g.X(p) + 13, g.Y(q) - 12, { bold: true, align: 'center', color: on ? k.C.red : k.C.ink }); }
      k.text('x-axis', 476, 212, { color: k.C.soft }); k.text('y-axis', 560, 34, { color: k.C.soft }); k.arrow(552, 34, 280, 34, { color: k.C.soft, w: 1, head: 7 });
      k.text(`Read point ${s.point}, the red one`, 550, 110); k.text('Each square is 1 unit wide', 550, 140, { color: k.C.soft }); k.text('and 1 unit high.', 550, 164, { color: k.C.soft });
    },
    columns: [
      { key: 'p', label: 'Point', from: s => s.point },
      { key: 'x', label: 'x-coordinate', read: s => s.at[s.point][0], tol: 0.2 },
      { key: 'y', label: 'y-coordinate', read: s => s.at[s.point][1], tol: 0.2 },
      { key: 'q', label: 'Where it lies', pick: PLACES.slice(0, 6), read: s => place(...s.at[s.point]) },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Number of points to the left of the y-axis', from: rows => rows.filter(r => r.x < -0.3).length, true: s => Object.values(s.at).filter(p => p[0] < 0).length, tol: 0.01 },
      { ask: 'Signs of (x, y) in the second quadrant', pick: ['(+, +)', '(−, +)', '(−, −)', '(+, −)'], answer: () => '(−, +)' },
      { ask: 'Every point on the y-axis has', pick: ['x = 0', 'y = 0', 'x = y', 'x = 1'], answer: () => 'x = 0' },
    ],
    why: 'The signs go (+, +), (−, +), (−, −), (+, −) as you move round from the first quadrant to the fourth. A point on an axis has one coordinate equal to zero and lies in no quadrant.',
    trials: [...'ABCDEFGH'].map(point => ({ set: { point, guide: 'On' } })),
    viva: [
      ['What are the coordinates of the origin?', '(0, 0). It is the point where the two axes cross.'],
      ['How far is (−3, 4) from the x-axis?', '4 units. The distance from the x-axis is the size of the y-coordinate.'],
      ['In which quadrant are both coordinates negative?', 'In the third quadrant.'],
    ],
  },
  {
    id: 'm9a-12',
    aim: 'Plot points from a list, join them in order and find the hidden picture.',
    idea: 'An ordered pair (x, y) fixes exactly one point. Start at the origin, go x units right (left if x is negative), then y units up (down if y is negative). If every point on the list is in its right place, the joined points make a picture.',
    needs: ['Graph sheet', 'List of ordered pairs', 'Sharp pencil and ruler'],
    steps: ['Find the next pair on your list. It is shown in red.', 'Move the pencil to that x and y, and mark the point.', 'Write in the table where the point lies.', 'Go on until the last point. Points are joined in order.', 'Say what the picture is.'],
    care: ['A point that is not the next one on your list gets a cross and is not joined.', 'Check the signs. (−3, 2) and (3, −2) are on opposite sides of the origin.'],
    setup: r => {
      const name = r(Object.keys(PICTURES)), flip = r([-1, 1]), dx = r(-1, 1, 1), dy = r(-1, 1, 1);
      return { x: 0, y: 0, n: 0, name, wrong: null, marked: false, list: PICTURES[name].map(([x, y]) => [x * flip + dx, y + dy]) };
    },
    controls: [
      { key: 'x', label: 'Pencil: x', min: -7, max: 7, step: 1 }, { key: 'y', label: 'Pencil: y', min: -7, max: 7, step: 1 },
      { label: 'Mark the point', act: s => { const next = s.list[s.n], ok = next && next[0] === s.x && next[1] === s.y; if (ok) s.n++; s.wrong = ok ? null : [s.x, s.y]; s.marked = true; }, when: s => !s.marked },
      { label: 'Clean sheet', act: s => { s.n = 0; s.wrong = null; s.marked = false; } },
    ],
    change: s => { s.marked = false; },
    draw: (k, s) => {
      const g = k.graph(60, 18, 392, 392, { xmin: -7, xmax: 7, ymin: -7, ymax: 7, nx: 14, ny: 14 }), done = s.list.slice(0, s.n), all = s.n === s.list.length;
      if (all) k.poly(done.map(([x, y]) => [g.X(x), g.Y(y)]), { close: true, fill: TINT.ab, alpha: 0.75, color: k.C.ink, w: 3 }); else if (s.n > 1) g.line(done, { w: 3 });
      done.forEach(([x, y]) => g.dot(x, y, { fill: k.C.ink }));
      if (s.wrong) { const [x, y] = [g.X(s.wrong[0]), g.Y(s.wrong[1])]; k.line(x - 7, y - 7, x + 7, y + 7, { color: k.C.red, w: 3 }); k.line(x - 7, y + 7, x + 7, y - 7, { color: k.C.red, w: 3 }); }
      k.circle(g.X(s.x), g.Y(s.y), 10, { color: k.C.red });
      k.text('Your list', 520, 34, { bold: true });
      s.list.forEach(([x, y], i) => k.text(`${i + 1}.  (${signed(x)}, ${signed(y)})`, i < 6 ? 520 : 660, 68 + (i % 6) * 32, { color: i === s.n ? k.C.red : i < s.n ? k.C.soft : k.C.lead, bold: i === s.n }));
      k.text(all ? 'All points are joined. What do you see?' : s.wrong ? 'That is not the next point on the list.' : 'The red circle is your pencil.', 500, 300, { size: 16 });
    },
    columns: [
      { key: 'x', label: 'x', from: s => s.x }, { key: 'y', label: 'y', from: s => s.y },
      { key: 'q', label: 'Where the point lies', pick: PLACES, read: s => place(s.x, s.y), when: s => s.marked || 'Mark the point on the sheet first.' },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'What is the hidden picture?', pick: Object.keys(PICTURES), answer: s => s.name },
      { ask: 'To reach (−3, 5) from the origin, go', pick: ['3 right and 5 up', '3 left and 5 up', '5 left and 3 up', '3 left and 5 down'], answer: () => '3 left and 5 up' },
    ],
    why: 'Each pair of numbers names one point, so anyone with the same list draws the same picture. Computers store letters, maps and drawings in this way.',
    trials: [[3, 4], [-2, 5], [-4, -1], [5, -3], [0, 2], [-6, 0], [0, 0]].map(([x, y]) => ({ set: { x, y }, do: ['Mark the point'] })),
    viva: [
      ['Why is (x, y) called an ordered pair?', 'The order matters. If you change the order you usually get another point.'],
      ['What happens to a picture if 2 is added to every x?', 'The whole picture moves 2 units to the right without changing its shape.'],
      ['What happens if every x changes its sign?', 'The picture is turned into its mirror image in the y-axis.'],
    ],
  },
  {
    id: 'm9a-13',
    aim: 'Measure the four angles made by two intersecting lines and find how they are related.',
    idea: 'Two lines that cross at O make four angles. Angles next to each other on a straight line are a linear pair. Angles that face each other across O are vertically opposite.',
    needs: ['Two thin strips pinned at O', 'Protractor', 'Magnifying glass', 'Drawing board'],
    steps: ['Move the end C along the edge of the board to turn the line CD.', 'Put the protractor on angle 1 and read it where the red line crosses the scale.', 'Move the protractor to angles 2, 3 and 4 and read each one.', 'Repeat for at least four positions of C.', 'Compare angle 1 with angle 3, and add angles 1 and 2.'],
    care: ['The centre of the protractor must be on O and its zero line along one arm.', 'Read to the nearest degree. Each number on the magnified scale is 10° from the next.'],
    setup: r => ({ c: 3, on: 'Angle 1', tilt: r(-18, 18, 1) }),
    controls: [{ key: 'c', label: 'Place of C on the edge', min: 0, max: 10, step: 1, unit: 'cm' }, { key: 'on', label: 'Protractor on', options: ['Angle 1', 'Angle 2', 'Angle 3', 'Angle 4'] }],
    draw: (k, s) => {
      const P = cross(s), n = +s.on.at(-1) - 1, O = P.O, ends = [P.A, P.C, P.B, P.D];
      k.line(110, 44, 490, 44, { color: k.C.soft, w: 1 }); for (let i = 0; i <= 10; i++) { k.line(120 + i * 36, 44, 120 + i * 36, 38, { color: k.C.soft, w: 1 }); }
      protractor(k, ends[n], O, ends[(n + 1) % 4], [690, 330]);
      k.line(...P.A, ...P.B, { w: 3 }); k.line(...P.C, ...P.D, { w: 3 }); k.circle(...O, 4, { fill: k.C.ink });
      for (let i = 0; i < 4; i++) k.text(i + 1, ...page(O, toward(O, ends[i]) + bend(ends[i], O, ends[(i + 1) % 4]) / 2, 42), { bold: true, align: 'center', color: i === n ? k.C.red : k.C.ink });
      k.text('A', P.A[0] - 16, P.A[1], { bold: true, align: 'center' }); k.text('B', P.B[0] + 16, P.B[1], { bold: true, align: 'center' }); k.text('C', P.C[0], 22, { bold: true, align: 'center' }); k.text('D', P.D[0] + 18, P.D[1] - 4, { bold: true, align: 'center' });
      k.text('Scale where the red', 690, 226, { align: 'center', color: k.C.soft }); k.text('line crosses it', 690, 248, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'c', label: 'Place of C', unit: 'cm', from: s => s.c },
      ...[1, 2, 3, 4].map(n => ({ key: `a${n}`, label: `Angle ${n}`, unit: '°', read: s => { const P = cross(s), a = Math.round(angle(P.A, P.O, P.C)); return n % 2 ? a : 180 - a; }, tol: 1 })),
      { key: 'sum', label: 'Angle 1 + angle 2', unit: '°', calc: r => r.a1 + r.a2, dp: 0 },
      { key: 'gap', label: 'Angle 1 − angle 3', unit: '°', calc: r => r.a1 - r.a3, dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Sum of two angles in a linear pair', unit: '°', from: rows => mean(rows.map(r => r.sum)), true: () => 180, tol: 0.012 },
      { ask: 'Vertically opposite angles are', pick: ['equal', 'together 90°', 'together 180°', 'not related'], answer: () => 'equal' },
    ],
    why: 'Angles 1 and 2 make a straight angle, and so do angles 2 and 3. Both angle 1 and angle 3 are 180° minus angle 2, so they must be equal.',
    trials: [0, 2, 5, 8, 10].map((c, i) => ({ set: { c, on: `Angle ${(i % 4) + 1}` } })),
    viva: [
      ['What do the four angles add up to?', '360°, a full turn around O.'],
      ['If one angle is 90°, what are the others?', 'All of them are 90°. The lines are perpendicular.'],
      ['Are two angles that add up to 180° always a linear pair?', 'No. They must also share an arm and lie next to each other on a straight line.'],
    ],
  },
  {
    id: 'm9a-14',
    aim: 'Draw two triangles from the same three parts and find which sets of parts always give congruent triangles.',
    idea: 'Congruent triangles have the same shape and size, so one covers the other exactly, after turning it over if needed. Each test (SSS, SAS, ASA, RHS) says that three matching parts are enough. We also try SSA, where the angle is not between the two sides.',
    needs: ['Drawing sheet and tracing paper', 'Ruler and compass', 'Protractor', 'Scissors'],
    steps: ['Choose a test. The given parts are drawn in blue and red, and they are the same in both triangles.', 'Choose where the last part is drawn. There are two possible places.', 'Measure the part named in the table, first in triangle ABC and then in triangle PQR.', 'Slide PQR fully onto ABC and see if it covers it.', 'Try all five tests. Try SSA with both places.'],
    care: ['One example that fails is enough to reject a test, but one that works does not prove it.', 'Measure while the triangles are apart.'],
    setup: r => ({ test: 'SSS', way: 'First place', on: 'ABC', slide: 0, A: r(36, 41, 1), b: r(6, 6.6, 0.1), a: r(4.8, 5.3, 0.1), hyp: r(6.6, 7.4, 0.1), leg: r(3.6, 4.4, 0.1) }),
    controls: [
      { key: 'test', label: 'Given parts', options: Object.keys(TESTS) }, { key: 'way', label: 'Draw the last part at', options: ['First place', 'Second place'] },
      { key: 'on', label: 'Ruler on triangle', options: ['ABC', 'PQR'] }, { key: 'slide', label: 'Slide PQR onto ABC', min: 0, max: 100, step: 10, unit: '%' },
    ],
    change: (s, key) => { if (key === 'test' || key === 'way') s.slide = 0; },
    draw: (k, s) => {
      const px = 28, T = TESTS[s.test], other = s.way === 'Second place', t = s.slide / 100, mirror = other && s.test !== 'SSA' ? -cos(PI * t) : 1, x2 = 430 + (70 - 430) * t;
      const put = (V, x, f) => Object.fromEntries(Object.entries(V).map(([n, [p, q]]) => [n, [x + p * px, 235 - q * px * f]])), one = put(corners(s, false), 70, 1), two = put(corners(s, other), x2, mirror);
      const show = (V, names, fill, alpha) => {
        const mid = [mean([V.A[0], V.B[0], V.C[0]]), mean([V.A[1], V.B[1], V.C[1]])];
        k.poly([V.A, V.B, V.C], { close: true, fill, alpha, w: 1.5 });
        T.sides.forEach(([p, q]) => k.line(...V[p], ...V[q], { color: k.C.blue, w: 4 })); T.angles.forEach(([p, q, r]) => mark(k, V[p], V[q], V[r]));
        if (s.test === 'SSS') k.line(...V.F, ...V.C, { dash: [5, 5], color: k.C.soft });
        names.forEach((n, i) => { const p = V['ABC'[i]], a = toward(mid, p); k.text(n, ...page(p, a, 16), { bold: true, align: 'center', color: k.C.ink }); });
      };
      if (s.test === 'SSA' && t === 0) { const a = toward(two.C, two.F), d = Math.acos(corners(s, false).C[1] / s.a) * 180 / PI + 14; k.arc(...two.C, s.a * px, a - d, a + d, { dash: [6, 5], color: k.C.soft }); k.line(two.A[0], 235, 750, 235, { color: k.C.soft, w: 1 }); }
      show(one, ['A', 'B', 'C'], TINT.a, 1); if (t < 1) show(two, ['P', 'Q', 'R'], TINT.ab, 0.75); else show(two, ['', '', ''], TINT.ab, 0.6);
      if (t === 0) { const V = s.on === 'ABC' ? one : two, [p, q] = T.line, third = [...'ABC'].find(n => n !== p && n !== q); ruler(k, V[p], toward(V[p], V[q]), px, Math.ceil(hypot(V[p][0] - V[q][0], V[p][1] - V[q][1]) / px + 0.3), s.test === 'SSS' ? 1 : bend(V[q], V[p], V[third]) > 0 ? -1 : 1); }
      k.text(`${s.test}: ${T.say}`, 40, 34); k.text(`Measure: ${T.part}${s.on === 'PQR' ? ' (same part in PQR)' : ''}`, 40, 425, { color: k.C.soft });
    },
    columns: [
      { key: 'test', label: 'Given parts', from: s => s.test }, { key: 'way', label: 'Last part drawn at', from: s => s.way }, { key: 'part', label: 'Part to measure', from: s => TESTS[s.test].part },
      { key: 'l1', label: 'In triangle ABC', unit: 'cm', read: s => partOf(s, false), tol: 0.1 },
      { key: 'l2', label: 'In triangle PQR', unit: 'cm', read: s => partOf(s, s.way === 'Second place'), tol: 0.1 },
      { key: 'fits', label: 'PQR placed on ABC', pick: ['Covers it exactly', 'Does not cover it'], read: s => (s.test === 'SSA' && s.way === 'Second place' ? 'Does not cover it' : 'Covers it exactly'), when: s => s.slide === 100 || 'Measure both triangles, then slide PQR fully onto ABC.' },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Which set of three parts does not always give congruent triangles?', pick: Object.keys(TESTS), answer: () => 'SSA' },
      { ask: 'Why does it fail?', pick: ['The compass arc can cut the base line at two points', 'The angles do not add up to 180°', 'The triangle is turned over', 'The sides are too short'], answer: () => 'The compass arc can cut the base line at two points' },
    ],
    why: 'In SSS, SAS, ASA and RHS the second place only gives a mirror image, which still covers the first triangle when it is turned over. In SSA the last side can meet the base line at two points, so two different triangles have the same three parts. If the angle is 90°, SSA becomes RHS and it works.',
    trials: [['SSS', 'Second place'], ['SAS', 'Second place'], ['ASA', 'First place'], ['RHS', 'Second place'], ['SSA', 'First place'], ['SSA', 'Second place'], ['SAS', 'First place']].map(([test, way], i) => ({ set: { test, way, on: i % 2 ? 'ABC' : 'PQR', slide: 100 } })),
    viva: [
      ['Is AAA a test for congruence?', 'No. Triangles with equal angles have the same shape but can have different sizes.'],
      ['Why does AAS also work?', 'If two angles are equal, the third is equal too, because the sum is 180°. So AAS becomes ASA.'],
      ['Are two triangles of equal area always congruent?', 'No. For example, sides about the right angle of 2 and 6 or of 3 and 4 both give an area of 6.'],
    ],
  },
  angleLab({
    id: 'm9a-15',
    aim: 'Show that the three angles of a triangle add up to 180°.',
    needs: ['Card triangles of different shapes', 'Protractor', 'Coloured pencils and scissors', 'Glue and paper'],
    idea: 'If the three corners of a triangle are torn off and placed side by side at one point, they fill a straight angle, which is 180°. You can also measure the three angles and add them.',
    steps: ['Move A to make a triangle.', 'Put the protractor on each angle and read it.', 'Tear off the corners and join them at one point.', 'Write the three angles in your table.', 'Repeat for at least four different triangles, one of them with an obtuse angle.'],
    care: ['Put the centre of the protractor exactly on the corner, and its zero line along one side.', 'Read the scale that starts at zero on that side.', 'Your sum may be 179° or 181°, because each reading is rounded.'],
    begin: () => ({ x: 3, y: 7, torn: false }), moves: apex, ...tear,
    figure: s => ({ A: [130 + s.x * 40, 345 - s.y * 30], B: [150, 345], C: [510, 345] }), arms: { A: ['B', 'A', 'C'], B: ['A', 'B', 'C'], C: ['A', 'C', 'B'] },
    scene: (k, s, { A, B, C }) => {
      k.poly([A, B, C], { close: true, fill: '#f3f6f8', w: 2.5 }); slice(k, A, toward(A, C), bend(C, A, B), 30, TINT.a); slice(k, B, toward(B, A), bend(A, B, C), 30, TINT.ab); slice(k, C, toward(C, B), bend(B, C, A), 30, TINT.b);
      if (s.torn) { k.line(595, 190, 785, 190, { color: k.C.red, dash: [6, 5] }); together(k, [690, 190], 180, [angle(A, B, C), angle(B, A, C), angle(A, C, B)], [TINT.ab, TINT.a, TINT.b]); k.text('The corners, joined', 690, 212, { align: 'center', size: 15 }); }
    },
    say: ['Each corner has its own', 'colour in the triangle.'], calc: [{ key: 'sum', label: 'A + B + C', unit: '°', calc: q => q.A + q.B + q.C, dp: 0 }], rows: 4,
    results: [
      { ask: 'The mean of your sums is close to', unit: '°', from: rows => mean(rows.map(q => q.sum)), true: () => 180, tol: 0.01 },
      { ask: 'Use this rule: two angles of a triangle are 47° and 68°. The third one is', unit: '°', from: rows => Math.round(mean(rows.map(q => q.sum)) / 10) * 10 - 115, true: () => 65, tol: 0.005 },
    ],
    why: 'The joined corners always make a straight line, whatever the shape. To prove it, draw a line through A parallel to BC. The alternate angles at A equal the angles B and C, and the three together make a straight angle.',
    trials: [[3, 7], [0, 5], [8, 8], [5, 4], [10, 6]].map(([x, y]) => ({ set: { x, y }, do: ['Tear off the corners and join them'] })),
    viva: [
      ['Can a triangle have two obtuse angles?', 'No. Two of them would already add up to more than 180°.'],
      ['What are the angles of an equilateral triangle?', '60° each.'],
      ['Is measuring many triangles a proof?', 'No. It shows the pattern, but a proof must cover every triangle.'],
    ],
  }),
  angleLab({
    id: 'm9a-16',
    aim: 'Show that an exterior angle of a triangle is equal to the sum of the two interior opposite angles.',
    needs: ['Card triangle on a sheet of paper', 'Ruler to make one side longer', 'Protractor', 'Scissors and coloured pencils'],
    idea: 'When the side BC is made longer to D, the angle ACD outside the triangle is an exterior angle. The angles A and B are far from it, so they are called the interior opposite angles.',
    steps: ['Move A to make a triangle. BC is already drawn on to D.', 'Read the angles A and B with the protractor.', 'Read the exterior angle ACD.', 'Tear off A and B and place them in the exterior angle.', 'Repeat for at least four triangles.'],
    care: ['Draw the line BCD with a ruler in one go.', 'Choose the scale of the protractor that starts at zero.', 'Do not mix up ACD with the interior angle ACB.'],
    begin: () => ({ x: 3, y: 7, torn: false }), moves: apex, ...tear,
    figure: s => ({ A: [130 + s.x * 26, 345 - s.y * 30], B: [140, 345], C: [380, 345], D: [540, 345] }), arms: { A: ['B', 'A', 'C'], B: ['A', 'B', 'C'], ACD: ['A', 'C', 'D'] },
    scene: (k, s, { A, B, C, D }) => {
      k.poly([A, B, C], { close: true, fill: '#f3f6f8', w: 2.5 }); k.line(...C, ...D, { w: 2.5 }); slice(k, A, toward(A, C), bend(C, A, B), 30, TINT.a); slice(k, B, toward(B, A), bend(A, B, C), 30, TINT.ab);
      if (s.torn) { const out = angle(A, C, D); slice(k, [670, 190], -out, angle(B, A, C), 62, TINT.a); slice(k, [670, 190], -out + angle(B, A, C), angle(A, B, C), 62, TINT.ab); k.line(670, 190, 780, 190, { w: 2.5 }); k.line(670, 190, ...page([670, 190], -out, 88), { w: 2.5 }); k.text('A and B in the angle ACD', 670, 212, { align: 'center', size: 15 }); }
    },
    say: ['A and B are coloured', 'inside the triangle.'], calc: [{ key: 'sum', label: 'A + B', unit: '°', calc: q => q.A + q.B, dp: 0 }], rows: 4,
    results: [
      { ask: 'Exterior angle ÷ (A + B), mean of your table', from: rows => mean(rows.map(q => q.ACD / q.sum)), true: () => 1, tol: 0.015 },
      { ask: 'Use this rule: an exterior angle is 110° and one interior opposite angle is 45°. The other one is', unit: '°', from: rows => Math.round(110 * mean(rows.map(q => q.sum / q.ACD))) - 45, true: () => 65, tol: 0.03 },
    ],
    why: 'A + B + ACB = 180°, and ACB + ACD = 180° because BCD is a straight line. So ACD = A + B. It follows that an exterior angle is greater than either of the interior opposite angles.',
    trials: [[3, 7], [0, 5], [8, 8], [5, 4], [10, 6]].map(([x, y]) => ({ set: { x, y }, do: ['Tear off the corners and join them'] })),
    viva: [
      ['How many exterior angles has a triangle?', 'Six, two equal ones at each corner.'],
      ['What do the three exterior angles, one at each corner, add up to?', '360°.'],
      ['Can an exterior angle be acute?', 'Yes, when the interior angle next to it is obtuse.'],
    ],
  }),
  angleLab({
    id: 'm9a-17',
    aim: 'Show that the four angles of a quadrilateral add up to 360°.',
    needs: ['Card quadrilaterals of different shapes', 'Protractor', 'Coloured pencils and scissors', 'Glue and paper'],
    idea: 'A diagonal cuts a quadrilateral into two triangles. The angles of each triangle add up to 180°, so all the angles together make 2 × 180°. If the four corners are torn off, they fill a full turn round one point.',
    steps: ['Move A and D to make a quadrilateral.', 'Read each of the four angles with the protractor.', 'Tear off the corners and join them at one point.', 'Write the angles in your table.', 'Repeat for at least four different shapes.'],
    care: ['Put the centre of the protractor exactly on the corner.', 'Your sum may differ from 360° by 1° or 2°, because each reading is rounded.', 'Choose shapes that really look different.'],
    begin: () => ({ x: 2, y: 6, d: 7, torn: false }), ...tear,
    moves: [{ key: 'x', label: 'Move A sideways', min: 0, max: 5, step: 1 }, { key: 'y', label: 'Move A up', min: 4, max: 8, step: 1 }, { key: 'd', label: 'Move D sideways', min: 5, max: 9, step: 1 }],
    figure: s => ({ A: [125 + s.x * 25, 340 - s.y * 29], B: [130, 340], C: [470, 340], D: [280 + s.d * 25, 110] }), arms: { A: ['B', 'A', 'D'], B: ['A', 'B', 'C'], C: ['B', 'C', 'D'], D: ['A', 'D', 'C'] },
    scene: (k, s, { A, B, C, D }) => {
      k.poly([A, B, C, D], { close: true, fill: '#f3f6f8', w: 2.5 }); const list = [[D, A, B, TINT.a], [A, B, C, TINT.ab], [B, C, D, TINT.b], [C, D, A, TINT.c]]; for (const [a, p, b, fill] of list) slice(k, p, toward(p, a), bend(a, p, b), 28, fill);
      if (s.torn) { together(k, [690, 172], 0, list.map(([a, p, b]) => angle(a, p, b)), list.map(q => q[3])); k.text('The corners, joined', 690, 252, { align: 'center', size: 15 }); }
    },
    say: ['Each corner has', 'its own colour.'], calc: [{ key: 'sum', label: 'A + B + C + D', unit: '°', calc: q => q.A + q.B + q.C + q.D, dp: 0 }], rows: 4,
    results: [
      { ask: 'The mean of your sums is close to', unit: '°', from: rows => mean(rows.map(q => q.sum)), true: () => 360, tol: 0.006 },
      { ask: 'Use this rule: three angles are 80°, 95° and 110°. The fourth one is', unit: '°', from: rows => Math.round(mean(rows.map(q => q.sum)) / 10) * 10 - 285, true: () => 75, tol: 0.005 },
    ],
    why: 'The four corners fill a full turn, which is 360°. The same idea works for any polygon with n sides: diagonals from one corner cut it into n − 2 triangles, so its angles add up to (n − 2) × 180°.',
    trials: [[2, 6, 7], [0, 4, 9], [5, 8, 5], [1, 7, 6], [4, 5, 8]].map(([x, y, d]) => ({ set: { x, y, d }, do: ['Tear off the corners and join them'] })),
    viva: [
      ['What is the sum of the angles of a pentagon?', '(5 − 2) × 180° = 540°.'],
      ['Can all four angles of a quadrilateral be acute?', 'No. Their sum would be less than 360°.'],
      ['Can all four be right angles?', 'Yes. Then it is a rectangle.'],
    ],
  }),
];
