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
      const names = (list, tail, fill) => list.forEach(([x, y], q) => k.text('ABCD'[q] + tail, x + [-14, 12, -13, 13][q], y + [6, 15, 15, 16][q], { align: 'center', bold: true, color: fill }));
      names(old, '', k.C.lead); if (s.stage > 2 && z !== 1) names(now.slice(0, 4).map((p, q) => (q ? p : [-900, 0])), "'", k.C.red);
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
];
