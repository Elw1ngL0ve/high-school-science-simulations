import { chance, die } from './m9b.js';

// Shared by the activities in this file.
const mean = list => list.reduce((t, q) => t + q, 0) / list.length;
const gap = (A, B) => Math.hypot(B[0] - A[0], B[1] - A[1]);
const tenth = q => +q.toFixed(1);
const PALE = '#cfe0f7', WARM = '#f6d3a8', LEAF = '#cfe8d6';
// Angle QPR in degrees.
const corner = (P, Q, R) => { const d = Math.abs(Math.atan2(Q[1] - P[1], Q[0] - P[0]) - Math.atan2(R[1] - P[1], R[0] - P[0])) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
// A ruler with its zero at A, laid along AB. u = page units in 1 cm. side says which side of AB it lies on.
const ruler = (k, A, B, u, side = 1) => {
  const a = Math.atan2(B[1] - A[1], B[0] - A[0]), cm = Math.ceil(gap(A, B) / u + 0.3);
  const P = (q, h) => [A[0] + q * u * Math.cos(a) - side * h * Math.sin(a), A[1] + q * u * Math.sin(a) + side * h * Math.cos(a)];
  k.poly([P(-0.15, 0), P(cm + 0.15, 0), P(cm + 0.15, 32), P(-0.15, 32)], { close: true, fill: '#f5e7c8', alpha: 0.9, w: 1 });
  for (let i = 0; i <= cm * 10; i++) k.line(...P(i / 10, 0), ...P(i / 10, i % 10 ? (i % 5 ? 6 : 10) : 14), { w: 1 });
  for (let i = 0; i <= cm; i++) k.text(i, ...P(i, 23), { size: 14, align: 'center', angle: a * 180 / Math.PI + (Math.cos(a) < 0 ? 180 : 0) });
};
// A protractor at P with its zero along PQ, turning towards PR. Dashed lines carry both arms out to the scale.
const protractor = (k, P, Q, R, r = 100) => {
  const from = Math.atan2(Q[1] - P[1], Q[0] - P[0]), to = Math.atan2(R[1] - P[1], R[0] - P[0]), way = Math.sin(to - from) >= 0 ? 1 : -1;
  const at = (d, q) => [P[0] + q * Math.cos(from + way * k.rad(d)), P[1] + q * Math.sin(from + way * k.rad(d))];
  k.poly(Array.from({ length: 61 }, (_, i) => at(i * 3, r)), { close: true, fill: k.C.white, alpha: 0.8, w: 1 });
  for (let d = 0; d <= 180; d++) k.line(...at(d, r), ...at(d, r - (d % 10 ? (d % 5 ? 6 : 10) : 14)), { w: 0.8 });
  for (let d = 0; d <= 180; d += 20) k.text(d, ...at(d, r - 25), { size: 14, align: 'center' });
  for (const a of [from, to]) k.line(...P, P[0] + (r + 14) * Math.cos(a), P[1] + (r + 14) * Math.sin(a), { color: k.C.red, w: 1.5, dash: [5, 4] });
};

// m10b-2: mass of the card triangle in g.
const mass = s => s.card * s.f * (0.08 * s.size) ** 2 / 2;
// m10b-3: corners of the first quadrilateral in cm, with A at zero, and the four sides.
const SIDES = { AB: [0, 1], BC: [1, 2], CD: [2, 3], DA: [3, 0] };
const length = s => { const [i, j] = SIDES[s.side], T = quad(s); return gap(T[i], T[j]); };
const quad = s => [[0, 0], [4, 0], s.C, s.D];

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), PI = Math.PI;
// Circle for the tangent activities: centre, page units in 1 cm, and a point at angle a (clockwise from the right) and distance d cm.
const MID = [230, 225], U = 34, round = (a, d) => [MID[0] + d * U * Math.cos((a * PI) / 180), MID[1] + d * U * Math.sin((a * PI) / 180)];
const names = (k, list) => list.forEach(([t, p, dx, dy]) => { k.circle(...p, 4, { fill: k.C.ink, color: null }); k.text(t, p[0] + dx, p[1] + dy, { align: 'center', bold: true, color: k.C.ink }); });
// Angle between OP and either tangent, seen from O.
const open = s => (Math.acos(s.r1 / s.d) * 180) / PI;
// m10b-10: length in cm of the row of slices, along the points of the teeth.
const row = s => s.n * s.r2 * Math.sin(PI / s.n);
// m10b-12
const holds = s => (PI * s.h * (s.R * s.R + s.r3 * s.r3 + s.R * s.r3)) / 3;
// m10b-13 and 14: marks of 50 students in classes of 10. The careful student adds up the frequencies.
const marks = r => { const f = [r(3, 5, 1), r(5, 8, 1), r(9, 12, 1), r(10, 13, 1), r(5, 7, 1)]; return [...f, 50 - f.reduce((a, b) => a + b, 0)]; };
const less = (f, x) => f.slice(0, x / 10).reduce((a, b) => a + b, 0), medianOf = f => { const i = f.findIndex((_, j) => less(f, 10 * (j + 1)) >= 25); return 10 * i + ((25 - less(f, 10 * i)) / f[i]) * 10; };
const ogive = ({ more, ...lab }) => {
  const total = (f, x) => (more ? 50 - less(f, x) : less(f, x));
  return {
    setup: r => ({ f: marks(r), x: more ? 0 : 10 }), controls: [{ key: 'x', label: more ? 'Lower limit' : 'Upper limit', min: more ? 0 : 10, max: more ? 50 : 60, step: 10, unit: 'marks' }],
    draw: (k, s) => {
      k.rect(30, 30, 250, 300, { fill: k.C.white }); k.text('Marks', 90, 54, { align: 'center', bold: true }); k.text('Students', 210, 54, { align: 'center', bold: true }); k.line(30, 72, 280, 72); k.line(150, 30, 150, 330, { w: 1 });
      s.f.forEach((n, i) => { const on = more ? 10 * i >= s.x : 10 * (i + 1) <= s.x; if (on) k.rect(32, 76 + i * 42, 246, 40, { fill: '#fff3c4', color: null }); k.text(`${i * 10} to ${i * 10 + 10}`, 90, 97 + i * 42, { align: 'center' }); k.text(n, 210, 97 + i * 42, { align: 'center', size: 19 }); });
      k.text(more ? `Add all the students with ${s.x} marks or more.` : `Add all the students with less than ${s.x} marks.`, 30, 360, { size: 16 }); k.text('50 students in all', 30, 390, { size: 15, color: k.C.soft });
      const g = k.graph(380, 40, 380, 300, { xmin: 0, xmax: 60, ymin: 0, ymax: 50, nx: 6, ny: 5, xlabel: 'Marks', ylabel: 'Cumulative frequency' }), pts = range(0, 6).map(i => 10 * i).filter(x => (more ? x > s.x : x < s.x)).map(x => [x, total(s.f, x)]); if (pts.length > 1) g.line(pts, { w: 2.5 }); pts.forEach(p => g.dot(...p)); g.line([[s.x, 0], [s.x, 50]], { color: k.C.red, w: 1.5, dash: [6, 5] });
      k.text('?', g.X(s.x) + (s.x > 50 ? -14 : 14), 60, { align: 'center', bold: true, size: 22, color: k.C.red });
    },
    columns: [{ key: 'x', label: more ? 'Marks: this or more' : 'Marks: less than', from: s => s.x }, { key: 'c', label: 'Cumulative frequency', read: s => total(s.f, s.x), tol: 0.1 }],
    unique: true, rows: 6, graph: { x: 'x', y: 'c', fit: 'smooth' }, trials: range(0, 5).map(i => ({ set: { x: more ? 10 * i : 10 * (i + 1) } })),
    results: [
      { ask: 'Median marks, where the curve reaches 25 students', unit: 'marks', from: rows => { const v = [...rows, more ? { x: 60, c: 0 } : { x: 0, c: 0 }].sort((a, b) => a.x - b.x), i = v.findIndex((q, j) => j && (more ? q.c <= 25 : q.c >= 25)); return v[i - 1].x + ((25 - v[i - 1].c) / (v[i].c - v[i - 1].c)) * 10; }, true: s => medianOf(s.f), tol: 0.04 },
      ...lab.asks,
    ],
    ...lab,
  };
};

export default [
  {
    id: 'm10b-1',
    aim: 'Cover two similar triangles with equal small triangles and find how their areas are linked to their sides.',
    needs: ['Card triangle ABC', 'Ruler', 'Coloured pencils'],
    idea: 'Divide each side of triangle ABC into n equal parts and join the marks with lines parallel to the sides. The triangle is now covered with small triangles that are all equal. A smaller triangle ADE at the corner A, with m parts on a side, is similar to ABC and is covered with the same small triangles.',
    steps: ['Set n, the number of parts on AB.', 'Set m, the number of parts on AD. Keep m smaller than n.', 'Count the small triangles inside ADE, which is coloured.', 'Count the small triangles inside the whole of ABC.', 'Record at least five pairs and compare the three last columns.'],
    care: ['Count row by row, starting from A.', 'Count the triangles that point down as well as those that point up.'],
    setup: r => ({ n: r(4, 6, 1), m: 2, ax: r(180, 460, 20) }),
    controls: [
      { key: 'n', label: 'Parts on AB, n', min: 3, max: 8, step: 1 },
      { key: 'm', label: 'Parts on AD, m', min: 1, max: 7, step: 1 },
    ],
    draw: (k, s) => {
      const A = [s.ax, 48], B = [80, 398], C = [560, 398], m = Math.min(s.m, s.n), at = (i, j) => [0, 1].map(q => A[q] + ((B[q] - A[q]) * (i - j) + (C[q] - A[q]) * j) / s.n);
      k.poly([A, at(m, 0), at(m, m)], { close: true, fill: k.C.yellow, alpha: 0.6, color: null });
      for (let i = 0; i < s.n; i++) { k.line(...at(i + 1, 0), ...at(i + 1, i + 1), { w: 1.5 }); k.line(...at(i, i), ...at(s.n, i), { w: 1.5 }); k.line(...at(i, 0), ...at(s.n, s.n - i), { w: 1.5 }); }
      k.poly([A, at(m, 0), at(m, m)], { close: true, color: k.C.red, w: 3.5 });
      k.text('A', A[0], 30, { align: 'center', bold: true }); k.text('B', 66, 408, { align: 'center', bold: true }); k.text('C', 574, 408, { align: 'center', bold: true });
      if (m < s.n) { const D = at(m, 0), E = at(m, m); k.text('D', D[0] - 16, D[1] - 2, { align: 'center', bold: true }); k.text('E', E[0] + 16, E[1] - 2, { align: 'center', bold: true }); }
      k.text('DE is parallel to BC', 600, 80); k.text('All small triangles', 600, 120); k.text('are equal', 600, 144);
    },
    columns: [
      { key: 'm', label: 'Parts on AD', from: s => s.m, when: s => s.m < s.n || 'ADE must be smaller than ABC. Lower m or raise n.' },
      { key: 'n', label: 'Parts on AB', from: s => s.n },
      { key: 'p', label: 'Small triangles in ADE', read: s => s.m ** 2, tol: 0.1 },
      { key: 'q', label: 'Small triangles in ABC', read: s => s.n ** 2, tol: 0.1 },
      { key: 'side', label: 'AD ÷ AB', calc: r => r.m / r.n, dp: 3 },
      { key: 'area', label: 'Area ADE ÷ area ABC', calc: r => r.p / r.q, dp: 3 },
      { key: 'sq', label: '(AD ÷ AB)²', calc: r => (r.m / r.n) ** 2, dp: 3 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The ratio of the areas of two similar triangles equals', pick: ['the square of the ratio of their sides', 'the ratio of their sides', 'twice the ratio of their sides', 'the ratio of their angles'], answer: () => 'the square of the ratio of their sides' },
      { ask: 'Use your rule: the sides of two similar triangles are in the ratio 3 : 10 and the larger area is 200 cm². Find the smaller area', unit: 'cm²', from: rows => 18 * mean(rows.map(r => r.area / r.sq)), true: () => 18, tol: 0.02 },
    ],
    why: 'The rows hold 1, 3, 5, … small triangles, and the sum of the first m odd numbers is m². So the areas are m² and n² small triangles, while the sides are m and n parts long.',
    trials: [[2, 3], [3, 4], [2, 5], [5, 6], [4, 8]].map(([m, n]) => ({ set: { n, m } })),
    viva: [
      ['If the sides are doubled, what happens to the area?', 'It becomes 4 times as large.'],
      ['The areas of two similar triangles are 16 cm² and 25 cm². What is the ratio of their sides?', '4 : 5, the square roots of 16 and 25.'],
      ['Is the ratio of the perimeters also squared?', 'No. A perimeter is a length, so it changes in the same ratio as the sides.'],
    ],
  },
  {
    id: 'm10b-2',
    aim: 'Compare the areas of similar triangles by cutting them from one sheet of card and weighing them.',
    needs: ['Thick card of even thickness', 'Copier that enlarges and reduces', 'Digital balance reading 0.01 g', 'Ruler', 'Scissors'],
    idea: 'A sheet of even card has the same mass on every square centimetre. So the mass of a shape cut from it tells you its area without any formula. A copier changes all the lengths in one ratio, so every copy is similar to the first triangle.',
    steps: ['Set the size on the copier. The triangle is printed on card.', 'Read the length of the base on the ruler.', 'Cut the triangle out and put it on the balance. Read the mass.', 'Record at least five sizes.', 'Use the graph of mass against base² for the last question.'],
    care: ['All triangles must come from the same sheet of card.', 'Check that the balance shows zero before you put the card on it.'],
    setup: r => ({ size: 100, f: r(0.55, 0.7, 0.05), card: r(0.08, 0.14, 0.01), cut: false }),
    controls: [
      { key: 'size', label: 'Copier size', min: 50, max: 150, step: 10, unit: '%' },
      { label: 'Cut it out and weigh it', act: s => { s.cut = true; }, when: s => !s.cut },
    ],
    change: s => { s.cut = false; },
    draw: (k, s) => {
      const u = 36, b = 0.08 * s.size, tri = (x, y, q) => [[x, y], [x + b * q, y], [x + b * q * 0.4, y - b * s.f * q]];
      k.poly(tri(50, 365, u), { close: true, fill: WARM }); k.scale(50, 368, 13 * u, 0, 13, { step: 0.1, big: 1 });
      k.text('Base', 50, 420); k.text('Ruler in cm', 518, 420, { align: 'right' });
      if (s.cut) k.poly(tri(675 - b * 4.5, 318, 9), { close: true, fill: WARM });
      k.rect(605, 320, 140, 8, { fill: k.C.metal }); k.rect(665, 328, 20, 12, { fill: k.C.metal }); k.rect(595, 340, 160, 60, { fill: k.C.metal, r: 8 });
      k.digital(675, 370, (s.cut ? mass(s) : 0).toFixed(2), 'g'); k.text('Digital balance', 675, 420, { align: 'center' });
    },
    columns: [
      { key: 'size', label: 'Copier size', unit: '%', from: s => s.size },
      { key: 'b', label: 'Base', unit: 'cm', read: s => tenth(0.08 * s.size), tol: 0.1 },
      { key: 'g', label: 'Mass', unit: 'g', read: s => +mass(s).toFixed(2), tol: 0.01, when: s => s.cut || 'Cut the triangle out and weigh it first.' },
      { key: 'sq', label: 'Base²', unit: 'cm²', calc: r => r.b ** 2, dp: 1 },
      { key: 'q', label: 'Mass ÷ base²', unit: 'g/cm²', calc: r => r.g / r.b ** 2, dp: 4 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'sq', y: 'g', fit: 'origin' },
    results: [
      { ask: 'If every side becomes 3 times as long, the area becomes', pick: ['3 times as large', '6 times as large', '9 times as large', '27 times as large'], answer: () => '9 times as large' },
      { ask: 'Mass of a similar triangle with a base of 15 cm, from the same card', unit: 'g', from: (rows, line) => 225 * line.m, true: s => 112.5 * s.f * s.card, tol: 0.03 },
    ],
    why: 'The graph is a straight line through zero, so mass, and with it area, grows in step with the square of the side. This holds for any shape that is enlarged, not only for triangles.',
    trials: [50, 70, 100, 120, 150].map(size => ({ set: { size }, do: ['Cut it out and weigh it'] })),
    viva: [
      ['Why does the mass tell us the area here?', 'The card has the same thickness and material everywhere, so equal areas have equal masses.'],
      ['Does the result change if you use the height in place of the base?', 'No. The height changes in the same ratio as the base.'],
      ['A map is enlarged to twice its length and width. How much more paper does it need?', '4 times as much.'],
    ],
  },
  {
    id: 'm10b-3',
    aim: 'Draw a quadrilateral similar to a given one in the ratio m : n, and check its sides.',
    needs: ['Ruler', 'Compasses', 'Set squares for parallel lines', 'Sharp pencil'],
    idea: 'Mark equal steps on a slanting ray from A. Join step n to B, and draw a parallel line through step m. By the basic proportionality theorem it cuts AB, or AB made longer, at m/n of its length. Parallel lines then carry the same ratio round the whole figure.',
    steps: ['Choose m and n. The new figure will be m/n times as large.', 'Do the three steps of the drawing one by one and watch what each step adds.', 'Choose a side. Read it on the first figure and then on the new one.', 'Record at least five sides, using more than one ratio.', 'Compare new ÷ old with m/n.'],
    care: ['Keep the compasses at the same width for every step on the ray.', 'If m is larger than n, make the lines AB, AC and AD longer first.'],
    setup: r => ({ C: [r(3.6, 4.4, 0.2), r(2.8, 3.2, 0.2)], D: [r(0.3, 0.9, 0.3), r(2.6, 3, 0.2)], m: 3, n: 2, stage: 0, side: 'AB', on: 'First figure' }),
    controls: [
      { key: 'm', label: 'm', min: 1, max: 4, step: 1 },
      { key: 'n', label: 'n', min: 2, max: 4, step: 1 },
      { label: 'Do the next step', act: s => { s.stage++; }, when: s => s.stage < 3 },
      { key: 'side', label: 'Side', options: Object.keys(SIDES) },
      { key: 'on', label: 'Ruler on', options: ['First figure', 'New figure'] },
    ],
    change: (s, key) => { if (key === 'm' || key === 'n') s.stage = 0; },
    draw: (k, s) => {
      const u = 40, z = s.m / s.n, at = ([x, y], q = 1) => [70 + x * u * q, 305 - y * u * q], old = quad(s).map(p => at(p)), now = quad(s).map(p => at(p, z)), step = i => [70 + i * 33, 305 + i * 23], far = Math.max(1, z) * 1.06;
      if (s.stage > 0) {
        for (const p of quad(s).slice(1)) k.line(...old[0], ...at(p, far), { color: k.C.soft, w: 1, dash: [6, 4] });
        k.line(...old[0], ...step(4.5), { w: 1.5 }); for (let i = 1; i <= Math.max(s.m, s.n); i++) k.circle(...step(i), 3.5, { fill: k.C.lead, color: null });
      }
      k.poly(old, { close: true, fill: k.C.water, alpha: 0.5 });
      if (s.stage > 1) { k.line(...step(s.n), ...old[1], { color: k.C.green }); k.line(...step(s.m), ...now[1], { color: k.C.red }); }
      if (s.stage > 2) k.poly(now, { close: true, color: k.C.red, w: 3 });
      const [i, j] = SIDES[s.side], T = s.on === 'First figure' ? old : now;
      if (T === old || s.stage > 2) ruler(k, T[i], T[j], u, s.side === 'AB' ? -1 : 1);
      const names = (list, tail, fill, from = 0) => list.forEach(([x, y], q) => q >= from && k.text('ABCD'[q] + tail, x + [-14, 12, -13, 13][q], y + [6, 15, 15, 16][q], { align: 'center', bold: true, color: fill }));
      names(old, '', k.C.lead); if (s.stage > 2 && z !== 1) names(now, "'", k.C.red, 1);
      ['The first figure ABCD is given.|Choose m and n, then do the first step.', `Rays go from A through B, C and D.|Equal steps are marked on a slanting ray.`, `Green joins step ${s.n} to B.|Red is parallel to it, through step ${s.m}, and gives B'.`, "B'C' is parallel to BC and C'D' is parallel to CD.|The red figure is complete."][s.stage].split('|').forEach((t, q) => k.text(t, 330, 388 + q * 27));
    },
    columns: [
      { key: 'm', label: 'm', from: s => s.m },
      { key: 'n', label: 'n', from: s => s.n },
      { key: 'side', label: 'Side', from: s => s.side },
      { key: 'old', label: 'First figure', unit: 'cm', read: s => tenth(length(s)), tol: 0.1 },
      { key: 'now', label: 'New figure', unit: 'cm', read: s => tenth((length(s) * s.m) / s.n), tol: 0.1, when: s => s.stage === 3 || 'Finish the three steps of the drawing first.' },
      { key: 'q', label: 'New ÷ first', calc: r => r.now / r.old, dp: 2 },
      { key: 'z', label: 'm/n', calc: r => r.m / r.n, dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Use your rule: a side of 3 cm is drawn again with m = 5 and n = 2. Its new length', unit: 'cm', from: rows => 7.5 * mean(rows.map(r => r.q / r.z)), true: () => 7.5, tol: 0.03 },
      { ask: 'The angles of the new figure are', pick: ['equal to those of the first', 'm/n times as large', 'larger if m is more than n', 'all 90°'], answer: () => 'equal to those of the first' },
    ],
    why: "Each new side is parallel to the old one, so all the angles stay the same. Each pair such as AB'C' and ABC is a pair of similar triangles, so all sides change in the ratio m/n. If m is less than n the new figure is smaller.",
    trials: [[3, 2, 'AB'], [3, 2, 'BC'], [3, 2, 'CD'], [3, 4, 'DA'], [4, 2, 'BC']].map(([m, n, side], i) => ({ set: { m, n, side, on: i % 2 ? 'First figure' : 'New figure' }, do: Array(3).fill('Do the next step') })),
    viva: [
      ['What must be true for two quadrilaterals to be similar?', 'Their angles must be equal in order, and their sides must be in one ratio. One of the two is not enough.'],
      ['How many steps do you mark on the ray for the ratio 5 : 3?', '5, the larger of the two numbers.'],
      ['Why can the slanting ray have any angle?', 'The ratio depends only on the equal steps, not on the angle of the ray.'],
    ],
  },
  {
    id: 'm10b-4',
    aim: 'Prove the Pythagoras theorem by sliding four equal right triangles inside a square frame.',
    needs: ['Four equal right triangles cut from card', 'Square frame with a 1 cm grid', 'Ruler'],
    idea: 'The frame has sides a + b, and the four triangles have shorter sides a and b and longest side c. The part of the frame that is not covered has the same area however you place the triangles.',
    steps: ['Set a and b.', 'With the triangles in the corners, read the side c of the tilted hole on the ruler.', 'Slide the triangles into two rectangles.', 'Count the grid squares in the two holes that are left.', 'Record at least five triangles and compare c² with your count.'],
    care: ['Triangles must not overlap or stick out of the frame.', 'All four triangles must be exactly equal.'],
    setup: r => ({ a: r(2, 3, 1), b: r(4, 5, 1), view: 'In the corners', t: 0, seen: false }),
    controls: [
      { key: 'a', label: 'Side a', min: 2, max: 6, step: 1, unit: 'cm' },
      { key: 'b', label: 'Side b', min: 2, max: 6, step: 1, unit: 'cm' },
      { key: 'view', label: 'Triangles', options: ['In the corners', 'In two rectangles'] },
    ],
    change: (s, key) => { if (key !== 'view') s.seen = false; },
    tick: (s, dt) => { s.t = s.view === 'In the corners' ? Math.max(0, s.t - dt) : Math.min(1, s.t + dt); if (s.t === 1) s.seen = true; },
    draw: (k, s) => {
      const { a, b, t } = s, S = a + b, u = 30, at = ([x, y]) => [70 + x * u, 405 - y * u];
      k.rect(70, 405 - S * u, S * u, S * u, { fill: k.C.white, color: null });
      for (let i = 1; i < S; i++) { k.line(...at([i, 0]), ...at([i, S]), { color: k.C.soft, w: 1 }); k.line(...at([0, i]), ...at([S, i]), { color: k.C.soft, w: 1 }); }
      const pieces = [[[[0, 0], [a, 0], [0, b]], 0, 0], [[[S, S], [b, S], [S, a]], -b, -a], [[[S, 0], [a, 0], [S, a]], 0, b], [[[0, S], [0, b], [b, S]], a, 0]];
      pieces.forEach(([T, dx, dy], i) => k.poly(T.map(([x, y]) => at([x + dx * t, y + dy * t])), { close: true, fill: i < 2 ? '#9cc4ea' : '#f0b878' }));
      k.rect(70, 405 - S * u, S * u, S * u, { w: 4 });
      if (!t) ruler(k, at([a, 0]), at([S, a]), u, -1);
      k.text('a', 70 + (a * u) / 2, 424, { align: 'center', bold: true }); k.text('b', 70 + (a + b / 2) * u, 424, { align: 'center', bold: true }); k.text('b', 52, 405 - (b * u) / 2, { align: 'center', bold: true }); k.text('a', 52, 405 - (b + a / 2) * u, { align: 'center', bold: true });
      k.text('One grid square is 1 cm²', 500, 90); k.text(t ? 'The white part is two squares' : 'The white part is one tilted square', 500, 120);
    },
    columns: [
      { key: 'a', label: 'a', unit: 'cm', from: s => s.a },
      { key: 'b', label: 'b', unit: 'cm', from: s => s.b },
      { key: 'c', label: 'Side c of tilted hole', unit: 'cm', read: s => tenth(Math.hypot(s.a, s.b)), tol: 0.1 },
      { key: 'two', label: 'Squares in the two holes', unit: 'cm²', read: s => s.a ** 2 + s.b ** 2, tol: 0.1, when: s => s.seen || 'Slide the triangles into two rectangles and count the holes first.' },
      { key: 'sq', label: 'c²', unit: 'cm²', calc: r => r.c ** 2, dp: 1 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The two holes and the tilted hole have equal areas because', pick: ['the frame and the triangles stay the same', 'a and b are equal', 'the triangles become smaller', 'c is equal to a + b'], answer: () => 'the frame and the triangles stay the same' },
      { ask: 'Use your rule: longest side of a right triangle with shorter sides 9 cm and 12 cm', unit: 'cm', from: rows => Math.sqrt(225 * mean(rows.map(r => r.sq / r.two))), true: () => 15, tol: 0.02 },
    ],
    why: 'First the triangles leave one hole of area c². After sliding they leave a square of side a and a square of side b. Nothing was added or removed, so a² + b² = c². The small differences in your table come from reading c to 0.1 cm.',
    trials: [[3, 4], [2, 5], [4, 4], [6, 3], [5, 6]].map(([a, b]) => ({ set: { a, b, view: 'In two rectangles' }, wait: 2 })),
    viva: [
      ['How do we know the tilted hole is a square?', 'All its sides are c, and at each corner the two smaller angles of the triangle add up to 90°, which leaves 90° for the hole.'],
      ['Does the theorem work for a triangle without a right angle?', 'No. Then c² is larger or smaller than a² + b².'],
      ['Name three whole numbers that make a right triangle.', '3, 4 and 5, or 5, 12 and 13.'],
    ],
  },
  {
    id: 'm10b-5',
    aim: "Prove the Pythagoras theorem with Bhaskara's square.",
    needs: ['Four equal right triangles cut from card', 'A small square with side a − b', 'Ruler', 'Sheet of paper and glue'],
    idea: "Four equal right triangles with sides a, b and c are placed inside a square of side c, each with its longest side on one edge. They leave a small square in the middle with side a − b. So c² = 4 × ½ab + (a − b)².",
    steps: ['Set a and b, with a larger than b.', 'Read the side c of the large square on the ruler.', 'Move the ruler and read the side of the small square.', 'Repeat for at least five triangles.', 'Compare c² with 2ab + (side of the small square)².'],
    care: ['All four triangles must be exactly equal.', 'Place the zero of the ruler on the corner.'],
    setup: r => ({ a: r(4, 6, 1), b: r(2, 3, 1), on: 'Large square' }), controls: [{ key: 'a', label: 'Side a', min: 4, max: 8, step: 1, unit: 'cm' }, { key: 'b', label: 'Side b', min: 1, max: 3, step: 1, unit: 'cm' }, { key: 'on', label: 'Ruler on', options: ['Large square', 'Small square'] }],
    draw: (k, s) => {
      const u = 36, c = Math.hypot(s.a, s.b), m = [250, 215], p = (s.a * s.a) / c - c / 2, q = c / 2 - (s.a * s.b) / c, turn = ([x, y], i) => { for (; i; i--) [x, y] = [-y, x]; return [m[0] + x * u, m[1] + y * u]; };
      const T = range(0, 3).map(i => turn([p, q], i)), Q = range(0, 3).map(i => turn([-c / 2, c / 2], i)), R = range(0, 3).map(i => turn([c / 2, c / 2], i));
      range(0, 3).forEach(i => k.poly([Q[i], T[i], R[i]], { close: true, fill: i % 2 ? WARM : PALE, w: 2.5 })); k.poly(T, { close: true, fill: LEAF, w: 2.5 });
      if (s.on[0] === 'L') ruler(k, Q[0], R[0], u); else { const [A, B] = T[0][0] < T[1][0] ? [T[0], T[1]] : [T[1], T[0]]; ruler(k, A, B, u); }
      ['Blue and orange: four equal', 'triangles with sides a, b, c', 'Green: small square, side a − b'].forEach((t, i) => k.text(t, 520, 120 + i * 28, { size: 16 })); k.text(`a = ${s.a} cm, b = ${s.b} cm`, 520, 230, { bold: true });
    },
    columns: [{ key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => s.b }, { key: 'c', label: 'Side c', unit: 'cm', read: s => tenth(Math.hypot(s.a, s.b)), tol: 0.1 }, { key: 'd', label: 'Side of the small square', unit: 'cm', read: s => s.a - s.b, tol: 0.1 }, { key: 'sum', label: '2ab + (small side)²', unit: 'cm²', calc: q => 2 * q.a * q.b + q.d ** 2, dp: 1 }, { key: 'sq', label: 'c²', unit: 'cm²', calc: q => q.c ** 2, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Expand 2ab + (a − b)². It is', pick: ['a² + b²', '(a + b)²', 'a² − b²'], answer: () => 'a² + b²' }, { ask: 'Longest side of a right triangle with shorter sides 8 cm and 15 cm', unit: 'cm', from: rows => Math.sqrt(289 * mean(rows.map(q => q.sq / q.sum))), true: () => 17, tol: 0.02 }],
    why: 'The large square is made of the four triangles and the small square, so c² = 2ab + (a − b)² = a² + b². Bhaskara drew this figure in the 12th century and wrote next to it only one word: "Look".',
    trials: [[4, 3], [6, 2], [8, 1], [5, 2], [7, 3]].map(([a, b]) => ({ set: { a, b } })),
    viva: [['What happens to the small square if a = b?', 'It vanishes. The four triangles fill the whole square.'], ['State the converse of the theorem.', 'If the square on one side equals the sum of the squares on the other two, the angle opposite to the first side is a right angle.'], ['Is a triangle with sides 6, 8 and 11 right-angled?', 'No. 36 + 64 = 100, but 11² = 121.']],
  },
  {
    id: 'm10b-6',
    aim: 'Show that a tangent to a circle is perpendicular to the radius at the point of contact.',
    needs: ['Circle drawn on paper', 'Ruler', 'Protractor', 'Coloured pencils'],
    idea: 'A tangent touches the circle at one point P only. All its other points lie outside the circle, so they are farther from the centre than P. The shortest distance from a point to a line is the perpendicular one.',
    steps: ['Choose the radius and the point P.', 'Move Q along the tangent and read OQ on the ruler.', 'Read the angle OPQ with the protractor.', 'Repeat for at least five places of Q.', 'Compare OQ with the radius.'],
    care: ['Place the centre of the protractor on P and its zero line on PO.', 'Q must not be the same point as P when you measure the angle.'],
    setup: () => ({ r1: 4, q: 3, on: 'Ruler' }), controls: [{ key: 'r1', label: 'Radius', min: 3, max: 5, step: 0.5, unit: 'cm' }, { key: 'q', label: 'Distance PQ', min: 1, max: 5, step: 1, unit: 'cm' }, { key: 'on', label: 'Use', options: ['Ruler', 'Protractor'] }],
    draw: (k, s) => {
      const u = 36, O = [190, 225], P = [190 + s.r1 * u, 225], Q = [P[0], 225 - s.q * u * 0.98]; k.circle(...O, s.r1 * u, { w: 2.5 }); k.line(P[0], 6, P[0], 444, { w: 2.5, color: k.C.red }); k.line(...O, ...P, { w: 2.5 }); k.line(...O, P[0], 225 - s.q * u, { w: 2, color: k.C.green });
      const end = [P[0], 225 - s.q * u]; if (s.on === 'Ruler') ruler(k, O, end, u, 1); else protractor(k, P, O, end, 100); names(k, [['O', O, -16, 10], ['P', P, 16, 16], ['Q', end, 17, 0]]); k.text('Red: the tangent at P', 480, 90); k.text('Green: the line OQ', 480, 120); k.text(`Radius OP = ${s.r1} cm`, 480, 150);
    },
    columns: [{ key: 'r1', label: 'OP', unit: 'cm', from: s => s.r1 }, { key: 'q', label: 'PQ', unit: 'cm', from: s => s.q }, { key: 'oq', label: 'OQ', unit: 'cm', read: s => tenth(Math.hypot(s.r1, s.q)), tol: 0.1 }, { key: 'a', label: 'Angle OPQ', unit: '°', read: () => 90, tol: 1 }, { key: 'd', label: 'OQ − OP', unit: 'cm', calc: q => q.oq - q.r1, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Angle between the tangent and the radius', unit: '°', from: rows => mean(rows.map(q => q.a)), true: () => 90, tol: 0.01 }, { ask: 'Of all points on the tangent, the one nearest to O is', pick: ['P', 'Q', 'There is no nearest point'], answer: () => 'P' }],
    why: 'OQ is longer than OP for every point Q, so OP is the shortest distance from O to the tangent. The shortest distance is perpendicular to the line, so OP is perpendicular to the tangent.',
    trials: [[4, 1], [4, 3], [4, 5], [3, 4], [5, 2]].map(([r1, q]) => ({ set: { r1, q } })),
    viva: [['How many tangents can be drawn at one point of a circle?', 'Exactly one.'], ['What is a secant?', 'A line that cuts the circle at two points.'], ['The tangents at the two ends of a diameter are', 'Parallel, because both are perpendicular to the same line.']],
  },
  {
    id: 'm10b-7',
    aim: 'Find how many tangents can be drawn to a circle from a point inside it, on it and outside it.',
    needs: ['Circle drawn on paper', 'Ruler and pencil', 'Pin to mark the point'],
    idea: 'Turn a ruler around the point P and watch when its edge touches the circle at one point only. Each such place gives a tangent.',
    steps: ['Set the distance of P from the centre O.', 'Read OP on the ruler and say where P lies.', 'Turn the line around P and note how many tangents you find.', 'Take at least five points: inside, on and outside the circle.'],
    care: ['A line that cuts the circle at two points is a secant, not a tangent.', 'The radius of this circle is 3 cm.'],
    setup: () => ({ d: 5, a: 10, r1: 3 }), controls: [{ key: 'd', label: 'Move P', min: 1, max: 7, step: 0.5, unit: 'cm' }, { key: 'a', label: 'Turn the line around P', min: -90, max: 85, step: 5, unit: '°' }, { label: 'Show all tangents from P', act: s => { s.all = true; }, when: s => !s.all }], change: s => { s.all = false; },
    draw: (k, s) => {
      const P = round(0, s.d), way = a => [Math.cos((a * PI) / 180), Math.sin((a * PI) / 180)], lineAt = (a, o) => { const [x, y] = way(a); k.inside(0, 0, 520, 450, () => k.line(P[0] - 700 * x, P[1] - 700 * y, P[0] + 700 * x, P[1] + 700 * y, o)); };
      k.circle(...MID, 3 * U, { w: 2.5 }); lineAt(s.a, { color: k.C.soft, w: 2 }); const t = (Math.asin(Math.min(1, 3 / s.d)) * 180) / PI; if (s.all && s.d >= 3) for (const a of s.d === 3 ? [90] : [t, -t]) lineAt(a, { color: k.C.red, w: 3 });
      ruler(k, MID, P, U); names(k, [['O', MID, -14, -14], ['P', P, 4, -18]]); k.text('Grey: the line you turn', 545, 90, { size: 16 }); if (s.all) k.text(s.d < 3 ? 'No line through P touches it.' : 'Red: all tangents from P', 545, 120, { size: 16, color: k.C.red });
    },
    columns: [{ key: 'd', label: 'OP', unit: 'cm', read: s => s.d, tol: 0.1 }, { key: 'w', label: 'P is', pick: ['Inside', 'On the circle', 'Outside'], read: s => (s.d < 3 ? 'Inside' : s.d > 3 ? 'Outside' : 'On the circle') }, { key: 'n', label: 'Number of tangents', read: s => (s.d < 3 ? 0 : s.d > 3 ? 2 : 1), tol: 0.1, when: s => s.all || 'Turn the line, then show all tangents and count them.' }],
    rows: 5,
    results: [{ ask: 'From a point outside a circle you can draw', pick: ['No tangent', 'One tangent', 'Two tangents', 'As many as you like'], answer: () => 'Two tangents' }, { ask: 'You can draw exactly one tangent when OP is', pick: ['Less than the radius', 'Equal to the radius', 'Greater than the radius'], answer: () => 'Equal to the radius' }],
    why: 'Every line through an inside point cuts the circle twice, so there is no tangent. At a point on the circle there is one, perpendicular to the radius. From outside there are two, one on each side of the circle.',
    trials: [1, 2.5, 3, 4, 6.5].map(d => ({ set: { d }, do: ['Show all tangents from P'] })),
    viva: [['What is the point of contact?', 'The one point where the tangent touches the circle.'], ['How long is the tangent from a point on the circle to the circle?', '0.'], ['How many tangents of a circle are parallel to a given line?', 'Two.']],
  },
  {
    id: 'm10b-8',
    aim: 'Show that the two tangents from an outside point to a circle are equal in length.',
    needs: ['Circle drawn on tracing paper', 'Ruler', 'Pencil'],
    idea: 'PA and PB touch the circle at A and B. If you fold the paper along OP, the two halves cover each other, because the figure is the same on both sides of OP.',
    steps: ['Set the radius and the distance OP.', 'Read PA on the ruler, then PB.', 'Repeat for at least five cases.', 'Compare PA and PB, and compare them with √(OP² − r²).'],
    care: ['Measure from P to the point of contact, not to the end of the line.', 'Draw the tangents with a sharp pencil.'],
    setup: () => ({ r1: 3, d: 7, on: 'PA' }), controls: [{ key: 'r1', label: 'Radius', min: 2, max: 4, step: 0.5, unit: 'cm' }, { key: 'd', label: 'Distance OP', min: 6, max: 9, step: 0.5, unit: 'cm' }, { key: 'on', label: 'Ruler on', options: ['PA', 'PB'] }],
    draw: (k, s) => {
      const c = [190, 225], P = [190 + s.d * U, 225], a = (open(s) * PI) / 180, A = [c[0] + s.r1 * U * Math.cos(a), c[1] - s.r1 * U * Math.sin(a)], B = [A[0], 450 - A[1]]; k.circle(...c, s.r1 * U, { w: 2.5 }); k.line(...c, ...P, { w: 1.5, dash: [6, 5] }); for (const T of [A, B]) { k.line(...c, ...T); k.line(...P, ...T, { w: 2.5, color: k.C.red }); }
      s.on === 'PA' ? ruler(k, A, P, U, -1) : ruler(k, B, P, U, 1); names(k, [['O', c, -16, 0], ['P', P, 16, 0], ['A', A, -6, -17], ['B', B, -6, 18]]); k.text(`r = ${s.r1} cm`, 580, 90); k.text(`OP = ${s.d} cm`, 580, 118);
    },
    columns: [{ key: 'r1', label: 'Radius', unit: 'cm', from: s => s.r1 }, { key: 'd', label: 'OP', unit: 'cm', from: s => s.d }, ...['PA', 'PB'].map(n => ({ key: n, label: n, unit: 'cm', read: s => tenth(Math.sqrt(s.d ** 2 - s.r1 ** 2)), tol: 0.1 })), { key: 'e', label: '√(OP² − r²)', unit: 'cm', calc: q => Math.sqrt(q.d ** 2 - q.r1 ** 2), dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: 'PA ÷ PB, mean of your table', from: rows => mean(rows.map(q => q.PA / q.PB)), true: () => 1, tol: 0.02 }, { ask: 'Length of the tangent if OP = 13 cm and r = 5 cm', unit: 'cm', from: rows => 12 * mean(rows.map(q => q.PA / q.e)), true: () => 12, tol: 0.02 }],
    why: 'The triangles OAP and OBP have a right angle at A and at B, a common side OP and equal radii, so they are congruent (RHS). Then PA = PB, and OP halves the angle between the tangents.',
    trials: [[3, 7], [2, 6], [4, 9], [2.5, 8], [3.5, 6.5]].map(([r1, d]) => ({ set: { r1, d } })),
    viva: [['What do the angles APB and AOB add up to?', '180°, because the angles at A and B are right angles.'], ['A circle touches all four sides of a quadrilateral ABCD. What follows?', 'AB + CD = BC + DA.'], ['Which test of congruence is used here?', 'RHS.']],
  },
  {
    id: 'm10b-9',
    aim: 'Find the height of a building with a clinometer.',
    needs: ['Clinometer made from a protractor, a drinking straw, thread and a small weight', 'Measuring tape', 'A building on level ground'],
    idea: 'Look at the top of the building through the straw. The thread shows the angle of elevation θ. In the right triangle, tan θ = (height above your eye) ÷ (distance). Your eye is 1.5 m above the ground, so H = d tan θ + 1.5.',
    steps: ['Stand at a measured distance from the wall.', 'Aim the straw at the top edge of the roof.', 'Read the angle on the scale.', 'Repeat from at least five distances.', 'Work out the height each time and take the mean.'],
    care: ['The ground must be level.', 'Let the thread hang freely and wait until it is still.', 'Never look at the Sun through the straw.', 'Do not stand too near. A small error in a steep angle makes a large error in the height.'],
    setup: r => ({ H: r(12, 24, 0.5), d: 20 }), controls: [{ key: 'd', label: 'Distance from the wall', min: 10, max: 45, step: 5, unit: 'm' }],
    draw: (k, s) => {
      const u = 9, x = 470, g = 400, top = g - s.H * u, a = Math.atan2(s.H - 1.5, s.d), e = [x - s.d * u, g - 1.5 * u]; k.bench(g); k.rect(x, top, 90, s.H * u, { fill: '#e8cfa4' }); for (const i of range(0, Math.floor(s.H / 4) - 1)) for (const j of [16, 54]) k.rect(x + j, top + 12 + i * 34, 20, 18, { fill: k.C.glass, w: 1 });
      k.line(e[0], e[1], e[0], g, { w: 4 }); k.circle(e[0], e[1] - 4, 6, { fill: '#e3b48a' }); k.line(...e, x, top, { color: k.C.red, dash: [8, 5] }); k.line(...e, x, e[1], { color: k.C.soft, w: 1.5, dash: [4, 5] }); k.text(`d = ${s.d} m`, (e[0] + x) / 2, 424, { align: 'center' }); k.text('Building', 515, 424, { align: 'center' });
      k.text('Clinometer: angle of elevation (°)', 670, 24, { align: 'center', size: 15 }); k.eyepiece(670, 122, 82, (a * 180) / PI, { step: 1, big: 10 });
    },
    columns: [{ key: 'd', label: 'Distance d', unit: 'm', from: s => s.d }, { key: 'a', label: 'Angle θ', unit: '°', read: s => Math.round((Math.atan2(s.H - 1.5, s.d) * 360) / PI) / 2, tol: 1 }, { key: 'H', label: 'd tan θ + 1.5', unit: 'm', calc: q => q.d * Math.tan((q.a * PI) / 180) + 1.5, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Height of the building (mean)', unit: 'm', from: rows => mean(rows.map(q => q.H)), true: s => s.H, tol: 0.03 }, { ask: 'When you walk away from the building, the angle of elevation', pick: ['Grows', 'Becomes smaller', 'Stays the same'], answer: () => 'Becomes smaller' }],
    why: 'The angle changes with the distance, but the height you work out is the same each time. Engineers use the same method with an instrument called a theodolite.',
    trials: [15, 20, 25, 30, 40].map(d => ({ set: { d } })),
    viva: [['Why do we add the height of the eye?', 'The angle is measured from the eye and not from the ground.'], ['What is the angle of depression?', 'The angle below the horizontal when you look down at something.'], ['At which angle is the height above the eye equal to the distance?', '45°, because tan 45° = 1.']],
  },
  {
    id: 'm10b-10',
    aim: 'Find the formula for the area of a circle by cutting it into slices.',
    needs: ['Paper circle', 'Scissors and glue', 'Protractor and ruler', 'Two coloured pencils'],
    idea: 'Cut the circle into equal slices and place them side by side, pointing up and down in turn. They form a shape that looks more and more like a rectangle as the slices get thinner. Its height is r and its length is half of the circumference.',
    steps: ['Choose the radius and the number of slices.', 'Read the length of the row on the ruler.', 'Repeat with more and more slices.', 'Take at least five readings and see where length ÷ radius goes.'],
    care: ['Use an even number of slices, half of each colour.', 'Place the slices close together, without gaps.'],
    setup: () => ({ r2: 3, n: 8 }), controls: [{ key: 'r2', label: 'Radius', min: 2, max: 4, step: 0.5, unit: 'cm' }, { key: 'n', label: 'Number of slices', options: [6, 8, 12, 16, 24, 32] }],
    draw: (k, s) => {
      const u = 30, R = s.r2 * u, c = [150, 180], half = PI / s.n, fan = ([x, y], from) => [[x, y], ...range(0, 6).map(i => { const a = from + ((i - 3) * half) / 3; return [x + R * Math.cos(a), y + R * Math.sin(a)]; })];
      range(0, s.n - 1).forEach(i => k.poly(fan(c, (2 * i + 1) * half), { close: true, fill: i % 2 ? WARM : PALE, w: 1.2 }));
      const w = R * Math.sin(half), x0 = 330, y = 150; range(0, s.n - 1).forEach(i => k.poly(i % 2 ? fan([x0 + (i + 1) * w, y + R * Math.cos(half)], -PI / 2) : fan([x0 + (i + 1) * w, y], PI / 2), { close: true, fill: i % 2 ? WARM : PALE, w: 1.2 }));
      ruler(k, [x0, y + R + 26], [x0 + s.n * w, y + R + 26], u); k.text(`Radius ${s.r2} cm, ${s.n} slices`, 150, 330, { align: 'center' }); k.text('The same slices in a row', 540, 40, { align: 'center' });
    },
    columns: [{ key: 'r2', label: 'Radius r', unit: 'cm', from: s => s.r2 }, { key: 'n', label: 'Slices', from: s => s.n }, { key: 'L', label: 'Length of the row', unit: 'cm', read: s => tenth(row(s)), tol: 0.1 }, { key: 'q', label: 'Length ÷ r', calc: q => q.L / q.r2, dp: 2 }, { key: 'A', label: 'Length × r', unit: 'cm²', calc: q => q.L * q.r2, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'With very many slices, length ÷ r comes close to', from: rows => rows.reduce((a, b) => (b.n > a.n ? b : a)).q, true: () => PI, tol: 0.03 }, { ask: 'Area of a circle with radius 7 cm (π = 22/7)', unit: 'cm²', from: rows => 49 * rows.reduce((a, b) => (b.n > a.n ? b : a)).q, true: () => 154, tol: 0.03 }],
    why: 'The row becomes a rectangle with length πr and height r, so the area of the circle is πr × r = πr². With only 6 slices the length is 3r, and it grows towards 3.14r as the slices get thinner.',
    trials: [6, 8, 12, 24, 32].map(n => ({ set: { r2: 4, n } })),
    viva: [['What is π?', 'The ratio of the circumference of a circle to its diameter, about 3.14.'], ['What is the area of a sector with angle θ?', '(θ/360) × πr².'], ['When the radius is doubled, the area becomes', '4 times as large.']],
  },
  {
    id: 'm10b-11',
    aim: 'Form a frustum by cutting a cone parallel to its base, and find how the radius of the cut depends on its height.',
    needs: ['Cone made of clay or thick paper', 'Knife or thread', 'Ruler'],
    idea: 'A cut parallel to the base leaves a small cone on top and a frustum below, like a bucket. The small cone has the same shape as the whole one, so their radii are in the same ratio as their heights.',
    steps: ['Set the height at which you cut. The cone has a radius of 5 cm and a height of 10 cm.', 'Cut the cone and lift off the small one.', 'Read the diameter of the cut on the ruler.', 'Repeat for at least five heights.', 'Compare r/R with the ratio of the heights.'],
    care: ['Hold the knife parallel to the base.', 'The height of the small cone is 10 cm minus the height of the cut.'],
    setup: () => ({ h: 4, t: 0, cut: false }), controls: [{ key: 'h', label: 'Height of the cut', min: 1, max: 9, step: 1, unit: 'cm' }, { label: 'Cut the cone', act: s => { s.cut = true; }, when: s => !s.cut }], change: s => { s.cut = false; s.t = 0; }, tick: (s, dt) => { if (s.cut) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const u = 26, x = 230, y = 380, R = 5 * u, r = ((10 - s.h) / 10) * R, yc = y - s.h * u, lift = 260 * s.t; k.ellipse(x, y, R, R * 0.2, { fill: WARM }); k.poly([[x - R, y], [x - r, yc], [x + r, yc], [x + R, y]], { fill: WARM }); k.line(x - R, y, x - r, yc); k.line(x + R, y, x + r, yc); k.ellipse(x, yc, r, r * 0.2, { fill: s.t ? '#fbe9d2' : WARM, dash: s.t ? [] : [5, 4] });
      const a = x + lift, b = s.t ? 260 + (yc - 260) * (1 - s.t) : yc, H = (10 - s.h) * u; k.ellipse(a, b, r, r * 0.2, { fill: PALE }); k.poly([[a - r, b], [a, b - H], [a + r, b]], { fill: PALE }); if (s.t === 1) { ruler(k, [a - r, b + 40], [a + r, b + 40], u); for (const e of [-r, r]) k.line(a + e, b, a + e, b + 40, { color: k.C.red, w: 1.5, dash: [4, 4] }); }
      k.text(s.cut ? 'Frustum' : 'Whole cone', x, 424, { align: 'center' }); if (s.t === 1) k.text('Small cone', a, b + 100, { align: 'center' }); k.text('Whole cone: R = 5 cm, H = 10 cm', 24, 24, { size: 16 }); k.text(`Cut at ${s.h} cm`, 40, yc, { size: 15, color: k.C.soft });
    },
    columns: [{ key: 'h', label: 'Height of the cut', unit: 'cm', from: s => s.h }, { key: 'd', label: 'Diameter of the cut', unit: 'cm', read: s => 10 - s.h, tol: 0.1, when: s => s.t === 1 || 'Cut the cone first.' }, { key: 'q', label: 'r ÷ R', calc: q => q.d / 10, dp: 2 }, { key: 'z', label: 'Height of small cone ÷ 10 cm', calc: q => (10 - q.h) / 10, dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: 'A cone has R = 12 cm and H = 20 cm. It is cut 15 cm above the base. The radius of the cut is', unit: 'cm', from: rows => 3 * mean(rows.map(q => q.q / q.z)), true: () => 3, tol: 0.02 }, { ask: 'Volume of a frustum =', pick: ['Whole cone − small cone', 'Whole cone + small cone', 'Whole cone ÷ small cone'], answer: () => 'Whole cone − small cone' }],
    why: 'The side view shows two similar triangles, so r/R = (H − h)/H. Once you know r, the volume of the frustum is the whole cone minus the small cone.',
    trials: [2, 4, 5, 7, 9].map(h => ({ set: { h }, do: ['Cut the cone'], wait: 1.2 })),
    viva: [['Name three things shaped like a frustum.', 'A bucket, a drinking glass and a lampshade.'], ['A cone is cut at half its height. What part of its volume is the small cone?', '1/8, because every length is halved.'], ['Is the cut a circle if the knife is tilted?', 'No, it is an ellipse.']],
  },
  {
    id: 'm10b-12',
    aim: 'Check the formula for the volume of a frustum with water, and find its curved surface area.',
    needs: ['Buckets of different sizes shaped like a frustum', 'Water and measuring cylinder', 'Ruler'],
    idea: 'With the radii R and r of the two ends and the height h, V = ⅓πh(R² + r² + Rr). The slant height is l = √(h² + (R − r)²), and the curved surface area is π(R + r)l.',
    steps: ['Choose the two radii and the height.', 'Fill the bucket and pour the water into the measuring cylinder.', 'Read the volume. 1 mL is 1 cm³.', 'Repeat for at least five buckets.', 'Compare your reading with the formula.'],
    care: ['Measure the radii inside the bucket.', 'Read the bottom of the meniscus.', 'A common mistake is to use the mean radius as if it were a cylinder. The result is a little too small.'],
    setup: () => ({ R: 5, r3: 3, h: 6, t: 0, pour: false }), controls: [{ key: 'R', label: 'Radius of the top R', min: 4, max: 6, step: 0.5, unit: 'cm' }, { key: 'r3', label: 'Radius of the bottom r', min: 1, max: 4, step: 0.5, unit: 'cm' }, { key: 'h', label: 'Height h', min: 4, max: 8, step: 1, unit: 'cm' }, { label: 'Fill it and pour', act: s => { s.pour = true; }, when: s => !s.pour }], change: s => { s.pour = false; s.t = 0; }, tick: (s, dt) => { if (s.pour) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const u = 24, x = 180, y = 330, R = s.R * u, r = s.r3 * u, H = s.h * u, fill = s.pour ? k.C.white : k.C.water, V = holds(s) * s.t; k.bench(); k.ellipse(x, y, r, r * 0.18, { fill }); k.poly([[x - R, y - H], [x - r, y], [x + r, y], [x + R, y - H]], { fill, color: null }); k.line(x - R, y - H, x - r, y); k.line(x + R, y - H, x + r, y); k.ellipse(x, y - H, R, R * 0.18, { fill });
      k.line(x, y - H, x + R, y - H, { color: k.C.red }); k.text(`R = ${s.R} cm`, x, y - H - R * 0.18 - 16, { align: 'center' }); k.text(`r = ${s.r3} cm, h = ${s.h} cm`, x, 368, { align: 'center' });
      const Y = q => 400 - q * 0.38; k.rect(400, 40, 70, 366, { fill: k.C.white }); k.rect(402, Y(V), 66, 404 - Y(V), { fill: k.C.water, color: null }); k.scale(476, Y(900), 342, 0, 900, { vertical: true, step: 20, big: 100, body: null }); k.text('mL', 505, 30, { align: 'center', size: 15 }); k.text('Close-up (mL)', 670, 80, { align: 'center' }); k.eyepiece(670, 190, 92, V, { step: 2, big: 20, liquid: k.C.water, min: 0 });
    },
    columns: [{ key: 'R', label: 'R', unit: 'cm', from: s => s.R }, { key: 'r3', label: 'r', unit: 'cm', from: s => s.r3 }, { key: 'h', label: 'h', unit: 'cm', from: s => s.h }, { key: 'V', label: 'Volume of water', unit: 'mL', read: s => Math.round(holds(s)), tol: 2, when: s => s.t === 1 || 'Fill the bucket and pour the water first.' }, { key: 'F', label: '⅓πh(R² + r² + Rr)', unit: 'cm³', calc: q => (PI * q.h * (q.R ** 2 + q.r3 ** 2 + q.R * q.r3)) / 3, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Volume of water ÷ formula, mean of your table', from: rows => mean(rows.map(q => q.V / q.F)), true: () => 1, tol: 0.01 }, { ask: 'Curved surface area of a frustum with R = 9 cm, r = 5 cm and l = 5 cm (π = 22/7)', unit: 'cm²', from: () => 220, true: () => 220, tol: 0.005 }],
    why: 'The formula comes from taking the small cone away from the whole one. For r = 0 it gives a cone, and for r = R it gives a cylinder, as it should.',
    trials: [[5, 3, 6], [6, 4, 8], [4, 1, 5], [5.5, 2.5, 7], [4.5, 3.5, 4]].map(([R, r3, h]) => ({ set: { R, r3, h }, do: ['Fill it and pour'], wait: 1.2 })),
    viva: [['What is the total surface area of a closed frustum?', 'π(R + r)l + πR² + πr².'], ['How do you find the slant height?', 'l² = h² + (R − r)².'], ['How many litres are 5000 cm³?', '5 litres.']],
  },
  ogive({
    more: false, id: 'm10b-13',
    aim: 'Draw a less-than ogive for grouped data and use it to find the median.',
    needs: ['Table of marks of 50 students', 'Graph paper', 'Ruler and pencil'],
    idea: 'The less-than cumulative frequency of a class is the number of all values below its upper limit. Plotted against the upper limits and joined by a smooth line, these numbers form an ogive. The median is where the curve reaches half of all the students.',
    steps: ['Choose an upper limit.', 'Add the frequencies of all classes below it. They are yellow in the table.', 'Write the sum in your table.', 'Do this for all six upper limits.', 'On your graph find the marks at which the curve reaches 25.'],
    care: ['Plot against the upper limits, not against the middle of the classes.', 'The last value must be the total, 50.'],
    asks: [{ ask: 'A less-than ogive always', pick: ['Rises or stays level', 'Falls or stays level', 'Goes up and down'], answer: () => 'Rises or stays level' }],
    why: 'The curve rises fastest over the class with the most students. The page finds the median with a straight line inside the class, which is the same as the formula l + ((n/2 − cf)/f) × h.',
    viva: [['What is a class limit?', 'The smallest or the greatest value of a class.'], ['How do you find the lower quartile from the ogive?', 'Read the marks at which the curve reaches a quarter of the total.'], ['Which average is not disturbed by a few very high marks?', 'The median.']],
  }),
  ogive({
    more: true, id: 'm10b-14',
    aim: 'Draw a more-than ogive for grouped data and use it to find the median.',
    needs: ['Table of marks of 50 students', 'Graph paper', 'Ruler and pencil'],
    idea: 'The more-than cumulative frequency is the number of all values that are equal to the lower limit of a class or greater. Plotted against the lower limits, these numbers form a falling curve. It meets the less-than ogive of the same data at the median.',
    steps: ['Choose a lower limit.', 'Add the frequencies of all classes from there on. They are yellow in the table.', 'Write the sum in your table.', 'Do this for all six lower limits.', 'On your graph find the marks at which the curve reaches 25.'],
    care: ['Plot against the lower limits.', 'The first value must be the total, 50.'],
    asks: [{ ask: 'The less-than and the more-than ogive of the same data meet at the', pick: ['Mean', 'Median', 'Mode'], answer: () => 'Median' }],
    why: 'At the median half of the students are below and half are above, so both curves have the same height, n/2. The more-than curve starts at the total and falls to zero.',
    viva: [['What is the more-than value at 60 marks here?', '0, because no one has more than 60.'], ['How are the two ogives related at the same limit?', 'Their values add up to the total, 50.'], ['What does a steep part of the curve show?', 'Many students have marks in that class.']],
  }),
  chance({
    id: 'm10b-15', faces: ['1', '2', '3', '4', '5', '6'], batches: [10, 50, 100], name: 'Throw the die', thing: die, top: 1000,
    aim: 'Throw a die 500 times and compare the experimental probability with the theoretical one.',
    needs: ['A fair die', 'Cup to shake it', 'Paper for tally marks'],
    idea: 'The theoretical probability of a face is 1/6 = 0.167, because the six faces are equally likely. The experimental probability is frequency ÷ throws. It changes from one experiment to the next.',
    steps: ['Choose one face and keep it.', 'Throw 10 times and note the frequency of your face.', 'Go on to 50, 100, 200, 300 and 500 throws, and note the total frequency each time.', 'Look at the graph of frequency ÷ throws against the number of throws.'],
    care: ['Count all throws from the start, not only the last ones.', 'Do not choose your face after you have seen the result.'], rows: 6, graph: { x: 'n', y: 'p', fit: 'none' },
    results: [{ ask: 'Theoretical probability of your face', from: () => 1 / 6, true: () => 1 / 6, tol: 0.02 }, { ask: 'About how many times do you expect a six in 1200 throws?', from: () => 200, true: () => 200, tol: 0.01 }, { ask: 'The experimental probability is usually closest to 1/6 after', pick: ['10 throws', '50 throws', '500 throws'], answer: () => '500 throws' }],
    why: 'The first points on the graph jump up and down, and the later ones settle near 0.167. This is the law of large numbers. It does not say that a face that has been rare will come up more often to catch up.',
    trials: [[['Throw the die 10 times'], '3'], [Array(4).fill('Throw the die 10 times')], [['Throw the die 50 times']], [['Throw the die 100 times']], [['Throw the die 100 times']], [Array(2).fill('Throw the die 100 times')]].map(([go, face]) => ({ set: face ? { face } : {}, do: go })),
    viva: [['What is the probability of a number greater than 4?', '2/6 = 1/3.'], ['What does "equally likely" mean?', 'No outcome has a better chance than another.'], ['Can the experimental probability be 0 for something possible?', 'Yes, if you make only a few throws.']],
  }),
  chance({
    id: 'm10b-16', faces: ['Head', 'Tail'], batches: [10, 50, 200], name: 'Toss the coin', thing: (k, x, y, s) => { k.circle(x, y, 38, { fill: k.C.metal, w: 3 }); k.text(s.last ? 'T' : 'H', x, y, { align: 'center', size: 32, bold: true }); }, top: 2000,
    aim: 'Toss a coin 1000 times and see how the experimental probability of a head changes.',
    needs: ['A coin', 'Paper for tally marks', 'Friends to share the work'],
    idea: 'A fair coin has two equally likely outcomes, so the theoretical probability of a head is 1/2. The difference between frequency ÷ tosses and 1/2 gets smaller as the number of tosses grows.',
    steps: ['Keep "Head" selected.', 'Toss 10 times and note the frequency of heads.', 'Go on to 50, 100, 300, 500 and 1000 tosses, and note the total each time.', 'Look at the graph of frequency ÷ tosses.'],
    care: ['Toss the coin high, so that it turns many times.', 'Count all tosses from the start.'], rows: 6, graph: { x: 'n', y: 'p', fit: 'none' },
    results: [{ ask: 'Theoretical probability of a head', from: () => 0.5, true: () => 0.5, tol: 0.01 }, { ask: 'A coin shows five heads one after the other. The probability of a head on the next toss is', pick: ['Less than 1/2', '1/2', 'More than 1/2'], answer: () => '1/2' }],
    why: 'After 10 tosses you may have 3 or 8 heads. After 1000 tosses the ratio is nearly always between 0.47 and 0.53. The number of heads itself can still be 10 or 20 away from 500: only the ratio settles.',
    trials: [['Toss the coin 10 times'], Array(4).fill('Toss the coin 10 times'), ['Toss the coin 50 times'], ['Toss the coin 200 times'], ['Toss the coin 200 times'], [...Array(2).fill('Toss the coin 200 times'), ...Array(2).fill('Toss the coin 50 times')]].map((go, i) => ({ set: i ? {} : { face: 'Head' }, do: go })),
    viva: [['What is the probability of a head or a tail?', '1, because one of them must happen.'], ['Two coins are tossed. What is the probability of two heads?', '1/4.'], ['Who tossed a coin 24 000 times?', 'Karl Pearson. He got 12 012 heads, a ratio of 0.5005.']],
  }),
];
