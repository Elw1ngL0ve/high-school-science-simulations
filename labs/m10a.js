// Shared by the activities in this file.
const mean = list => list.reduce((t, q) => t + q, 0) / list.length;
const num = n => String(n).replace('-', '−');
const point = (x, y) => `(${num(x)}, ${num(y)})`;
const gap = (A, B) => Math.hypot(B[0] - A[0], B[1] - A[1]);
const tenth = q => +q.toFixed(1);
const PALE = '#cfe0f7', WARM = '#f6d3a8';
// [[2, 'x²'], [-1, 'x'], [3, '']] becomes 2x² − x + 3.
const terms = list => list.filter(([n]) => n).map(([n, v], i) => (n < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '') + (Math.abs(n) === 1 && v ? '' : Math.abs(n)) + v).join('') || '0';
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

// m10a-1: strips for Euclid's division.
const LAY = 'Lay the short strip once', SWAP = 'Use the leftover as the new short strip';
const fresh = s => Object.assign(s, { L: Math.max(s.a, s.b), S: Math.min(s.a, s.b), n: 0, past: [] });
const over = s => s.L - s.n * s.S;
const euclid = (a, b) => { const out = []; let [L, S] = [Math.max(a, b), Math.min(a, b)]; while (S) { out.push(...Array(Math.floor(L / S)).fill(LAY)); if (L % S) out.push(SWAP); [L, S] = [S, L % S]; } return out; };

// m10a-3: the first line of the pair, as [a, b, c] in ax + by = c.
const FIRST = { 'x + 2y = 4': [1, 2, 4], '2x − y = 3': [2, -1, 3], '3x + 2y = 6': [3, 2, 6] };
const RATIOS = ['x and y ratios are different', 'x and y ratios are equal, the constant ratio is not', 'All three ratios are equal'];
const meets = s => { const [a, b, c] = FIRST[s.first]; return a * s.q - b * s.p ? 'Cross at one point' : a * s.t === c * s.p ? 'Lie on each other' : 'Never meet'; };

// m10a-4: side of the x² tile, from x² + bx = c.
const root = s => Math.sqrt(s.c + s.b ** 2 / 4) - s.b / 2;

// m10a-12: which unit squares of the graph lie inside the triangle. Each square is cut to the triangle, so its share is exact.
const tri = s => [s.A, [s.bx, s.by], [s.cx, s.cy]];
const area = T => Math.abs(T.reduce((t, [x, y], i) => { const [u, v] = T[(i + 1) % T.length]; return t + x * v - u * y; }, 0)) / 2;
const clip = (T, f) => T.flatMap((p, i) => { const q = T[(i + 1) % T.length], a = f(p), b = f(q), mid = () => p.map((v, j) => v + ((q[j] - v) * a) / (a - b)); return a >= 0 ? [b >= 0 ? q : mid()] : b >= 0 ? [mid(), q] : []; });
const squares = T => {
  const whole = [], half = [];
  for (let i = -7; i < 7; i++) for (let j = -6; j < 6; j++) {
    const part = area([p => p[0] - i, p => i + 1 - p[0], p => p[1] - j, p => j + 1 - p[1]].reduce(clip, T));
    if (part > 0.999) whole.push([i, j]); else if (part >= 0.5 - 1e-9) half.push([i, j]);
  }
  return { whole, half };
};

// m10a-13: triangle ABC and a second triangle DEF drawn from a few facts only. 36 page units = 1 cm.
const TESTS = {
  'Two equal angles': 'angle D = angle A, angle E = angle B',
  'Three sides in one ratio': 'DE, EF and FD all changed in the same ratio',
  'Two sides and the angle between': 'angle D = angle A, DE and DF changed in the same ratio',
  'Only one equal angle': 'angle D = angle A, but DF changed in another ratio',
};
const pair = s => {
  const C0 = Math.PI - s.angA * Math.PI / 180 - s.angB * Math.PI / 180, ca = Math.cos(s.angA * Math.PI / 180), sa = Math.sin(s.angA * Math.PI / 180), ac = (5 * Math.sin(s.angB * Math.PI / 180)) / Math.sin(C0);
  const make = (x, base, side) => [[x, 350], [x + base * 36, 350], [x + side * 36 * ca, 350 - side * 36 * sa]];
  return [make(50, 5, ac), make(330, s.de, ((ac * s.de) / 5) * (s.test === 'Only one equal angle' ? 0.6 : 1))];
};
// m10a-15: ends of the thread on the Y. n is the nail on the two upper strips, m the nail on the lower one.
const yPoint = (deg, d) => [270 + d * 36 * Math.cos(deg * Math.PI / 180), 215 + d * 36 * Math.sin(deg * Math.PI / 180)];
const thread = (s, n, m) => [yPoint(-90 - s.top / 2, n), yPoint(-90 + s.top / 2, n), yPoint(-90 + s.top / 2 + s.right, m)];
// m10a-16: D on AB and E on AC, with DE turned by tilt from the direction of BC. 42 page units = 1 cm.
const cutTri = s => {
  const u = 42, f = q => (q * Math.PI) / 180, A = [330, 45], B = [A[0] - 8 * u * Math.sin(f(s.wl)), A[1] + 8 * u * Math.cos(f(s.wl))], C = [A[0] + s.ac * u * Math.sin(f(s.wr)), A[1] + s.ac * u * Math.cos(f(s.wr))];
  const ad = 1.5 + s.mark * 0.5, D = [A[0] + (B[0] - A[0]) * ad / 8, A[1] + (B[1] - A[1]) * ad / 8], t = Math.atan2(C[1] - B[1], C[0] - B[0]) + f(s.tilt), v = [Math.cos(t), Math.sin(t)], w = [C[0] - A[0], C[1] - A[1]];
  const q = ((D[0] - A[0]) * v[1] - (D[1] - A[1]) * v[0]) / (w[0] * v[1] - w[1] * v[0]);
  return { A, B, C, D, E: [A[0] + q * w[0], A[1] + q * w[1]] };
};

export default [
  {
    id: 'm10a-1',
    aim: 'Find the HCF of two numbers by laying the shorter strip along the longer one until nothing is left.',
    needs: ['Two paper strips cut to whole centimetres', 'Ruler', 'Scissors', 'Colours'],
    idea: "Euclid's division says a = bq + r, where r is smaller than b. Any strip that measures both a and b exactly also measures the leftover r. So the HCF of a and b is the same as the HCF of b and r, and the numbers keep getting smaller.",
    steps: ['Set the lengths of the two strips.', 'Lay the short strip along the long one as many times as it fits.', 'If a piece is left over, make it the new short strip and measure the old short strip with it.', 'Go on until nothing is left over. Read the length of the last short strip on the ruler.', 'Do this for at least five pairs. Include a pair such as 35 and 12.'],
    care: ['Start every strip exactly where the last one ends.', 'The leftover must always be shorter than the strip you are laying.'],
    setup: r => fresh({ a: r(40, 50, 5), b: 30 }),
    controls: [
      { key: 'a', label: 'Strip A', min: 5, max: 60, step: 1, unit: 'cm' },
      { key: 'b', label: 'Strip B', min: 5, max: 60, step: 1, unit: 'cm' },
      { label: LAY, act: s => { s.n++; }, when: s => over(s) >= s.S },
      { label: SWAP, act: s => { const { L, S, n } = s; s.past.push({ L, S, n }); Object.assign(s, { L: S, S: L - n * S, n: 0 }); }, when: s => over(s) < s.S && over(s) > 0 },
    ],
    change: fresh,
    draw: (k, s) => {
      const x = 60, u = 11;
      k.scale(x, 62, 60 * u, 0, 60, { side: -1 }); k.text('cm', 760, 45, { size: 15 });
      [...s.past, s].forEach((q, i) => {
        const y = 72 + i * 42, rest = q.L - q.n * q.S;
        k.text(i + 1, x - 14, y + 15, { align: 'right' }); k.rect(x, y, q.L * u, 14, { fill: k.C.wood, w: 1 });
        if (rest && rest < q.S) k.rect(x + q.n * q.S * u, y, rest * u, 14, { fill: k.C.red, alpha: 0.6, w: 1 });
        for (let j = 0; j < q.n; j++) k.rect(x + j * q.S * u, y + 15, q.S * u, 14, { fill: j % 2 ? PALE : k.C.water, w: 1 });
        if (!q.n) k.rect(x, y + 15, q.S * u, 14, { dash: [5, 4], w: 1 });
      });
      k.line(x + s.S * u, 62, x + s.S * u, 101 + s.past.length * 42, { color: k.C.red, w: 1, dash: [4, 4] });
      k.text(over(s) ? 'Brown: strip to measure. Blue: short strip. Red: left over.' : 'Nothing is left over.', x, 428);
    },
    columns: [
      { key: 'a', label: 'Strip A', unit: 'cm', from: s => s.a },
      { key: 'b', label: 'Strip B', unit: 'cm', from: s => s.b },
      { key: 'h', label: 'Last short strip', unit: 'cm', read: s => s.S, tol: 0.1, when: s => !over(s) || 'Go on until nothing is left over.' },
      { key: 'p', label: 'A ÷ last strip', calc: r => r.a / r.h, dp: 2 },
      { key: 'q', label: 'B ÷ last strip', calc: r => r.b / r.h, dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The last strip that leaves nothing over is', pick: ['the HCF of the two lengths', 'the LCM of the two lengths', 'the difference of the two lengths', 'always 1 cm'], answer: () => 'the HCF of the two lengths' },
      { ask: 'If the last strip is 1 cm long, the two numbers are', pick: ['co-prime', 'both prime', 'both even', 'equal'], answer: () => 'co-prime' },
    ],
    why: 'The last strip measures both lengths a whole number of times, and no longer strip can do that. It is the HCF. The method is quick even for big numbers, because you never need to find their factors.',
    trials: [[48, 18], [35, 12], [60, 24], [55, 34], [45, 15]].map(([a, b]) => ({ set: { a, b }, do: euclid(a, b) })),
    viva: [
      ['Why does the method always stop?', 'Each leftover is a whole number smaller than the one before, so it must reach zero.'],
      ['What happens if the short strip fits exactly the first time?', 'Then the shorter number divides the longer one, so the shorter number is the HCF.'],
      ['How can you get the LCM from the HCF?', 'Multiply the two numbers and divide by their HCF.'],
    ],
  },
  {
    id: 'm10a-2',
    aim: 'See how the sign of a decides the shape of y = ax² + bx + c, and count its zeroes from the graph.',
    needs: ['Graph paper', 'Pencil', 'Magnifying glass'],
    idea: 'The graph of y = ax² + bx + c is a curve called a parabola. A zero of the polynomial is a value of x where y = 0, so it is a point where the curve meets the x-axis. The number b² − 4ac is worked out in your table so that you can compare it with the graph.',
    steps: ['Set a, b and c.', 'Look at the curve and say which way it opens.', 'Count the points where it meets the x-axis. Use the magnifying glass when it only just touches.', 'Record six curves: with a positive and a negative, and with two, one and no zeroes.', 'Compare the number of zeroes with the sign of b² − 4ac.'],
    care: ['If a = 0 the graph is a straight line, so the polynomial is not quadratic.', 'The glass looks at the x-axis straight above or below the turning point.'],
    setup: r => ({ a: 1, b: r(-3, 3, 1), c: r(-5, -2, 1) }),
    controls: [
      { key: 'a', label: 'a', min: -3, max: 3, step: 1 },
      { key: 'b', label: 'b', min: -6, max: 6, step: 1 },
      { key: 'c', label: 'c', min: -6, max: 6, step: 1 },
    ],
    draw: (k, s) => {
      const f = x => s.a * x * x + s.b * x + s.c, v = s.a ? -s.b / (2 * s.a) : 0;
      const g = k.graph(60, 28, 476, 384, { xmin: -7, xmax: 7, ymin: -12, ymax: 12, nx: 14, ny: 8, ylabel: 'y' });
      g.plot(f); k.text('x', 548, g.Y(0));
      k.text(`y = ${terms([[s.a, 'x²'], [s.b, 'x'], [s.c, '']])}`, 672, 60, { align: 'center', bold: true });
      k.zoom(672, 210, 92, 8, g.X(v), g.Y(0), () => { k.line(g.X(-7), g.Y(0), g.X(7), g.Y(0), { w: 0.3 }); k.poly(Array.from({ length: 41 }, (_, i) => [g.X(v - 1 + i / 20), g.Y(f(v - 1 + i / 20))]), { color: k.C.ink, w: 0.4 }); });
      k.text('x-axis near the', 672, 322, { align: 'center', color: k.C.soft }); k.text('turning point', 672, 344, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'a', label: 'a', from: s => s.a },
      { key: 'b', label: 'b', from: s => s.b },
      { key: 'c', label: 'c', from: s => s.c },
      { key: 'shape', label: 'Shape', pick: ['Opens upwards', 'Opens downwards'], read: s => (s.a > 0 ? 'Opens upwards' : 'Opens downwards'), when: s => s.a !== 0 || 'With a = 0 this is a straight line. Choose another a.' },
      { key: 'z', label: 'Number of zeroes', pick: ['None', 'One', 'Two'], read: s => ['None', 'One', 'Two'][Math.sign(s.b ** 2 - 4 * s.a * s.c) + 1] },
      { key: 'd', label: 'b² − 4ac', calc: r => r.b ** 2 - 4 * r.a * r.c, dp: 0 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'The curve opens downwards when', pick: ['a is negative', 'b is negative', 'c is negative', 'there are two zeroes'], answer: () => 'a is negative' },
      { ask: 'The curve only touches the x-axis when b² − 4ac is', pick: ['positive', 'zero', 'negative'], answer: () => 'zero' },
      { ask: 'The curve stays away from the x-axis when b² − 4ac is', pick: ['positive', 'zero', 'negative'], answer: () => 'negative' },
    ],
    why: 'For large x the term ax² is much bigger than the others, so its sign decides which way the curve opens. The zeroes are (−b ± √(b² − 4ac))/2a. A positive number under the root gives two of them, zero gives one, and a negative number gives none.',
    trials: [[1, -1, -6], [1, 4, 4], [2, 1, 3], [-1, 2, 3], [-1, 2, -1], [-2, 3, -4]].map(([a, b, c]) => ({ set: { a, b, c } })),
    viva: [
      ['Can a quadratic polynomial have three zeroes?', 'No. Its graph meets the x-axis at two points at most.'],
      ['What does c tell you about the graph?', 'It is the height at which the curve crosses the y-axis, because y = c when x = 0.'],
      ['How does the curve change when a changes from 1 to 3?', 'It becomes narrower, because y grows three times as fast.'],
    ],
  },
  {
    id: 'm10a-3',
    aim: 'Draw pairs of straight lines and find when two equations have one solution, no solution or endless solutions.',
    needs: ['Graph paper', 'Ruler', 'Two coloured pencils'],
    idea: 'Every point on a line is a solution of its equation. A point on both lines solves both equations. If the lines share at least one point the pair is consistent, and if they never meet it is inconsistent.',
    steps: ['Choose the first line. It is drawn in red.', 'Set the three numbers of the second line. It is drawn in blue.', 'See whether the lines cross, never meet or lie on each other. Use the far view if they seem to come closer.', 'Record at least six pairs, two of each kind.', 'Compare the three ratios in your table: x numbers, y numbers and constants.'],
    care: ['Two lines may meet outside the near view. Change the view before you decide.', 'The ratios compare the second equation with the first one.'],
    setup: () => ({ first: 'x + 2y = 4', p: 1, q: 1, t: 6, view: 'Near' }),
    controls: [
      { key: 'first', label: 'First line', options: Object.keys(FIRST) },
      { key: 'p', label: 'Number with x', min: 1, max: 6, step: 1 },
      { key: 'q', label: 'Number with y', min: -6, max: 6, step: 1 },
      { key: 't', label: 'Constant', min: -12, max: 12, step: 1 },
      { key: 'view', label: 'View', options: ['Near', 'Far'] },
    ],
    draw: (k, s) => {
      const R = s.view === 'Near' ? 10 : 40, g = k.graph(60, 28, 380, 380, { xmin: -R, xmax: R, ymin: -R, ymax: R, nx: 10, ny: 10, ylabel: 'y' });
      const ends = (a, b, c) => [-1, 1].map(i => { const n = a * a + b * b, d = (i * 4 * R) / Math.sqrt(n); return [(a * c) / n - b * d, (b * c) / n + a * d]; });
      g.line(ends(...FIRST[s.first]), { color: k.C.red, w: 5 }); g.line(ends(s.p, s.q, s.t), { color: k.C.blue, w: 2 });
      k.text('x', 452, 218);
      k.line(510, 100, 560, 100, { color: k.C.red, w: 5 }); k.text(s.first, 575, 100);
      k.line(510, 145, 560, 145, { color: k.C.blue }); k.text(`${terms([[s.p, 'x'], [s.q, 'y']])} = ${num(s.t)}`, 575, 145);
      k.text(`One small square is ${R / 5} units`, 510, 210, { color: k.C.soft });
    },
    columns: [
      { key: 'first', label: 'First line', from: s => s.first },
      { key: 'p', label: 'x number', from: s => s.p },
      { key: 'q', label: 'y number', from: s => s.q },
      { key: 't', label: 'Constant', from: s => s.t },
      { key: 'seen', label: 'The lines', pick: ['Cross at one point', 'Never meet', 'Lie on each other'], read: meets },
      { key: 'rx', label: 'Ratio of x numbers', calc: r => r.p / FIRST[r.first][0], dp: 2 },
      { key: 'ry', label: 'Ratio of y numbers', calc: r => r.q / FIRST[r.first][1], dp: 2 },
      { key: 'rc', label: 'Ratio of constants', calc: r => r.t / FIRST[r.first][2], dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'There is exactly one solution when', pick: RATIOS, answer: () => RATIOS[0] },
      { ask: 'There is no solution when', pick: RATIOS, answer: () => RATIOS[1] },
      { ask: 'There are endless solutions when', pick: RATIOS, answer: () => RATIOS[2] },
    ],
    why: 'Equal ratios for x and y mean the lines have the same slope, so they are parallel or the same line. The constant decides which of the two it is. When the slopes differ the lines must cross once.',
    trials: [['x + 2y = 4', 2, 4, -4], ['x + 2y = 4', 3, 6, 12], ['x + 2y = 4', 1, -1, 1], ['2x − y = 3', 4, -2, 6], ['2x − y = 3', 2, -1, -5], ['3x + 2y = 6', 1, 1, 4]].map(([first, p, q, t]) => ({ set: { first, p, q, t } })),
    viva: [
      ['Which pairs are called consistent?', 'Pairs with at least one solution: lines that cross and lines that lie on each other.'],
      ['Can two straight lines meet at exactly two points?', 'No. If they share two points they are the same line.'],
      ['What does the crossing point tell you?', 'Its x and y values satisfy both equations at once.'],
    ],
  },
  {
    id: 'm10a-4',
    aim: 'Solve x² + bx = c by arranging tiles and filling the missing corner to complete a square.',
    needs: ['One square tile of side x', 'Strips of size x by 1', 'Unit square tiles', 'Ruler marked in units'],
    idea: 'x² + bx is the area of a square tile and b strips. Put half of the strips on each of two sides and only a corner is missing. Once the corner is full, the whole shape is a square, so its side is the square root of its area.',
    steps: ['Set b and c for your equation.', 'Put half of the strips on each side of the x² tile.', 'Add unit tiles until the corner is just full.', 'The square tile and strips cover c, so the whole square covers c plus the corner tiles. Your table works out its side and then x.', 'Read the side of the x² tile on the ruler and compare. Do this for four equations.'],
    care: ['b is even here so that no strip has to be cut.', 'Tiles have positive lengths, so this method shows only the positive root.'],
    setup: r => ({ b: 6, c: r(10, 30, 1), lay: 'All on one side', n: 0 }),
    controls: [
      { key: 'b', label: 'b, number of strips', min: 2, max: 10, step: 2 },
      { key: 'c', label: 'c', min: 5, max: 40, step: 1 },
      { key: 'lay', label: 'Strips', options: ['All on one side', 'Half on each side'] },
      { key: 'n', label: 'Unit tiles', min: 0, max: 30, step: 1 },
    ],
    draw: (k, s) => {
      const u = 42, x0 = 70, y0 = 60, x = root(s), half = s.lay === 'Half on each side', h = s.b / 2, e = x * u, inside = half ? Math.min(s.n, h * h) : 0;
      k.scale(x0, y0, 8 * u, 0, 8, { step: 0.1, big: 1, side: -1 });
      k.rect(x0, y0, e, e, { fill: k.C.water }); if (e > 60) k.text('x²', x0 + e / 2, y0 + e / 2, { align: 'center' });
      for (let i = 0; i < (half ? h : s.b); i++) k.rect(x0 + e + i * u, y0, u, e, { fill: WARM });
      if (half) {
        for (let i = 0; i < h; i++) k.rect(x0, y0 + e + i * u, e, u, { fill: WARM });
        k.rect(x0 + e, y0 + e, h * u, h * u, { dash: [6, 5], color: k.C.soft });
      }
      for (let i = 0; i < inside; i++) k.rect(x0 + e + (i % h) * u, y0 + e + Math.floor(i / h) * u, u, u, { fill: '#cfe8d6', w: 1.5 });
      k.text('Spare unit tiles', 710, 95, { align: 'center', size: 15 });
      for (let i = 0; i < s.n - inside; i++) k.rect(650 + (i % 6) * 20, 112 + Math.floor(i / 6) * 20, 20, 20, { fill: '#cfe8d6', w: 1 });
      k.text(`${terms([[1, 'x²'], [s.b, 'x']])} = ${s.c}`, 400, 428, { align: 'center', bold: true });
    },
    columns: [
      { key: 'b', label: 'b', from: s => s.b },
      { key: 'c', label: 'c', from: s => s.c },
      { key: 'n', label: 'Corner tiles', from: s => s.n, when: s => (s.lay !== 'Half on each side' ? 'Put half of the strips on each side first.' : s.n === s.b ** 2 / 4 || (s.n < s.b ** 2 / 4 ? 'The corner still has a gap.' : 'You have tiles left over.')) },
      { key: 'side', label: 'Side of whole square', calc: r => Math.sqrt(r.c + r.n), dp: 2 },
      { key: 'x', label: 'x = side − b/2', calc: r => Math.sqrt(r.c + r.n) - r.b / 2, dp: 2 },
      { key: 'm', label: 'x on the ruler', unit: 'units', read: s => tenth(root(s)), tol: 0.1 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Tiles needed to complete the square for x² + bx', pick: ['(b/2)²', 'b²', 'b/2', '2b'], answer: () => '(b/2)²' },
      { ask: 'Use your rule: positive root of x² + 10x = 39', from: rows => Math.sqrt(39 + 100 * mean(rows.map(r => r.n / r.b ** 2))) - 5, true: () => 3, tol: 0.02 },
    ],
    why: 'The missing corner is b/2 wide and b/2 high, so it takes (b/2)² tiles. Then (x + b/2)² = c + (b/2)². The same steps with letters give the quadratic formula. The equation also has a negative root, which comes from the negative square root.',
    trials: [[6, 16, 9], [4, 21, 4], [8, 20, 16], [2, 30, 1]].map(([b, c, n]) => ({ set: { b, c, n, lay: 'Half on each side' } })),
    viva: [
      ['Why do we split the strips into two equal groups?', 'Then both sides grow by the same amount and the shape can become a square.'],
      ['What is the other root of x² + 6x = 16?', '−8, because (x + 3)² = 25 also gives x + 3 = −5.'],
      ['What would you do first with 2x² + 8x = 10?', 'Divide every term by 2 so that there is only one x² tile.'],
    ],
  },
  {
    id: 'm10a-5',
    aim: 'Cut strips as long as the terms of a list of numbers, and find which lists are arithmetic progressions.',
    needs: ['Coloured paper strips of equal width', 'Vertical scale', 'Straight edge', 'Glue'],
    idea: 'In an arithmetic progression (AP) each term is the one before it plus a fixed number d. If the terms are strips standing side by side, the steps between their tops are all equal.',
    steps: ['Choose a list of numbers. Each strip is one term.', 'Point the dashed line at each strip in turn and read its height on the scale.', 'Look at the three differences in your table and decide whether the list is an AP.', 'Lay the straight edge across the tops to check.', 'Do this for list A and at least four others.'],
    care: ['Stand every strip on the same base line.', 'Keep the strips equally wide and equally far apart, or the straight edge test fails.'],
    setup: r => {
      const list = f => [0, 1, 2, 3].map(f), a = r(2, 5, 1), d = r(1, 3, 0.5), top = r(15, 19, 1), down = r([1.5, 2, 3]), flat = r(6, 14, 1), low = r(1, 4, 1), shift = r(0, 4, 1);
      const rest = [list(i => top - i * down), list(i => 2 ** (i + 1)), list(i => low + i * i), list(() => flat), list(i => top - (i * (i + 1)) / 2)];
      const lists = { A: list(i => a + i * d) };
      ['B', 'C', 'D', 'E', 'F'].forEach((name, i) => { lists[name] = rest[(i + shift) % 5]; });
      return { lists, list: 'A', at: 1, edge: 'Off' };
    },
    controls: [
      { key: 'list', label: 'List', options: ['A', 'B', 'C', 'D', 'E', 'F'] },
      { key: 'at', label: 'Point at strip', min: 1, max: 4, step: 1 },
      { key: 'edge', label: 'Straight edge', options: ['Off', 'On'] },
    ],
    draw: (k, s) => {
      const t = s.lists[s.list], at = k.scale(100, 40, 360, 0, 20, { vertical: true, step: 0.5, big: 5, side: -1 }), X = i => 190 + i * 140;
      k.line(100, 400, 740, 400);
      t.forEach((q, i) => { k.rect(X(i), at(q), 70, 400 - at(q), { fill: i % 2 ? WARM : PALE }); k.text(`Term ${i + 1}`, X(i) + 35, 418, { align: 'center' }); });
      k.line(100, at(t[s.at - 1]), X(s.at - 1) + 70, at(t[s.at - 1]), { color: k.C.red, w: 1.5, dash: [5, 4] });
      if (s.edge === 'On') { const m = (at(t[3]) - at(t[0])) / 420; k.line(X(0) + 5, at(t[0]) - m * 30, X(3) + 65, at(t[3]) + m * 30, { color: k.C.green, w: 4 }); }
      k.text(`List ${s.list}`, 700, 28, { bold: true });
    },
    columns: [
      { key: 'list', label: 'List', from: s => s.list },
      ...[1, 2, 3, 4].map(i => ({ key: `t${i}`, label: `Term ${i}`, read: s => s.lists[s.list][i - 1], tol: 0.25 })),
      ...[1, 2, 3].map(i => ({ key: `d${i}`, label: `Term ${i + 1} − term ${i}`, calc: r => r[`t${i + 1}`] - r[`t${i}`], dp: 1 })),
      { key: 'ap', label: 'Is it an AP?', pick: ['AP', 'Not an AP'], read: s => { const t = s.lists[s.list], d = t[1] - t[0]; return t[2] - t[1] === d && t[3] - t[2] === d ? 'AP' : 'Not an AP'; } },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Tenth term of list A, if it goes on in the same way', from: rows => { const r = rows.find(q => q.list === 'A'); return r ? r.t1 + 3 * (r.t4 - r.t1) : NaN; }, true: s => s.lists.A[0] + 9 * (s.lists.A[1] - s.lists.A[0]), tol: 0.03 },
      { ask: 'For an AP, the straight edge', pick: ['touches the top of every strip', 'touches only the first and last strips', 'is always level', 'always slopes upwards'], answer: () => 'touches the top of every strip' },
    ],
    why: 'Equal steps between equally spaced strips put all the tops on one straight line. The nth term is a + (n − 1)d. The difference d may be negative, which gives a falling line, or zero, which gives a level one.',
    trials: ['A', 'B', 'C', 'D', 'E'].map((list, i) => ({ set: { list, at: (i % 4) + 1, edge: i % 2 ? 'On' : 'Off' } })),
    viva: [
      ['Is 7, 7, 7, 7 an AP?', 'Yes. The common difference is 0.'],
      ['Is 2, 4, 8, 16 an AP?', 'No. The differences are 2, 4 and 8. Here each term is multiplied by the same number.'],
      ['How do you find d when you know the 1st and 10th terms?', 'Subtract the first term from the tenth and divide by 9, because there are 9 equal steps.'],
    ],
  },
  {
    id: 'm10a-6',
    aim: 'Find a rule for 1 + 2 + 3 + … + n by joining two equal staircases of balls.',
    needs: ['Balls or beads of two colours', 'Tray with a square grid'],
    idea: 'A staircase with 1 ball in the first row, 2 in the second and so on holds 1 + 2 + … + n balls. A second staircase of the same size, turned upside down, fills the gaps of the first and makes a rectangle.',
    steps: ['Set the number of steps n.', 'Turn the orange staircase over and join it to the blue one.', 'Count the balls in one full row of the rectangle.', 'The rectangle has n rows and holds two staircases. Your table halves it.', 'Repeat for at least five values of n and find the rule.'],
    care: ['Count along one complete row, blue and orange together.', 'The two staircases must have the same number of steps.'],
    setup: r => ({ n: r(3, 5, 1), on: false, t: 0 }),
    controls: [
      { key: 'n', label: 'Steps n', min: 2, max: 10, step: 1 },
      { label: 'Join the turned staircase', act: s => { s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.on = false; s.t = 0; },
    tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const d = 31, ball = (row, col, fill) => k.circle(65 + col * d, 65 + row * d, 13, { fill, w: 1.5 }), away = (1 - s.t) * (s.n + 1.5);
      for (let i = 0; i < s.n; i++) { for (let j = 0; j <= i; j++) ball(i, j, k.C.blue); for (let j = i + 1; j <= s.n; j++) ball(i, j + away, k.C.orange); }
      k.text(s.t === 1 ? 'Two staircases make one rectangle' : 'Two staircases with the same number of steps', 50, 415);
    },
    columns: [
      { key: 'n', label: 'Rows n', from: s => s.n },
      { key: 'w', label: 'Balls in one full row', read: s => s.n + 1, tol: 0.1, when: s => s.t === 1 || 'Join the two staircases first.' },
      { key: 'all', label: 'Balls in the rectangle', calc: r => r.n * r.w, dp: 0 },
      { key: 'sum', label: 'Balls in one staircase', calc: r => (r.n * r.w) / 2, dp: 0 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: '1 + 2 + 3 + … + n equals', pick: ['n(n + 1)/2', 'n²', 'n(n + 1)', 'n(n − 1)/2'], answer: () => 'n(n + 1)/2' },
      { ask: 'Use your rule: 1 + 2 + 3 + … + 50', from: rows => 50 * 51 * mean(rows.map(r => r.sum / (r.n * (r.n + 1)))), true: () => 1275, tol: 0.001 },
    ],
    why: 'Every row of the rectangle has n + 1 balls, because each step the blue staircase gains is one the orange staircase loses. So two staircases hold n(n + 1) balls and one holds half of that.',
    trials: [3, 4, 6, 8, 10].map(n => ({ set: { n }, do: ['Join the turned staircase'], wait: 2 })),
    viva: [
      ['Why do we divide by 2?', 'The rectangle is made of two equal staircases and we want only one.'],
      ['Is n(n + 1)/2 always a whole number?', 'Yes. One of n and n + 1 is even, so their product can be halved.'],
      ['How do you find 11 + 12 + … + 20?', 'Take the sum up to 20, which is 210, and subtract the sum up to 10, which is 55. The answer is 155.'],
    ],
  },
  {
    id: 'm10a-7',
    aim: 'Find a rule for 1 + 3 + 5 + … by cutting one staircase and turning the cut piece.',
    needs: ['Squared paper staircase with rows of 1, 3, 5, … squares', 'Scissors', 'Glue'],
    idea: 'The rows of this staircase are the odd numbers. The row for each odd number has one more square on the blue side of the cut than on the orange side. The orange piece, turned half a turn, fits into the empty corner.',
    steps: ['Set the number of rows n.', 'Cut along the red line and turn the orange piece.', 'Count the squares along the bottom and up the side of the new shape.', 'Repeat for at least five values of n.', 'Compare the total with n and find the rule.'],
    care: ['Turn the piece. Do not flip it over.', 'No square is lost in the cut, so the area stays the same.'],
    setup: r => ({ n: r(3, 5, 1), on: false, t: 0 }),
    controls: [
      { key: 'n', label: 'Rows n', min: 2, max: 9, step: 1 },
      { label: 'Cut and turn the piece', act: s => { s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.on = false; s.t = 0; },
    tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt * 0.7); },
    draw: (k, s) => {
      const d = 38, x0 = 60, y0 = 36, cell = (row, col, fill) => k.rect(x0 + col * d, y0 + row * d, d, d, { fill, w: 1.5 }), mix = (a, b) => a + (b - a) * s.t;
      for (let i = 0; i < s.n; i++) {
        for (let j = 0; j <= i; j++) cell(i, j, k.C.water);
        for (let m = 0; m < i; m++) cell(mix(i, s.n - 1 - i), mix(i + 1 + m, s.n - 1 - m), WARM);
      }
      if (!s.on) k.poly(Array.from({ length: s.n }, (_, i) => [[x0 + (i + 1) * d, y0 + i * d], [x0 + (i + 1) * d, y0 + (i + 1) * d]]).flat(), { color: k.C.red, w: 4 });
      k.text(s.t === 1 ? 'The turned piece fills the corner' : 'Rows of 1, 3, 5, … squares', 60, 415);
    },
    columns: [
      { key: 'n', label: 'Odd numbers added, n', from: s => s.n },
      { key: 'last', label: 'Largest odd number', from: s => 2 * s.n - 1 },
      { key: 'w', label: 'Squares along the bottom', read: s => s.n, tol: 0.1, when: s => s.t === 1 || 'Cut the staircase and turn the piece first.' },
      { key: 'h', label: 'Squares up the side', read: s => s.n, tol: 0.1 },
      { key: 'sum', label: 'Squares in all', calc: r => r.w * r.h, dp: 0 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The sum of the first n odd numbers is', pick: ['n²', '2n − 1', 'n(n + 1)', 'n²/2'], answer: () => 'n²' },
      { ask: 'Use your rule: sum of the first 30 odd numbers', from: rows => 900 * mean(rows.map(r => r.sum / r.n ** 2)), true: () => 900, tol: 0.001 },
    ],
    why: 'The row with 2k − 1 squares is cut into k and k − 1. After turning, every row has exactly n squares, and there are n rows, so the total is n². The next odd number, 2n + 1, is what you need to grow an n by n square into the next one.',
    trials: [3, 4, 5, 7, 9].map(n => ({ set: { n }, do: ['Cut and turn the piece'], wait: 2 })),
    viva: [
      ['What is the nth odd number?', '2n − 1. For example, the 5th odd number is 9.'],
      ['Which square number is 1 + 3 + 5 + 7 + 9 + 11?', '36, because six odd numbers are added.'],
      ['How many odd numbers must be added to get 144?', '12, because 12² = 144.'],
    ],
  },
  {
    id: 'm10a-8',
    aim: 'Find a rule for 2 + 4 + 6 + … by bending strips from a staircase around a growing rectangle.',
    needs: ['Paper strips 2, 4, 6, … squares long', 'Squared board', 'Pins'],
    idea: 'The strips 2, 4, 6, … form a staircase. Bend each strip in the middle, so that half of it goes down the side and half goes along the bottom of the shape already on the board. The shape stays a rectangle.',
    steps: ['The first strip, 2 squares long, is already on the board.', 'Take the next strip from the staircase and lay it round the rectangle.', 'Count the rows and the squares in one row.', 'Record at least five rectangles.', 'Compare the two counts with n, the number of strips used, and find the rule.'],
    care: ['Use the strips in order. Leaving one out breaks the rectangle.'],
    setup: () => ({ n: 1 }),
    controls: [
      { label: 'Lay the next strip', act: s => { s.n++; }, when: s => s.n < 9 },
      { label: 'Start again', act: s => { s.n = 1; }, when: s => s.n > 1 },
    ],
    draw: (k, s) => {
      const d = 36, tint = n => [k.C.water, WARM, '#cfe8d6'][n % 3];
      for (let i = 0; i < s.n; i++) for (let j = 0; j <= s.n; j++) k.rect(50 + j * d, 40 + i * d, d, d, { fill: tint(Math.max(i + 1, j)), w: 1.5 });
      for (let n = 1; n <= 9; n++) for (let j = 0; j < 2 * n; j++) k.rect(475 + j * 16, 60 + n * 30, 16, 20, n > s.n ? { fill: tint(n), w: 1.5 } : { color: k.C.faint, w: 1 });
      k.text('Strips of 2, 4, 6, … squares', 475, 60); k.text('Board', 50, 415);
    },
    columns: [
      { key: 'n', label: 'Strips used, n', from: s => s.n },
      { key: 'h', label: 'Rows', read: s => s.n, tol: 0.1 },
      { key: 'w', label: 'Squares in one row', read: s => s.n + 1, tol: 0.1 },
      { key: 'sum', label: 'Squares in all', calc: r => r.h * r.w, dp: 0 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The sum of the first n even numbers is', pick: ['n(n + 1)', 'n²', '2n', 'n(n + 1)/2'], answer: () => 'n(n + 1)' },
      { ask: 'Use your rule: 2 + 4 + 6 + … + 100', from: rows => 50 * 51 * mean(rows.map(r => r.sum / (r.n * (r.n + 1)))), true: () => 2550, tol: 0.001 },
    ],
    why: 'The strip with 2k squares adds one column and one row, so the rectangle grows from (k − 1) by k to k by (k + 1). After n strips it is n by (n + 1). This is twice the sum of the first n natural numbers, because every even number is twice a natural number.',
    trials: [2, 1, 1, 1, 2].map(times => ({ do: Array(times).fill('Lay the next strip') })),
    viva: [
      ['How many even numbers are there from 2 to 100?', '50, so n = 50 in the rule.'],
      ['How is this sum linked to the sum of the first n odd numbers?', 'Each even number is 1 more than the odd number before it, so the sum is n more: n² + n.'],
      ['Can the sum of the first n even numbers be a square number?', 'No. n(n + 1) lies between n² and (n + 1)², which are next to each other.'],
    ],
  },
  {
    id: 'm10a-9',
    aim: 'Find a rule for the sum of any arithmetic progression by joining two sets of strips.',
    needs: ['Coloured strips 1 unit wide', 'Ruler marked in half units', 'Scissors', 'Glue'],
    idea: 'Cut one strip for each term a, a + d, a + 2d and so on. A second set, laid in the opposite order, puts the longest strip beside the shortest. Every joined row then has the same length, so the two sets make a rectangle.',
    steps: ['Set the first term a, the difference d and the number of terms n.', 'Lay the second set in the opposite order.', 'Read the length of the rectangle on the ruler.', 'Each strip is 1 unit wide, so the rectangle is n units high. Your table finds its area and halves it.', 'Record at least five progressions and find the rule.'],
    care: ['Put the ends of the first set exactly on the zero line.', 'Read the ruler to half a unit.'],
    setup: r => ({ a: r(1, 3, 1), d: r(1, 2, 0.5), n: 4, on: false, t: 0 }),
    controls: [
      { key: 'a', label: 'First term a', min: 1, max: 5, step: 1 },
      { key: 'd', label: 'Difference d', min: 0.5, max: 3, step: 0.5 },
      { key: 'n', label: 'Number of terms n', min: 2, max: 8, step: 1 },
      { label: 'Lay the second set', act: s => { s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.on = false; s.t = 0; },
    tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const u = 22, x0 = 50, top = 340 - s.n * u;
      for (let i = 0; i < s.n; i++) {
        const own = s.a + i * s.d, other = s.a + (s.n - 1 - i) * s.d;
        k.rect(x0, top + i * u, own * u, u, { fill: k.C.water, w: 1.5 });
        if (s.on) k.rect(x0 + own * u + (1 - s.t) * 400, top + i * u, other * u, u, { fill: WARM, w: 1.5 });
      }
      k.scale(x0, 346, 32 * u, 0, 32, { step: 0.5, big: 5 });
      k.text('units', x0 + 32 * u, 398, { align: 'right', size: 15 });
      k.text(`Blue: ${[0, 1, 2].slice(0, s.n).map(i => s.a + i * s.d).join(', ')}${s.n > 3 ? ', …' : ''}`, x0, 50); k.text(`${s.n} terms`, x0, 78);
      if (s.on) k.text('Orange: the same strips in the opposite order', x0, 106);
    },
    columns: [
      { key: 'a', label: 'First term a', from: s => s.a },
      { key: 'd', label: 'Difference d', from: s => s.d },
      { key: 'n', label: 'Terms n', from: s => s.n },
      { key: 'last', label: 'Last term', calc: r => r.a + (r.n - 1) * r.d, dp: 1 },
      { key: 'w', label: 'Length of rectangle', unit: 'units', read: s => 2 * s.a + (s.n - 1) * s.d, tol: 0.25, when: s => s.t === 1 || 'Lay the second set of strips first.' },
      { key: 'area', label: 'Area of rectangle', calc: r => r.n * r.w, dp: 1 },
      { key: 'sum', label: 'Sum of the terms', calc: r => (r.n * r.w) / 2, dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The length of the rectangle is always', pick: ['first term + last term', 'n × last term', 'last term − first term', 'n × d'], answer: () => 'first term + last term' },
      { ask: 'Use your rule: sum of 20 terms of 3, 5, 7, …', from: rows => 10 * (3 + 41) * mean(rows.map(r => r.w / (r.a + r.last))), true: () => 440, tol: 0.02 },
    ],
    why: 'Going down one row, a blue strip gets d longer and its orange partner gets d shorter, so each row stays a + l long, where l is the last term. The sum is S = n(a + l)/2. With l = a + (n − 1)d this becomes S = n[2a + (n − 1)d]/2.',
    trials: [[1, 2, 5], [2, 1, 6], [3, 1.5, 4], [5, 3, 8], [4, 0.5, 7]].map(([a, d, n]) => ({ set: { a, d, n }, do: ['Lay the second set'], wait: 2 })),
    viva: [
      ['Why is the area halved?', 'The rectangle holds every term twice, once in blue and once in orange.'],
      ['Does the rule work when d is negative?', 'Yes. Pairing the first and last terms still gives equal sums as long as the steps are equal.'],
      ['What do you need to know to find the sum without d?', 'The first term, the last term and the number of terms.'],
    ],
  },
  {
    id: 'm10a-10',
    aim: 'Measure the distance between two points on a graph with a ruler and find how it follows from their coordinates.',
    needs: ['Graph paper', 'Ruler marked in the same units', 'Pencil', 'Magnifying glass'],
    idea: 'Go from A to B in two moves, one across and one up or down. These moves are at a right angle, and the straight line AB is the long side of the right triangle they make. So AB² = across² + up².',
    steps: ['Move A and B to two points of the graph.', 'Count the squares you go across and the squares you go up or down.', 'Read the length AB on the ruler. The magnifying glass shows the end at B.', 'Record at least five pairs of points.', 'Compare the ruler reading with the last column.'],
    care: ['The ruler uses the same unit as the squares of the graph.', 'Count the squares between the points, not the grid lines.'],
    setup: r => ({ x1: r(-6, -3, 1), y1: r(-4, -1, 1), x2: r(1, 6, 1), y2: r(1, 5, 1) }),
    controls: [
      { key: 'x1', label: 'A: x', min: -7, max: 7, step: 1 },
      { key: 'y1', label: 'A: y', min: -5, max: 5, step: 1 },
      { key: 'x2', label: 'B: x', min: -7, max: 7, step: 1 },
      { key: 'y2', label: 'B: y', min: -5, max: 5, step: 1 },
    ],
    draw: (k, s) => {
      const g = k.graph(55, 28, 512, 384, { xmin: -8, xmax: 8, ymin: -6, ymax: 6, nx: 16, ny: 12 }), A = [g.X(s.x1), g.Y(s.y1)], B = [g.X(s.x2), g.Y(s.y2)], a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const show = () => { ruler(k, A, B, 32); k.line(...A, ...B, { color: k.C.ink, w: 1.5 }); };
      show(); k.circle(...A, 4, { fill: k.C.red, color: null }); k.circle(...B, 4, { fill: k.C.red, color: null });
      k.line(A[0], A[1], B[0], A[1], { color: k.C.green, dash: [5, 5] }); k.line(B[0], A[1], B[0], B[1], { color: k.C.green, dash: [5, 5] });
      for (const [name, P] of [['A', A], ['B', B]]) k.text(name, P[0] + 15 * Math.sin(a), P[1] - 15 * Math.cos(a), { align: 'center', bold: true });
      k.zoom(685, 150, 90, 3.5, ...B, () => { show(); k.circle(...B, 1.2, { fill: k.C.red, color: null }); });
      k.text('Ruler at B', 685, 262, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'A', label: 'A', from: s => point(s.x1, s.y1) },
      { key: 'B', label: 'B', from: s => point(s.x2, s.y2), when: s => s.x1 !== s.x2 || s.y1 !== s.y2 || 'A and B are at the same place. Move one of them.' },
      { key: 'dx', label: 'Squares across', read: s => Math.abs(s.x2 - s.x1), tol: 0.1 },
      { key: 'dy', label: 'Squares up or down', read: s => Math.abs(s.y2 - s.y1), tol: 0.1 },
      { key: 'd', label: 'AB on the ruler', unit: 'units', read: s => tenth(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)), tol: 0.1 },
      { key: 'f', label: '√(across² + up²)', unit: 'units', calc: r => Math.hypot(r.dx, r.dy), dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'The distance between (x₁, y₁) and (x₂, y₂) is', pick: ['√[(x₂ − x₁)² + (y₂ − y₁)²]', '(x₂ − x₁) + (y₂ − y₁)', '√[(x₂ − x₁) + (y₂ − y₁)]', '(x₂ − x₁)² + (y₂ − y₁)²'], answer: () => '√[(x₂ − x₁)² + (y₂ − y₁)²]' },
      { ask: 'Use your rule: distance between (−20, 5) and (15, 17)', unit: 'units', from: rows => 37 * mean(rows.map(r => r.d / r.f)), true: () => 37, tol: 0.02 },
    ],
    why: 'The squares across are the difference of the x values, and the squares up are the difference of the y values. Pythagoras theorem does the rest. Squaring removes the sign, so it does not matter which point you take first.',
    trials: [[-4, -2, 4, 4], [-5, 3, 0, -4], [2, -5, 5, 5], [6, 2, -6, 2], [-7, -5, 7, 5]].map(([x1, y1, x2, y2]) => ({ set: { x1, y1, x2, y2 } })),
    viva: [
      ['What is the distance of (x, y) from the origin?', '√(x² + y²), because the origin is (0, 0).'],
      ['What if both points have the same y value?', 'The line is level, so the distance is just the difference of the x values.'],
      ['How can you show that three points lie on one line?', 'Find the three distances. If the two shorter ones add up to the longest, the points are on one line.'],
    ],
  },
  {
    id: 'm10a-11',
    aim: 'Divide a line AB in a chosen ratio and find how the coordinates of the dividing point depend on the ratio.',
    needs: ['Graph paper', 'Divider to step off equal parts', 'Ruler', 'Magnifying glass'],
    idea: 'To divide AB in the ratio m : n, cut it into m + n equal parts and count m parts from A. The point P you reach has gone m/(m + n) of the way from A to B.',
    steps: ['Set point B. Point A stays where it is.', 'Set m and n. The line is divided into m + n equal parts.', 'Read the x and y values of P. In the magnifying glass thin lines are 0.1 apart and thick lines are whole numbers.', 'Record at least five settings.', 'Compare how far P has gone in the x direction with m/(m + n). Check y in the same way.'],
    care: ['Count the parts from A. The ratio 2 : 3 is not the same as 3 : 2.', 'Take care with the signs of the coordinates.'],
    setup: r => ({ A: [r(-7, -4, 1), r(-5, -2, 1)], bx: 5, by: r(2, 5, 1), m: 1, n: 1 }),
    controls: [
      { key: 'bx', label: 'B: x', min: 2, max: 7, step: 1 },
      { key: 'by', label: 'B: y', min: -5, max: 5, step: 1 },
      { key: 'm', label: 'm', min: 1, max: 5, step: 1 },
      { key: 'n', label: 'n', min: 1, max: 5, step: 1 },
    ],
    draw: (k, s) => {
      const g = k.graph(55, 28, 512, 384, { xmin: -8, xmax: 8, ymin: -6, ymax: 6, nx: 16, ny: 12 }), [ax, ay] = s.A, parts = s.m + s.n, on = i => [ax + ((s.bx - ax) * i) / parts, ay + ((s.by - ay) * i) / parts], P = on(s.m);
      g.line([s.A, P], { color: k.C.blue, w: 4 }); g.line([P, [s.bx, s.by]], { color: k.C.orange, w: 4 });
      for (let i = 0; i <= parts; i++) g.dot(...on(i), { r: 4, fill: k.C.lead });
      g.dot(...P, { r: 6 });
      const up = s.by >= ay ? 1 : -1;
      k.text(`A ${point(ax, ay)}`, g.X(ax) + 6, g.Y(ay) + 20 * up, { align: 'left', bold: true }); k.text('B', g.X(s.bx), g.Y(s.by) - 18 * up, { align: 'center', bold: true }); k.text('P', g.X(P[0]) - 14, g.Y(P[1]) - 16 * up, { align: 'center', bold: true, color: k.C.red });
      k.zoom(685, 150, 90, 5, g.X(P[0]), g.Y(P[1]), () => {
        for (const [q, line] of [[P[0], v => [g.X(v), 0, g.X(v), 450]], [P[1], v => [0, g.Y(v), 800, g.Y(v)]]]) for (let i = Math.floor(q * 10) - 7; i <= Math.ceil(q * 10) + 7; i++) k.line(...line(i / 10), { color: i % 10 ? k.C.soft : k.C.black, w: i % 10 ? (i % 5 ? 0.15 : 0.3) : 0.8 });
        k.circle(g.X(P[0]), g.Y(P[1]), 0.9, { fill: k.C.red, color: null });
      });
      k.text('Close-up of P', 685, 262, { align: 'center', color: k.C.soft });
      k.text(`Blue: ${s.m} of ${parts} parts`, 600, 310); k.text(`Orange: ${s.n} of ${parts} parts`, 600, 338);
    },
    columns: [
      { key: 'a', label: 'A', from: s => point(...s.A) },
      { key: 'bx', label: 'B: x', from: s => s.bx },
      { key: 'by', label: 'B: y', from: s => s.by },
      { key: 'm', label: 'm', from: s => s.m },
      { key: 'n', label: 'n', from: s => s.n },
      { key: 'x', label: 'P: x', read: s => tenth(s.A[0] + ((s.bx - s.A[0]) * s.m) / (s.m + s.n)), tol: 0.11 },
      { key: 'y', label: 'P: y', read: s => tenth(s.A[1] + ((s.by - s.A[1]) * s.m) / (s.m + s.n)), tol: 0.11 },
      { key: 'part', label: 'm/(m + n)', calc: r => r.m / (r.m + r.n), dp: 2 },
      { key: 'went', label: '(x of P − x of A) ÷ (x of B − x of A)', calc: (r, s) => (r.x - s.A[0]) / (r.bx - s.A[0]), dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'If A is (x₁, y₁), B is (x₂, y₂) and AP : PB = m : n, the x value of P is', pick: ['(m x₂ + n x₁)/(m + n)', '(m x₁ + n x₂)/(m + n)', '(x₁ + x₂)/2', 'm x₂ + n x₁'], answer: () => '(m x₂ + n x₁)/(m + n)' },
      { ask: 'Use your rule: x value of the point that divides (2, −3) and (9, 4) in the ratio 4 : 3', from: rows => 2 + 4 * mean(rows.map(r => r.went / r.part)), true: () => 6, tol: 0.03 },
    ],
    why: 'P goes the same part of the way across as it goes along the line, so x = x₁ + m(x₂ − x₁)/(m + n). This tidies up to (m x₂ + n x₁)/(m + n), and y follows the same rule. With m = n, P is the midpoint.',
    trials: [[5, 3, 1, 1], [7, 5, 2, 3], [4, -1, 3, 1], [6, 4, 1, 4], [2, 5, 5, 2]].map(([bx, by, m, n]) => ({ set: { bx, by, m, n } })),
    viva: [
      ['What are the coordinates of the midpoint of AB?', 'The averages of the two x values and the two y values.'],
      ['Where is P when m is much larger than n?', 'Close to B, because most of the parts lie between A and P.'],
      ['In what ratio does the centroid divide a median?', '2 : 1, counted from the corner of the triangle.'],
    ],
  },
  {
    id: 'm10a-12',
    aim: 'Find the area of a triangle by counting squares and compare it with the area worked out from its corners.',
    needs: ['Graph paper', 'Ruler', 'Coloured pencils'],
    idea: 'Counting squares gives the area of any shape. Count each whole square as 1, count a square that is half or more inside as 1, and leave out the smaller bits. For corners (x₁, y₁), (x₂, y₂) and (x₃, y₃) the area is also ½ |x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|.',
    steps: ['Move B and C. Corner A stays where it is.', 'Shade the whole squares and count them.', 'Shade the squares that are half or more inside and count them.', 'Record at least five triangles.', 'Compare your count with the area from the coordinates.'],
    care: ['The count is close, not exact, because bits that are left out and bits that are added do not balance perfectly.', 'Large triangles give a better result than small ones.'],
    setup: r => ({ A: [r(-6, -5, 1), r(-5, -4, 1)], bx: 5, by: r(-4, -1, 1), cx: r(-1, 2, 1), cy: 5, shade: 'Nothing' }),
    controls: [
      { key: 'bx', label: 'B: x', min: 2, max: 7, step: 1 },
      { key: 'by', label: 'B: y', min: -6, max: 2, step: 1 },
      { key: 'cx', label: 'C: x', min: -4, max: 5, step: 1 },
      { key: 'cy', label: 'C: y', min: 1, max: 6, step: 1 },
      { key: 'shade', label: 'Shade', options: ['Nothing', 'Whole squares', 'Half or more'] },
    ],
    draw: (k, s) => {
      const T = tri(s), g = k.graph(70, 28, 448, 384, { xmin: -7, xmax: 7, ymin: -6, ymax: 6, nx: 14, ny: 12 });
      const tint = s.shade === 'Whole squares' ? squares(T).whole : s.shade === 'Half or more' ? squares(T).half : [];
      for (const [i, j] of tint) k.rect(g.X(i), g.Y(j + 1), 32, 32, { fill: k.C.yellow, alpha: 0.6, color: k.C.soft, w: 1 });
      k.poly(T.map(([x, y]) => [g.X(x), g.Y(y)]), { close: true, color: k.C.ink, w: 2.5 });
      const mid = [mean(T.map(p => p[0])), mean(T.map(p => p[1]))];
      ['A', 'B', 'C'].forEach((name, i) => { const [x, y] = T[i], d = gap(mid, T[i]) || 1; k.text(name, g.X(x + ((x - mid[0]) / d) * 0.6), g.Y(y + ((y - mid[1]) / d) * 0.6), { align: 'center', bold: true }); });
      ['A', 'B', 'C'].forEach((name, i) => k.text(`${name} ${point(...T[i])}`, 580, 70 + i * 32));
      k.text(s.shade === 'Nothing' ? 'Nothing is shaded' : 'Count the yellow squares', 580, 200, { color: k.C.soft });
    },
    columns: [
      { key: 'B', label: 'B', from: s => point(s.bx, s.by) },
      { key: 'C', label: 'C', from: s => point(s.cx, s.cy), when: s => area(tri(s)) > 0 || 'These three points lie on one line. Move B or C.' },
      { key: 'w', label: 'Whole squares', read: s => squares(tri(s)).whole.length, tol: 1 },
      { key: 'h', label: 'Half or more', read: s => squares(tri(s)).half.length, tol: 1 },
      { key: 'count', label: 'Area by counting', unit: 'squares', calc: r => r.w + r.h, dp: 0 },
      { key: 'f', label: 'Area from coordinates', unit: 'squares', calc: (r, s) => area(tri(s)), dp: 1 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Use the rule: area of the triangle with corners (1, 2), (7, 3) and (3, 9)', unit: 'squares', from: rows => 20 * mean(rows.map(r => r.count / r.f)), true: () => 20, tol: 0.08 },
      { ask: 'If the rule gives an area of zero, the three points', pick: ['lie on one line', 'make a right triangle', 'are all at the origin', 'make an equilateral triangle'], answer: () => 'lie on one line' },
    ],
    why: 'The rule comes from adding and taking away the trapeziums between each side and the x-axis. It is exact, while counting has a small error at the slanting edges. The bars around the rule remove the minus sign that you get when the corners are taken clockwise.',
    trials: [[5, -3, 1, 5], [7, -6, 0, 6], [6, 1, -3, 6], [7, -2, 3, 5], [4, -5, -2, 4]].map(([bx, by, cx, cy], i) => ({ set: { bx, by, cx, cy, shade: i % 2 ? 'Whole squares' : 'Half or more' } })),
    viva: [
      ['Why can the rule give a negative number before we take the bars?', 'It depends on whether the corners are taken clockwise or anticlockwise.'],
      ['How can you use the rule for a quadrilateral?', 'Draw a diagonal and add the areas of the two triangles.'],
      ['How could you count more exactly?', 'Use smaller squares, so that the bits at the edge matter less.'],
    ],
  },
  {
    id: 'm10a-13',
    aim: 'Draw a second triangle from only a few facts about the first, then measure both to find which facts make them similar.',
    needs: ['Ruler', 'Protractor', 'Compasses', 'Plain paper'],
    idea: 'Two triangles are similar when all their angles are equal and all their sides are in the same ratio. You do not have to check all six. Some small sets of facts force the rest to be true, and others do not.',
    steps: ['Choose which facts are used to draw triangle DEF, and set the length DE.', 'Put the ruler on BC and then on EF, and read both lengths.', 'Put the protractor at C and then at F, and read both angles.', 'Decide whether the triangles are similar. Allow for small reading errors.', 'Try all four sets of facts.'],
    care: ['Put the zero line of the protractor exactly on one side of the angle.', 'AB is 5 cm in every drawing.'],
    setup: r => ({ angA: r(50, 65, 5), angB: r(45, 60, 5), test: 'Two equal angles', de: 6, tool: 'Ruler on BC' }),
    controls: [
      { key: 'test', label: 'Facts used', options: Object.keys(TESTS) },
      { key: 'de', label: 'Length DE', min: 3, max: 7, step: 0.5, unit: 'cm' },
      { key: 'tool', label: 'Instrument', options: ['Ruler on BC', 'Ruler on EF', 'Protractor at C', 'Protractor at F'] },
    ],
    draw: (k, s) => {
      const both = pair(s), [P, Q, R] = both[/F/.test(s.tool) ? 1 : 0];
      both.forEach((T, i) => { k.poly(T, { close: true, fill: i ? WARM : k.C.water, alpha: 0.7 }); });
      if (/Ruler/.test(s.tool)) ruler(k, Q, R, 36); else protractor(k, R, P, Q);
      both.forEach((T, i) => [[-8, 17], [8, 17], [-18, -4]].forEach(([x, y], j) => k.text('ABCDEF'[i * 3 + j], T[j][0] + x, T[j][1] + y, { align: 'center', bold: true })));
      k.text('5 cm', 140, 370, { align: 'center' }); k.text(`DE = ${s.de} cm`, 330 + s.de * 18, 370, { align: 'center' });
      k.text(`Facts used: ${TESTS[s.test]}`, 50, 415);
    },
    columns: [
      { key: 'test', label: 'Facts used', from: s => s.test },
      { key: 'de', label: 'DE', unit: 'cm', from: s => s.de },
      { key: 'bc', label: 'BC', unit: 'cm', read: s => tenth(gap(pair(s)[0][1], pair(s)[0][2]) / 36), tol: 0.1 },
      { key: 'ef', label: 'EF', unit: 'cm', read: s => tenth(gap(pair(s)[1][1], pair(s)[1][2]) / 36), tol: 0.1 },
      { key: 'c', label: 'Angle C', unit: '°', read: s => { const [P, Q, R] = pair(s)[0]; return Math.round(corner(R, P, Q)); }, tol: 1 },
      { key: 'f', label: 'Angle F', unit: '°', read: s => { const [P, Q, R] = pair(s)[1]; return Math.round(corner(R, P, Q)); }, tol: 1 },
      { key: 'r1', label: 'DE ÷ AB', calc: r => r.de / 5, dp: 2 },
      { key: 'r2', label: 'EF ÷ BC', calc: r => r.ef / r.bc, dp: 2 },
      { key: 'same', label: 'Similar?', pick: ['Similar', 'Not similar'], read: s => (s.test === 'Only one equal angle' ? 'Not similar' : 'Similar') },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Which facts are not enough to make the triangles similar?', pick: Object.keys(TESTS), answer: () => 'Only one equal angle' },
      { ask: 'Use your rule: two similar triangles have AB = 5 cm, DE = 7.5 cm and BC = 6 cm. Find EF', unit: 'cm', from: rows => 9 * mean(rows.filter(r => r.same === 'Similar').map(r => r.r2 / r.r1)), true: () => 9, tol: 0.03 },
    ],
    why: 'Two equal angles fix the third, and then the shape is fixed (AA). Three sides in one ratio also fix the shape (SSS), and so do two sides in one ratio with the equal angle between them (SAS). One equal angle leaves the shape free to change.',
    trials: [['Two equal angles', 7], ['Three sides in one ratio', 3], ['Two sides and the angle between', 6.5], ['Only one equal angle', 7], ['Two equal angles', 4]].map(([test, de], i) => ({ set: { test, de, tool: ['Ruler on BC', 'Ruler on EF', 'Protractor at C', 'Protractor at F'][i % 4] } })),
    viva: [
      ['Are all congruent triangles similar?', 'Yes. Their angles are equal and their sides are in the ratio 1 : 1.'],
      ['Why are two angles enough?', 'The angles of a triangle add up to 180°, so the third angle must be equal too.'],
      ['Are all isosceles triangles similar?', 'No. Their angles can be different. All equilateral triangles are similar.'],
    ],
  },
  {
    id: 'm10a-14',
    aim: 'Make a set of squares with thread on two crossed strips and find how their sides are linked.',
    needs: ['Two wooden strips with nails 1 cm apart', 'Bolt for the centre', 'Thread', 'Ruler'],
    idea: 'Two strips are bolted together at the middle O. Thread goes round four nails that are equally far from O. The diagonals of the shape are then equal and cut each other in half, so the shape is at least a rectangle.',
    steps: ['Set the angle between the strips.', 'Choose the nail for the thread, counting from the centre.', 'Read AB on the lower ruler and BC on the upright ruler.', 'Decide whether the shape is a square.', 'Record at least four nails at 90° and two at other angles.'],
    care: ['Use the same nail number on all four arms.', 'Keep the thread tight, or the sides will curve.'],
    setup: r => ({ turn: 90, n: r(2, 4, 1) }),
    controls: [
      { key: 'turn', label: 'Angle between strips', min: 60, max: 120, step: 10, unit: '°' },
      { key: 'n', label: 'Nail from the centre', min: 1, max: 5, step: 1 },
    ],
    draw: (k, s) => {
      const u = 38, O = [300, 205], h = k.rad(s.turn / 2), long = Math.ceil(1.75 * s.n), tall = Math.ceil(2 * s.n * Math.cos(h) + 0.2), at = (i, d) => { const sx = i === 1 || i === 2 ? 1 : -1, sy = i < 2 ? 1 : -1; return [O[0] + sx * d * u * Math.sin(h), O[1] + sy * d * u * Math.cos(h)]; };
      for (const i of [0, 1]) k.line(...at(i, 5.3), ...at(i + 2, 5.3), { color: k.C.wood, w: 16 });
      for (let n = 1; n <= 5; n++) for (let i = 0; i < 4; i++) k.circle(...at(i, n), 3, { fill: k.C.lead, color: null });
      for (let n = 1; n < s.n; n++) k.poly([0, 1, 2, 3].map(i => at(i, n)), { close: true, color: k.C.soft, w: 1 });
      const T = [0, 1, 2, 3].map(i => at(i, s.n)); k.poly(T, { close: true, color: k.C.red, w: 3 }); k.circle(...O, 6, { fill: k.C.brass });
      k.scale(T[0][0], T[0][1] + 4, long * u, 0, long, { step: 0.1, big: 1 });
      k.scale(T[1][0] + 4, T[1][1] - tall * u, tall * u, 0, tall, { step: 0.1, big: 1, vertical: true });
      ['A', 'B', 'C', 'D'].forEach((name, i) => k.text(name, T[i][0] + (i === 1 || i === 2 ? -15 : -14), T[i][1] + (i < 2 ? -13 : 15), { align: 'center', bold: true }));
      k.text('Rulers in cm', 620, 80); k.text('Nails are 1 cm apart', 620, 108);
    },
    columns: [
      { key: 'turn', label: 'Angle between strips', unit: '°', from: s => s.turn },
      { key: 'n', label: 'Centre to nail', unit: 'cm', from: s => s.n },
      { key: 'ab', label: 'AB', unit: 'cm', read: s => tenth(2 * s.n * Math.sin(s.turn * Math.PI / 360)), tol: 0.1 },
      { key: 'bc', label: 'BC', unit: 'cm', read: s => tenth(2 * s.n * Math.cos(s.turn * Math.PI / 360)), tol: 0.1 },
      { key: 'shape', label: 'Shape', pick: ['Square', 'Rectangle, not a square'], read: s => (s.turn === 90 ? 'Square' : 'Rectangle, not a square') },
      { key: 'q', label: 'AB ÷ distance to nail', calc: r => r.ab / r.n, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'The thread makes a square only when the strips cross at', unit: '°', from: rows => mean(rows.filter(r => r.shape === 'Square').map(r => r.turn)), true: () => 90, tol: 0.02 },
      { ask: 'Side of a square ÷ distance from the centre to its corner', from: rows => { const sq = rows.filter(r => r.shape === 'Square'); return sq.reduce((t, r) => t + r.ab, 0) / sq.reduce((t, r) => t + r.n, 0); }, true: () => Math.SQRT2, tol: 0.03 },
    ],
    why: 'At 90° the four small triangles at the centre are equal, so all sides are equal. Then side² = d² + d², which gives side = √2 × d. The ratio is the same for every nail, so the squares are all similar to each other.',
    trials: [[90, 1], [90, 3], [90, 4], [90, 5], [60, 5], [120, 4]].map(([turn, n]) => ({ set: { turn, n } })),
    viva: [
      ['Are all squares similar?', 'Yes. All their angles are 90° and their sides are always in one ratio.'],
      ['Are all rectangles similar?', 'No. A long thin rectangle and a nearly square one have sides in different ratios.'],
      ['What shape do you get if the two strips use different nail numbers at 90°?', 'A rhombus, because the diagonals still halve each other at right angles but are not equal.'],
    ],
  },
  {
    id: 'm10a-15',
    aim: 'Make triangles with thread on a Y-shaped frame and find when they are similar.',
    needs: ['Three strips joined in a Y with nails 1 cm apart', 'Thread', 'Ruler', 'Protractor'],
    idea: 'The three strips meet at O and the angles between them stay fixed. The thread goes round one nail on each strip. If every nail is twice as far from O, each side of the triangle should become twice as long.',
    steps: ['Choose a nail for the two upper strips and a nail for the lower strip.', 'Read PQ with the ruler and the angle at P with the protractor.', 'Compare the triangle with the small dashed one, which uses nail 1 on every strip.', 'Record at least four triangles with equal nail numbers and two with unequal numbers.', 'Use the slope of the graph for the last question.'],
    care: ['The angles between the strips must not change while you work.', 'Read the protractor from the side that starts at zero.'],
    setup: r => ({ top: r(100, 125, 5), right: r(105, 125, 5), n: 2, m: 2, tool: 'Ruler on PQ' }),
    controls: [
      { key: 'n', label: 'Nail on upper strips', min: 1, max: 5, step: 1 },
      { key: 'm', label: 'Nail on lower strip', min: 1, max: 5, step: 1 },
      { key: 'tool', label: 'Instrument', options: ['Ruler on PQ', 'Protractor at P'] },
    ],
    draw: (k, s) => {
      for (const p of thread(s, 5.4, 5.4)) k.line(270, 215, ...p, { color: k.C.wood, w: 16 });
      for (let d = 1; d <= 5; d++) for (const p of thread(s, d, d)) k.circle(...p, 3, { fill: k.C.lead, color: null });
      const T = thread(s, s.n, s.m), [P, Q, R] = T, long = Math.ceil(1.8 * s.n);
      k.poly(thread(s, 1, 1), { close: true, color: k.C.blue, dash: [5, 4] }); k.poly(T, { close: true, color: k.C.red, w: 3 }); k.circle(270, 215, 6, { fill: k.C.brass });
      if (s.tool === 'Ruler on PQ') k.scale(P[0], P[1] - 4, long * 36, 0, long, { step: 0.1, big: 1, side: -1 }); else protractor(k, P, Q, R);
      k.text('P', P[0] - 14, P[1] - 12, { align: 'center', bold: true }); k.text('Q', Q[0] + 16, Q[1] + 12, { align: 'center', bold: true }); k.text('R', R[0] + 18, R[1] + 2, { align: 'center', bold: true });
      k.text('Nails are 1 cm apart', 560, 90); k.text('Red: your triangle', 560, 118); k.text('Dashed: nail 1 on every strip', 560, 146);
    },
    columns: [
      { key: 'n', label: 'Nail on upper strips', from: s => s.n },
      { key: 'm', label: 'Nail on lower strip', from: s => s.m },
      { key: 'pq', label: 'PQ', unit: 'cm', read: s => tenth(2 * s.n * Math.sin(s.top * Math.PI / 360)), tol: 0.1 },
      { key: 'p', label: 'Angle P', unit: '°', read: s => Math.round(corner(...thread(s, s.n, s.m))), tol: 1 },
      { key: 'q', label: 'PQ ÷ nail number', calc: r => r.pq / r.n, dp: 2 },
      { key: 'same', label: 'Same shape as the dashed one?', pick: ['Yes', 'No'], read: s => (s.n === s.m ? 'Yes' : 'No') },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'n', y: 'pq', fit: 'origin' },
    results: [
      { ask: 'The triangles are similar when', pick: ['all three nail numbers are equal', 'only the upper nail numbers are equal', 'the lower nail is farther out', 'PQ is longer than 5 cm'], answer: () => 'all three nail numbers are equal' },
      { ask: 'Length of PQ if the strips were longer and you used nail 12', unit: 'cm', from: (rows, line) => 12 * line.m, true: s => 24 * Math.sin(s.top * Math.PI / 360), tol: 0.03 },
    ],
    why: 'With equal nail numbers, triangle OPQ keeps its angle at O and its two sides there stay equal, so it stays similar by SAS. The same is true for OQR and ORP. So all three sides of PQR grow in one ratio and its angles do not change.',
    trials: [[1, 1], [2, 2], [4, 4], [5, 5], [5, 2], [2, 5]].map(([n, m], i) => ({ set: { n, m, tool: i % 2 ? 'Protractor at P' : 'Ruler on PQ' } })),
    viva: [
      ['What kind of triangle do you get when all the angles at O are 120°?', 'An equilateral triangle, if the three nail numbers are equal.'],
      ['How do the areas of the triangles for nails 1 and 3 compare?', 'They are in the ratio 1 : 9, the square of the ratio of the sides.'],
      ['Why does angle P stay the same while PQ grows?', 'Similar triangles have equal angles. Only the size changes.'],
    ],
  },
  {
    id: 'm10a-16',
    aim: 'Draw a line across a triangle and find how it divides the two sides when it is parallel to the third side.',
    needs: ['Card triangle ABC', 'Lined paper to draw parallel lines', 'Ruler', 'Pencil'],
    idea: 'A line DE cuts AB at D and AC at E. If DE is parallel to BC, triangles ADE and ABC have equal angles, so they are similar. That links the pieces AD, DB, AE and EC.',
    steps: ['Move D along AB. Keep the tilt at 0° so that DE is parallel to BC.', 'Move the ruler to read AD, DB, AE and EC.', 'Record at least four positions of D.', 'Now tilt DE and record at least two more.', 'Compare AD ÷ DB with AE ÷ EC in each row.'],
    care: ['Start the ruler at the first letter of the piece you measure.', 'Write the pieces in the same order on both sides, starting from A.'],
    setup: r => ({ wl: r(24, 32, 2), wr: r(20, 32, 2), ac: r(7, 8.5, 0.5), mark: 4, tilt: 0, piece: 'A to D' }),
    controls: [
      { key: 'mark', label: 'Mark for D', min: 1, max: 8, step: 1 },
      { key: 'tilt', label: 'Tilt of DE', min: -8, max: 8, step: 4, unit: '°' },
      { key: 'piece', label: 'Ruler from', options: ['A to D', 'D to B', 'A to E', 'E to C'] },
    ],
    draw: (k, s) => {
      const T = cutTri(s), [P, Q] = s.piece.split(' to ').map(q => T[q]);
      k.poly([T.A, T.B, T.C], { close: true, fill: k.C.water, alpha: 0.6 }); k.line(...T.D, ...T.E, { color: k.C.red, w: 3 });
      ruler(k, P, Q, 42, /[EC]/.test(s.piece) ? -1 : 1);
      k.text('A', T.A[0], T.A[1] - 20, { align: 'center', bold: true }); k.text('B', T.B[0] + 6, T.B[1] + 18, { align: 'center', bold: true }); k.text('C', T.C[0] - 6, T.C[1] + 18, { align: 'center', bold: true });
      k.text('D', T.D[0] + 22, T.D[1] - 13, { align: 'center', bold: true }); k.text('E', T.E[0] - 22, T.E[1] - 13, { align: 'center', bold: true });
      k.text(s.tilt ? 'DE is not parallel to BC' : 'DE is parallel to BC', 585, 90);
    },
    columns: [
      { key: 'tilt', label: 'Tilt', unit: '°', from: s => s.tilt },
      { key: 'mark', label: 'Mark for D', from: s => s.mark },
      ...['AD', 'DB', 'AE', 'EC'].map(name => ({ key: name, label: name, unit: 'cm', read: s => { const T = cutTri(s); return tenth(gap(T[name[0]], T[name[1]]) / 42); }, tol: 0.1 })),
      { key: 'l', label: 'AD ÷ DB', calc: r => r.AD / r.DB, dp: 2 },
      { key: 'r', label: 'AE ÷ EC', calc: r => r.AE / r.EC, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'AD ÷ DB and AE ÷ EC are equal', pick: ['only when DE is parallel to BC', 'for every line DE', 'only when D is the midpoint', 'only when AB = AC'], answer: () => 'only when DE is parallel to BC' },
      { ask: 'Use your rule: DE is parallel to BC, AD = 2 cm, DB = 3 cm and AE = 3.6 cm. Find EC', unit: 'cm', from: rows => 5.4 / mean(rows.filter(r => !r.tilt).map(r => r.r / r.l)), true: () => 5.4, tol: 0.03 },
    ],
    why: 'Triangles ADE and ABC are similar when DE is parallel to BC, so AB/AD = AC/AE. Taking 1 from each side leaves DB/AD = EC/AE. This is the basic proportionality theorem. The tilted lines show that the reverse is true too: unequal ratios mean the line is not parallel.',
    trials: [[1, 0], [3, 0], [6, 0], [8, 0], [4, 8], [6, -8]].map(([mark, tilt], i) => ({ set: { mark, tilt, piece: ['A to D', 'D to B', 'A to E', 'E to C'][i % 4] } })),
    viva: [
      ['What happens if D and E are both midpoints?', 'DE is parallel to BC and half as long. This is the midpoint theorem.'],
      ['Is AD/DB equal to DE/BC?', 'No. DE/BC is equal to AD/AB, because AB is the whole side.'],
      ['How can the theorem be used to divide a line into equal parts?', 'Step off equal parts on a ray from one end, join the last mark to the other end, and draw parallels through the other marks.'],
    ],
  },
];
