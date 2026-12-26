import { fit } from '../src/engine.js';

const rad = d => (d * Math.PI) / 180, deg = a => (a * 180) / Math.PI, mean = list => list.reduce((t, v) => t + v, 0) / list.length;
const near = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Graph paper: k.graph with fine lines every `fine` units in between.
const paper = (k, x, y, w, h, o, fine) => {
  const g = k.graph(x, y, w, h, o), thin = { color: '#e9edf1', w: 1 }, nx = Math.round((o.xmax - o.xmin) / fine), ny = Math.round((o.ymax - o.ymin) / fine);
  for (let i = 1; i < nx; i++) if (i % (nx / o.nx)) k.line(x + (i * w) / nx, y, x + (i * w) / nx, y + h, thin);
  for (let i = 1; i < ny; i++) if (i % (ny / o.ny)) k.line(x, y + (i * h) / ny, x + w, y + (i * h) / ny, thin);
  k.line(g.X(Math.max(0, o.xmin)), y, g.X(Math.max(0, o.xmin)), y + h); k.line(x, g.Y(Math.max(0, o.ymin)), x + w, g.Y(Math.max(0, o.ymin)));
  return g;
};
// Dashed lines from a point to the left and bottom edges, where the numbers are.
const drop = (k, g, x, y, left, bottom) => { k.line(left, g.Y(y), g.X(x), g.Y(y), { color: k.C.red, w: 1, dash: [5, 4] }); k.line(g.X(x), g.Y(y), g.X(x), bottom, { color: k.C.soft, w: 1, dash: [5, 4] }); };
// Ruler with its zero at (x, y), pointing along `angle` (clockwise from the right), px pixels to 1 cm, n cm long.
const ruler = (k, x, y, angle, px, n) => {
  const c = Math.cos(rad(angle)), d = Math.sin(rad(angle)), at = (a, b) => [x + c * a - d * b, y + d * a + c * b];
  k.poly([at(-8, 0), at(n * px + 8, 0), at(n * px + 8, 32), at(-8, 32)], { close: true, fill: '#f5e7c8', w: 1 });
  for (let i = 0; i <= n * 10; i++) { k.poly([at((i * px) / 10, 0), at((i * px) / 10, i % 10 ? (i % 5 ? 6 : 10) : 14)], { w: 1 }); if (i % 10 === 0) k.text(i / 10, ...at((i * px) / 10, 23), { size: 14, align: 'center' }); }
};
// Half-circle protractor, zero on the right. fold: the scale runs 0 to 90 and back to 0.
const protractor = (k, x, y, r, step, big, fold) => {
  const at = (a, d) => [x + d * Math.cos(rad(a)), y - d * Math.sin(rad(a))], rim = [];
  for (let a = 0; a <= 180; a += 3) rim.push(at(a, r));
  k.poly(rim, { close: true, fill: '#f4f8ec', w: 1.5 });
  for (let a = 0; a <= 180; a += step) { k.poly([at(a, r), at(a, r - (a % 10 ? (a % 5 ? 7 : 11) : 16))], { w: 1 }); if (a % big === 0) k.text(fold && a > 90 ? 180 - a : a, ...at(a, r - 27), { size: 14, align: 'center' }); }
  k.circle(x, y, 3, { fill: k.C.lead });
};
// Where the readings pass `level`, joining neighbours with a straight line. way: 1 going up, -1 going down, 0 either.
const crossing = (rows, x, y, level = 0, way = 0) => {
  const p = [...rows].sort((a, b) => a[x] - b[x]);
  for (let i = 1; i < p.length; i++) { const a = p[i - 1][y] - level, b = p[i][y] - level; if (a * b <= 0 && a !== b && (b - a) * way >= 0) return p[i - 1][x] + ((p[i][x] - p[i - 1][x]) * a) / (a - b); }
  return NaN;
};

// m12a-1 and m12a-2
const NAMES = ['l', 'm', 'n', 'p', 'q'], ABC = ['a', 'b', 'c', 'd', 'e'];
const between = s => { const d = Math.abs(s.turn[NAMES.indexOf(s.one)] - s.turn[NAMES.indexOf(s.two)]) % 180; return Math.min(d, 180 - d); };
// Gap from line A to line B, measured at right angles to A, t cm along A.
const gap = (A, B, t) => { const a = rad(A.lean), b = rad(B.lean); return (t * Math.cos(a) * Math.sin(b) + (B.at - A.at - t * Math.sin(a)) * Math.cos(b)) / Math.cos(a - b); };
const pair = s => [s.lines[ABC.indexOf(s.one)], s.lines[ABC.indexOf(s.two)]];

// m12a-3 and m12a-4
const KINDS = ['One-one and onto', 'Onto, not one-one', 'One-one, not onto', 'Neither'];
const kindOf = (images, size) => { const n = new Set(images).size; return KINDS[(n === images.length ? 0 : 1) + (n === size ? 0 : 2)]; };
const most = images => Math.max(...images.map(v => images.filter(w => w === v).length));
const images = s => [s.f1, s.f2, s.f3, s.f4];
const RULES = { 'x + 3': x => x + 3, '2x': x => 2 * x, '(x − 2)² + 1': x => (x - 2) ** 2 + 1, '9 − x': x => 9 - x };

// m12a-7
const baseOf = s => ({ 2: 2, 3: 3, '1/2': 0.5, '?': s.hidden })[s.base];

// m12a-9
const side = (F, x) => (x < 2 ? F.L + F.m * (x - 2) + F.b * (x - 2) ** 2 : x > 2 ? F.R + F.n * (x - 2) - F.b * (x - 2) ** 2 : F.V);

// m12a-10
const rise = (s, d) => (s.curve === s.broken ? (d > 0 ? s.jump + 0.6 * d : 0.5 * d) : s.m * d + s.b * d * d);

// m12a-11: every curve is on 0 to 6. m gives the slope, or null at a corner.
const ROLLE = {
  smooth: s => { const c = s.flat, p = (12 * c - 3 * c * c) / (6 - 2 * c), a = 3 / (c * (c - 6) * (c - p)); return { f: x => s.end + a * x * (x - 6) * (x - p), m: x => a * (3 * x * x - 2 * (6 + p) * x + 6 * p) }; },
  corner: s => ({ f: x => s.end + (x < s.corner ? (3 * x) / s.corner : (3 * (6 - x)) / (6 - s.corner)), m: x => (Math.abs(x - s.corner) < 1e-6 ? null : x < s.corner ? 3 / s.corner : -3 / (6 - s.corner)) }),
  uneven: s => ({ f: x => s.end + 0.3 * x + 0.04 * x * x, m: x => 0.3 + 0.08 * x }),
  jump: s => ({ f: x => (x >= 6 ? s.end : s.end + 0.5 * x), m: () => 0.5 }),
};
const rolle = s => ROLLE[s.kinds[s.curve]](s);
const tangentAt = s => { const m = rolle(s).m(s.c); return m === null ? 'No single tangent' : Math.abs(m) < 0.02 ? 'Flat' : m > 0 ? 'Slopes up' : 'Slopes down'; };
const FAILS = ['f(0) and f(6) are not equal', 'There is a corner inside', 'There is a jump'], failOf = (s, name) => ({ uneven: FAILS[0], corner: FAILS[1], jump: FAILS[2] })[s.kinds[name]];

// m12a-12: slope runs from low + 1.5 to low (bend 'down') or the other way ('up') on 1 to 6.
const mvt = s => {
  const u = x => (s.bend === 'down' ? (6 - x) / 5 : (x - 1) / 5), area = x => (1.5 * 5 * u(x) ** (s.n + 1)) / (s.n + 1);
  return { f: x => 0.5 + s.low * (x - 1) + (s.bend === 'down' ? area(1) - area(x) : area(x)), m: x => s.low + 1.5 * u(x) ** s.n };
};
const chord = s => s.low + 1.5 / (s.n + 1);
const touch = s => { const u = (1 / (s.n + 1)) ** (1 / s.n); return s.bend === 'down' ? 6 - 5 * u : 1 + 5 * u; };
const riseOf = s => (s.line === 'Chord AB' ? 5 * chord(s) : 2 * mvt(s).m(s.c));

// m12a-13
const cubic = s => ({ f: x => 0.35 * (x ** 3 / 3 - ((s.p + s.q) * x * x) / 2 + s.p * s.q * x), m: x => 0.35 * (x - s.p) * (x - s.q) });
const lean = s => (deg(Math.atan(cubic(s).m(s.x))) + 180) % 180;

// m12a-14: slope of the road, zero at p and q (it changes sign) and at z (it does not).
const slope = (s, x) => (s.sign * s.size * (x - s.p) * (x - s.q) * (x - s.z) ** 2) / (1 + x * x);
const height = (s, x) => { const n = 40, h = (x + 3) / n; let t = 0; for (let i = 0; i <= n; i++) t += slope(s, -3 + i * h) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); return s.base + (t * h) / 3; };
const flatSpot = (rows, before, after) => { const p = [...rows].sort((a, b) => a.x - b.x), i = p.findIndex((r, n) => n > 0 && n < p.length - 1 && Math.abs(r.m) < 0.03 && Math.sign(p[n - 1].m) === before && Math.sign(p[n + 1].m) === after); return i < 0 ? NaN : p[i].x; };

export default [
  {
    id: 'm12a-1',
    aim: 'Test whether "is perpendicular to" is a reflexive, symmetric or transitive relation on a set of lines.',
    needs: ['Board with five straight wires l, m, n, p and q', 'Protractor', 'Tracing paper'],
    idea: 'A relation R on a set is reflexive if every element is related to itself. It is symmetric if a R b always gives b R a. It is transitive if a R b and b R c always give a R c. Here l R m means that line l makes 90° with line m.',
    steps: ['Choose a first line and a second line. Their tracing is moved to the protractor without changing the angle between them.', 'Read the angle where the red line crosses the scale, and say if the pair is related.', 'Test a line with itself.', 'Test one related pair in both orders.', 'Find a chain: a first line related to a second, and that second line related to a third. Then test the first line with the third.', 'Use your table to answer the three questions.'],
    care: ['Read the scale to 1°. Two lines that look perpendicular may be a few degrees out.', 'One pair that breaks a rule is enough to show that the rule fails.'],
    setup: r => {
      const t = r(0, 25, 1), turn = [t, t + 90, t, t + r(82, 86, 1), t + r(30, 60, 1)], order = r([[0, 1, 2, 3, 4], [2, 3, 0, 1, 4], [1, 4, 0, 2, 3], [1, 0, 3, 4, 2], [3, 0, 1, 2, 4]]);
      return { one: 'l', two: 'm', turn: order.map(i => turn[i]) };
    },
    controls: [{ key: 'one', label: 'First line', options: NAMES }, { key: 'two', label: 'Second line', options: NAMES }],
    draw: (k, s) => {
      const { C } = k, spots = [[95, 130], [215, 205], [275, 330], [305, 105], [90, 320]];
      k.text('Board', 20, 28, { bold: true }); k.rect(20, 48, 345, 345, { fill: '#f7f1e4' });
      NAMES.forEach((name, i) => {
        const [x, y] = spots[i], a = rad(-s.turn[i]), color = name === s.one ? C.blue : name === s.two ? C.red : C.soft;
        k.inside(20, 48, 345, 345, () => k.line(x - 500 * Math.cos(a), y - 500 * Math.sin(a), x + 500 * Math.cos(a), y + 500 * Math.sin(a), { color, w: color === C.soft ? 2 : 3 }));
        k.circle(x, y, 13, { fill: C.white, color }); k.text(name, x, y - 1, { align: 'center', color, bold: true });
      });
      const a = rad(s.turn[NAMES.indexOf(s.two)] - s.turn[NAMES.indexOf(s.one)]), way = Math.sin(a) < -1e-9 ? -1 : 1, x = 590, y = 330;
      k.text('Tracing on the protractor', 590, 28, { bold: true, align: 'center' }); protractor(k, x, y, 190, 1, 10, true);
      k.line(x - 200, y, x + 200, y, { color: C.blue, w: 3 }); k.line(x, y, x + way * 215 * Math.cos(a), y - way * 215 * Math.sin(a), { color: C.red, w: 2 });
      k.text(`First line ${s.one}`, x - 200, y + 24, { color: C.blue }); k.text(`Second line ${s.two}`, x + 200, y + 24, { color: C.red, align: 'right' });
    },
    columns: [
      { key: 'one', label: 'First line', from: s => s.one },
      { key: 'two', label: 'Second line', from: s => s.two },
      { key: 'angle', label: 'Angle between them', unit: '°', read: between, tol: 1 },
      { key: 'yes', label: 'Related?', pick: ['Yes', 'No'], read: s => (between(s) === 90 ? 'Yes' : 'No') },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Is the relation reflexive?', pick: ['Yes, every line is related to itself', 'No, a line makes 0° with itself'], answer: () => 'No, a line makes 0° with itself' },
      { ask: 'Is the relation symmetric?', pick: ['Yes, changing the order keeps the angle', 'No, the angle depends on the order'], answer: () => 'Yes, changing the order keeps the angle' },
      { ask: 'Is the relation transitive?', pick: ['Yes, the first and third lines are perpendicular', 'No, the first and third lines are parallel'], answer: () => 'No, the first and third lines are parallel' },
    ],
    why: 'Perpendicularity is symmetric only. A line never makes 90° with itself, so the relation is not reflexive. Two lines that are both perpendicular to a third line in a plane are parallel to each other, so it is not transitive.',
    trials: [['l', 'l'], ['l', 'm'], ['m', 'l'], ['m', 'n'], ['l', 'n'], ['l', 'p'], ['p', 'q']].map(([one, two]) => ({ set: { one, two } })),
    viva: [
      ['How many examples do you need to show that a relation is not transitive?', 'One. A single chain that fails is enough.'],
      ['Can a table of examples prove that a relation is symmetric?', 'No. It only supports the claim. The proof is that the angle between two lines does not depend on which one is named first.'],
      ['Is this an equivalence relation?', 'No. An equivalence relation must be reflexive, symmetric and transitive, and this one is only symmetric.'],
    ],
  },
  {
    id: 'm12a-2',
    aim: 'Show that "is parallel to" is an equivalence relation, and see how it sorts lines into families.',
    needs: ['Sheet with five nearly level lines a to e', 'Two rulers', 'Set square'],
    idea: 'Two lines are parallel if the gap between them, measured at right angles, is the same everywhere. A line is also taken as parallel to itself, with gap 0. A relation that is reflexive, symmetric and transitive is an equivalence relation, and it splits the set into separate families.',
    steps: ['Choose a first line. The sheet turns until this line is level.', 'Choose a second line, and read the gap on the left ruler and on the right ruler.', 'If the two gaps are equal, the lines are related.', 'Test line a with every line, and with itself.', 'Then test one pair in the other order, and one chain of three lines.', 'Count the lines in the family of a.'],
    care: ['Read both rulers to 1 mm. A difference of 1 mm can be a reading error, but 5 mm is not.', 'The rulers must stand at right angles to the first line.'],
    setup: r => {
      const tilt = r([-4, -3, 3, 4]), family = r([[0, 1, 0, 1, 0], [0, 0, 1, 0, 1], [0, 1, 1, 0, 0], [0, 0, 1, 1, 0], [0, 0, 1, 0, 0]]);
      return { one: 'a', two: 'b', family, lines: family.map((f, i) => ({ lean: f * tilt, at: 3.2 - 1.6 * i + r(-0.2, 0.2, 0.1) })) };
    },
    controls: [{ key: 'one', label: 'First line', options: ABC }, { key: 'two', label: 'Second line', options: ABC }],
    draw: (k, s) => {
      const [A, B] = pair(s), px = 42, y0 = 225 - A.at * px;
      for (const t of [-5, 5]) ruler(k, 390 + t * px, y0, gap(A, B, t) < 0 ? 90 : -90, px, Math.ceil(Math.abs(gap(A, B, t)) + 0.2));
      s.lines.forEach((B2, i) => {
        const color = ABC[i] === s.one ? k.C.blue : ABC[i] === s.two ? k.C.red : k.C.soft, w = color === k.C.soft ? 1.5 : 3;
        k.line(390 - 8.5 * px, y0 - gap(A, B2, -8.5) * px, 390 + 8.5 * px, y0 - gap(A, B2, 8.5) * px, { color, w }); k.text(ABC[i], 765, y0 - gap(A, B2, 8.5) * px, { color, bold: true });
      });
      k.text(`First line ${s.one}`, 390, 436, { align: 'right', color: k.C.blue }); k.text(`Second line ${s.two}`, 410, 436, { color: k.C.red });
    },
    columns: [
      { key: 'one', label: 'First line', from: s => s.one },
      { key: 'two', label: 'Second line', from: s => s.two },
      { key: 'left', label: 'Gap on the left ruler', unit: 'cm', read: s => near(Math.abs(gap(...pair(s), -5)), 0.1), tol: 0.1 },
      { key: 'right', label: 'Gap on the right ruler', unit: 'cm', read: s => near(Math.abs(gap(...pair(s), 5)), 0.1), tol: 0.1 },
      { key: 'yes', label: 'Related?', pick: ['Yes', 'No'], read: s => (pair(s)[0].lean === pair(s)[1].lean ? 'Yes' : 'No') },
    ],
    unique: true,
    rows: 7,
    results: [
      { ask: 'Number of lines in the family of a, counting a itself', from: rows => rows.filter(r => r.one === 'a' && r.yes === 'Yes').length, true: s => s.family.filter(f => f === 0).length, tol: 0.01 },
      { ask: 'What kind of relation is "is parallel to"?', pick: ['Symmetric only', 'Reflexive and symmetric, not transitive', 'Symmetric and transitive, not reflexive', 'An equivalence relation'], answer: () => 'An equivalence relation' },
    ],
    why: 'A line has gap 0 with itself, the gap does not depend on the order, and two lines parallel to the same line are parallel to each other. So the relation passes all three tests. Each family holds all the lines of one direction, and no line is in two families.',
    trials: [['a', 'a'], ['a', 'b'], ['a', 'c'], ['a', 'd'], ['a', 'e'], ['e', 'a'], ['b', 'd'], ['c', 'e']].map(([one, two]) => ({ set: { one, two } })),
    viva: [
      ['What is an equivalence class?', 'The set of all elements related to a given element. Here it is one family of parallel lines.'],
      ['Can one line belong to two families?', 'No. Then all the lines of both families would be parallel to it, and so to each other, and the families would be one.'],
      ['Why is it not enough to measure the gap at one place?', 'Any two lines have some gap at one place. Only two equal gaps show that they do not come closer.'],
    ],
  },
  {
    id: 'm12a-3',
    aim: 'Draw arrow diagrams from a set of four elements to a set of three, and find functions that are onto but not one-one.',
    needs: ['Board with pins for the sets A and B', 'Four strings for arrows'],
    idea: 'A function sends every element of A to exactly one element of B. It is onto if every element of B receives at least one arrow. It is one-one if no element of B receives more than one.',
    steps: ['Choose where the arrow from each of 1, 2, 3 and 4 ends.', 'Count the elements of B that receive an arrow.', 'Find the element of B with the most arrows, and count them.', 'Decide what kind of function it is.', 'Make at least six different diagrams. Try to make them onto, and try to make one that is one-one.'],
    care: ['Every element of A needs one arrow and only one. Otherwise it is not a function.', 'Count arrowheads at the elements of B, not at A.'],
    setup: r => ({ f1: r(['p', 'q', 'r']), f2: 'p', f3: 'p', f4: 'p' }),
    controls: [1, 2, 3, 4].map(i => ({ key: `f${i}`, label: `Arrow from ${i} to`, options: ['p', 'q', 'r'] })),
    draw: (k, s) => {
      const { C } = k, Y = { p: 135, q: 225, r: 315 }, tint = [C.blue, C.red, C.green, C.violet];
      k.ellipse(210, 225, 95, 175, { fill: '#eef4fb' }); k.ellipse(590, 225, 95, 175, { fill: '#fdf3e6' });
      k.text('A', 95, 60, { bold: true, size: 22 }); k.text('B', 690, 60, { bold: true, size: 22 });
      images(s).forEach((to, i) => { const y = 108 + i * 78; k.arrow(218, y, 572, Y[to] + (i - 1.5) * 9, { color: tint[i], w: 2.5 }); k.circle(210, y, 7, { fill: C.lead }); k.text(i + 1, 180, y, { align: 'center', size: 20 }); });
      for (const b of ['p', 'q', 'r']) { k.circle(590, Y[b], 7, { fill: C.lead }); k.text(b, 620, Y[b], { align: 'center', size: 20 }); }
    },
    columns: [
      ...[1, 2, 3, 4].map(i => ({ key: `a${i}`, label: `f(${i})`, from: s => s[`f${i}`] })),
      { key: 'hit', label: 'Elements of B with an arrow', read: s => new Set(images(s)).size, tol: 0.1 },
      { key: 'most', label: 'Most arrows at one element', read: s => most(images(s)), tol: 0.1 },
      { key: 'kind', label: 'Kind of function', pick: KINDS, read: s => kindOf(images(s), 3) },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'If a function from A to B is onto, how many arrows meet at its busiest element?', from: rows => Math.max(...rows.filter(r => r.hit === 3).map(r => r.most)), true: () => 2, tol: 0.01 },
      { ask: 'Can any function from this A to this B be one-one?', pick: ['Yes, if the arrows are chosen well', 'No, four arrows must share three elements'], answer: () => 'No, four arrows must share three elements' },
    ],
    why: 'Three of the four arrows are needed to reach p, q and r. The fourth arrow must end at an element that already has one. So every onto function from four elements to three is not one-one.',
    trials: ['ppqr', 'pqrr', 'ppqq', 'pppq', 'pqqr', 'rrrr'].map(t => ({ set: { f1: t[0], f2: t[1], f3: t[2], f4: t[3] } })),
    viva: [
      ['When is a function onto?', 'When its range is equal to its codomain, so nothing in B is left without an arrow.'],
      ['Give a rule that is onto but not one-one on the real numbers.', 'f(x) = x³ − x. It takes every real value, but f(−1), f(0) and f(1) are all 0.'],
      ['What if A had three elements and B had three?', 'Then an onto function would also have to be one-one, because no arrow is spare.'],
    ],
  },
  {
    id: 'm12a-4',
    aim: 'Complete arrow diagrams for four rules from {1, 2, 3, 4} to {1, 2, ..., 8}, and find the ones that are one-one but not onto.',
    needs: ['Two number ladders, A from 1 to 4 and B from 1 to 8', 'Four arrows'],
    idea: 'A rule such as f(x) = 2x tells you where each arrow ends. If two arrows never meet, the function is one-one. If some numbers of B get no arrow, it is not onto.',
    steps: ['Choose a rule.', 'Work out f(1), f(2), f(3) and f(4), and move the four arrows to those numbers.', 'Count the numbers in B that have no arrow.', 'Count the arrows at the busiest number, and name the kind of function.', 'Do this for all four rules.'],
    care: ['The table takes a reading only when all four arrows follow the rule.', 'The answer depends on B as well as on the rule. With a smaller B the same rule may be onto.'],
    setup: r => ({ rule: r(Object.keys(RULES)), f1: 1, f2: 1, f3: 1, f4: 1 }),
    controls: [{ key: 'rule', label: 'f(x) =', options: Object.keys(RULES) }, ...[1, 2, 3, 4].map(i => ({ key: `f${i}`, label: `Arrow from ${i} to`, min: 1, max: 8, step: 1 }))],
    draw: (k, s) => {
      const { C } = k, Y = v => 420 - v * 46, tint = [C.blue, C.red, C.green, C.violet];
      const rung = (x, n) => { k.rect(x - 30, Y(n) - 26, 60, n * 46 + 6, { fill: '#f7f1e4', r: 6 }); for (let v = 1; v <= n; v++) { k.line(x - 30, Y(v), x + 30, Y(v), { color: C.faint, w: 1 }); k.circle(x, Y(v), 14, { fill: C.white, w: 1.5 }); k.text(v, x, Y(v), { align: 'center' }); } };
      k.text(`f(x) = ${s.rule}`, 400, 26, { align: 'center', bold: true, size: 20 }); k.text('A', 130, 170, { bold: true, size: 22 }); k.text('B', 660, 30, { bold: true, size: 22 });
      rung(200, 4); rung(600, 8);
      images(s).forEach((to, i) => k.arrow(216, Y(i + 1), 582, Y(to) + (i - 1.5) * 6, { color: tint[i], w: 2.5 }));
    },
    columns: [
      { key: 'rule', label: 'f(x)', from: s => s.rule },
      { key: 'out', label: 'Numbers in B with no arrow', read: s => 8 - new Set(images(s)).size, tol: 0.1, when: s => { const i = images(s).findIndex((v, n) => v !== RULES[s.rule](n + 1)); return i < 0 || `Check the arrow from ${i + 1}. It does not follow the rule.`; } },
      { key: 'most', label: 'Most arrows at one number', read: s => most(images(s)), tol: 0.1 },
      { key: 'kind', label: 'Kind of function', pick: KINDS, read: s => kindOf(images(s), 8) },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'How many numbers of B are left out by every one-one function from this A?', from: rows => mean(rows.filter(r => r.most === 1).map(r => r.out)), true: () => 4, tol: 0.01 },
      { ask: 'Which rule is not one-one?', pick: Object.keys(RULES), answer: () => '(x − 2)² + 1' },
      { ask: 'How could you make f(x) = 2x onto without changing A?', pick: ['Take B = {2, 4, 6, 8}', 'Take B = {1, 2, 3, 4}', 'Take more numbers in B'], answer: () => 'Take B = {2, 4, 6, 8}' },
    ],
    why: 'Four arrows that never meet reach exactly four numbers, so four of the eight are always left out. A one-one function from a smaller finite set to a larger one can never be onto.',
    trials: Object.entries(RULES).map(([rule, f]) => ({ set: { rule, f1: f(1), f2: f(2), f3: f(3), f4: f(4) } })),
    viva: [
      ['How do you prove that f(x) = 2x is one-one?', 'If f(a) = f(b), then 2a = 2b, so a = b.'],
      ['Why does (x − 2)² + 1 fail to be one-one here?', 'f(1) and f(3) are both 2, because 1 and 3 are equally far from 2.'],
      ['Is f(x) = 2x from the natural numbers to the natural numbers onto?', 'No. Odd numbers such as 3 are never reached.'],
    ],
  },
  {
    id: 'm12a-5',
    aim: 'Get the graph of sin⁻¹ x by reflecting points of the sine curve in the line y = x.',
    needs: ['Graph paper with equal scales on both axes', 'Plane mirror strip along y = x', 'Set square'],
    idea: 'If (a, b) is on the graph of a one-one function, then (b, a) is on the graph of its inverse. These two points are mirror images in the line y = x. The sine curve is one-one from −π/2 to π/2, so we use only that part.',
    steps: ['Choose a point P on the sine curve and read its y value in the close-up.', 'Move Q until it is the mirror image of P. The line PQ must cross y = x at right angles, and its middle point M must lie on y = x.', 'Record P and Q.', 'Repeat for at least six points on both sides of zero.', 'Plot Q in your graph and join the points smoothly. Use the curve to find sin⁻¹ 0.5.'],
    care: ['Angles are in radians. In degrees the two axes would not have the same scale and the reflection would fail.', 'Both axes must have the same scale.'],
    setup: () => ({ x: 0.5, qx: 1.2, qy: -0.6 }),
    controls: [{ key: 'x', label: 'x of P', min: -1.5, max: 1.5, step: 0.25, unit: 'rad' }, { key: 'qx', label: 'x of Q', min: -1.6, max: 1.6, step: 0.02 }, { key: 'qy', label: 'y of Q', min: -1.6, max: 1.6, step: 0.05 }],
    draw: (k, s) => {
      const y = Math.sin(s.x), g = paper(k, 60, 25, 376, 376, { xmin: -1.6, xmax: 1.6, ymin: -1.6, ymax: 1.6, nx: 8, ny: 8 }, 0.1), P = [g.X(s.x), g.Y(y)], Q = [g.X(s.qx), g.Y(s.qy)], M = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
      g.plot(Math.sin); g.plot(x => x, { color: k.C.green, dash: [9, 5] });
      drop(k, g, s.x, y, 60, P[1]); k.line(...P, ...Q, { color: k.C.violet, w: 1.5 });
      k.circle(...P, 5, { fill: k.C.ink, color: null }); k.circle(...Q, 5, { fill: k.C.red, color: null }); k.circle(...M, 4, { fill: k.C.white, color: k.C.violet });
      k.text('P', P[0] - 14, P[1] - 14, { bold: true, color: k.C.ink, align: 'center' }); k.text('Q', Q[0] + 14, Q[1] + 14, { bold: true, color: k.C.red, align: 'center' });
      k.eyepiece(640, 150, 100, y, { step: 0.02, big: 0.1 }); k.text('Close-up of the y scale at P', 640, 272, { align: 'center' });
      for (const [i, [t, color]] of [['y = sin x', k.C.ink], ['Mirror line y = x', k.C.green], ['Line PQ with middle point M', k.C.violet]].entries()) { k.line(510, 320 + i * 30, 545, 320 + i * 30, { color, w: 3 }); k.text(t, 555, 320 + i * 30, { size: 16 }); }
    },
    columns: [
      { key: 'x', label: 'x of P', unit: 'rad', from: s => s.x },
      { key: 'y', label: 'y of P', read: s => near(Math.sin(s.x), 0.02), tol: 0.02, when: s => (Math.abs(s.qx - Math.sin(s.x)) < 0.03 && Math.abs(s.qy - s.x) < 0.03) || 'Q is not the mirror image of P yet. Check that PQ is at right angles to y = x and that M is on it.' },
      { key: 'qx', label: 'x of Q', from: s => s.qx },
      { key: 'qy', label: 'y of Q', unit: 'rad', from: s => s.qy },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'qx', y: 'qy', fit: 'smooth' },
    results: [
      { ask: 'sin⁻¹ 0.5 from your graph', unit: 'rad', from: rows => crossing(rows, 'qy', 'qx', 0.5), true: () => Math.PI / 6, tol: 0.05 },
      { ask: 'For which x does sin⁻¹ x exist?', pick: ['All real x', '−1 ≤ x ≤ 1', '−π/2 ≤ x ≤ π/2', '0 ≤ x ≤ π'], answer: () => '−1 ≤ x ≤ 1' },
    ],
    why: 'Reflection swaps the two coordinates, so the range of sine becomes the domain of sin⁻¹, and the chosen domain −π/2 to π/2 becomes its range. The point with x = 0.5 has y = π/6, about 0.52.',
    trials: [[-1.5, -1], [-1, -0.84], [-0.5, -0.48], [0, 0], [0.5, 0.48], [0.75, 0.68], [1, 0.84], [1.5, 1]].map(([x, qx]) => ({ set: { x, qx, qy: x } })),
    viva: [
      ['Why do we not reflect the whole sine curve?', 'The whole curve is not one-one. Its reflection would give many y values for one x, so it would not be a function.'],
      ['Is sin⁻¹ x the same as 1/sin x?', 'No. sin⁻¹ x is the angle whose sine is x. 1/sin x is cosec x.'],
      ['How does the graph of sin⁻¹ x end?', 'It ends at (1, π/2) and (−1, −π/2), where it becomes upright.'],
    ],
  },
  {
    id: 'm12a-6',
    aim: 'Find the two angles in one turn that have a given sine, and pick out the principal value of sin⁻¹ x.',
    needs: ['Unit circle with a degree scale from −90° to 270°', 'Turning arm', 'Upright scale from −1 to 1'],
    idea: 'On a unit circle the height of the tip of the arm is the sine of the angle. A level line at height x cuts the circle at two points, so two angles have the same sine. The principal value is the one between −90° and 90°.',
    steps: ['Set the height x of the level line.', 'Put the arm on the point in the right half and read its angle in the close-up.', 'Put the arm on the point in the left half and read again.', 'Repeat for at least four heights, some of them negative.', 'Add the two angles for each height, and compare.'],
    care: ['Follow the scale from −90° at the bottom, up the right side, over the top and down the left side to 270°.', 'Read to 1°.'],
    setup: () => ({ v: 0.3, half: 'Right half' }),
    controls: [{ key: 'v', label: 'Height x', min: -1, max: 1, step: 0.1 }, { key: 'half', label: 'Arm on the', options: ['Right half', 'Left half'] }],
    draw: (k, s) => {
      const cx = 235, cy = 225, R = 170, right = deg(Math.asin(s.v)), a = s.half === 'Right half' ? right : 180 - right, at = (t, d) => [cx + d * Math.cos(rad(t)), cy - d * Math.sin(rad(t))], y = cy - R * s.v;
      k.circle(cx, cy, R, { fill: k.C.white }); k.line(cx - R, cy, cx + R, cy, { w: 1 }); k.line(cx, cy - R, cx, cy + R, { w: 1 });
      for (let t = -90; t < 270; t += 5) { k.poly([at(t, R), at(t, R - (t % 10 ? 7 : 13))], { w: 1 }); if (t % 30 === 0) k.text(t === -90 ? '−90 or 270' : String(t).replace('-', '−'), ...at(t, R + (t === -90 || t === 90 ? 16 : 24)), { size: 15, align: 'center' }); }
      const S = k.scale(452, cy - R, 2 * R, -1, 1, { vertical: true, step: 0.1, big: 0.5 });
      k.line(cx - R - 5, y, 452, S(s.v), { color: k.C.blue, w: 1.5, dash: [7, 5] });
      k.line(cx, cy, ...at(a, R), { color: k.C.red, w: 3 }); k.circle(...at(a, R), 6, { fill: k.C.red, color: null });
      if (Math.abs(s.v) > 0.05) k.arc(cx, cy, 36, 0, -a, { back: a > 0, color: k.C.red, w: 1.5 });
      k.eyepiece(650, 190, 105, a, { step: 1, big: 5 }); k.text('Close-up of the degree', 650, 320, { align: 'center' }); k.text('scale at the tip of the arm', 650, 342, { align: 'center' });
    },
    columns: [
      { key: 'v', label: 'x', from: s => s.v },
      { key: 'half', label: 'Arm', from: s => s.half },
      { key: 'a', label: 'Angle', unit: '°', read: s => { const a = Math.round(deg(Math.asin(s.v))); return s.half === 'Right half' ? a : 180 - a; }, tol: 1 },
      { key: 'rad', label: 'Angle', unit: 'rad', calc: r => rad(r.a), dp: 2 },
      { key: 'ok', label: 'From −90° to 90°?', pick: ['Yes', 'No'], read: s => (s.half === 'Right half' || s.v === 1 ? 'Yes' : 'No') },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Sum of the two angles that have the same sine', unit: '°', from: rows => mean(rows.filter(r => r.half === 'Right half').flatMap(r => rows.filter(q => q.v === r.v && q.half === 'Left half').map(q => q.a + r.a))), true: () => 180, tol: 0.01 },
      { ask: 'Principal value of sin⁻¹(−0.5)', unit: '°', from: rows => rows.find(r => r.v === -0.5 && r.ok === 'Yes')?.a ?? NaN, true: () => -30, tol: 0.05 },
      { ask: 'Why is the principal value taken from the right half?', pick: ['Each x from −1 to 1 comes exactly once there', 'Angles in the left half have no sine', 'The sine is always positive there'], answer: () => 'Each x from −1 to 1 comes exactly once there' },
    ],
    why: 'If θ is one angle, 180° − θ is the other, so the two always add up to 180° on this scale. Going from −90° to 90° the tip rises from −1 to 1 and passes each height once. That makes sin⁻¹ x a function.',
    trials: [0.5, -0.5, 0.8, -0.3, 1].flatMap(v => ['Right half', 'Left half'].map(half => ({ set: { v, half } }))),
    viva: [
      ['How many angles have sine 0.5 if we allow full turns?', 'Infinitely many: 30° + 360°n and 150° + 360°n for every whole number n.'],
      ['What is sin⁻¹(sin 150°)?', '30°, because the principal value must lie from −90° to 90°.'],
      ['For which x do the two points become one?', 'For x = 1 the points meet at 90°, and for x = −1 they meet at the bottom, −90°.'],
    ],
  },
  {
    id: 'm12a-7',
    aim: 'Compare the graphs of aˣ and logₐ x, show that they are mirror images in y = x, and find an unknown base.',
    needs: ['Graph paper with 1 cm for 1 unit', 'Curves for the bases 2, 3, 1/2 and one unknown base', 'Ruler'],
    idea: 'y = aˣ and x = logₐ y say the same thing, so each function undoes the other. If P(x, aˣ) is on the first curve, then Q(aˣ, x) is on the second. P and Q are then equally far from the line y = x, on opposite sides.',
    steps: ['Choose a base and a point P on the curve y = aˣ. Read its height on the y axis.', 'The ruler starts at P and is laid at right angles to y = x. Read where it meets the green line (M), and where it meets the red curve (Q).', 'Repeat for at least two points on each curve.', 'For the unknown base "?", take the point at x = 1. The height there is the base itself.'],
    care: ['Read the ruler to 1 mm, with your eye straight above the mark.', 'The base must be positive and not 1. For a = 1 the curve aˣ is a flat line and has no inverse.'],
    setup: r => ({ base: '2', x: 1, hidden: r(1.6, 2.7, 0.1) }),
    controls: [{ key: 'base', label: 'Base a', options: ['2', '3', '1/2', '?'] }, { key: 'x', label: 'x of P', min: -2, max: 1, step: 0.5 }],
    draw: (k, s) => {
      const a = baseOf(s), y = a ** s.x, px = 62, g = paper(k, 60, 20, 6 * px, 6 * px, { xmin: -2, xmax: 4, ymin: -2, ymax: 4, nx: 6, ny: 6 }, 0.1), P = [g.X(s.x), g.Y(y)], Q = [g.X(y), g.Y(s.x)];
      k.inside(60, 20, 420, 372, () => ruler(k, ...P, y > s.x ? 45 : 225, px, Math.ceil(Math.abs(y - s.x) * Math.SQRT2 + 0.3)));
      g.plot(x => a ** x); g.plot(x => Math.log(x) / Math.log(a), { color: k.C.red }, 0.001, 4); g.plot(x => x, { color: k.C.green, dash: [9, 5] });
      k.line(60, P[1], ...P, { color: k.C.ink, w: 1, dash: [5, 4] });
      k.circle(...P, 5, { fill: k.C.ink, color: null }); k.circle(...Q, 5, { fill: k.C.red, color: null });
      k.text('P', P[0] - 13, P[1] - 13, { bold: true, color: k.C.ink, align: 'center' }); k.text('Q', Q[0] + 14, Q[1] - 13, { bold: true, color: k.C.red, align: 'center' });
      [[`y = aˣ with a = ${s.base}`, k.C.ink], ['y = logₐ x', k.C.red], ['Mirror line y = x', k.C.green]].forEach(([t, color], i) => { k.line(520, 60 + i * 34, 560, 60 + i * 34, { color, w: 3 }); k.text(t, 572, 60 + i * 34); });
      k.text('M is the point where the ruler', 520, 190); k.text('meets the green line.', 520, 213); k.text('1 unit on the axes is 1 cm.', 520, 250);
    },
    columns: [
      { key: 'base', label: 'Base', from: s => s.base },
      { key: 'x', label: 'x of P', from: s => s.x },
      { key: 'y', label: 'Height of P', read: s => near(baseOf(s) ** s.x, 0.1), tol: 0.1 },
      { key: 'pm', label: 'PM on the ruler', unit: 'cm', read: s => near(Math.abs(baseOf(s) ** s.x - s.x) / Math.SQRT2, 0.1), tol: 0.1 },
      { key: 'pq', label: 'PQ on the ruler', unit: 'cm', read: s => near(Math.abs(baseOf(s) ** s.x - s.x) * Math.SQRT2, 0.1), tol: 0.1 },
      { key: 'mq', label: 'MQ = PQ − PM', unit: 'cm', calc: r => r.pq - r.pm, dp: 1 },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Average value of PQ ÷ PM', from: rows => mean(rows.map(r => r.pq)) / mean(rows.map(r => r.pm)), true: () => 2, tol: 0.04 },
      { ask: 'The unknown base', from: rows => rows.find(r => r.base === '?' && r.x === 1)?.y ?? NaN, true: s => s.hidden, tol: 0.04 },
      { ask: 'What is special about the base 1/2?', pick: ['Both curves fall from left to right', 'Both curves rise from left to right', 'The curves are not mirror images'], answer: () => 'Both curves fall from left to right' },
    ],
    why: 'PQ is twice PM, so M is the middle of PQ and the two curves are mirror images. Every curve y = aˣ passes through (0, 1), so every curve y = logₐ x passes through (1, 0). Both rise if a > 1 and fall if 0 < a < 1.',
    trials: [['2', 1], ['2', -1], ['3', 0], ['3', 1], ['1/2', -1], ['1/2', -2], ['?', 0], ['?', 1]].map(([base, x]) => ({ set: { base, x } })),
    viva: [
      ['Why is there no log of a negative number here?', 'aˣ is always positive, so no point of the first curve has a negative height to reflect.'],
      ['What is logₐ a?', '1, because a¹ = a.'],
      ['Which grows faster for large x, 2ˣ or 3ˣ?', '3ˣ. For negative x it is the other way: 3ˣ is the smaller one.'],
    ],
  },
  {
    id: 'm12a-8',
    aim: 'Find the number that changes common logarithms into natural logarithms, from the slope of a graph.',
    needs: ['Slide rule with a number scale N, a log₁₀ scale and a ln scale', 'Sliding glass with a hair line', 'Graph paper'],
    idea: 'log₁₀ N is the power of 10 that gives N, and ln N is the power of e that gives N, with e ≈ 2.718. If the two are in proportion, the graph of ln N against log₁₀ N is a straight line through zero, and its slope is the factor between them.',
    steps: ['Slide the hair line to a number N on the top scale.', 'Read log₁₀ N on the middle scale, to 0.01.', 'Read ln N on the bottom scale, to 0.02.', 'Repeat for at least six numbers from 1 to 10.', 'Plot ln N against log₁₀ N and find the slope.'],
    care: ['The N scale is not even: the marks crowd together near 10.', 'One small part is 0.01 on the middle scale but 0.02 on the bottom scale.'],
    setup: () => ({ N: 2 }),
    controls: [{ key: 'N', label: 'N', min: 1, max: 10, step: 0.5 }],
    draw: (k, s) => {
      const x = 95, w = 660, X = n => x + w * Math.log10(n);
      k.rect(20, 70, 765, 290, { fill: '#f7f1e4', r: 8 });
      [['N', 120], ['log₁₀ N', 215], ['ln N', 310]].forEach(([t, y]) => k.text(t, 30, y, { bold: true, size: 16 }));
      k.line(x, 140, x + w, 140);
      for (let i = 10; i <= 100; i += i < 50 ? 1 : 2) { k.line(X(i / 10), 140, X(i / 10), 140 - (i % 10 ? (i % 5 ? 8 : 13) : 20), { w: 1 }); if (i % 10 === 0) k.text(i / 10, X(i / 10), 107, { size: 16, align: 'center' }); }
      k.scale(x, 200, w, 0, 1, { step: 0.01, big: 0.1, body: k.C.white }); k.scale(x, 295, w, 0, Math.LN10, { step: 0.02, big: 0.2, body: k.C.white });
      k.rect(X(s.N) - 26, 58, 52, 314, { fill: k.C.glass, alpha: 0.35, r: 6, color: k.C.soft }); k.line(X(s.N), 58, X(s.N), 372, { color: k.C.red, w: 1.2 });
      k.label('Hair line', X(s.N) + (s.N > 5 ? -60 : 60), 400, X(s.N), 374);
    },
    columns: [
      { key: 'N', label: 'N', from: s => s.N },
      { key: 'l', label: 'log₁₀ N', read: s => near(Math.log10(s.N), 0.01), tol: 0.01 },
      { key: 'e', label: 'ln N', read: s => near(Math.log(s.N), 0.02), tol: 0.02 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'l', y: 'e', fit: 'origin' },
    results: [
      { ask: 'Slope of the graph, ln N ÷ log₁₀ N', from: (rows, line) => line.m, true: () => Math.LN10, tol: 0.015 },
      { ask: 'Use your slope to find ln 1000', from: (rows, line) => 3 * line.m, true: () => 3 * Math.LN10, tol: 0.015 },
    ],
    why: 'The slope is about 2.303, which is ln 10. From N = 10 to the power log₁₀ N we get ln N = log₁₀ N × ln 10. So ln x ≈ 2.303 log₁₀ x for every positive x, not only for the numbers you tried.',
    trials: [1.5, 2, 3, 4, 5.5, 7, 9].map(N => ({ set: { N } })),
    viva: [
      ['Why does the line pass through zero?', 'For N = 1 both logarithms are 0, because any base to the power 0 is 1.'],
      ['How would you change ln into log₁₀?', 'Divide by 2.303, or multiply by 0.434, which is log₁₀ e.'],
      ['Why is e used as a base at all?', 'The slope of eˣ is eˣ itself, so formulas in calculus become simplest with base e.'],
    ],
  },
  {
    id: 'm12a-9',
    aim: 'Move towards x = 2 from both sides on three graphs, and find which function has a gap, which has a jump, and which is continuous.',
    needs: ['Graphs of three functions f, g and h', 'Card that hides the part around x = 2', 'Reading lens for the y scale'],
    idea: 'The left-hand limit is the value the function comes close to as x rises to 2. The right-hand limit is the value it comes close to as x falls to 2. If they are equal, the limit exists. If the limit also equals the value at 2, the function is continuous there.',
    steps: ['Choose a function, and an x to the left of 2. The card hides everything nearer to 2 than your x.', 'Read the value in the close-up. Move x to 1.9 and 1.99.', 'Do the same from the right with 2.1 and 2.01.', 'Set x = 2. The card is lifted and the filled dot shows the value at 2.', 'Record at least the readings at 1.99, 2 and 2.01 for all three functions.'],
    care: ['The limit is not the value at 2. Find it from the points near 2.', 'An open circle means that the end point does not belong to the curve.'],
    setup: r => {
      const names = r([['f', 'g', 'h'], ['g', 'h', 'f'], ['h', 'f', 'g'], ['f', 'h', 'g'], ['g', 'f', 'h'], ['h', 'g', 'f']]), F = {};
      names.forEach((name, i) => { const L = r(2.4, 3.6, 0.1), d = r([-1, 1]) * r(0.6, 1.2, 0.1); F[name] = { L, R: i === 2 ? L + d : L, V: i === 1 ? L + d : L, m: r([-0.7, -0.4, 0.4, 0.7]), n: r([-0.6, -0.3, 0.3, 0.6]), b: r([-0.1, 0.1]) }; });
      return { fn: 'f', x: 1, F, smooth: names[0], gapAt: names[1], jumpAt: names[2] };
    },
    controls: [{ key: 'fn', label: 'Function', options: ['f', 'g', 'h'] }, { key: 'x', label: 'x', options: [1, 1.5, 1.9, 1.99, 2, 2.01, 2.1, 2.5, 3] }],
    draw: (k, s) => {
      const F = s.F[s.fn], y = side(F, s.x), d = Math.abs(s.x - 2), g = paper(k, 55, 30, 440, 360, { xmin: 0, xmax: 4, ymin: 0, ymax: 6, nx: 4, ny: 6, xlabel: 'x' }, 0.2);
      g.plot(x => side(F, x), {}, 0, 1.9999); g.plot(x => side(F, x), {}, 2.0001, 4);
      if (d) { const w = Math.max(d * 110, 8); k.rect(g.X(2) - w, 30, 2 * w, 360, { fill: '#cfc8b8', color: k.C.soft, w: 1 }); if (w > 50) k.text('Card', g.X(2), 60, { align: 'center' }); }
      else { for (const q of [F.L, F.R]) if (Math.abs(q - F.V) > 0.01) g.dot(2, q, { fill: k.C.white, color: k.C.ink }); g.dot(2, F.V, { fill: k.C.ink, r: 6 }); }
      drop(k, g, s.x, y, 55, 390); g.dot(s.x, y, { r: 4 });
      k.eyepiece(655, 175, 105, y, { step: 0.02, big: 0.1 }); k.text(`Close-up of the y scale for ${s.fn}`, 655, 304, { align: 'center' });
    },
    columns: [
      { key: 'fn', label: 'Function', from: s => s.fn },
      { key: 'x', label: 'x', from: s => s.x },
      { key: 'y', label: 'Value of the function', read: s => near(side(s.F[s.fn], s.x), 0.02), tol: 0.02 },
    ],
    unique: true,
    rows: 9,
    results: [
      { ask: 'Left-hand limit of g at x = 2', from: rows => rows.filter(r => r.fn === 'g' && r.x < 2).reduce((a, b) => (b.x > a.x ? b : a), { x: 0, y: NaN }).y, true: s => s.F.g.L, tol: 0.02 },
      { ask: 'Right-hand limit of g at x = 2', from: rows => rows.filter(r => r.fn === 'g' && r.x > 2).reduce((a, b) => (b.x < a.x ? b : a), { x: 9, y: NaN }).y, true: s => s.F.g.R, tol: 0.02 },
      { ask: 'Which function is continuous at x = 2?', pick: ['f', 'g', 'h'], answer: s => s.smooth },
      { ask: 'Which function has a limit at 2 that is not its value there?', pick: ['f', 'g', 'h'], answer: s => s.gapAt },
      { ask: 'Which function has no limit at 2?', pick: ['f', 'g', 'h'], answer: s => s.jumpAt },
    ],
    why: 'For the continuous function all three numbers agree. For the function with a gap the two sides agree, but the dot is somewhere else. For the function with a jump the two sides come to different values, so there is no limit. Readings suggest a limit, and algebra proves it.',
    trials: ['f', 'g', 'h'].flatMap(fn => [1.9, 1.99, 2, 2.01].map(x => ({ set: { fn, x } }))),
    viva: [
      ['Can a function have a limit at a point where it is not defined?', 'Yes. The limit uses only the points near that place, not the place itself.'],
      ['How can you repair the function with the gap?', 'Change its value at 2 to the limit. It is then continuous, so this break is called removable.'],
      ['Can you repair the jump in the same way?', 'No. The two sides want different values at 2, and one dot cannot match both.'],
    ],
  },
  {
    id: 'm12a-10',
    aim: 'Measure the change Δy for smaller and smaller changes Δx, and use it to tell a continuous curve from a broken one.',
    needs: ['Two curves, one of them broken at the point P', 'Upright ruler', 'Graph paper'],
    idea: 'A function is continuous at x₀ if Δy = f(x₀ + Δx) − f(x₀) can be made as small as we like by taking Δx small enough. If the curve has a jump at x₀, Δy stops shrinking and stays near the size of the jump.',
    steps: ['Choose a curve and a step Δx to the right of P.', 'The zero of the ruler is at the level of P. Read Δy where the curve meets the left edge of the ruler.', 'Make Δx smaller and read again. Take at least four steps on each curve.', 'For the broken curve, find the value that Δy comes to as Δx goes to 0.', 'For the continuous curve, find how small Δx must be to give Δy = 0.5.'],
    care: ['Read the ruler to half a small part, 0.05.', 'A jump may lie on one side only. In full the test must also be done to the left of P.'],
    setup: r => ({ curve: 'Curve 1', dx: 1, broken: r(['Curve 1', 'Curve 2']), jump: r(0.7, 1.3, 0.1), m: r(0.8, 1.2, 0.1), b: r(0.3, 0.6, 0.1), x0: r([1.2, 1.5, 1.8]) }),
    controls: [{ key: 'curve', label: 'Curve', options: ['Curve 1', 'Curve 2'] }, { key: 'dx', label: 'Δx', min: 0.1, max: 1, step: 0.1 }],
    draw: (k, s) => {
      const px = 72, y0 = 1.5, g = paper(k, 60, 30, 520, 5 * px, { xmin: 0, xmax: 4, ymin: 0, ymax: 5, nx: 4, ny: 5, xlabel: 'x' }, 0.5), f = x => y0 + rise(s, x - s.x0), X = g.X(s.x0 + s.dx), P = [g.X(s.x0), g.Y(y0)];
      ruler(k, X, P[1], -90, px, 3);
      g.plot(f, {}, 0, s.x0); g.plot(f, {}, s.x0 + 1e-6, 4); if (s.curve === s.broken) k.circle(P[0], g.Y(y0 + s.jump), 4, { fill: k.C.white, color: k.C.ink });
      k.line(...P, X, P[1], { color: k.C.red, dash: [6, 4] }); k.circle(...P, 6, { fill: k.C.ink, color: null }); k.text('P', P[0] - 14, P[1] - 14, { bold: true, align: 'center' });
      if (s.dx >= 0.3) k.text('Δx', (P[0] + X) / 2, P[1] + 15, { color: k.C.red, align: 'center' });
      k.text(s.curve, 605, 60, { bold: true }); k.text('The ruler stands at', 605, 95); k.text('x₀ + Δx, with its zero', 605, 118); k.text('at the level of P.', 605, 141);
    },
    columns: [
      { key: 'curve', label: 'Curve', from: s => s.curve },
      { key: 'dx', label: 'Δx', from: s => s.dx },
      { key: 'dy', label: 'Δy on the ruler', read: s => near(rise(s, s.dx), 0.05), tol: 0.05 },
    ],
    unique: true,
    rows: 8,
    graph: { x: 'dx', y: 'dy', fit: 'none' },
    results: [
      { ask: 'Which curve is continuous at P?', pick: ['Curve 1', 'Curve 2'], answer: s => (s.broken === 'Curve 1' ? 'Curve 2' : 'Curve 1') },
      { ask: 'On the broken curve, the value Δy comes to as Δx goes to 0', from: (rows, line, s) => fit(rows.filter(r => r.curve === s.broken).map(r => [r.dx, r.dy]))?.c ?? NaN, true: s => s.jump, tol: 0.08 },
      { ask: 'On the continuous curve, the Δx that gives Δy = 0.5', from: (rows, line, s) => crossing([{ dx: 0, dy: 0 }, ...rows.filter(r => r.curve !== s.broken)], 'dx', 'dy', 0.5), true: s => (-s.m + Math.sqrt(s.m ** 2 + 2 * s.b)) / (2 * s.b), tol: 0.1 },
    ],
    why: 'On the continuous curve Δy goes to 0 together with Δx. For any small height you name, a small enough step keeps the curve within it. On the broken curve Δy never gets smaller than the jump, however small the step.',
    trials: ['Curve 1', 'Curve 2'].flatMap(curve => [1, 0.8, 0.6, 0.4, 0.2].map(dx => ({ set: { curve, dx } }))),
    viva: [
      ['What does "as small as we like" mean here?', 'Someone names any positive height, however small. We must be able to find a Δx that keeps Δy below it.'],
      ['Is Δy ÷ Δx also close to 0 for a small step?', 'No. For a smooth curve this ratio comes close to the slope at the point.'],
      ['Is every continuous curve smooth?', 'No. y = |x| is continuous at 0 but has a corner there.'],
    ],
  },
  {
    id: 'm12a-11',
    aim: "Find where the tangent is flat on a curve that fits Rolle's theorem, and see what goes wrong when one condition is broken.",
    needs: ['Four curves drawn from x = 0 to x = 6', 'Straight strip as a tangent', 'Spirit level on the strip'],
    idea: "Rolle's theorem: if f is continuous on a ≤ x ≤ b, has a slope everywhere inside, and f(a) = f(b), then the tangent is flat at some point c between a and b, so f'(c) = 0.",
    steps: ['Choose a curve. Read f(0) and f(6) on the y axis.', 'Slide the strip along the curve and watch the bubble. The bubble moves to the higher end.', 'Say how the tangent lies at your point c, and record it.', 'On Curve 1, find the c where the bubble is exactly between the marks.', 'Look for a flat place on Curves 2, 3 and 4. Decide which condition each of them breaks.'],
    care: ['Move c in steps of 0.1 near the flat place.', 'The filled dot shows the value at an end. An open circle does not count.'],
    setup: r => {
      const bad = r([['corner', 'uneven', 'jump'], ['uneven', 'jump', 'corner'], ['jump', 'corner', 'uneven'], ['uneven', 'corner', 'jump']]);
      return { curve: 'Curve 1', c: 1, flat: r([2.4, 2.6, 3.4, 3.6]), end: r(0.8, 1.4, 0.1), corner: r([2, 2.5, 4]), kinds: { 'Curve 1': 'smooth', 'Curve 2': bad[0], 'Curve 3': bad[1], 'Curve 4': bad[2] } };
    },
    controls: [{ key: 'curve', label: 'Curve', options: ['Curve 1', 'Curve 2', 'Curve 3', 'Curve 4'] }, { key: 'c', label: 'c', min: 0.5, max: 5.5, step: 0.1 }],
    draw: (k, s) => {
      const { f, m } = rolle(s), g = paper(k, 55, 30, 450, 350, { xmin: 0, xmax: 6, ymin: 0, ymax: 5, nx: 6, ny: 5, xlabel: 'x' }, 0.1), y = f(s.c), slope0 = m(s.c), strip = (q, dash) => g.line([[s.c - 1.3, y - 1.3 * q], [s.c + 1.3, y + 1.3 * q]], { color: k.C.red, w: 3, dash });
      g.plot(f, {}, 0, 5.9999); g.dot(0, f(0), { fill: k.C.ink }); g.dot(6, f(6), { fill: k.C.ink });
      if (s.kinds[s.curve] === 'jump') g.dot(6, f(5.9999), { fill: k.C.white, color: k.C.ink });
      k.line(55, g.Y(f(6)), g.X(6), g.Y(f(6)), { color: k.C.soft, w: 1, dash: [5, 4] });
      if (slope0 === null) { strip(m(s.c - 0.01), [6, 5]); strip(m(s.c + 0.01), [6, 5]); } else strip(slope0);
      g.dot(s.c, y); k.line(g.X(s.c), g.Y(y), g.X(s.c), 380, { color: k.C.soft, w: 1, dash: [3, 4] });
      k.text('Spirit level on the strip', 655, 70, { align: 'center' }); k.rect(560, 95, 190, 50, { fill: k.C.wood, r: 6 }); k.rect(580, 106, 150, 28, { fill: '#d9efb2', r: 14 });
      if (slope0 !== null) k.ellipse(655 + clamp(slope0 * 400, -58, 58), 120, 14, 10, { fill: k.C.white, w: 1.5 });
      k.line(638, 104, 638, 136); k.line(672, 104, 672, 136);
      if (slope0 === null) { k.text('The strip rocks between', 655, 175, { align: 'center' }); k.text('two directions here.', 655, 198, { align: 'center' }); }
      k.text(s.curve, 655, 240, { align: 'center', bold: true });
    },
    columns: [
      { key: 'curve', label: 'Curve', from: s => s.curve },
      { key: 'fa', label: 'f(0)', read: s => near(rolle(s).f(0), 0.1), tol: 0.1 },
      { key: 'fb', label: 'f(6)', read: s => near(rolle(s).f(6), 0.1), tol: 0.1 },
      { key: 'c', label: 'c', from: s => s.c },
      { key: 'way', label: 'Tangent at c', pick: ['Flat', 'Slopes up', 'Slopes down', 'No single tangent'], read: tangentAt },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'c on Curve 1, where the tangent is flat', from: rows => rows.find(r => r.curve === 'Curve 1' && r.way === 'Flat')?.c ?? NaN, true: s => s.flat, tol: 0.02 },
      ...['Curve 2', 'Curve 3', 'Curve 4'].map(name => ({ ask: `Why has ${name} no flat tangent?`, pick: FAILS, answer: s => failOf(s, name) })),
    ],
    why: 'A smooth curve that returns to its starting height must turn somewhere, and at the turn the tangent is flat. If the curve may have a corner or a jump, it can come back without ever being flat. If the ends differ in height, it does not have to come back at all.',
    trials: [...[1, 2.4, 2.6, 3.4, 3.6, 5].map(c => ['Curve 1', c]), ['Curve 2', 3], ['Curve 3', 3], ['Curve 4', 3], ['Curve 4', 2]].map(([curve, c]) => ({ set: { curve, c } })),
    viva: [
      ['Can there be more than one such c?', 'Yes. The theorem promises at least one. A wavy curve can have many.'],
      ['If one condition fails, is a flat tangent impossible?', 'No. It is only no longer guaranteed. Some such curves still have a flat place.'],
      ['How do you find c from a formula?', "Solve f'(x) = 0 and keep the solutions between a and b."],
    ],
  },
  {
    id: 'm12a-12',
    aim: 'Find the point on a curve where the tangent has the same slope as the chord joining its ends.',
    needs: ['Curve from A at x = 1 to B at x = 6', 'Straight strip for the tangent', 'Upright ruler marked in y units'],
    idea: "Mean value theorem: if f is continuous on a ≤ x ≤ b and has a slope everywhere inside, then at some c between them f'(c) = (f(b) − f(a))/(b − a). The left side is the slope of the tangent and the right side is the slope of the chord.",
    steps: ['Choose the chord AB. The ruler stands 5 units to the right of A, with its zero level with A. Read the rise on its left edge.', 'Choose the tangent, and set c. The ruler now stands 2 units to the right of the point of contact. Read the rise of the strip.', 'Slope is rise divided by run. Measure the tangent for at least five values of c.', 'Find the c for which the slope of the tangent equals the slope of the chord.'],
    care: ['Read the ruler to half a small part, 0.05.', 'If your chord slope lies between two tangent slopes, find c between those two values.'],
    setup: r => ({ line: 'Chord AB', c: 2, n: r([1.5, 2, 2.5, 3]), low: r([0, 0.1, 0.2]), bend: r(['down', 'up']) }),
    controls: [{ key: 'line', label: 'Measure', options: ['Chord AB', 'Tangent at c'] }, { key: 'c', label: 'c', min: 1.5, max: 4.5, step: 0.1 }],
    draw: (k, s) => {
      const px = 70, { f, m } = mvt(s), g = paper(k, 55, 30, 560, 5 * px, { xmin: 0, xmax: 8, ymin: 0, ymax: 5, nx: 8, ny: 5, xlabel: 'x' }, 0.5), tan = s.line !== 'Chord AB', x = tan ? s.c : 1, run = tan ? 2 : 5, y = f(x);
      k.inside(0, 0, k.W, k.H, () => ruler(k, g.X(x + run), g.Y(y), -90, px, Math.min(4, Math.ceil(riseOf(s) + 0.2))));
      g.plot(f, {}, 1, 6); g.line([[1, f(1)], [6, f(6)]], { color: k.C.green }); g.line([[x, y], [x + run, y]], { color: k.C.soft, w: 1, dash: [5, 4] });
      if (tan) g.line([[s.c - 0.8, y - 0.8 * m(s.c)], [s.c + 2.2, y + 2.2 * m(s.c)]], { color: k.C.red, w: 2.5 });
      for (const [t, q, dx, dy] of [['A', 1, -14, -12], ['B', 6, -16, -14]]) { g.dot(q, f(q), { fill: k.C.ink }); k.text(t, g.X(q) + dx, g.Y(f(q)) + dy, { bold: true, align: 'center' }); }
      if (tan) g.dot(s.c, y);
      k.line(640, 60, 670, 60, { color: k.C.green, w: 3 }); k.text('Chord AB', 680, 60); k.line(640, 92, 670, 92, { color: k.C.red, w: 3 }); k.text('Tangent', 680, 92);
      k.text(`Run: ${run} units`, 640, 140, { bold: true });
    },
    columns: [
      { key: 'line', label: 'Line', from: s => s.line },
      { key: 'c', label: 'c', from: s => (s.line === 'Chord AB' ? '–' : s.c) },
      { key: 'run', label: 'Run', from: s => (s.line === 'Chord AB' ? 5 : 2) },
      { key: 'rise', label: 'Rise on the ruler', read: s => near(riseOf(s), 0.05), tol: 0.05 },
      { key: 'm', label: 'Slope', calc: r => r.rise / r.run, dp: 3 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Slope of the chord AB', from: rows => rows.find(r => r.run === 5)?.m ?? NaN, true: chord, tol: 0.03 },
      { ask: 'c where the tangent has this slope', from: rows => crossing(rows.filter(r => r.run === 2), 'c', 'm', rows.find(r => r.run === 5)?.m), true: touch, tol: 0.04 },
      { ask: 'How do the two lines lie at this c?', pick: ['They are parallel', 'They meet at A', 'They are perpendicular'], answer: () => 'They are parallel' },
    ],
    why: "The slope of the chord is the average rate of change from A to B, and the tangent gives the rate at one point. The theorem says that a smooth function reaches its average rate at least once on the way. If f(a) = f(b), the chord is level and we get Rolle's theorem.",
    trials: [{ set: { line: 'Chord AB' } }, ...[2, 2.5, 3, 3.5, 4, 4.5].map(c => ({ set: { line: 'Tangent at c', c } }))],
    viva: [
      ['A car covers 120 km in 2 hours. What does the theorem say about its speed?', 'At some moment its speed was exactly 60 km/h.'],
      ['Is c always in the middle of the interval?', 'No. That is true for parabolas, but not for most other curves.'],
      ['Which condition does y = |x| break on −1 ≤ x ≤ 2?', 'It has no slope at 0, so the theorem does not apply to it there.'],
    ],
  },
  {
    id: 'm12a-13',
    aim: 'Measure the angle a tangent makes with the x axis, and use it to find where a function increases and where it decreases.',
    needs: ['Curve on graph paper with equal scales', 'Straight strip as a tangent', 'Parallel ruler', 'Protractor'],
    idea: "The slope of the tangent is tan θ, where θ is the angle it makes with the positive x direction. If θ is acute, f'(x) > 0 and the function is increasing. If θ is obtuse, f'(x) < 0 and it is decreasing.",
    steps: ['Move the point along the curve. The strip is carried to the protractor without turning.', 'Read the angle θ on the protractor. Read a level strip as 0°.', 'Say whether the curve is rising, falling or level there.', 'Take at least seven points from x = −3 to x = 3, closer together where the sign of the slope changes.', 'Find the two values of x where the slope passes through 0.'],
    care: ['Measure from the right-hand end of the zero line, so a falling line has an angle over 90°.', 'Read to 2°.'],
    setup: r => ({ x: -3, p: r([-2, -1.7, -1.3]), q: r([1.3, 1.7, 2]) }),
    controls: [{ key: 'x', label: 'x', min: -3, max: 3, step: 0.5 }],
    draw: (k, s) => {
      const { f, m } = cubic(s), g = paper(k, 45, 40, 448, 336, { xmin: -4, xmax: 4, ymin: -3, ymax: 3, nx: 8, ny: 6, xlabel: 'x' }, 0.5), y = f(s.x), q = m(s.x), d = 1.6 / Math.hypot(1, q), a = rad(lean(s)), cx = 650, cy = 270;
      g.plot(f); g.line([[s.x - d, y - d * q], [s.x + d, y + d * q]], { color: k.C.red, w: 3 }); g.dot(s.x, y);
      protractor(k, cx, cy, 130, 2, 30); k.line(cx, cy, cx + 142 * Math.cos(a), cy - 142 * Math.sin(a), { color: k.C.red, w: 2 }); k.arrow(cx, cy, cx + 142, cy, { color: k.C.soft, w: 1.5 });
      k.text('Same strip, moved to the protractor', 650, 105, { align: 'center', size: 16 }); k.text('Positive x direction', 780, 292, { align: 'right', size: 15 });
    },
    columns: [
      { key: 'x', label: 'x', from: s => s.x },
      { key: 'a', label: 'Angle θ', unit: '°', read: s => near(lean(s), 2) % 180, tol: 2 },
      { key: 'm', label: 'Slope tan θ', calc: r => Math.tan(rad(r.a)), dp: 2 },
      { key: 'way', label: 'The curve is', pick: ['Rising', 'Falling', 'Level'], read: s => { const m = cubic(s).m(s.x); return Math.abs(m) < 0.01 ? 'Level' : m > 0 ? 'Rising' : 'Falling'; } },
    ],
    unique: true,
    rows: 7,
    graph: { x: 'x', y: 'm', fit: 'smooth' },
    results: [
      { ask: 'x where the function stops increasing and starts to fall', from: rows => crossing(rows, 'x', 'm', 0, -1), true: s => s.p, tol: 0.08 },
      { ask: 'x where the function starts to increase again', from: rows => crossing(rows, 'x', 'm', 0, 1), true: s => s.q, tol: 0.08 },
      { ask: 'Where the curve falls, the angle θ is', pick: ['acute', 'a right angle', 'obtuse'], answer: () => 'obtuse' },
    ],
    why: "The function increases up to the first flat point, decreases between the two flat points, and increases after the second. So the sign of f'(x) tells you the direction without drawing the graph.",
    trials: Array.from({ length: 13 }, (_, i) => ({ set: { x: -3 + i / 2 } })),
    viva: [
      ['Can a function increase where its slope is 0 at one point?', 'Yes. y = x³ has slope 0 at x = 0, but it increases everywhere.'],
      ['How would you find the falling part from a formula?', "Find f'(x) and solve f'(x) < 0."],
      ['Why must the two axes have equal scales here?', 'Otherwise the angle on the paper changes, and tan θ is no longer the slope.'],
    ],
  },
  {
    id: 'm12a-14',
    aim: 'Drive a trolley over a hilly road, read the slope, and find the local maximum, the local minimum and a flat point of inflection.',
    needs: ['Track shaped like the graph of a function', 'Trolley with a slope meter', 'Position scale'],
    idea: "At a local maximum f'(x) changes from positive to negative. At a local minimum it changes from negative to positive. At a flat point of inflection f'(x) is 0 but has the same sign on both sides.",
    steps: ['Move the trolley along the road in steps of 0.5.', 'Read the slope on the meter to half a small part, with its sign.', 'Record at least nine positions, and be sure to include every place where the needle shows 0.', 'For each zero, compare the sign of the slope just before it and just after it.', 'Name the three flat points.'],
    care: ['A zero slope alone does not make a maximum or a minimum. Look at both sides.', 'Near one of the flat points the slope is small, so read the needle with care.'],
    setup: r => {
      const [p, q, z] = r([[-2, 0, 2], [-2, 2, 0], [0, 2, -2], [-1.5, 2.5, 0.5], [-2.5, 1.5, -0.5]]), s = { x: -3, p, q, z, sign: r([1, -1]), size: 1, base: 0 }, list = Array.from({ length: 61 }, (_, i) => -3 + i / 10);
      s.size = 1.7 / Math.max(...list.map(x => Math.abs(slope(s, x)))); const h = list.map(x => height(s, x)); s.base = 3 - (Math.max(...h) + Math.min(...h)) / 2; return s;
    },
    controls: [{ key: 'x', label: 'Position x', min: -3, max: 3, step: 0.5 }],
    draw: (k, s) => {
      const g = k.graph(40, 30, 460, 360, { xmin: -3, xmax: 3, ymin: 0, ymax: 6, nx: 6, ny: 6, xlabel: 'Position x' }), m = slope(s, s.x), a = Math.atan((m * 60) / (460 / 6)), x = g.X(s.x), y = g.Y(height(s, s.x)), at = (u, v) => [x + u * Math.cos(a) + v * -Math.sin(a), y - u * Math.sin(a) - v * Math.cos(a)];
      g.area(q => height(s, q), -3, 3, { fill: '#dfe8cf', alpha: 1 }); g.plot(q => height(s, q), { w: 3 });
      k.poly([at(-18, 12), at(18, 12), at(18, 26), at(-18, 26)], { close: true, fill: k.C.orange }); for (const u of [-11, 11]) k.circle(...at(u, 7), 6, { fill: k.C.lead });
      k.line(x, y, x, 390, { color: k.C.red, w: 1, dash: [4, 4] });
      k.meter(650, 170, m, 2, 'slope', { min: -2, div: 4, sub: 10, r: 110 }); k.text('Slope meter on the trolley', 650, 295, { align: 'center' }); k.text('Uphill to the right is positive.', 650, 322, { align: 'center' });
    },
    columns: [
      { key: 'x', label: 'Position x', from: s => s.x },
      { key: 'm', label: "Slope f'(x)", read: s => near(slope(s, s.x), 0.05) + 0, tol: 0.05 },
      { key: 'way', label: 'The road goes', pick: ['Uphill', 'Downhill', 'Level'], read: s => { const m = slope(s, s.x); return Math.abs(m) < 0.01 ? 'Level' : m > 0 ? 'Uphill' : 'Downhill'; } },
    ],
    unique: true,
    rows: 9,
    graph: { x: 'x', y: 'm', fit: 'smooth' },
    results: [
      { ask: 'Position of the local maximum', from: rows => flatSpot(rows, 1, -1), true: s => (s.sign > 0 ? s.p : s.q), tol: 0.02 },
      { ask: 'Position of the local minimum', from: rows => flatSpot(rows, -1, 1), true: s => (s.sign > 0 ? s.q : s.p), tol: 0.02 },
      { ask: 'Position of the flat point of inflection', from: rows => { const a = flatSpot(rows, 1, 1); return Number.isNaN(a) ? flatSpot(rows, -1, -1) : a; }, true: s => s.z, tol: 0.02 },
    ],
    why: 'All three points have slope 0, but only two of them are turning points. At the inflection the road becomes level for a moment and then goes on in the same direction, while its bend changes from one side to the other.',
    trials: Array.from({ length: 13 }, (_, i) => ({ set: { x: -3 + i / 2 } })),
    viva: [
      ['Is a local maximum always the highest point of the graph?', 'No. It is only higher than the points near it. Another part of the graph can be higher.'],
      ['What does the second derivative tell you at a flat point?', "If f''(x) is negative it is a local maximum, if positive a local minimum. If it is 0, this test does not decide."],
      ['Must the slope be 0 at a point of inflection?', 'No. An inflection is any point where the bend changes side. y = sin x has one at x = 0 with slope 1.'],
    ],
  },
];
