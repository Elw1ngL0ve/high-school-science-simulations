import { ruler } from './m9a.js';

const { PI, abs, atan2, ceil, cos, hypot, min, round, sin, sqrt } = Math;
const sum = list => list.reduce((t, v) => t + v, 0), mean = list => sum(list) / list.length, range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), dp = (v, n = 4) => String(+v.toPrecision(n));
const far = (p, q) => hypot(p[0] - q[0], p[1] - q[1]), tenth = v => +v.toFixed(1);
const along = (k, p, q, u, side = 1) => ruler(k, p, (atan2(q[1] - p[1], q[0] - p[0]) * 180) / PI, u, ceil(far(p, q) / u + 0.15), side);
const point = (k, t, p, dx = 0, dy = -16, color = k.C.ink) => { k.circle(...p, 4, { fill: color, color: null }); k.text(t, p[0] + dx, p[1] + dy, { align: 'center', bold: true, color }); };

// ---- 1: two numbers on the board are replaced by their difference ----
const swap = (s, i, j) => { const d = abs(s.list[i] - s.list[j]); s.list = [...s.list.filter((_, q) => q !== i && q !== j), d]; s.moves++; };

// ---- 2: n points in a square of side 2. The square is cut into four cells of side 1. ----
const cellOf = ([x, y]) => (x < 1 ? 0 : 1) + (y < 1 ? 0 : 2), fullest = pts => Math.max(...[0, 1, 2, 3].map(c => pts.filter(p => cellOf(p) === c).length));
const nearest = pts => { let best = [Infinity]; pts.forEach((p, i) => pts.slice(i + 1).forEach(q => { if (far(p, q) < best[0]) best = [far(p, q), p, q]; })); return best; };

// ---- 3: triangle with B(0, 0), C(9, 0) and A that moves; lengths in cm ----
const centres = s => {
  const A = [s.x, s.y], G = [(s.x + 9) / 3, s.y / 3], O = [4.5, (s.x * s.x + s.y * s.y - 9 * s.x) / (2 * s.y)], H = [s.x, (s.x * (9 - s.x)) / s.y], N = [(O[0] + H[0]) / 2, (O[1] + H[1]) / 2];
  return { A, B: [0, 0], C: [9, 0], G, O, H, N, R: far(O, A), half: far(N, [4.5, 0]) };
};
const GAPS = { OG: ['O', 'G'], GH: ['G', 'H'], OA: ['O', 'A'] };

// ---- 4: four points on a circle of radius 5 cm ----
const ring = s => ({ A: s.a, B: 100, C: s.c, D: 290 }), chord = (s, t) => 10 * abs(sin(((ring(s)[t[0]] - ring(s)[t[1]]) * PI) / 360)), SIX = ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'];

// ---- 5: powers of a on a clock with p hours ----
const power = (a, n, p) => range(1, n).reduce(v => (v * a) % p, 1), order = (a, p) => range(1, p).find(n => power(a, n, p) === 1);

// ---- 6: people in a ring, each pair joined in red (friends) or blue (strangers) ----
const pairs = n => range(0, n - 1).flatMap(i => range(i + 1, n - 1).map(j => `${i}${j}`));
const oneColour = s => range(0, s.n - 1).flatMap(i => range(i + 1, s.n - 1).flatMap(j => range(j + 1, s.n - 1).filter(m => s.red.has(`${i}${j}`) === s.red.has(`${i}${m}`) && s.red.has(`${i}${j}`) === s.red.has(`${j}${m}`)).map(m => [i, j, m])));

// ---- 8: every way to cover a 2 by n board with dominoes: I stands up, = is two lying ones ----
const covers = n => (n < 0 ? [] : n === 0 ? [''] : [...covers(n - 1).map(q => q + 'I'), ...covers(n - 2).map(q => q + '=')]);

export default [
  {
    id: 'om-1',
    aim: 'Find what stays the same when two numbers on a board are replaced by their difference, and use it to foretell the last number.',
    needs: ['Board or paper', 'Chalk or pencil'],
    idea: 'Write the numbers 1 to n. Take away two numbers a and b and write their difference instead. Go on until one number is left. The numbers change with every move, but something about their sum does not. Such a thing is called an invariant.',
    steps: ['Choose n and write the numbers 1 to n.', 'Replace pairs until one number is left. Choose the pairs yourself or let chance decide.', 'Write the last number in your table.', 'Play at least six games, some of them with the same n.', 'Compare: is the first sum even or odd, and is the last number even or odd?'],
    care: ['After each move there is one number fewer. n numbers need n − 1 moves.', 'The last number itself can differ from game to game. Look for what does not.'],
    setup: () => ({ n: 6, i: 1, j: 2, list: range(1, 6), moves: 0, game: 1 }), controls: [{ key: 'n', label: 'Numbers from 1 to', min: 3, max: 10, step: 1 }, { key: 'i', label: 'First place', min: 1, max: 10, step: 1 }, { key: 'j', label: 'Second place', min: 1, max: 10, step: 1 }, { label: 'Replace these two', act: s => swap(s, s.i - 1, s.j - 1), when: s => s.i !== s.j && Math.max(s.i, s.j) <= s.list.length }, { label: 'Replace any two', act: s => { const a = s.r(0, s.list.length - 1, 1), b = (a + s.r(1, s.list.length - 1, 1)) % s.list.length; swap(s, a, b); }, when: s => s.list.length > 1 }, { label: 'New game', act: s => { s.list = range(1, s.n); s.moves = 0; s.game++; } }],
    change: (s, key) => { if (key === 'n') { s.list = range(1, s.n); s.moves = 0; s.game++; } },
    draw: (k, s) => {
      k.rect(40, 70, 720, 230, { fill: '#2f4a40', r: 6, w: 6, color: k.C.wood }); s.list.forEach((v, i) => { const x = 100 + (i % 5) * 150, y = 130 + Math.floor(i / 5) * 105, on = s.list.length > 1 && (i === s.i - 1 || i === s.j - 1); if (on) k.circle(x, y, 32, { color: k.C.yellow, w: 3 }); k.text(v, x, y, { size: 36, bold: true, align: 'center', color: k.C.white }); k.text(`place ${i + 1}`, x, y + 45, { size: 14, align: 'center', color: '#c9d8cf' }); });
      k.text(`Game ${s.game}: started with the numbers 1 to ${s.n}`, 40, 36, { bold: true }); k.text(`Moves so far: ${s.moves}`, 40, 336); k.text(s.list.length > 1 ? 'Go on until one number is left.' : 'Only one number is left.', 40, 366, { color: s.list.length > 1 ? k.C.soft : k.C.green });
    },
    columns: [{ key: 'game', label: 'Game', from: s => s.game }, { key: 'n', label: 'n', from: s => s.n }, { key: 'S', label: '1 + 2 + … + n', calc: q => (q.n * (q.n + 1)) / 2, dp: 0 }, { key: 'last', label: 'Last number', read: s => s.list[0], tol: 0.1, when: s => s.list.length === 1 || 'Go on until only one number is left.' }, { key: 'k', label: 'Last number is', pick: ['Even', 'Odd'], read: s => (s.list[0] % 2 ? 'Odd' : 'Even') }],
    unique: true, rows: 6,
    results: [
      { ask: 'Which property never changes from move to move?', pick: ['The sum', 'Whether the sum is even or odd', 'The greatest number'], answer: () => 'Whether the sum is even or odd' },
      { ask: 'You start with 1 to 10. Can the last number be 0?', pick: ['Yes', 'No'], answer: () => 'No' },
      { ask: 'You start with 1 to 2027. The last number is', pick: ['Always even', 'Always odd', 'Sometimes even, sometimes odd'], answer: () => 'Always even' },
    ],
    why: 'a + b and |a − b| differ by an even number, twice the smaller one. So the sum changes by an even number in every move and stays even or stays odd. For 1 to 10 the sum is 55, so the last number is odd. For 1 to 2027 the sum is 2027 × 1014, which is even.',
    trials: [[4, 3], [6, 5], [6, 5], [7, 6], [9, 8], [10, 9]].map(([n, moves], i) => ({ set: { n }, do: [...(i === 2 ? ['New game'] : []), ...Array(moves).fill('Replace any two')] })),
    viva: [['What is an invariant?', 'A quantity or property that stays the same in every step of a process.'], ['Can you make the last number 1 when you start with 1 to 5?', 'Yes. The sum 15 is odd, and for example 5 − 4 = 1, 3 − 2 = 1, 1 − 1 = 0, 1 − 0 = 1 works.'], ['How does an invariant prove that something is impossible?', 'If the start and the goal have different values of the invariant, no series of moves joins them.']],
    problems: [
      r => { const n = r(10, 60, 1); return { q: `The numbers 1 to ${n} are on the board. You replace a and b by a + b − 1 until one number is left. Find it.`, a: (n * (n + 1)) / 2 - (n - 1), unit: '', how: `Each move makes the sum smaller by 1. After ${n - 1} moves it is ${(n * (n + 1)) / 2} − ${n - 1} = ${(n * (n + 1)) / 2 - (n - 1)}.` }; },
      r => { const n = r(3, 9, 1); return { q: `The numbers 1 to ${n} are on the board. You replace a and b by ab + a + b until one number is left. Find it.`, a: range(1, n + 1).reduce((t, v) => t * v, 1) - 1, unit: '', how: `(a + 1)(b + 1) = ab + a + b + 1, so the product of all (x + 1) stays the same. It is ${n + 1}!, and the last number is ${n + 1}! − 1 = ${range(1, n + 1).reduce((t, v) => t * v, 1) - 1}.` }; },
    ],
  },
  {
    id: 'om-2',
    aim: 'Use the pigeonhole principle to show that two of five points in a square of side 2 are at most √2 apart.',
    needs: ['Square board of side 2 dm, ruled in four equal cells', 'Small seeds or beads', 'Ruler'],
    idea: 'If more than k × m objects are put in m boxes, one box holds more than k objects. Cut the square into four cells of side 1. Five points then have to share four cells.',
    steps: ['Scatter the points on the square.', 'Count the points in the fullest cell.', 'Read the smallest distance between two points. It is drawn in red.', 'Repeat at least six times, with 5 and with other numbers of points.', 'See if the smallest distance ever gets larger than √2 dm for five points.'],
    care: ['A point on a border belongs to the cell on its right or above it.', 'Chance alone proves nothing. The principle covers every possible pattern.'],
    setup: r => ({ n: 5, pts: range(1, 5).map(() => [r(0.02, 1.98, 0.02), r(0.02, 1.98, 0.02)]), go: 1 }), controls: [{ key: 'n', label: 'Number of points', min: 3, max: 13, step: 1 }, { label: 'Scatter the points again', act: s => { s.pts = range(1, s.n).map(() => [s.r(0.02, 1.98, 0.02), s.r(0.02, 1.98, 0.02)]); s.go++; } }],
    change: s => { s.pts = range(1, s.n).map(() => [s.r(0.02, 1.98, 0.02), s.r(0.02, 1.98, 0.02)]); s.go++; },
    draw: (k, s) => {
      const u = 190, P = ([x, y]) => [50 + x * u, 410 - y * u], [d, p, q] = nearest(s.pts); k.rect(50, 30, 380, 380, { fill: k.C.white, w: 3 }); k.line(240, 30, 240, 410); k.line(50, 220, 430, 220); k.line(...P(p), ...P(q), { color: k.C.red, w: 3 }); s.pts.forEach(v => k.circle(...P(v), 7, { fill: k.C.blue })); k.text('2 dm', 240, 430, { align: 'center', size: 15 });
      k.text(`${s.n} points in 4 cells`, 620, 60, { align: 'center', bold: true }); k.text('Smallest distance (dm)', 620, 110, { align: 'center' }); k.eyepiece(620, 230, 100, d, { step: 0.02, big: 0.1, min: 0 });
    },
    columns: [{ key: 'go', label: 'Pattern', from: s => s.go }, { key: 'n', label: 'Points', from: s => s.n }, { key: 'm', label: 'Points in the fullest cell', read: s => fullest(s.pts), tol: 0.1 }, { key: 'c', label: 'Points ÷ 4, rounded up', calc: q => ceil(q.n / 4), dp: 0 }, { key: 'd', label: 'Smallest distance', unit: 'dm', read: s => +nearest(s.pts)[0].toFixed(2), tol: 0.02 }],
    unique: true, rows: 6,
    results: [
      { ask: 'Among 5 points, the fullest cell holds at least', from: rows => min(...rows.filter(q => q.n === 5).map(q => q.c)), true: () => 2, tol: 0.001 },
      { ask: 'Among 13 points, the fullest cell holds at least', from: rows => rows.find(q => q.n === 13)?.c, true: () => 4, tol: 0.001 },
      { ask: 'Two points in the same cell of side 1 are at most this far apart', pick: ['1', '√2', '2'], answer: () => '√2' },
    ],
    why: 'Five points in four cells put at least two in one cell. The longest distance in a cell of side 1 is its diagonal, √2. So the smallest distance is never greater than √2. With four points it can be 2, when they sit in the corners.',
    trials: [5, 5, 5, 8, 9, 13].map(n => ({ set: { n }, do: ['Scatter the points again'] })),
    viva: [['State the principle for n + 1 objects in n boxes.', 'At least one box holds two or more objects.'], ['How many people must be in a room so that two have their birthday in the same month?', '13.'], ['Why is choosing the boxes the hard part?', 'The boxes must be made so that two objects in one box have the property you want.']],
    problems: [
      r => { const m = r(3, 9, 1), t = r(2, 6, 1); return { q: `A drawer holds many socks of ${m} colours. How many must you take in the dark to be sure of ${t} socks of one colour?`, a: m * (t - 1) + 1, unit: '', how: `In the worst case you have ${t - 1} of each colour, ${m * (t - 1)} socks. One more makes ${m * (t - 1) + 1}.` }; },
      r => { const n = r(10, 60, 5); return { q: `How many different numbers from 1 to ${2 * n} must you choose to be sure that two of them add up to ${2 * n + 1}?`, a: n + 1, unit: '', how: `The pairs (1, ${2 * n}), (2, ${2 * n - 1}), … are ${n} boxes. ${n + 1} numbers put two in one box.` }; },
    ],
  },
  {
    id: 'om-3',
    aim: 'Show that the centroid, the circumcentre and the orthocentre of a triangle lie on one line, and find the nine-point circle.',
    needs: ['Paper, compass and ruler', 'Set square', 'Coloured pencils'],
    idea: 'O is the centre of the circle through the corners, G the point where the medians meet and H the point where the heights meet. Euler found that O, G and H lie on one line. A smaller circle passes through nine points: the middle points of the sides, the feet of the heights and the middle points of AH, BH and CH.',
    steps: ['Move A to make a triangle.', 'Read OG and GH on the ruler, then the radius OA.', 'Read the radius of the nine-point circle in the close-up.', 'Repeat for at least five triangles.', 'Compare GH with OG, and both radii.'],
    care: ['In a triangle with equal sides O, G and H fall together.', 'In a triangle with an obtuse angle O and H lie outside.'],
    setup: () => ({ x: 3, y: 7, on: 'OG' }), controls: [{ key: 'x', label: 'Move A sideways', min: 1, max: 4, step: 0.5, unit: 'cm' }, { key: 'y', label: 'Move A up', min: 5, max: 8, step: 0.5, unit: 'cm' }, { key: 'on', label: 'Ruler on', options: ['OG', 'GH', 'OA'] }],
    draw: (k, s) => {
      const u = 40, c = centres(s), P = ([x, y]) => [80 + x * u, 370 - y * u], [A, B, C, O, G, H, N] = ['A', 'B', 'C', 'O', 'G', 'H', 'N'].map(t => P(c[t])), d = [H[0] - O[0], H[1] - O[1]], L = hypot(...d) || 1; k.circle(...O, c.R * u, { color: k.C.soft, w: 1.5 }); k.circle(...N, c.half * u, { color: k.C.green, w: 2.5 }); k.poly([A, B, C], { close: true, w: 2.5 }); k.line(O[0] - (d[0] / L) * 50, O[1] - (d[1] / L) * 50, H[0] + (d[0] / L) * 50, H[1] + (d[1] / L) * 50, { color: k.C.red, w: 2 });
      for (const [p, q] of [[A, B], [B, C], [C, A], [A, H], [B, H], [C, H]]) k.circle((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 3.5, { fill: k.C.green, color: null }); const foot = (p, a, b) => { const w = [b[0] - a[0], b[1] - a[1]], t = ((p[0] - a[0]) * w[0] + (p[1] - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2); return [a[0] + t * w[0], a[1] + t * w[1]]; }; for (const [p, a, b] of [[A, B, C], [B, C, A], [C, A, B]]) k.circle(...foot(p, a, b), 3.5, { fill: k.C.green, color: null });
      const [p, q] = GAPS[s.on].map(t => P(c[t])); along(k, p, q, u, 1); for (const [t, w, dx, dy] of [['A', A, 0, -16], ['B', B, -14, 8], ['C', C, 14, 8], ['O', O, 0, 18], ['G', G, 0, -16], ['H', H, 0, -16]]) point(k, t, w, dx, dy, 'OGH'.includes(t) ? k.C.red : k.C.ink);
      k.text('Red: Euler line', 560, 34, { color: k.C.red }); k.text('Green: nine-point circle', 560, 62, { color: k.C.green }); k.text('Its radius (cm)', 670, 140, { align: 'center' }); k.eyepiece(670, 250, 90, c.half, { step: 0.05, big: 0.5 });
    },
    columns: [{ key: 'A', label: 'Corner A', from: s => `(${s.x}, ${s.y})` }, { key: 'g', label: 'OG', unit: 'cm', read: s => tenth(far(centres(s).O, centres(s).G)), tol: 0.1 }, { key: 'h', label: 'GH', unit: 'cm', read: s => tenth(far(centres(s).G, centres(s).H)), tol: 0.1 }, { key: 'R', label: 'OA', unit: 'cm', read: s => tenth(centres(s).R), tol: 0.1 }, { key: 'r9', label: 'Nine-point radius', unit: 'cm', read: s => round(centres(s).half * 20) / 20, tol: 0.05 }, { key: 'q', label: 'OA ÷ nine-point radius', calc: q => q.R / q.r9, dp: 2 }],
    unique: true, rows: 5,
    results: [
      { ask: 'GH ÷ OG, from the sums of your columns', from: rows => sum(rows.map(q => q.h)) / sum(rows.map(q => q.g)), true: () => 2, tol: 0.08 },
      { ask: 'Radius OA ÷ radius of the nine-point circle', from: rows => mean(rows.map(q => q.q)), true: () => 2, tol: 0.03 },
      { ask: 'The centre of the nine-point circle is the middle point of', pick: ['OG', 'GH', 'OH'], answer: () => 'OH' },
    ],
    why: 'Take O as the origin. Then H = A + B + C as vectors and G = (A + B + C)/3, so H = 3G. That puts O, G and H on one line with GH = 2 × OG. If the big circle shrinks towards H to half its size, it becomes the nine-point circle.',
    trials: [[1, 6], [1.5, 8], [2, 5], [1, 7.5], [3, 5], [2, 7]].map(([x, y]) => ({ set: { x, y } })),
    viva: [['Where is H in a right triangle?', 'At the corner with the right angle.'], ['Where is O in a right triangle?', 'At the middle of the longest side.'], ['In which triangles is there no Euler line?', 'In triangles with three equal sides, because all the centres fall together.']],
    problems: [
      r => { const a = 3 * r(1, 4, 1), b = 3 * r(1, 4, 1); return { q: `A triangle has the corners (0, 0), (${2 * a}, 0) and (0, ${2 * b}). Find the distance OG between its circumcentre and its centroid.`, a: hypot(a, b) / 3, unit: '', how: `The right angle is at (0, 0), so H = (0, 0) and O = (${a}, ${b}). OG = OH/3 = √(${a * a} + ${b * b})/3 = ${dp(hypot(a, b) / 3)}.` }; },
      r => { const [a, b, c] = r([[6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]); return { q: `Find the radius of the nine-point circle of a triangle with the sides ${a}, ${b} and ${c}.`, a: c / 4, unit: '', how: `${a}² + ${b}² = ${c}², so the triangle has a right angle and R = ${c}/2. The nine-point radius is R/2 = ${c / 4}.` }; },
    ],
  },
  {
    id: 'om-4',
    aim: "Check Ptolemy's theorem for quadrilaterals whose corners lie on a circle.",
    needs: ['Circle of radius 5 cm on paper', 'Ruler', 'Pencil'],
    idea: "Ptolemy's theorem: if ABCD has all its corners on a circle, the product of the diagonals equals the sum of the products of opposite sides, AC × BD = AB × CD + BC × DA.",
    steps: ['Move A and C along the circle.', 'Put the ruler on each side and each diagonal and read the six lengths.', 'Repeat for at least five quadrilaterals.', 'Compare the two sides of the equation.'],
    care: ['The corners must be in the order A, B, C, D around the circle.', 'Read to 0.1 cm. Errors add up when you multiply.'],
    setup: () => ({ a: 180, c: 20, on: 'AB' }), controls: [{ key: 'a', label: 'Move A', min: 130, max: 260, step: 10, unit: '°' }, { key: 'c', label: 'Move C', min: -40, max: 70, step: 10, unit: '°' }, { key: 'on', label: 'Ruler on', options: SIX }],
    draw: (k, s) => {
      const u = 38, M = [270, 225], P = Object.fromEntries(Object.entries(ring(s)).map(([t, a]) => [t, [M[0] + 5 * u * cos((a * PI) / 180), M[1] - 5 * u * sin((a * PI) / 180)]])); k.circle(...M, 5 * u, { color: k.C.soft }); k.poly(['A', 'B', 'C', 'D'].map(t => P[t]), { close: true, fill: '#eef4f8', w: 3 }); k.line(...P.A, ...P.C, { color: k.C.red, w: 2.5 }); k.line(...P.B, ...P.D, { color: k.C.green, w: 2.5 });
      along(k, P[s.on[0]], P[s.on[1]], u, s.on === 'AB' || s.on === 'BC' || s.on === 'CD' || s.on === 'DA' ? 1 : -1); for (const [t, p] of Object.entries(P)) point(k, t, p, (p[0] - M[0]) * 0.09, (p[1] - M[1]) * 0.09); k.text('Radius of the circle: 5 cm', 540, 60); k.text('Red and green: the diagonals', 540, 90); k.text(`The ruler lies on ${s.on}.`, 540, 140, { bold: true }); k.text('Change the ruler to read', 540, 180, { size: 16 }); k.text('all six lengths.', 540, 204, { size: 16 });
    },
    columns: [...SIX.map(t => ({ key: t, label: t, unit: 'cm', read: s => tenth(chord(s, t)), tol: 0.1 })), { key: 'p', label: 'AC × BD', unit: 'cm²', calc: q => q.AC * q.BD, dp: 1 }, { key: 'q', label: 'AB × CD + BC × DA', unit: 'cm²', calc: q => q.AB * q.CD + q.BC * q.DA, dp: 1 }],
    rows: 5,
    results: [
      { ask: '(AC × BD) ÷ (AB × CD + BC × DA), mean of your table', from: rows => mean(rows.map(q => q.p / q.q)), true: () => 1, tol: 0.015 },
      { ask: 'For four points that are not on one circle, AC × BD is', pick: ['Smaller than the sum', 'Equal to the sum', 'Greater than the sum'], answer: () => 'Smaller than the sum' },
    ],
    why: 'Choose a point K on AC so that the angles ABK and DBC are equal. Two pairs of similar triangles give AK × BD = AB × CD and KC × BD = BC × DA. Add them: (AK + KC) × BD = AC × BD. For a rectangle this is the theorem of Pythagoras.',
    trials: [[180, 20], [140, 50], [220, 0], [250, 60], [160, -30], [200, 40]].map(([a, c]) => ({ set: { a, c } })),
    viva: [['What does the theorem say for a square of side 1?', 'd² = 1 + 1, so the diagonal is √2.'], ['P lies on the circle around the equal-sided triangle ABC, between B and C. What follows?', 'PA = PB + PC.'], ['What is the ratio of the diagonal to the side in a regular pentagon?', '(1 + √5)/2, from d² = d + 1 for side 1.']],
    problems: [
      r => { const a = r(2, 9, 1), b = r(2, 9, 1); return { q: `P lies on the circle around an equal-sided triangle ABC, on the arc BC that does not contain A. PB = ${a} and PC = ${b}. Find PA.`, a: a + b, unit: '', how: `Ptolemy: PA × BC = PB × AC + PC × AB. All sides are equal, so PA = ${a} + ${b} = ${a + b}.` }; },
      r => { const a = r(3, 9, 1), b = r(3, 9, 1), c = r(3, 9, 1), d = r(3, 9, 1); return { q: `A quadrilateral on a circle has the sides ${a}, ${b}, ${c} and ${d} in this order. Find the product of its diagonals.`, a: a * c + b * d, unit: '', how: `${a} × ${c} + ${b} × ${d} = ${a * c + b * d}.` }; },
    ],
  },
  {
    id: 'om-5',
    aim: "Look at the remainders of powers and discover Fermat's little theorem.",
    needs: ['Circle with p marks', 'Coloured pencils', 'Paper'],
    idea: 'Write the remainders 0 to p − 1 around a circle, as on a clock. Start at 1 and multiply by a again and again, keeping only the remainder on division by p. The path must come back to 1, because there are only p − 1 places it can visit.',
    steps: ['Choose the prime p and the number a.', 'Multiply step by step until you are back at 1.', 'Count the steps.', 'Repeat for at least six cases.', 'Divide p − 1 by the number of steps.'],
    care: ['Use a prime p, and an a that p does not divide.', 'Count the steps, not the points. The step back to 1 counts too.'],
    setup: () => ({ p: 7, a: 3, n: 0 }), controls: [{ key: 'p', label: 'Prime p', options: [5, 7, 11, 13] }, { key: 'a', label: 'Multiply by a', min: 2, max: 4, step: 1 }, { label: 'Multiply once', act: s => { s.n++; }, when: s => s.n < order(s.a, s.p) }],
    change: s => { s.n = 0; },
    draw: (k, s) => {
      const M = [250, 225], R = 165, P = v => [M[0] + R * sin((2 * PI * v) / s.p), M[1] - R * cos((2 * PI * v) / s.p)]; k.circle(...M, R, { color: k.C.soft, w: 1.5 }); range(1, s.n).forEach(i => { const [p, q] = [P(power(s.a, i - 1, s.p)), P(power(s.a, i, s.p))], L = far(p, q) || 1, c = 22 / L; k.arrow(p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c, q[0] - (q[0] - p[0]) * c, q[1] - (q[1] - p[1]) * c, { color: k.C.red, w: i === s.n ? 3 : 1.5 }); });
      const now = power(s.a, s.n, s.p); range(0, s.p - 1).forEach(v => { k.circle(...P(v), 20, { fill: v === now ? k.C.yellow : k.C.white }); k.text(v, ...P(v), { align: 'center', bold: true }); });
      k.text(`Remainders on division by ${s.p}`, 520, 90, { bold: true }); k.text(`Start at 1 and multiply by ${s.a}.`, 520, 122); k.text('Yellow: where you are now', 520, 154); k.text('Count the red arrows.', 520, 186, { color: k.C.red }); if (s.n && now === 1) k.text('Back at 1', 520, 226, { bold: true, color: k.C.green });
    },
    columns: [{ key: 'p', label: 'p', from: s => s.p }, { key: 'a', label: 'a', from: s => s.a }, { key: 'd', label: 'Steps until 1', read: s => s.n, tol: 0.1, when: s => (s.n > 0 && power(s.a, s.n, s.p) === 1) || 'Go on until you are back at 1.' }, { key: 'q', label: '(p − 1) ÷ steps', calc: q => (q.p - 1) / q.d, dp: 2 }],
    unique: true, rows: 6,
    results: [
      { ask: 'Remainder of 3⁶ on division by 7', from: rows => { const q = rows.find(v => v.p === 7 && v.a === 3); return q && Number.isInteger(6 / q.d) ? 1 : NaN; }, true: () => 1, tol: 0.001 },
      { ask: 'Remainder of 3¹⁰⁰ on division by 7', from: rows => { const q = rows.find(v => v.p === 7 && v.a === 3); return q ? power(3, 100 % q.d, 7) : NaN; }, true: () => 4, tol: 0.001 },
      { ask: '(p − 1) ÷ steps is always', pick: ['A whole number', 'A prime number', 'Equal to a'], answer: () => 'A whole number' },
    ],
    why: "The number of steps always divides p − 1. So after p − 1 steps you are back at 1 in every case: aᵖ⁻¹ leaves the remainder 1. This is Fermat's little theorem. For 3¹⁰⁰: 100 = 16 × 6 + 4, so only 3⁴ = 81 counts, and it leaves 4.",
    trials: [[7, 3], [7, 2], [5, 2], [11, 3], [11, 2], [13, 3], [13, 4]].map(([p, a]) => ({ set: { p, a }, do: Array(order(a, p)).fill('Multiply once') })),
    viva: [['What fails for a number like 9?', '2⁸ = 256 leaves 4 on division by 9, not 1. The theorem needs a prime.'], ['What is a primitive root?', 'A number a whose powers visit all p − 1 places, such as 3 for p = 7.'], ['Where is this used today?', 'In the RSA method that keeps messages secret.']],
    problems: [
      r => { const p = r([7, 11, 13, 17]), a = r(2, 6, 1), n = r(50, 300, 1), m = n % (p - 1); return { q: `Find the remainder of ${a}^${n} on division by ${p}.`, a: power(a, m, p), unit: '', how: `By Fermat, ${a}^${p - 1} leaves 1. ${n} = ${Math.floor(n / (p - 1))} × ${p - 1} + ${m}, so only ${a}^${m} counts. It leaves ${power(a, m, p)}.` }; },
      r => { const a = r([2, 3, 7, 8]), n = r(20, 200, 1), last = power(a, n, 10); return { q: `Find the last digit of ${a}^${n}.`, a: last, unit: '', how: `The last digits of the powers of ${a} repeat every 4 steps. ${n} leaves ${n % 4} on division by 4, so the last digit is ${last}.` }; },
    ],
  },
  {
    id: 'om-6',
    aim: 'Show that among six people there are always three friends or three strangers.',
    needs: ['Paper', 'Red and blue pencils'],
    idea: 'Draw a dot for each person and join every two dots: red if they are friends, blue if they are strangers. Three friends make a red triangle and three strangers make a blue one. Try to colour the lines so that no triangle has one colour.',
    steps: ['Choose the number of people.', 'Colour the lines by chance, or change single lines yourself.', 'Count the triangles of one colour. They are shaded.', 'For five people, try to reach zero triangles.', 'Try the same for six people. Take at least six patterns.'],
    care: ['Only the corners count, not the points where lines cross.', 'Many tries without success are not a proof. Read the reason below.'],
    setup: r => ({ n: 5, a: 1, b: 2, go: 1, red: new Set(pairs(6).filter(() => r(0, 1, 1))) }),
    controls: [{ key: 'n', label: 'People', min: 4, max: 6, step: 1 }, { label: 'Colour by chance', act: s => { s.red = new Set(pairs(6).filter(() => s.r(0, 1, 1))); s.go++; } }, { label: 'Neighbours red, others blue', act: s => { s.red = new Set(pairs(s.n).filter(q => [1, s.n - 1].includes(q[1] - q[0]))); s.go++; } }, { key: 'a', label: 'From person', min: 1, max: 6, step: 1 }, { key: 'b', label: 'To person', min: 1, max: 6, step: 1 }, { label: 'Change this line', act: s => { const q = [s.a - 1, s.b - 1].sort().join(''); s.red = new Set(s.red.has(q) ? [...s.red].filter(v => v !== q) : [...s.red, q]); s.go++; }, when: s => s.a !== s.b && Math.max(s.a, s.b) <= s.n }],
    change: (s, key) => { if (key === 'n') s.go++; },
    draw: (k, s) => {
      const P = i => [250 + 170 * sin((2 * PI * i) / s.n), 225 - 170 * cos((2 * PI * i) / s.n)], tri = oneColour(s); tri.forEach(t => k.poly(t.map(P), { close: true, fill: s.red.has(`${t[0]}${t[1]}`) ? k.C.red : k.C.blue, alpha: 0.12, color: null })); pairs(s.n).forEach(q => k.line(...P(+q[0]), ...P(+q[1]), { color: s.red.has(q) ? k.C.red : k.C.blue, w: 3 })); range(0, s.n - 1).forEach(i => { k.circle(...P(i), 18, { fill: k.C.white }); k.text(i + 1, ...P(i), { align: 'center', bold: true }); });
      k.text('Red: friends', 520, 40, { color: k.C.red }); k.text('Blue: strangers', 640, 40, { color: k.C.blue }); k.text('Shaded triangles have one colour:', 520, 80, { size: 16 }); tri.forEach((t, i) => k.text(t.map(v => v + 1).join(' '), 540 + Math.floor(i / 10) * 100, 112 + (i % 10) * 30, { color: s.red.has(`${t[0]}${t[1]}`) ? k.C.red : k.C.blue, bold: true })); if (!tri.length) k.text('None', 540, 112);
    },
    columns: [{ key: 'go', label: 'Pattern', from: s => s.go }, { key: 'n', label: 'People', from: s => s.n }, { key: 'l', label: 'Lines', calc: q => (q.n * (q.n - 1)) / 2, dp: 0 }, { key: 't', label: 'Triangles of one colour', read: s => oneColour(s).length, tol: 0.1 }],
    unique: true, rows: 6,
    results: [
      { ask: 'Smallest number of one-colour triangles you found for five people', from: rows => min(...rows.filter(q => q.n === 5).map(q => q.t)), true: () => 0, tol: 0.001 },
      { ask: 'The smallest group that always has three friends or three strangers has how many people?', pick: ['5', '6', '9'], answer: () => '6' },
    ],
    why: 'Take one of six people. Five lines leave this person, so at least three have the same colour, say red. If two of these three friends are joined in red, there is a red triangle. If not, the three make a blue triangle. Five people can avoid it: neighbours in a ring are friends, others strangers.',
    trials: [{ set: { n: 5 }, do: ['Neighbours red, others blue'] }, { set: { n: 5 }, do: ['Colour by chance'] }, ...Array.from({ length: 4 }, () => ({ set: { n: 6 }, do: ['Colour by chance'] })), { set: { n: 6 }, do: ['Neighbours red, others blue'] }],
    viva: [['What does R(3, 3) = 6 mean?', 'Six is the smallest group that always holds three friends or three strangers.'], ['How many one-colour triangles do six people have at least?', 'Two.'], ['What is R(4, 4)?', '18. R(5, 5) is still not known.']],
    problems: [
      r => { const n = r(5, 15, 1); return { q: `How many triangles have their corners among ${n} people, if every two are joined?`, a: (n * (n - 1) * (n - 2)) / 6, unit: '', how: `Choose 3 of ${n}: ${n} × ${n - 1} × ${n - 2}/6 = ${(n * (n - 1) * (n - 2)) / 6}.` }; },
      r => { const n = r(5, 20, 1); return { q: `At a meeting of ${n} people everyone shakes hands with everyone else once. How many handshakes are there?`, a: (n * (n - 1)) / 2, unit: '', how: `${n} × ${n - 1}/2 = ${(n * (n - 1)) / 2}.` }; },
    ],
  },
  {
    id: 'om-7',
    aim: 'Find the rectangle of greatest area and the box of greatest volume when the sum of the edges is fixed.',
    needs: ['Thread or wire of fixed length', 'Squared paper', 'Unit cubes'],
    idea: 'For positive numbers the arithmetic mean is never less than the geometric mean: (a + b)/2 ≥ √(ab) and (a + b + c)/3 ≥ ∛(abc). If the sum is fixed, this gives an upper limit for the product.',
    steps: ['Start with the rectangle: a + b = 12. Change a and count the squares.', 'Go on to the box: a + b + c = 12. Change a and b and find the number of cubes.', 'Take at least eight cases, four of each.', 'Find the greatest product in both cases.'],
    care: ['In the box c = 12 − a − b must be at least 1.', 'The limit is reached only if all edges are equal.'],
    setup: () => ({ kind: 'Rectangle', a: 4, b: 3 }), controls: [{ key: 'kind', label: 'Shape', options: ['Rectangle', 'Box'] }, { key: 'a', label: 'Edge a', min: 1, max: 10, step: 1, unit: 'cm' }, { key: 'b', label: 'Edge b (box only)', min: 1, max: 10, step: 1, unit: 'cm' }],
    draw: (k, s) => {
      const b = s.kind === 'Box' ? s.b : 12 - s.a, c = 12 - s.a - s.b; if (s.kind === 'Rectangle') { const u = 34; k.rect(60, 30, s.a * u, b * u, { fill: '#cfe0f7', w: 3 }); range(1, s.a - 1).forEach(i => k.line(60 + i * u, 30, 60 + i * u, 30 + b * u, { color: k.C.soft, w: 1 })); range(1, b - 1).forEach(i => k.line(60, 30 + i * u, 60 + s.a * u, 30 + i * u, { color: k.C.soft, w: 1 })); }
      else if (c >= 1) { const u = 25, P = k.space(110, 385, u, 25, 24), face = (o, i, j, L, M, fill) => { const at = (p, q) => { const v = [...o]; v[i] += p; v[j] += q; return P(v); }; k.poly([at(0, 0), at(L, 0), at(L, M), at(0, M)], { close: true, fill, w: 2.5 }); range(1, L - 1).forEach(p => k.line(...at(p, 0), ...at(p, M), { color: k.C.soft, w: 1 })); range(1, M - 1).forEach(q => k.line(...at(0, q), ...at(L, q), { color: k.C.soft, w: 1 })); }; const at = [2, 0, 0]; face([at[0], 0, c], 0, 1, s.a, b, '#f7dc8a'); face(at, 0, 2, s.a, c, '#cfe0f7'); face(at, 1, 2, b, c, '#cfe8d5'); }
      else k.text('a + b is too large. No edge is left for c.', 60, 200, { color: k.C.red });
      k.text(s.kind, 560, 80, { bold: true, size: 21 }); k.text(s.kind === 'Rectangle' ? 'a + b = 12 cm' : 'a + b + c = 12 cm', 560, 114); k.text(s.kind === 'Rectangle' ? 'Count the squares of 1 cm².' : 'Find the cubes of 1 cm³.', 560, 144, { size: 16 });
    },
    columns: [{ key: 'kind', label: 'Shape', from: s => s.kind }, { key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => (s.kind === 'Box' ? s.b : 12 - s.a) }, { key: 'c', label: 'c', unit: 'cm', from: s => (s.kind === 'Box' ? 12 - s.a - s.b : '–') }, { key: 'V', label: 'Squares or cubes', read: s => (s.kind === 'Box' ? s.a * s.b * (12 - s.a - s.b) : s.a * (12 - s.a)), tol: 0.5, when: s => s.kind === 'Rectangle' || s.a + s.b < 12 || 'a + b must be less than 12 for a box.' }],
    unique: true, rows: 8,
    results: [
      { ask: 'Greatest area of the rectangle', unit: 'cm²', from: rows => Math.max(...rows.filter(q => q.kind === 'Rectangle').map(q => q.V)), true: () => 36, tol: 0.001 },
      { ask: 'Greatest volume of the box', unit: 'cm³', from: rows => Math.max(...rows.filter(q => q.kind === 'Box').map(q => q.V)), true: () => 64, tol: 0.001 },
      { ask: 'Four positive numbers add up to 20. Their product is at most', pick: ['400', '625', '1024'], answer: () => '625' },
    ],
    why: 'For the rectangle ab ≤ (12/2)² = 36, and for the box abc ≤ (12/3)³ = 64. In both cases the equal edges reach the limit. The inequality covers all positive numbers and not only whole ones, so no other shape can do better.',
    trials: [[2, 3], [4, 3], [6, 3], [9, 3]].map(([a]) => ({ set: { kind: 'Rectangle', a } })).concat([[2, 3], [3, 4], [4, 4], [6, 2], [5, 4]].map(([a, b]) => ({ set: { kind: 'Box', a, b } }))),
    viva: [['When are the two means equal?', 'Only if all the numbers are equal.'], ['What is the smallest value of x + 1/x for positive x?', '2, at x = 1.'], ['State the Cauchy-Schwarz inequality for two pairs.', '(ax + by)² ≤ (a² + b²)(x² + y²).']],
    problems: [
      r => { const p = r(2, 12, 1); return { q: `Find the smallest value of x + ${p * p}/x for positive x.`, a: 2 * p, unit: '', how: `AM ≥ GM gives x + ${p * p}/x ≥ 2√${p * p} = ${2 * p}, reached at x = ${p}.` }; },
      r => { const m = r(1, 6, 1); return { q: `x and y are positive and 2x + 3y = ${12 * m}. Find the greatest value of xy.`, a: 6 * m * m, unit: '', how: `(2x)(3y) ≤ (${12 * m}/2)² = ${36 * m * m}, so xy ≤ ${36 * m * m}/6 = ${6 * m * m}.` }; },
    ],
  },
  {
    id: 'om-8',
    aim: 'Count the ways to cover a 2 × n board with dominoes and find the rule behind them.',
    needs: ['Dominoes or card pieces of 2 cm × 1 cm', 'Boards of 2 × n squares', 'Paper and pencil'],
    idea: 'Look at the right end of the board. Either one domino stands upright there, or two dominoes lie one above the other. In the first case a 2 × (n − 1) board is left, in the second case a 2 × (n − 2) board. So the count for n comes from the two counts before it.',
    steps: ['Choose n.', 'Draw the coverings one after the other until there are no more.', 'Count them.', 'Do this for n = 1 to 6.', 'Compare each count with the sum of the two counts before it.'],
    care: ['Two coverings that are mirror images of each other count as different.', 'Every square must be covered exactly once.'],
    setup: () => ({ n: 3, k: 0 }), controls: [{ key: 'n', label: 'Length n', min: 1, max: 7, step: 1 }, { label: 'Draw the next covering', act: s => { s.k++; }, when: s => s.k < covers(s.n).length }], change: s => { s.k = 0; },
    draw: (k, s) => {
      const list = covers(s.n), u = Math.min(24, 210 / s.n); list.slice(0, s.k).forEach((q, i) => { let x = 40 + (i % 3) * 250; const y = 66 + Math.floor(i / 3) * 52; for (const c of q) { if (c === 'I') { k.rect(x + 1, y, u - 2, 2 * 20, { fill: '#f7dc8a', r: 3, w: 1.5 }); x += u; } else { k.rect(x + 1, y, 2 * u - 2, 19, { fill: '#b9dcee', r: 3, w: 1.5 }); k.rect(x + 1, y + 21, 2 * u - 2, 19, { fill: '#b9dcee', r: 3, w: 1.5 }); x += 2 * u; } } });
      k.text(`Coverings of a 2 × ${s.n} board`, 40, 34, { bold: true }); if (!s.k) k.text('Draw the first covering.', 40, 84, { color: k.C.soft }); if (s.k === list.length) k.text('No more coverings', 560, 34, { color: k.C.green, bold: true });
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'N', label: 'Number of coverings', read: s => covers(s.n).length, tol: 0.1, when: s => s.k === covers(s.n).length || 'There are more coverings. Go on.' }],
    unique: true, rows: 6,
    results: [
      { ask: 'Number of coverings for n = 8', from: rows => { const f = n => rows.find(q => q.n === n)?.N, a = f(5) + f(6); return a + f(6); }, true: () => 34, tol: 0.001 },
      { ask: 'Which rule fits your table?', pick: ['f(n) = 2 f(n − 1)', 'f(n) = f(n − 1) + f(n − 2)', 'f(n) = n²'], answer: () => 'f(n) = f(n − 1) + f(n − 2)' },
    ],
    why: 'The counts are 1, 2, 3, 5, 8, 13, 21, …, the Fibonacci numbers. A rule that gets each value from earlier ones is called a recursion. Here f(7) = 13 + 8 = 21 and f(8) = 21 + 13 = 34.',
    trials: [1, 2, 3, 4, 5, 6].map(n => ({ set: { n }, do: Array(covers(n).length).fill('Draw the next covering') })),
    viva: [['Can a 3 × 3 board be covered with dominoes?', 'No. It has 9 squares, an odd number.'], ['Two opposite corners of a chessboard are cut off. Can dominoes cover the rest?', 'No. Both corners have the same colour, but every domino covers one black and one white square.'], ['To what does f(n + 1)/f(n) come close?', 'The golden ratio, about 1.618.']],
    problems: [
      r => { const n = r(7, 14, 1); return { q: `In how many ways can you climb ${n} steps if you take one or two steps at a time?`, a: covers(n).length, unit: '', how: `The last move is one step or two, so f(n) = f(n − 1) + f(n − 2) with f(1) = 1 and f(2) = 2. This gives f(${n}) = ${covers(n).length}.` }; },
      r => { const n = r(3, 10, 1); return { q: `The Tower of Hanoi has ${n} discs. How many moves does the shortest solution need?`, a: 2 ** n - 1, unit: '', how: `T(n) = 2T(n − 1) + 1 with T(1) = 1, so T(${n}) = 2^${n} − 1 = ${2 ** n - 1}.` }; },
    ],
  },
];
