import { skew, closest } from './m12b.js';

const { PI, abs, acos, cos, floor, hypot, log, max, min, round, sin, sqrt } = Math;
const deg = PI / 180, to = (v, step) => +(round(v / step) * step).toFixed(6);
const sum = list => list.reduce((t, v) => t + v, 0), mean = list => sum(list) / list.length;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const gcd = (a, b) => (b ? gcd(b, a % b) : abs(a)), choose = (n, r) => (r < 0 || r > n ? 0 : round(range(1, r).reduce((t, i) => (t * (n - r + i)) / i, 1)));
// Text for formulas: a real minus sign, a signed term, a coefficient without a needless 1, and powers.
const n = v => String(+(+v).toFixed(6)).replace('-', '−'), plus = v => `${v < 0 ? '−' : '+'} ${n(abs(v))}`, co = v => (v === 1 ? '' : v === -1 ? '−' : n(v));
const up = v => [...String(v)].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
const sub = v => [...String(v)].map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
// JEE answers here are exact, so the page accepts only the exact number.
const ask = (q, a, how, unit) => ({ q, a: +a.toFixed(6), how, unit, tol: 1e-6 });

// Squared paper with the same scale both ways, px to one unit. A number is written at every `every` units.
const paper = (k, x, y, px, [x0, x1], [y0, y1], every = 1) => {
  const X = q => x + (q - x0) * px, Y = q => y + (y1 - q) * px, w = (x1 - x0) * px, h = (y1 - y0) * px;
  k.rect(x, y, w, h, { fill: k.C.white, color: null });
  for (const i of range(x0, x1)) { k.line(X(i), y, X(i), y + h, { color: k.C.faint, w: 1 }); if (i % every === 0) k.text(n(i), X(i), y + h + 13, { size: 14, align: 'center' }); }
  for (const i of range(y0, y1)) { k.line(x, Y(i), x + w, Y(i), { color: k.C.faint, w: 1 }); if (i % every === 0) k.text(n(i), x - 7, Y(i), { size: 14, align: 'right' }); }
  k.line(X(0), y, X(0), y + h); k.line(x, Y(0), x + w, Y(0));
  const plot = (f, o = {}) => k.inside(x, y, w, h, () => k.poly(range(0, 360).map(i => { const q = x0 + ((x1 - x0) * i) / 360; return [X(q), Y(f(q))]; }), { color: k.C.ink, w: 3, ...o }));
  return { X, Y, plot };
};
// Magnifier over the end of a ruler, with its name above.
const eye = (k, x, y, r, value, title, o) => { k.eyepiece(x, y, r, value, o); k.text(title, x, y - r - 15, { align: 'center', size: 15 }); };

// jm-1
const shapes = { 'x²': x => x * x, '|x|': abs };
// jm-4: every shortest route as a string of E (across) and N (up)
const routes = (m, q) => (m + q === 0 ? [''] : [...(m ? routes(m - 1, q).map(p => `${p}E`) : []), ...(q ? routes(m, q - 1).map(p => `${p}N`) : [])]);
const stops = p => [...p].reduce((list, c) => { const [x, y] = list.at(-1); return [...list, c === 'E' ? [x + 1, y] : [x, y + 1]]; }, [[0, 0]]);
const through = (p, [a, b]) => stops(p).some(([x, y]) => x === a && y === b);
const openTo = (X, m, q) => routes(m, q).filter(p => !through(p, X)).length;
// jm-5: term i of (1 + x)ⁿ as a percentage of the whole sum
const share = (s, i) => (100 * choose(s.m, i - 1) * s.x ** (i - 1)) / (1 + s.x) ** s.m;
// jm-6: time in seconds of the top after bounce b, and the height in cm at time t
const fall = h => sqrt(h / 490), peakTime = (s, b) => (b ? fall(s.h) + 2 * sum(range(1, b - 1).map(i => fall(s.h * s.q ** i))) + fall(s.h * s.q ** b) : 0);
const height = s => t => { let b = 0; while (t > peakTime(s, b) + fall(s.h * s.q ** b) && b < 6) b++; return max(0, s.h * s.q ** b - 490 * (t - peakTime(s, b)) ** 2); };
// jm-7
const quad = s => x => s.a * x * x + s.b * x + s.c, cubic = (t, m) => x => x ** 3 - 3 * t * x * x + (3 * t * t - 3 * m * m) * x;

// jm-8: gap between the line y = mx and the curve y = mx²/6, which meet at x = 0 and x = 6. The area between them is 6m.
const strip = (s, x) => s.m * x - (s.m * x * x) / 6;
const simpson = rows => { const h = range(0, 6).map(x => rows.find(q => q.x === x)?.g ?? NaN); return (h[0] + 4 * (h[1] + h[3] + h[5]) + 2 * (h[2] + h[4]) + h[6]) / 3; };
// jm-9
const decay = (s, x) => s.y0 * Math.exp(-s.k * x);
// jm-10: half axis 4, focus (c, 0), directrix x = 16/c.
const spot = s => [4 * cos(s.t * deg), sqrt(16 - s.c * s.c) * sin(s.t * deg)], toF = s => 4 - s.c * cos(s.t * deg), toD = s => 16 / s.c - spot(s)[0];
// jm-14: solutions with 0 ≤ x < 2π
const solutions = s => (s.f === 'tan' || abs(s.c) < 1 ? 2 * s.m : abs(s.c) === 1 ? s.m : 0);

export default [
  {
    id: 'jm-1',
    aim: 'Slide and stretch a graph you know until you can write the equation of a hidden one.',
    needs: ['Squared paper', 'The hidden graph drawn in red', 'Your own graph drawn in blue'],
    idea: 'Start with y = f(x), where f(x) is x² or |x|. In y = A f(x − H) + K, the number H moves the graph sideways, K moves it up, and A stretches it or turns it over. The corner or lowest point at (0, 0), called the vertex, lands on (H, K).',
    steps: ['Set H, K and A for your blue graph.', 'Count the squares from your vertex to the red vertex: right and up are plus, left and down are minus.', 'From the red vertex go 1 square right, and count how far the red graph has gone up from the vertex. Write a drop as a minus number.', 'Repeat for at least four settings.', 'See from the graph which H makes the sideways gap zero. Then set the blue graph on the red one to check.'],
    care: ['Count from vertex to vertex, not from the axes.', 'x² and |x| both rise 1 in the first step, so look two steps from the vertex to tell them apart.'],
    setup: r => ({ shape: r(['x²', '|x|']), a: r([-2, -1.5, -0.5, 0.5, 1.5, 2]), h: r([-4, -3, -2, 2, 3, 4]), q: r([-3, -2, -1, 1, 2, 3]), f: 'x²', H: 0, K: 0, A: 1 }),
    controls: [
      { key: 'f', label: 'f(x)', options: ['x²', '|x|'] },
      { key: 'H', label: 'H', min: -6, max: 6, step: 1 },
      { key: 'K', label: 'K', min: -5, max: 5, step: 1 },
      { key: 'A', label: 'A', min: -2, max: 2, step: 0.5 },
    ],
    draw: (k, s) => {
      const g = paper(k, 44, 30, 30, [-9, 9], [-6, 6]);
      g.plot(x => s.a * shapes[s.shape](x - s.h) + s.q, { color: k.C.red, w: 5 }); g.plot(x => s.A * shapes[s.f](x - s.H) + s.K, { w: 2.5 });
      k.circle(g.X(s.h), g.Y(s.q), 7, { fill: k.C.red }); k.circle(g.X(s.H), g.Y(s.K), 5, { fill: k.C.ink });
      k.line(610, 60, 645, 60, { color: k.C.red, w: 5 }); k.text('Hidden graph', 655, 60);
      k.line(610, 95, 645, 95, { color: k.C.ink, w: 2.5 }); k.text('Your graph', 655, 95);
      k.text('Your graph is', 610, 150); k.text(`y = A f(x − H) + K`, 610, 176, { bold: true }); k.text(`with f(x) = ${s.f}`, 610, 202);
      k.text('A dot marks', 610, 256, { color: k.C.soft }); k.text('each vertex.', 610, 280, { color: k.C.soft });
    },
    columns: [
      { key: 'H', label: 'Your H', from: s => s.H },
      { key: 'K', label: 'Your K', from: s => s.K },
      { key: 'dx', label: 'Red vertex is right of yours by', unit: 'squares', read: s => s.h - s.H, tol: 0.1 },
      { key: 'dy', label: 'Red vertex is above yours by', unit: 'squares', read: s => s.q - s.K, tol: 0.1 },
      { key: 'rise', label: 'Rise of red graph 1 square right of its vertex', unit: 'squares', read: s => s.a, tol: 0.2 },
    ],
    rows: 4,
    graph: { x: 'H', y: 'dx', fit: 'line' },
    results: [
      { ask: 'H of the hidden graph', from: (rows, line) => to(-line.c / line.m, 0.01), true: s => s.h },
      { ask: 'K of the hidden graph', from: rows => mean(rows.map(q => q.K + q.dy)), true: s => s.q },
      { ask: 'A of the hidden graph', from: rows => mean(rows.map(q => q.rise)), true: s => s.a },
      { ask: 'Which f(x) is the hidden graph made from?', pick: ['x²', '|x|'], answer: s => s.shape },
    ],
    why: 'Raising H by 1 closes the sideways gap by 1, so x − H moves a graph to the right, not to the left. The vertex always sits at (H, K), and one step to its side the graph has changed by exactly A.',
    trials: [[-4, -2], [-2, 1], [0, 0], [2, 3], [4, -1]].map(([H, K]) => ({ set: { H, K } })),
    viva: [
      ['Why does f(x − 3) move the graph right and not left?', 'To get the same height as before, x must now be 3 larger. So every point moves 3 to the right.'],
      ['What does a negative A do?', 'It turns the graph upside down, because every height above the vertex becomes a depth below it.'],
      ['Is y = x² a one-one function on all real numbers?', 'No. 2 and −2 give the same value. It becomes one-one if we keep only x ≥ 0.'],
    ],
    problems: [
      r => {
        const N = r(200, 500, 50), [a, b, c] = r([[2, 3, 5], [3, 5, 7], [2, 5, 3], [3, 4, 5], [2, 7, 3]]), f = q => floor(N / q), U = f(a) + f(b) - f(a * b), V = f(a * c) + f(b * c) - f(a * b * c);
        return ask(`How many whole numbers from 1 to ${N} are multiples of ${a} or of ${b}, but not of ${c}?`, U - V, `Multiples of ${a}: ${f(a)}. Of ${b}: ${f(b)}. Of both, so of ${a * b}: ${f(a * b)}. So "${a} or ${b}" has ${f(a)} + ${f(b)} − ${f(a * b)} = ${U}. Now count those that are also multiples of ${c}: ${f(a * c)} + ${f(b * c)} − ${f(a * b * c)} = ${V}. Take them away: ${U} − ${V} = ${U - V}.`);
      },
      r => {
        const m = r(3, 5, 1), T = (m * (m - 1)) / 2, a = 2 ** (T + m) - 2 ** T;
        return ask(`A set has ${m} elements. How many relations on it are symmetric but not reflexive?`, a, `For a symmetric relation we decide on each of the ${m} pairs (x, x) and on each of the ${T} pairs of different elements, because (x, y) and (y, x) go together. That is 2${up(T + m)} = ${2 ** (T + m)} symmetric relations. If the relation is also reflexive, all ${m} pairs (x, x) are in, which leaves 2${up(T)} = ${2 ** T}. So the answer is ${2 ** (T + m)} − ${2 ** T} = ${a}.`);
      },
      r => {
        const m = r(4, 6, 1), q = r(3, 4, 1), parts = range(0, q).map(i => (-1) ** i * choose(q, i) * (q - i) ** m).slice(0, q), a = sum(parts);
        return ask(`Set A has ${m} elements and set B has ${q}. How many functions from A to B are onto?`, a, `There are ${q}${up(m)} = ${q ** m} functions in all. Take away those that miss a chosen element of B, add back those that miss two, and so on: ${parts.map((v, i) => (i ? plus(v) : v)).join(' ')} = ${a}. Here each number is C(${q}, i) × (${q} − i)${up(m)}.`);
      },
      r => {
        const [p, q, c] = r([[2, 1, 3], [2, 1, 6], [3, 1, 4], [3, 1, 8], [3, 2, 5], [4, 2, 3], [4, 2, 6]]), a = (-p * q * c * c) / ((p - q) ** 2 * (p + q)), x = (-q * c) / (p - q);
        return ask(`JEE Advanced level. A function satisfies ${co(p)}f(x) + ${co(q)}f(${c} − x) = x² for every real x. Find the least value of f(x).`, a, `Write ${c} − x in place of x: ${co(p)}f(${c} − x) + ${co(q)}f(x) = (${c} − x)². Multiply the first equation by ${p}, the second by ${q}, and subtract: ${p * p - q * q} f(x) = ${p}x² − ${co(q)}(${c} − x)² = ${co(p - q)}x² + ${2 * q * c}x − ${q * c * c}. This is a parabola that opens upwards, so it is least at x = −${2 * q * c}/(2 × ${p - q}) = ${n(x)}. There the right side is ${n((p - q) * x * x + 2 * q * c * x - q * c * c)}, so f = ${n((p - q) * x * x + 2 * q * c * x - q * c * c)} ÷ ${p * p - q * q} = ${n(a)}.`);
      },
    ],
  },
  {
    id: 'jm-2',
    aim: 'Multiply different complex numbers by the same hidden number w, and find what the multiplication does to them.',
    needs: ['Argand plane with a protractor ring', 'Ruler with a magnifier', 'Two arrows: z and zw'],
    idea: 'A complex number z is an arrow from the origin. Its length is |z| and its angle from the positive real axis is arg z. If z = r(cos α + i sin α) and w = s(cos β + i sin β), the addition formulas give zw = rs(cos(α + β) + i sin(α + β)).',
    steps: ['Set the length and the angle of z. The red arrow shows z multiplied by the hidden number w.', 'Read the angle of zw on the ring, going anticlockwise from 0. The lower magnifier helps.', 'Read the length of zw with the ruler magnifier.', 'Repeat for at least five different z.', 'The slope of the graph is |w|. The angle that zw gains over z is arg w.'],
    care: ['Read angles anticlockwise from the positive real axis.', 'Angles here run from 0° to 360°. The principal argument in JEE runs from −180° to 180°, so 300° there is −60°.'],
    setup: r => ({ w: r([0.6, 0.7, 0.8, 1.2, 1.4, 1.6, 1.8, 2]), turn: r(25, 160, 1), R: 2, arg: 30 }),
    controls: [{ key: 'R', label: '|z|', min: 1, max: 4, step: 0.5 }, { key: 'arg', label: 'arg z', min: 0, max: 350, step: 10, unit: '°' }],
    draw: (k, s) => {
      const o = [240, 224], px = 21, a = s.arg, b = a + s.turn, L = s.R * s.w, P = (d, q) => [o[0] + d * cos(q * deg), o[1] - d * sin(q * deg)];
      const ring = fine => {
        k.circle(...o, 186, { color: k.C.lead, w: fine ? 0.5 : 1.5 });
        for (let i = 0; i < 360; i++) k.poly([P(186, i), P(186 - (i % 10 ? (i % 5 ? 6 : 9) : 14), i)], { w: fine ? 0.4 : 1 });
        for (let i = 0; i < 360; i += fine ? 10 : 30) k.text(i, ...P(fine ? 168 : 203, i), { size: fine ? 5 : 14, align: 'center' });
        k.poly([o, P(192, b)], { color: k.C.red, w: fine ? 0.5 : 1, dash: fine ? [] : [5, 5] });
      };
      for (let i = 1; i <= 8; i++) k.circle(...o, i * px, { color: k.C.faint, w: 1 });
      k.line(54, o[1], 426, o[1], { w: 1 }); k.line(o[0], 38, o[0], 410, { w: 1 }); ring(false);
      k.arrow(...o, ...P(s.R * px, a), { w: 4 }); k.arrow(...o, ...P(L * px, b), { w: 4, color: k.C.red });
      k.text('z', ...P(s.R * px + 15, a), { bold: true, align: 'center', color: k.C.ink }); k.text('zw', ...P(L * px + 6, b + 700 / (L * px + 20)), { bold: true, align: 'center', color: k.C.red });
      eye(k, 610, 118, 78, L, 'Ruler laid along zw, at its tip'); k.zoom(610, 330, 88, 3.4, ...P(176, b), () => ring(true)); k.text('Ring where zw points', 610, 432, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'R', label: '|z|', from: s => s.R },
      { key: 'a', label: 'arg z', unit: '°', from: s => s.arg },
      { key: 'L', label: '|zw|', read: s => to(s.R * s.w, 0.05), tol: 0.05 },
      { key: 'b', label: 'arg zw', unit: '°', read: s => (s.arg + s.turn) % 360, tol: 1 },
      { key: 'gain', label: 'Angle gained', unit: '°', calc: q => (q.b - q.a + 360) % 360, dp: 0 },
    ],
    rows: 5,
    graph: { x: 'R', y: 'L', fit: 'origin' },
    results: [
      { ask: '|w|', from: (rows, line) => line.m, true: s => s.w, tol: 0.03 },
      { ask: 'arg w', unit: '°', from: rows => mean(rows.map(q => q.gain)), true: s => s.turn, tol: 0.03 },
      { ask: 'What does multiplying by w do to every z?', pick: ['Adds the same arrow to it', 'Turns it by arg w and makes it |w| times as long', 'Turns it by arg z and adds |w| to its length', 'Reflects it in the real axis'], answer: () => 'Turns it by arg w and makes it |w| times as long' },
    ],
    why: 'Lengths multiply and angles add. That is why i, which has length 1 and angle 90°, turns every number by a right angle, and why i² = −1 is a half turn.',
    trials: [[1, 0], [1.5, 60], [2, 140], [3, 250], [4, 310], [2.5, 20]].map(([R, arg]) => ({ set: { R, arg } })),
    viva: [
      ['What happens when you multiply by i?', 'The number turns through 90° anticlockwise and its length stays the same.'],
      ['How would you undo multiplication by w?', 'Divide by w: turn back through arg w and divide the length by |w|.'],
      ['Why does z times its conjugate give a real number?', 'The two angles are equal and opposite, so they add to zero. The product is |z|².'],
    ],
    problems: [
      r => {
        const [a, b] = r([[1, 2], [1, 3], [3, 4], [2, 4], [2, 6]]), [c, d] = r([[1, 2], [2, 1], [2, -1]]), m = r(2, 3, 1), N = a * a + b * b, a2 = N ** m / 5;
        return ask(`z = (${a} + ${b}i)${up(m)} ÷ (${c} ${d < 0 ? '−' : '+'} ${co(abs(d))}i). Find |z|².`, a2, `Lengths multiply and divide, so there is no need to expand. |${a} + ${b}i|² = ${N} and |${c} ${d < 0 ? '−' : '+'} ${co(abs(d))}i|² = 5. So |z|² = ${N}${up(m)} ÷ 5 = ${a2}.`);
      },
      r => {
        const p = r(3, 8, 1), q = r(2, 9, 1), a = p ** 3 - 3 * p * q;
        return ask(`α and β are the roots of x² − ${p}x + ${q} = 0. Find α³ + β³.`, a, `α + β = ${p} and αβ = ${q}. Cube the sum: α³ + β³ + 3αβ(α + β) = ${p ** 3}. So α³ + β³ = ${p ** 3} − 3 × ${q} × ${p} = ${n(a)}. This holds even when the roots are complex.`);
      },
      r => {
        const [x, y, D] = r([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]]), a = r(-4, 4, 1), b = r(-4, -1, 1), R = r(2, 4, 1), v = D * D - R * R;
        return ask(`z moves so that |z − (${n(a + x)} ${plus(b + y)}i)| = ${R}. Find the greatest value of |z − (${n(a)} ${plus(b)}i)| multiplied by its least value.`, v, `z runs round a circle of radius ${R}. The other point is √(${x}² + ${y}²) = ${D} from its centre, so it lies outside. On the line through the centre the distance is greatest, ${D} + ${R} = ${D + R}, and least, ${D} − ${R} = ${D - R}. Their product is ${v}.`);
      },
      r => {
        const m = r(4, 8, 1), R = r(2, 3, 1), a = m * R ** (m - 1);
        return ask(`JEE Advanced level. A₁, A₂, …, A${sub(m)} are the corners of a regular polygon with ${m} sides in a circle of radius ${R}. Find the product A₁A₂ × A₁A₃ × … × A₁A${sub(m)}.`, a, `Put the centre at 0 and A₁ at the real number ${R}. The corners are then the ${m} roots of z${up(m)} = ${R}${up(m)}. Factorise: z${up(m)} − ${R}${up(m)} = (z − ${R})(z${up(m - 1)} + ${R}z${up(m - 2)} + … + ${R}${up(m - 1)}). The second bracket is also the product of (z − root) over the other ${m - 1} corners. Put z = ${R}: the product of the distances is a sum of ${m} equal terms, ${m} × ${R}${up(m - 1)} = ${a}.`);
      },
    ],
  },
  {
    id: 'jm-3',
    aim: 'Find when two straight lines meet at one point, when they never meet and when they are the same line, and connect this to the determinant.',
    needs: ['Squared paper', 'Line 1, whose equation is smudged', 'Line 2, whose numbers you choose'],
    idea: 'The equations mx + y = c and λx + y = μ are two lines. Line 2 is above line 1 by (μ − c) + (m − λ)x, so the gap changes by m − λ at each step to the right. This number is the determinant D of the coefficients. If D is not zero the gap must become zero somewhere, and the lines meet once.',
    steps: ['Set λ and μ for line 2.', 'Count the gap on the y-axis from line 1 up to line 2. It is minus if line 2 is below.', 'Count the gap again at x = 2 in the same way.', 'Say what the two lines do. Follow them beyond the paper in your mind if you need to.', 'Repeat for at least six settings. The graph shows the λ for which D = 0. Set that λ and try different μ.'],
    care: ['Always count from line 1 to line 2, with up as plus.', 'Two lines that look almost parallel still meet. Parallel lines have the same gap everywhere.'],
    setup: r => ({ m: r([-2, -1, 1, 2]), c: r([-3, -2, -1, 1, 2, 3]), lam: 0, mu: 2 }),
    controls: [{ key: 'lam', label: 'λ', min: -3, max: 3, step: 1 }, { key: 'mu', label: 'μ', min: -4, max: 4, step: 1 }],
    draw: (k, s) => {
      const g = paper(k, 40, 30, 19, [-13, 13], [-10, 10], 5), one = x => s.c - s.m * x, two = x => s.mu - s.lam * x;
      g.plot(one, { color: k.C.red, w: 6 }); g.plot(two, { w: 2.5 });
      for (const [x, color] of [[0, k.C.green], [2, k.C.violet]]) k.arrow(g.X(x), g.Y(one(x)), g.X(x), g.Y(two(x)), { color, w: 3 });
      k.line(565, 50, 600, 50, { color: k.C.red, w: 6 }); k.text('Line 1:  ?x + y = ?', 610, 50);
      k.line(565, 85, 600, 85, { color: k.C.ink, w: 2.5 }); k.text(`Line 2:  ${s.lam === 0 ? '0' : co(s.lam)}x + y = ${n(s.mu)}`, 610, 85);
      k.arrow(580, 150, 580, 125, { color: k.C.green, w: 3 }); k.text('Gap on the y-axis', 610, 138); k.arrow(580, 190, 580, 165, { color: k.C.violet, w: 3 }); k.text('Gap at x = 2', 610, 178);
      k.text('1 square = 1 unit', 565, 230, { color: k.C.soft }); k.text('No arrow means no gap.', 565, 256, { color: k.C.soft });
    },
    columns: [
      { key: 'lam', label: 'λ', from: s => s.lam },
      { key: 'mu', label: 'μ', from: s => s.mu },
      { key: 'g0', label: 'Gap at x = 0', read: s => s.mu - s.c, tol: 0.1 },
      { key: 'g2', label: 'Gap at x = 2', read: s => s.mu - s.c + 2 * (s.m - s.lam), tol: 0.1 },
      { key: 'D', label: 'D, change in gap per step', calc: q => (q.g2 - q.g0) / 2, dp: 1 },
      { key: 'see', label: 'The lines', pick: ['Meet at one point', 'Are parallel', 'Are the same line'], read: s => (s.lam !== s.m ? 'Meet at one point' : s.mu === s.c ? 'Are the same line' : 'Are parallel') },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'lam', y: 'D', fit: 'line' },
    results: [
      { ask: 'Value of λ for which D = 0', from: (rows, line) => to(-line.c / line.m, 0.01), true: s => s.m },
      { ask: 'With that λ, the value of μ that makes both lines the same', from: rows => mean(rows.map(q => q.mu - q.g0)), true: s => s.c },
      { ask: 'With that λ and any other μ, how many answers does the pair of equations have?', pick: ['None', 'Exactly one', 'Endless'], answer: () => 'None' },
    ],
    why: 'When D is not zero there is exactly one answer, and Cramer\'s rule gives x = (c − μ)/D: walk right until the starting gap is used up. When D = 0 the gap never changes. Then there is no answer if the gap is not zero, and there are endless answers if it is.',
    trials: [[-2, 2], [-1, 0], [0, -3], [1, 2], [2, 4], [2, -1], [3, 1]].map(([lam, mu]) => ({ set: { lam, mu } })),
    viva: [
      ['Can a pair of straight lines meet at exactly two points?', 'No. If they share two points they are the same line and share all points.'],
      ['Three planes have D = 0. Do they always have no common point?', 'No. They may share a whole line, like the pages of an open book, or be the same plane. Then there are endless answers.'],
      ['When does a matrix have no inverse?', 'When its determinant is zero. The inverse needs division by the determinant.'],
    ],
    problems: [
      r => {
        const d = r(2, 5, 1), q = r(2, 3, 1), a = q ** 3 * d * d;
        return ask(`A is a 3 × 3 matrix with |A| = ${d}. Find the determinant of ${q} adj A.`, a, `From A(adj A) = |A| I we get |A| × |adj A| = |A|³, so |adj A| = ${d}² = ${d * d}. Multiplying a 3 × 3 matrix by ${q} multiplies each of its 3 rows by ${q}, so the determinant grows ${q}³ = ${q ** 3} times. The answer is ${q ** 3} × ${d * d} = ${a}.`);
      },
      r => {
        const t = r(2, 5, 1), a = r(3, 9, 1), b = r(10, 18, 1), L = 1 + 2 * t, M = a + t * (b - a);
        return ask(`The equations x + y + z = ${a}, x + 2y + 3z = ${b} and x + ${1 + t}y + λz = μ have endless answers. Find λ + μ.`, L + M, `Endless answers need the third plane to pass through the line where the first two meet, so it must be a mix of them. Call the first equation E and the second F. F − E is y + 2z = ${b - a}. The third has ${1 + t}y, so it is E + ${t}(F − E): x + ${1 + t}y + ${L}z = ${a} + ${t} × ${b - a}. So λ = ${L}, μ = ${M} and λ + μ = ${L + M}.`);
      },
      r => {
        const a = r(1, 4, 1), d = r(1, 4, 1), b = r(1, 3, 1), c = r(1, 3, 1), T = a + d, D = a * d - b * c, s2 = T * T - 2 * D, v = s2 * s2 - 2 * D * D;
        return ask(`JEE Advanced level. The equations ${co(a)}x + ${co(b)}y = kx and ${co(c)}x + ${co(d)}y = ky have an answer other than x = y = 0 for exactly two values of k. Find the sum of the fourth powers of these two values.`, v, `Write them as (${a} − k)x + ${co(b)}y = 0 and ${co(c)}x + (${d} − k)y = 0. An answer other than zero needs D = 0: (${a} − k)(${d} − k) − ${b * c} = 0, or k² − ${T}k ${plus(D)} = 0. The two roots add to ${T} and multiply to ${n(D)}. Their squares add to ${T}² − 2 × (${n(D)}) = ${s2}. Their fourth powers add to ${s2}² − 2 × (${n(D)})² = ${v}.`);
      },
    ],
  },
  {
    id: 'jm-4',
    aim: 'Count the shortest paths through a grid of streets with one closed corner, and find a rule that saves you from drawing them.',
    needs: ['Street map 5 blocks across and 3 blocks up', 'A closed corner', 'Small copies of the map, one for each path'],
    idea: 'A shortest path from A to B only goes right and up. With m blocks across and n blocks up it has m + n steps, and it is fixed once you choose which m of them go across. The last step into B comes either from the corner on its left or from the corner below it.',
    steps: ['Choose where B is, then draw every path.', 'Count all the small maps. Each one shows a different path.', 'Count the red ones. They pass through the closed corner, so they are not allowed.', 'Repeat for at least five places for B, including 4 across and 3 up, and 5 across and 2 up.', 'Look for a rule in the table, then predict the paths for 5 across and 3 up. There are too many of these to draw.'],
    care: ['Count row by row. Each full row has 7 small maps.', 'If B itself is the closed corner, every path is red.'],
    setup: r => ({ X: r([[1, 1], [2, 1], [1, 2], [2, 2], [3, 1]]), m: 2, q: 1, shown: false }),
    controls: [
      { key: 'm', label: 'Blocks across', min: 1, max: 5, step: 1 },
      { key: 'q', label: 'Blocks up', min: 1, max: 3, step: 1 },
      { label: 'Draw every path', act: s => { s.shown = true; }, when: s => !s.shown },
    ],
    change: s => { s.shown = false; },
    draw: (k, s) => {
      const map = (x, y, px, m, q, w) => { for (let i = 0; i <= m; i++) k.line(x + i * px, y, x + i * px, y - q * px, { color: k.C.faint, w }); for (let i = 0; i <= q; i++) k.line(x, y - i * px, x + m * px, y - i * px, { color: k.C.faint, w }); };
      map(36, 250, 42, 5, 3, 6); k.circle(36, 250, 7, { fill: k.C.ink }); k.text('A', 20, 268, { bold: true });
      const bx = 36 + 42 * s.m, by = 250 - 42 * s.q, cx = 36 + 42 * s.X[0], cy = 250 - 42 * s.X[1];
      k.circle(bx, by, 7, { fill: k.C.green }); k.text('B', bx + 14, by - 15, { bold: true });
      for (const i of [1, -1]) k.line(cx - 9, cy - 9 * i, cx + 9, cy + 9 * i, { color: k.C.red, w: 5 });
      k.text('Red cross: closed corner', 30, 300, { size: 15 }); k.text('Go only right or up.', 30, 324, { size: 15 });
      if (!s.shown) return;
      if (s.m + s.q === 8) { k.text('There are too many paths to draw here.', 530, 200, { align: 'center' }); k.text('Predict the number from your table.', 530, 228, { align: 'center' }); return; }
      routes(s.m, s.q).forEach((p, i) => {
        const x = 292 + (i % 7) * 72, y = 78 + floor(i / 7) * 84, px = 11, bad = through(p, s.X);
        map(x, y, px, s.m, s.q, 1); k.poly(stops(p).map(([a, b]) => [x + a * px, y - b * px]), { color: bad ? k.C.red : k.C.ink, w: 3, dash: bad ? [4, 5] : [] });
      });
      k.text('Red and dotted: through the closed corner', 530, 20, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'm', label: 'Blocks across, m', from: s => s.m },
      { key: 'q', label: 'Blocks up, n', from: s => s.q },
      { key: 'all', label: 'All paths', read: s => choose(s.m + s.q, s.m), tol: 0.1, when: s => (s.m + s.q === 8 ? 'There are too many paths to draw. Predict this one at the end.' : s.shown || 'Draw every path first.') },
      { key: 'bad', label: 'Red paths', read: s => routes(s.m, s.q).filter(p => through(p, s.X)).length, tol: 0.1 },
      { key: 'open', label: 'Allowed paths', calc: q => q.all - q.bad, dp: 0 },
    ],
    rows: 5,
    unique: true,
    results: [
      { ask: 'Number of paths when no corner is closed', pick: ['m × n', '2^(m + n)', 'C(m + n, m)', '(m + n)²'], answer: () => 'C(m + n, m)' },
      { ask: 'Allowed paths for 5 across and 3 up, with your closed corner', from: (rows, _, s) => sum([[4, 3], [5, 2]].map(([m, q]) => rows.find(x => x.m === m && x.q === q)?.open ?? openTo(s.X, m, q))), true: s => openTo(s.X, 5, 3), tol: 0.001 },
    ],
    why: 'Every path into B comes from the left or from below, so the count at B is the sum of the counts at those two corners. This is Pascal\'s triangle drawn on a street map. The red count is a product: paths from A to the closed corner, times paths from there to B.',
    trials: [[1, 1], [2, 1], [2, 2], [3, 2], [4, 3], [5, 2]].map(([m, q]) => ({ set: { m, q }, do: ['Draw every path'] })),
    viva: [
      ['Why is the number of paths C(m + n, m)?', 'A path is a row of m + n steps. Choosing which m of them go across fixes the whole path.'],
      ['Why do we multiply to count the red paths?', 'Each way of reaching the closed corner can be followed by each way of leaving it.'],
      ['Is C(7, 3) the same as C(7, 4)?', 'Yes. Choosing the 3 steps that go up is the same as choosing the 4 that go across.'],
    ],
    problems: [
      r => {
        const m = r(3, 4, 1), d = r(5, 8, 1), P = (a, b) => range(a - b + 1, a).reduce((t, v) => t * v, 1), E = floor(d / 2), last0 = P(d, m - 1), rest = E * (d - 1) * P(d - 1, m - 2);
        return ask(`How many ${m}-digit even numbers with no repeated digit can be made from the digits 0, 1, …, ${d}?`, last0 + rest, `Split by the last digit. If it is 0, the other ${m - 1} places can be filled in ${last0} ways from ${d} digits. If it is one of the ${E} other even digits, the first place can't be 0 or that digit, so it has ${d - 1} choices, and the ${m === 3 ? 'middle place has' : 'two middle places have'} ${P(d - 1, m - 2)}. That gives ${E} × ${d - 1} × ${P(d - 1, m - 2)} = ${rest}. The total is ${last0} + ${rest} = ${last0 + rest}.`);
      },
      r => {
        const q = r(3, 5, 1), each = r(1, 2, 1), m = q * each + r(4, 8, 1), left = m - q * each, a = choose(left + q - 1, q - 1);
        return ask(`In how many ways can ${m} identical pens be shared among ${q} students so that each gets at least ${each}?`, a, `Give each student ${each} first. ${left} pens are left to share freely. Put them in a row with ${q - 1} dividers between students: that is ${left + q - 1} places, and we choose ${q - 1} of them for the dividers. C(${left + q - 1}, ${q - 1}) = ${a}.`);
      },
      r => {
        const m = r(7, 15, 1), a = (m * (m - 4) * (m - 5)) / 6;
        return ask(`Triangles are made by joining corners of a polygon with ${m} sides. How many of them share no side with the polygon?`, a, `There are C(${m}, 3) = ${choose(m, 3)} triangles. Exactly one shared side: choose the side in ${m} ways and the third corner away from it in ${m - 4} ways, so ${m * (m - 4)}. Two shared sides: three corners in a row, ${m} ways. So ${choose(m, 3)} − ${m * (m - 4)} − ${m} = ${a}.`);
      },
      r => {
        const m = r(4, 8, 1), a = choose(2 * m, m) - choose(2 * m, m - 1);
        return ask(`JEE Advanced level. A point goes from (0, 0) to (${m}, ${m}) in steps of 1 unit to the right or up. In how many ways can it do this without ever going above the line y = x?`, a, `There are C(${2 * m}, ${m}) = ${choose(2 * m, m)} paths in all. A bad path touches the line y = x + 1. Take its part up to the first touch and reflect it in that line. The start (0, 0) moves to (−1, 1), and this pairs the bad paths with all paths from (−1, 1) to (${m}, ${m}). Those have ${m + 1} steps right and ${m - 1} up, so there are C(${2 * m}, ${m - 1}) = ${choose(2 * m, m - 1)}. The answer is ${choose(2 * m, m)} − ${choose(2 * m, m - 1)} = ${a}.`);
      },
    ],
  },
  {
    id: 'jm-5',
    aim: 'Compare neighbouring terms of (1 + x)ⁿ, find the hidden x and decide which term is the greatest.',
    needs: ['Bar chart of the terms of (1 + x)ⁿ', 'Scale in percent', 'Two magnifiers'],
    idea: 'The terms are T₁ = 1, T₂ = C(n, 1)x, T₃ = C(n, 2)x² and so on. Dividing neighbours gives Tᵣ₊₁ / Tᵣ = x(n − r + 1)/r. The terms grow while this ratio is more than 1 and shrink once it is less than 1.',
    steps: ['Choose n and the number r of a term.', 'Two bars are coloured: term r and the next one. Read their heights with the magnifiers.', 'The table works out their ratio and (n − r + 1)/r.', 'Repeat for at least five pairs of tall bars.', 'The slope of the graph is x. Use it to find the greatest term for a larger n.'],
    care: ['Each bar shows its share of the whole sum, in percent. This changes all the terms by the same factor, so ratios stay true.', 'Bars shorter than 1% give a poor ratio, so the page does not accept them.'],
    setup: r => ({ x: r([0.7, 0.8, 1.2, 1.4, 1.5]), m: 10, no: 4 }),
    controls: [{ key: 'm', label: 'n', min: 8, max: 12, step: 1 }, { key: 'no', label: 'Term number r', min: 1, max: 8, step: 1 }],
    draw: (k, s) => {
      const y = k.scale(64, 34, 360, 0, 40, { vertical: true, side: -1, step: 1, big: 5 }), w = 470 / (s.m + 1);
      for (let i = 5; i <= 40; i += 5) k.line(64, y(i), 548, y(i), { color: k.C.faint, w: 1 });
      for (const i of range(1, s.m + 1)) {
        const top = y(share(s, i)), x = 72 + (i - 1) * w, on = i === s.no || i === s.no + 1;
        k.rect(x + 3, top, w - 6, 394 - top, { fill: on ? (i === s.no ? k.C.blue : k.C.orange) : k.C.faint, w: 1 }); k.text(i, x + w / 2, 409, { size: 14, align: 'center', bold: on });
      }
      k.line(64, 394, 548, 394); k.text('Term number', 310, 432, { align: 'center' }); k.text('Share of the sum (%)', 72, 18, { size: 15 });
      eye(k, 670, 130, 82, share(s, s.no), `Top of term ${s.no} (blue)`); eye(k, 670, 340, 82, share(s, s.no + 1), `Top of term ${s.no + 1} (orange)`);
    },
    columns: [
      { key: 'm', label: 'n', from: s => s.m },
      { key: 'r', label: 'r', from: s => s.no },
      { key: 'a', label: 'Height of term r', unit: '%', read: s => to(share(s, s.no), 0.05), tol: 0.1, when: s => min(share(s, s.no), share(s, s.no + 1)) >= 1 || 'One of these bars is too short to read well. Choose taller bars.' },
      { key: 'b', label: 'Height of the next term', unit: '%', read: s => to(share(s, s.no + 1), 0.05), tol: 0.1 },
      { key: 'f', label: '(n − r + 1)/r', calc: q => (q.m - q.r + 1) / q.r, dp: 3 },
      { key: 'q', label: 'Ratio, next ÷ term r', calc: q => q.b / q.a, dp: 3 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'f', y: 'q', fit: 'origin' },
    results: [
      { ask: 'The hidden x', from: (rows, line) => line.m, true: s => s.x, tol: 0.03 },
      { ask: 'Number of the greatest term of (1 + x)²⁰ for this x', from: (rows, line) => floor((21 * line.m) / (1 + line.m)) + 1, true: s => floor((21 * s.x) / (1 + s.x)) + 1 },
    ],
    why: 'Term r + 1 is greater than term r as long as r is less than (n + 1)x/(1 + x). So the greatest term is the one after the whole number part of (n + 1)x/(1 + x). If that value is itself a whole number, two neighbouring terms are equal and both are the greatest.',
    trials: [[10, 4], [10, 5], [10, 6], [10, 7], [9, 5], [11, 6]].map(([m, r]) => ({ set: { m, no: r } })),
    viva: [
      ['How many terms does (1 + x)ⁿ have?', 'n + 1 terms, because r runs from 0 to n in C(n, r)xʳ.'],
      ['Which coefficient is the greatest in (1 + x)¹⁰?', 'The middle one, C(10, 5) = 252. The greatest term is a different question, because it also depends on x.'],
      ['What do all the coefficients of (1 + x)ⁿ add up to?', '2ⁿ. Put x = 1.'],
    ],
    problems: [
      r => {
        const m = r(2, 4, 1), a = r(2, 3, 1), s = r([1, -1]), v = choose(3 * m, 2 * m) * a ** (2 * m);
        return ask(`Find the term without x in the expansion of (x² ${s < 0 ? '−' : '+'} ${a}/x)${up(3 * m)}.`, v, `A general term is C(${3 * m}, r)(x²)^(${3 * m} − r)(${n(s * a)}/x)ʳ, and its power of x is ${6 * m} − 3r. This is 0 for r = ${2 * m}. The term is C(${3 * m}, ${2 * m}) × (${n(s * a)})${up(2 * m)} = ${choose(3 * m, 2 * m)} × ${a ** (2 * m)} = ${v}.`);
      },
      r => {
        const [p, q] = r([[2, 3], [3, 4], [3, 5], [5, 4], [4, 7]]); let m = r(9, 14, 1); if (((m + 1) * q) % (p + q) === 0) m++;
        const v = ((m + 1) * q) / (p + q), a = floor(v) + 1;
        return ask(`The terms of (${p} + ${q}x)${up(m)} are written in rising powers of x. If x = 1, which term is the greatest? Give its number, counting from 1.`, a, `Term r + 1 divided by term r is (${m} − r + 1)/r × ${q}/${p}. This is more than 1 when ${q}(${m + 1} − r) > ${p}r, so when r < ${(m + 1) * q}/${p + q}, which is about ${v.toFixed(2)}. The last growth is at r = ${floor(v)}, from term ${floor(v)} to term ${a}. So term ${a} is the greatest.`);
      },
      r => {
        const m = r(6, 12, 1), a = m * (m + 1) * 2 ** (m - 2);
        return ask(`Find the value of 1² × C(${m}, 1) + 2² × C(${m}, 2) + 3² × C(${m}, 3) + … + ${m}² × C(${m}, ${m}).`, a, `Use r C(${m}, r) = ${m} C(${m - 1}, r − 1). Then r² C(${m}, r) = ${m}[(r − 1) + 1] C(${m - 1}, r − 1). The part with (r − 1) adds up to ${m} × ${m - 1} × 2${up(m - 2)}, and the rest to ${m} × 2${up(m - 1)}. Together ${m} × 2${up(m - 2)} × (${m - 1} + 2) = ${m} × ${m + 1} × ${2 ** (m - 2)} = ${a}.`);
      },
      r => {
        const [a, b] = r([[2, 3], [3, 5], [3, 7], [4, 13], [5, 23]]), m = r(3, 5, 1), u = [2, 2 * a]; while (u.length <= m) u.push(2 * a * u.at(-1) - (a * a - b) * u.at(-2));
        return ask(`JEE Advanced level. Find the greatest whole number that is not more than (${a} + √${b})${up(m)}.`, u[m] - 1, `Let u = ${a} + √${b} and v = ${a} − √${b}. In uⁿ + vⁿ all terms with an odd power of √${b} cancel, so it is a whole number. u and v are the roots of t² − ${2 * a}t + ${a * a - b} = 0, so Sₙ = uⁿ + vⁿ follows Sₙ₊₁ = ${2 * a}Sₙ − ${co(a * a - b)}Sₙ₋₁. Starting from S₀ = 2 and S₁ = ${2 * a}, we get ${u.slice(2).join(', ')}, so S${sub(m)} = ${u[m]}. Since v is about ${(a - sqrt(b)).toFixed(2)}, v${up(m)} lies between 0 and 1. So u${up(m)} lies between ${u[m] - 1} and ${u[m]}, and the answer is ${u[m] - 1}.`);
      },
    ],
  },
  {
    id: 'jm-6',
    aim: 'Measure how high a ball rises after each bounce and find the total distance it travels before it comes to rest.',
    needs: ['Rubber ball', 'Upright scale, 200 cm', 'Slow-motion camera that leaves a trail'],
    idea: 'If each bounce gives back the same fraction q of the height, the heights h, hq, hq², … form a geometric progression. The ball falls h, then goes up and down hq, up and down hq², and so on. For q < 1 the endless sum h + 2hq + 2hq² + … has the value h(1 + q)/(1 − q).',
    steps: ['Set the drop height and the number of the bounce you want to measure.', 'Drop the ball. The camera stops at the top of the rise after that bounce.', 'Read the top before this bounce and the top after it with the magnifiers.', 'Repeat for at least five bounces or drop heights.', 'The slope of the graph is q. Use it to find the total distance for a drop from 200 cm.'],
    care: ['Read the height of the bottom of the ball. The dashed lines show it.', 'We take q as the same for every bounce. A real ball loses a slightly different fraction each time.'],
    setup: r => ({ q: r(0.6, 0.82, 0.01), h: 200, b: 1, t: 0, on: false, done: false }),
    controls: [
      { key: 'h', label: 'Drop height', min: 100, max: 200, step: 10, unit: 'cm' },
      { key: 'b', label: 'Stop after bounce', min: 1, max: 5, step: 1 },
      { label: 'Drop the ball', act: s => { s.t = 0; s.on = true; s.done = false; } },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; s.t += dt; const end = peakTime(s, s.b); if (s.t >= end) { s.t = end; s.on = false; s.done = true; } },
    draw: (k, s) => {
      k.bench(404); const y = k.scale(70, 34, 370, 0, 200, { vertical: true, side: -1, step: 2, big: 20 }), X = t => 95 + t * 85, at = height(s);
      const trail = range(0, floor(s.t * 60)).map(i => [X(i / 60), y(at(i / 60))]); if (trail.length > 1) k.poly(trail, { color: k.C.soft, w: 1.5, dash: [3, 4] });
      if (s.done) for (const i of [s.b - 1, s.b]) k.line(70, y(s.h * s.q ** i), X(peakTime(s, i)), y(s.h * s.q ** i), { color: i === s.b ? k.C.orange : k.C.blue, w: 1.5, dash: [6, 5] });
      k.circle(X(s.t), y(at(s.t)) - 9, 9, { fill: k.C.red });
      k.text('cm', 14, 20, { size: 15 }); k.text(s.done ? `Top after bounce ${s.b}` : s.on ? 'Falling and bouncing' : 'Ready to drop', 330, 432, { align: 'center' });
      if (s.done) { eye(k, 680, 118, 78, s.h * s.q ** (s.b - 1), s.b === 1 ? 'Drop height (blue)' : `Top after bounce ${s.b - 1} (blue)`, { step: 1, big: 10 }); eye(k, 680, 312, 78, s.h * s.q ** s.b, `Top after bounce ${s.b} (orange)`, { step: 1, big: 10 }); }
    },
    columns: [
      { key: 'h', label: 'Drop height', unit: 'cm', from: s => s.h },
      { key: 'b', label: 'Bounce', from: s => s.b },
      { key: 'x', label: 'Top before it', unit: 'cm', read: s => to(s.h * s.q ** (s.b - 1), 0.5), tol: 1, when: s => s.done || 'Drop the ball and wait until the camera stops.' },
      { key: 'y', label: 'Top after it', unit: 'cm', read: s => to(s.h * s.q ** s.b, 0.5), tol: 1 },
      { key: 'd', label: 'Path up and down after it', unit: 'cm', calc: q => 2 * q.y, dp: 1 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'x', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Fraction q of the height kept at each bounce', from: (rows, line) => line.m, true: s => s.q, tol: 0.02 },
      { ask: 'Total distance travelled after a drop from 200 cm', unit: 'cm', from: (rows, line) => (200 * (1 + line.m)) / (1 - line.m), true: s => (200 * (1 + s.q)) / (1 - s.q), tol: 0.04 },
    ],
    why: 'In this model the ball bounces without end, yet the total distance is a definite number, because the heights shrink by the same factor each time. A small error in q matters a lot when q is close to 1, since 1 − q is in the denominator.',
    trials: [[200, 1], [200, 2], [200, 3], [200, 4], [200, 5], [150, 1]].map(([h, b]) => ({ set: { h, b }, do: ['Drop the ball'], wait: 7 })),
    viva: [
      ['When does an endless geometric series have a sum?', 'When its common ratio lies between −1 and 1. Then the terms shrink to zero fast enough.'],
      ['Why is the first height counted once and the others twice?', 'The ball only falls from the drop height. It goes up and then down for every later height.'],
      ['Do the times between bounces also form a geometric progression?', 'Yes. Time depends on the square root of the height, so their ratio is √q.'],
    ],
    problems: [
      r => {
        const a = r(-5, 9, 1), d = r(2, 7, 1), p = r(3, 6, 1), q = r(9, 14, 1), m = r([20, 25, 30, 40]), S = (m * (2 * a + (m - 1) * d)) / 2;
        return ask(`Term ${p} of an arithmetic progression is ${n(a + (p - 1) * d)} and term ${q} is ${n(a + (q - 1) * d)}. Find the sum of its first ${m} terms.`, S, `From term ${p} to term ${q} there are ${q - p} equal steps that add ${(q - p) * d}, so d = ${d}. The first term is ${n(a + (p - 1) * d)} − ${p - 1} × ${d} = ${n(a)}. The sum is ${m}/2 × (2 × ${n(a)} + ${m - 1} × ${d}) = ${n(S)}.`);
      },
      r => {
        const q = r([2, 3]), a = 2 * r(1, 5, 1), d = 4 * r(1, 4, 1), S = (a * q) / (q - 1) + (d * q) / (q - 1) ** 2;
        return ask(`Find the sum of the endless series ${a} + ${a + d}/${q} + ${a + 2 * d}/${q * q} + ${a + 3 * d}/${q ** 3} + …`, S, `The top numbers go up by ${d} and the bottom numbers are multiplied by ${q}. Call the sum S and subtract S/${q}, moved one place along: S − S/${q} = ${a} + ${d}/${q} + ${d}/${q * q} + … = ${a} + ${n(d / (q - 1))} = ${n(a + d / (q - 1))}. The left side is S × ${q - 1}/${q}, so S = ${n(S)}.`);
      },
      r => {
        const [p, q, x, y] = r([[2, 1, 1, 1], [4, 1, 1, 2], [2, 3, 3, 1], [4, 3, 3, 2], [6, 1, 1, 3], [6, 5, 5, 3]]), j = r(1, 3, 1), X = x * j, Y = y * j, K = X * X * Y;
        return ask(`x and y are positive and x²y = ${K}. Find the least value of ${co(p)}x + ${co(q)}y.`, p * X + q * Y, `Split ${p}x into two equal parts, so that x² appears in the product. AM ≥ GM for ${co(p / 2)}x, ${co(p / 2)}x and ${co(q)}y: the sum is at least 3 times the cube root of ${(p * p * q) / 4}x²y = ${(p * p * q * K) / 4}, and the cube root is ${q * Y}. So the least value is ${3 * q * Y}. It is reached when ${co(p / 2)}x = ${co(q)}y = ${q * Y}, so x = ${X} and y = ${Y}.`);
      },
      r => {
        const j = r(1, 6, 1), b = 3 * j;
        return ask(`JEE Advanced level. Three different numbers a, b, c are in arithmetic progression, and b, c, a taken in this order are in geometric progression. If abc = −${8 * b ** 3}, find the sum to infinity of the geometric progression that starts a, c, b.`, 8 * j, `Let a = b − d and c = b + d. From c² = ab we get (b + d)² = b(b − d), so d² + 3bd = 0. The numbers are different, so d = −3b, a = 4b and c = −2b. Then abc = −8b³ = −${8 * b ** 3} gives b = ${b}. The progression a, c, b is ${4 * b}, −${2 * b}, ${b}, … with ratio −1/2. Its sum is ${4 * b} ÷ (1 + 1/2) = ${8 * j}.`);
      },
    ],
  },
  {
    id: 'jm-7',
    aim: 'Find the slope of a curve at one point by bringing a second point closer and closer to it.',
    needs: ['Curve on squared paper', 'Two points P and Q on it', 'Magnifiers on the height scale'],
    idea: 'The line through P and Q is a secant. Its slope is [f(2 + h) − f(2)]/h, where h is the sideways gap from P to Q. As h goes to 0 the secant turns into the tangent, and the limit of the slopes is the derivative f′(2).',
    steps: ['P stays at x = 2. Set the gap h, which puts Q at x = 2 + h. Try both signs.', 'Read the heights of P and Q with the magnifiers.', 'The table works out the slope of the secant.', 'Repeat for at least five gaps, some of them small.', 'Read off the value that the slopes approach as h goes to 0. On the graph it is where the line crosses the slope axis.'],
    care: ['For very small h a tiny reading error makes a big error in the slope, so don\'t use only small gaps.', 'The limit must be the same from the left and from the right. If it isn\'t, the curve has a corner and no derivative there.'],
    setup: r => ({ a: r(0.2, 0.4, 0.05), b: r(-0.2, 0.5, 0.1), c: r(1, 2, 0.1), h: 2 }),
    controls: [{ key: 'h', label: 'Gap h', min: -2, max: 2, step: 0.25 }],
    draw: (k, s) => {
      const f = quad(s), x = 2 + s.h, g = k.graph(50, 40, 480, 350, { xmin: 0, xmax: 4, ymin: 0, ymax: 12, nx: 8, ny: 6 }), m = (f(x) - f(2)) / s.h;
      if (s.h) {
        g.plot(q => f(2) + m * (q - 2), { color: k.C.orange, w: 2 }); const [l, r] = x > 2 ? [2, x] : [x, 2];
        g.line([[l, f(l)], [r, f(l)], [r, f(r)]], { color: k.C.soft, w: 1.5, dash: [5, 5] });
      }
      g.plot(f, { w: 3 }); g.dot(x, f(x), { fill: k.C.orange, r: 7 }); g.dot(2, f(2), { r: 6 });
      k.text('P', g.X(2) - 14, g.Y(f(2)) - 16, { bold: true, align: 'center', color: k.C.red }); if (abs(s.h) > 0.3) k.text('Q', g.X(x) + (s.h > 0 ? -16 : 16), g.Y(f(x)) - 18, { bold: true, align: 'center', color: '#a5530f' });
      k.text('x', 290, 425, { align: 'center' }); k.text('y', 34, 20);
      eye(k, 670, 118, 80, f(2), 'Height of P', { step: 0.02, big: 0.1 }); eye(k, 670, 320, 80, f(x), 'Height of Q', { step: 0.02, big: 0.1 });
    },
    columns: [
      { key: 'h', label: 'Gap h', from: s => s.h },
      { key: 'p', label: 'Height of P', read: s => to(quad(s)(2), 0.01), tol: 0.02, when: s => s.h !== 0 || 'With h = 0 the points are the same and the slope would be 0 ÷ 0. Choose another gap.' },
      { key: 'q', label: 'Height of Q', read: s => to(quad(s)(2 + s.h), 0.01), tol: 0.02 },
      { key: 'm', label: 'Slope of the secant', calc: q => (q.q - q.p) / q.h, dp: 3 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'h', y: 'm', fit: 'line' },
    results: [
      { ask: 'Slope of the tangent at P', from: (rows, line) => line.c, true: s => 4 * s.a + s.b, tol: 0.05 },
      { ask: 'What is the slope of PQ when h is exactly 0?', pick: ['Zero', 'Not defined, but the slopes have a limit', 'Infinite', 'Equal to the height of P'], answer: () => 'Not defined, but the slopes have a limit' },
    ],
    why: 'At h = 0 the fraction is 0 ÷ 0, so no secant has that slope. Still, the slopes on both sides close in on one number, and that number is the derivative. For a curve y = ax² + bx + c the slope of the secant is 2ax + b + ah, so the graph is a straight line that crosses at 2ax + b.',
    trials: [2, 1, 0.5, 0.25, -0.5, -1, -2].map(h => ({ set: { h } })),
    viva: [
      ['Can a function have a limit at a point where it is not defined?', 'Yes. (x² − 4)/(x − 2) is not defined at x = 2, but its limit there is 4.'],
      ['Is every continuous function differentiable?', 'No. |x| is continuous at 0, but the slope is −1 on the left and 1 on the right.'],
      ['What does f′(x) = 0 tell you?', 'The tangent is level. The point may be a maximum, a minimum or neither, as with x³ at 0.'],
    ],
    problems: [
      r => {
        const m = r(1, 5, 1), b = r(1, 2, 1), a = 2 * m, v = (a * a) / (2 * b);
        return ask(`Find the limit of (1 − cos ${a}x)/(x sin ${co(b)}x) as x goes to 0.`, v, `1 − cos ${a}x = 2 sin² ${co(m)}x. For small x, sin ${co(m)}x divided by ${co(m)}x goes to 1, and so does sin ${co(b)}x divided by ${co(b)}x. So the fraction behaves like 2 × ${m * m}x² ÷ (x × ${co(b)}x) = ${v}.`);
      },
      r => {
        const a = r(2, 5, 1), c = r(1, 3, 1), b = r(-5, 5, 1), p = 2 * a * c, q = b - a * c * c;
        return ask(`f(x) = ax² + b for x ≤ ${c}, and f(x) = ${p}x ${q ? plus(q) : ''} for x > ${c}. If f is differentiable everywhere, find a + b.`.replace('  ', ' '), a + b, `At x = ${c} the slopes must agree: 2a × ${c} = ${p}, so a = ${a}. The heights must agree too: ${a} × ${c * c} + b = ${p} × ${c} ${q ? plus(q) : ''} = ${n(p * c + q)}, so b = ${n(b)}. Hence a + b = ${n(a + b)}.`.replace('  ', ' '));
      },
      r => {
        const m = r(1, 6, 1), a = 4 * m ** 3;
        return ask(`A rectangle has two corners on the x-axis and two on the curve y = ${3 * m * m} − x², above the axis. Find its greatest area.`, a, `If the right side is at x, the width is 2x and the area is A = 2x(${3 * m * m} − x²). Then A′ = ${6 * m * m} − 6x² is zero at x = ${m}, positive before it and negative after it, so this is the maximum. A = ${2 * m} × (${3 * m * m} − ${m * m}) = ${a}.`);
      },
      r => {
        const m = r(1, 3, 1), t = r(1, 3, 1), lo = t ** 3 - 3 * m * m * t - 2 * m ** 3, a = 4 * m ** 3 - 1, B = 3 * t * t - 3 * m * m;
        return ask(`JEE Advanced level. For how many whole numbers k does the equation x³ − ${3 * t}x² ${B ? `${plus(B)}x ` : ''}= k have three different real roots?`, a, `Let f(x) be the left side. f′(x) = 3x² − ${6 * t}x ${B ? plus(B) : ''} = 3(x − ${t - m})(x − ${t + m}), with ${n(t - m)} in place of the first number if it is negative. So f rises to x = ${n(t - m)}, falls to x = ${n(t + m)} and rises again. The turning values are f(${n(t - m)}) = ${n(cubic(t, m)(t - m))} and f(${n(t + m)}) = ${n(cubic(t, m)(t + m))}. The level line y = k cuts the curve three times only when k is strictly between them. There are ${4 * m ** 3} − 1 = ${a} whole numbers there.`);
      },
    ],
  },
  {
    id: 'jm-8',
    aim: 'Find the area between a line and a parabola from the heights of thin strips, and compare it with the integral.',
    needs: ['Line and parabola on squared paper', 'Movable strip', 'Magnifier with a height scale'],
    idea: 'At each x, a strip between the curves has the height (upper y) − (lower y). The area is the integral of this height from one crossing point to the other. Simpson\'s rule adds the heights with the weights 1, 4, 2, 4, 2, 4, 1 and is exact for a parabola.',
    steps: ['The line and the parabola cross at x = 0 and x = 6.', 'Put the strip at x = 0, 1, 2, … 6 and read its height each time.', 'Look at the graph of the height against x.', 'Use Simpson\'s rule: area = (1/3)(h₀ + 4h₁ + 2h₂ + 4h₃ + 2h₄ + 4h₅ + h₆).'],
    care: ['Take upper minus lower. If the curves cross in between, split the area there.', 'Find the crossing points first. They are the limits of the integral.'],
    setup: r => ({ m: r(0.8, 1.6, 0.1), x: 1 }), controls: [{ key: 'x', label: 'Place of the strip', min: 0, max: 6, step: 1 }],
    draw: (k, s) => {
      const g = k.graph(50, 40, 460, 350, { xmin: 0, xmax: 7, ymin: 0, ymax: 12, nx: 7, ny: 6 }), up = q => s.m * q, low = q => (s.m * q * q) / 6; k.poly([[0, 0], [6, up(6)], ...range(0, 30).map(i => [6 - i / 5, low(6 - i / 5)])].map(([a, b]) => [g.X(a), g.Y(b)]), { close: true, fill: '#cfe0f7', alpha: 0.7, color: null }); g.plot(up, { color: k.C.blue, w: 3 }); g.plot(low, { color: k.C.green, w: 3 });
      k.line(g.X(s.x), g.Y(low(s.x)), g.X(s.x), g.Y(up(s.x)), { color: k.C.red, w: 6 }); k.text('Blue: line', 70, 62, { color: k.C.blue, size: 16 }); k.text('Green: parabola', 70, 86, { color: k.C.green, size: 16 }); k.text('x', 280, 425, { align: 'center' }); k.text('y', 34, 20); eye(k, 670, 210, 100, strip(s, s.x), 'Height of the red strip', { step: 0.02, big: 0.1, min: 0 });
    },
    columns: [{ key: 'x', label: 'x', from: s => s.x }, { key: 'g', label: 'Height of the strip', read: s => to(strip(s, s.x), 0.01), tol: 0.02 }],
    unique: true, rows: 7, graph: { x: 'x', y: 'g', fit: 'smooth' },
    results: [
      { ask: 'Area between the curves, by Simpson\'s rule', from: simpson, true: s => 6 * s.m, tol: 0.02 },
      { ask: 'Slope of the line, from your area (area = 6m)', from: rows => simpson(rows) / 6, true: s => s.m, tol: 0.02 },
      { ask: 'Between two crossing points the area is the integral of', pick: ['Upper + lower', 'Upper − lower', 'Upper × lower'], answer: () => 'Upper − lower' },
    ],
    why: 'The line y = mx and the parabola y = mx²/6 meet at 0 and 6. The integral of mx − mx²/6 from 0 to 6 is 18m − 12m = 6m. Simpson\'s rule gives the exact area here, because the height is a quadratic function of x.',
    trials: range(0, 6).map(x => ({ set: { x } })),
    viva: [['When is it better to integrate along y?', 'When the curves are simple as x = f(y), or when the upper curve changes along x.'], ['What is the area between y = x and y = x³ from −1 to 1?', '1/2. The signed integral is 0, so the two halves must be taken separately.'], ['How does symmetry help?', 'For a figure that is the same on both sides of an axis, work out one half and double it.']],
    problems: [
      r => { const a = r([3, 6, 9, 12]); return ask(`Find the area between y = x² and y = ${a}x.`, a ** 3 / 6, `They meet at 0 and ${a}. Area = ${a}³/2 − ${a}³/3 = ${a}³/6 = ${n(a ** 3 / 6)}.`); },
      r => { const a = r([3, 6, 9]); return ask(`Find the area between y² = ${4 * a}x and its latus rectum.`, (8 * a * a) / 3, `Here a = ${a}. Area = 2 × ∫₀^${a} 2√(${a}x) dx = 8a²/3 = ${n((8 * a * a) / 3)}.`); },
      r => { const b = r(1, 4, 1), a = 2 * b + 2 * r(0, 2, 1); return ask(`Find ∫ |x − ${b}| dx from 0 to ${a}.`, (b * b + (a - b) ** 2) / 2, `Two triangles with the legs ${b} and ${a - b}: (${b * b} + ${(a - b) ** 2})/2 = ${n((b * b + (a - b) ** 2) / 2)}.`); },
    ],
  },
  {
    id: 'jm-9',
    aim: 'Follow the slope field of a differential equation and find the constant k in dy/dx = −ky.',
    needs: ['Drawn slope field', 'Pencil', 'Magnifier with a height scale'],
    idea: 'A differential equation gives a slope at every point. Short lines with these slopes make the slope field. A solution is a curve that follows the lines everywhere. For dy/dx = −ky the solution through (0, y₀) is y = y₀e⁻ᵏˣ, so ln(y/y₀) = −kx.',
    steps: ['Choose the starting value y₀ on the y-axis.', 'Move along the solution to a place x and read y there.', 'Take at least six readings with two starting values.', 'Plot ln(y/y₀) against x and find k from the slope.'],
    care: ['Solutions of one equation never cross. Each starting point has its own curve.', 'Read small values of y with care, because ln makes their errors large.'],
    setup: r => ({ k: r(0.25, 0.6, 0.05), y0: 6, x: 2 }), controls: [{ key: 'y0', label: 'Start y₀', min: 3, max: 9, step: 1 }, { key: 'x', label: 'x', min: 0.5, max: 5, step: 0.5 }],
    draw: (k, s) => {
      const g = k.graph(50, 40, 460, 350, { xmin: 0, xmax: 6, ymin: 0, ymax: 10, nx: 6, ny: 5 }); for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) { const x = 0.25 + i / 2, y = 0.5 + j, dx = g.X(1) - g.X(0), dy = (g.Y(0) - g.Y(1)) * s.k * y, L = hypot(dx, dy) / 11; k.line(g.X(x) - dx / L, g.Y(y) - dy / L, g.X(x) + dx / L, g.Y(y) + dy / L, { color: k.C.soft, w: 1.5 }); }
      g.plot(q => decay(s, q), { color: k.C.ink, w: 3 }, 0, s.x); g.dot(0, s.y0, { fill: k.C.orange, r: 7 }); g.dot(s.x, decay(s, s.x), { r: 6 }); k.text('x', 280, 425, { align: 'center' }); k.text('y', 34, 20); eye(k, 670, 210, 100, decay(s, s.x), 'y at the red point', { step: 0.02, big: 0.1, min: 0 });
    },
    columns: [{ key: 'y0', label: 'y₀', from: s => s.y0 }, { key: 'x', label: 'x', from: s => s.x }, { key: 'y', label: 'y', read: s => to(decay(s, s.x), 0.01), tol: 0.02 }, { key: 'l', label: 'ln(y ÷ y₀)', calc: q => log(q.y / q.y0), dp: 3 }],
    unique: true, rows: 6, graph: { x: 'x', y: 'l', fit: 'origin' },
    results: [
      { ask: 'The constant k', from: (rows, line) => -line.m, true: s => s.k, tol: 0.03 },
      { ask: 'Distance along x in which y falls to one half', from: (rows, line) => log(2) / -line.m, true: s => log(2) / s.k, tol: 0.03 },
      { ask: 'If y₀ is doubled, the distance to fall to one half', pick: ['Doubles', 'Stays the same', 'Is halved'], answer: () => 'Stays the same' },
    ],
    why: 'Separate the variables: dy/y = −k dx, so ln y = −kx + C. All points lie on one line of ln(y/y₀), whatever the start. Radioactive decay and first order reactions follow the same equation.',
    trials: [[8, 0.5], [8, 1], [8, 2], [8, 3], [5, 1], [5, 2.5], [5, 4]].map(([y0, x]) => ({ set: { y0, x } })),
    viva: [['What is the order of a differential equation?', 'The order of the highest derivative in it.'], ['What do the solutions of dy/dx = −x/y look like?', 'Circles around the origin: x² + y² = constant.'], ['How many constants has the general solution of a second order equation?', 'Two.']],
    problems: [
      r => { const a = r(1, 5, 1), c = r(1, 9, 1), x = r(2, 5, 1); return ask(`dy/dx = ${2 * a}x and y(0) = ${c}. Find y(${x}).`, a * x * x + c, `y = ${co(a)}x² + ${c}, so y(${x}) = ${a * x * x + c}.`); },
      r => { const c = r(2, 9, 1), x = r(2, 9, 1); return ask(`dy/dx = y/x and the curve passes through (1, ${c}). Find y at x = ${x}.`, c * x, `dy/y = dx/x gives y = Cx with C = ${c}. So y(${x}) = ${c * x}.`); },
      r => { const [a, b, c] = r([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]); return ask(`dy/dx = x/y, and y(0) = ${a}. Find the positive value of y at x = ${b}.`, c, `y dy = x dx gives y² = x² + ${a * a}. At x = ${b}: y² = ${c * c}, so y = ${c}.`); },
    ],
  },
  {
    id: 'jm-10',
    aim: 'Find the eccentricity of an ellipse as the ratio of the distances from a focus and from a directrix.',
    needs: ['Ellipse with one focus and its directrix', 'Point P that moves on the ellipse', 'Two rulers with magnifiers'],
    idea: 'For every point P of a conic, the distance PF from the focus divided by the distance PM from the directrix is the same number e. For an ellipse e is less than 1. With the half axes a and b, e² = 1 − b²/a².',
    steps: ['The long half axis is a = 4. Move the point P along the ellipse.', 'Read PF and PM with the magnifiers.', 'Repeat for at least five places.', 'Work out e and then the short half axis b.'],
    care: ['PM is perpendicular to the directrix.', 'Use the directrix on the same side as the focus.'],
    setup: r => ({ c: r(2.2, 3.2, 0.1), t: 60 }), controls: [{ key: 't', label: 'Move P', min: 0, max: 340, step: 20, unit: '°' }],
    draw: (k, s) => {
      const u = 38, O = [180, 220], b = sqrt(16 - s.c ** 2), P = [O[0] + spot(s)[0] * u, O[1] - spot(s)[1] * u], F = [O[0] + s.c * u, O[1]], D = O[0] + (16 / s.c) * u; k.ellipse(...O, 4 * u, b * u, { fill: '#eef4f8', w: 2.5, color: k.C.ink }); k.line(O[0] - 165, O[1], D + 20, O[1], { w: 1, dash: [6, 5] }); k.line(D, 20, D, 420, { color: k.C.green, w: 3 }); k.text('Directrix', D - 8, 434, { align: 'center', size: 15, color: k.C.green });
      k.line(...P, ...F, { color: k.C.red, w: 3 }); k.line(...P, D, P[1], { color: k.C.orange, w: 3 }); const over = P[1] > O[1] ? 1 : -1; for (const [t, p, dy] of [['O', O, 17], ['F', F, -over * 17], ['P', P, over * 17 || -17], ['M', [D, P[1]], 0]]) { k.circle(...p, 4, { fill: k.C.lead }); k.text(t, p[0] + (t === 'M' ? 16 : 0), p[1] + dy, { bold: true, align: 'center' }); } k.text('a = 4', 30, 30, { bold: true });
      eye(k, 700, 118, 76, toF(s), 'PF (red)', { step: 0.02, big: 0.1 }); eye(k, 700, 322, 76, toD(s), 'PM (orange)', { step: 0.02, big: 0.1 });
    },
    columns: [{ key: 't', label: 'Place', unit: '°', from: s => s.t }, { key: 'f', label: 'PF', read: s => to(toF(s), 0.01), tol: 0.02 }, { key: 'd', label: 'PM', read: s => to(toD(s), 0.01), tol: 0.02 }, { key: 'e', label: 'PF ÷ PM', calc: q => q.f / q.d, dp: 3 }],
    unique: true, rows: 5,
    results: [
      { ask: 'Eccentricity e', from: rows => mean(rows.map(q => q.e)), true: s => s.c / 4, tol: 0.015 },
      { ask: 'Half axis b = a√(1 − e²)', from: rows => 4 * sqrt(1 - mean(rows.map(q => q.e)) ** 2), true: s => sqrt(16 - s.c ** 2), tol: 0.02 },
      { ask: 'Distance of the directrix from the centre, a/e', from: rows => 4 / mean(rows.map(q => q.e)), true: s => 16 / s.c, tol: 0.015 },
    ],
    why: 'With P at x = a cos θ, PF = a − ex and PM = a/e − x, so PF = e × PM for every θ. The same definition with e = 1 gives a parabola, and with e > 1 a hyperbola.',
    trials: [0, 40, 80, 140, 220, 300].map(t => ({ set: { t } })),
    viva: [['What is the length of the latus rectum?', '2b²/a.'], ['What is the sum of the distances from both foci?', '2a = 8 here.'], ['What is the condition for y = mx + c to touch the ellipse?', 'c² = a²m² + b².']],
    problems: [
      r => { const [a, b, c] = r([[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [13, 5, 12]]); return ask(`Find the distance between the foci of x²/${a * a} + y²/${b * b} = 1.`, 2 * c, `c² = ${a * a} − ${b * b} = ${c * c}, so 2c = ${2 * c}.`); },
      r => { const a = r([4, 5, 8, 10]), b = r(1, 3, 1); return ask(`Find the length of the latus rectum of x²/${a * a} + y²/${b * b} = 1.`, (2 * b * b) / a, `2b²/a = 2 × ${b * b}/${a} = ${n((2 * b * b) / a)}.`); },
      r => { const m = r(1, 3, 1), a2 = r(2, 9, 1), b2 = r(1, 8, 1); return ask(`The line y = ${co(m)}x + c touches x²/${a2} + y²/${b2} = 1. Find c².`, a2 * m * m + b2, `c² = a²m² + b² = ${a2} × ${m * m} + ${b2} = ${a2 * m * m + b2}.`); },
    ],
  },
  skew({
    id: 'jm-11',
    aim: 'Find the shortest distance between two skew lines by measuring, and compare the place with the one from vectors.',
    needs: ['Two rods in space with cm marks', 'Beads P and Q with a thread', 'Ruler with a magnifier'],
    idea: 'P = a₁ + λb₁ and Q = a₂ + μb₂. PQ is shortest when it is perpendicular to both directions: PQ · b₁ = 0 and PQ · b₂ = 0. This gives two equations for λ and μ. The shortest distance is |(a₂ − a₁) · (b₁ × b₂)|/|b₁ × b₂|.',
    steps: ['The equations of the rods are on the page. Only the height h is unknown.', 'Solve the two equations for λ and μ on paper.', 'Put the beads at these marks and read PQ.', 'Try at least five other places to check that PQ is longer there.'],
    care: ['λ and μ are different numbers. Do not use the same letter for both lines.', 'b₁ and b₂ are unit vectors here, so λ and μ are lengths in cm.'],
    begin: r => { const p0 = r(4, 7, 1); return { p0, q0: 5, h: r(1.6, 3, 0.1), phi: acos(0.6) / deg }; },
    info: s => ['Rod 1: r = λ(1, 0, 0)', `Rod 2: r = (${s.p0 - 3}, −4, h)`, '+ μ(0.6, 0.8, 0)', 'λ is the mark of P,', 'μ is the mark of Q.'],
    results: [
      { ask: 'Shortest distance between the rods', unit: 'cm', from: rows => closest(rows).d, true: s => s.h, tol: 0.02 },
      { ask: 'λ at the shortest distance', from: rows => closest(rows).p, true: s => s.p0, tol: 0.01 },
      { ask: 'μ at the shortest distance', from: rows => closest(rows).q, true: s => s.q0, tol: 0.01 },
    ],
    why: 'b₂ has the y-part 0.8 and a₂ has −4, so Q is above rod 1 when −4 + 0.8μ = 0, that is μ = 5. Then λ is the x-part of Q. The vector b₁ × b₂ points along z, so the shortest distance is the difference in height, h.',
    viva: [['What does the formula give for lines that meet?', '0, because a₂ − a₁, b₁ and b₂ lie in one plane.'], ['Why does the formula fail for parallel lines?', 'b₁ × b₂ = 0. Use |(a₂ − a₁) × b|/|b| instead.'], ['What is the angle between the two rods?', 'cos φ = b₁ · b₂ = 0.6, so about 53°.']],
    problems: [
      r => { const h = r(2, 9, 1), a = r(1, 5, 1); return ask(`Find the shortest distance between the x-axis and the line r = (${a}, 0, ${h}) + μ(0, 1, 0).`, h, `b₁ × b₂ = (0, 0, 1), and (a₂ − a₁) · (0, 0, 1) = ${h}.`); },
      r => { const p = r(1, 6, 1), q = p + r(1, 6, 1); return ask(`Find the distance between the parallel planes 2x + 2y + z = ${3 * p} and 2x + 2y + z = ${3 * q}.`, q - p, `|${3 * q} − ${3 * p}|/√(4 + 4 + 1) = ${3 * (q - p)}/3 = ${q - p}.`); },
      r => { const x = r(1, 5, 1), y = r(1, 5, 1), z = r(1, 5, 1), d = x + 2 * y + 2 * z + 3 * r(1, 4, 1); return ask(`Find the distance of (${x}, ${y}, ${z}) from the plane x + 2y + 2z = ${d}.`, (d - x - 2 * y - 2 * z) / 3, `|${x} + ${2 * y} + ${2 * z} − ${d}|/3 = ${(d - x - 2 * y - 2 * z) / 3}.`); },
    ],
  }),
  {
    id: 'jm-12',
    aim: 'Show that the scalar triple product a · (b × c) is the volume of the box made by the three vectors.',
    needs: ['Slanting box made of rods', 'Squared paper', 'Ruler'],
    idea: 'Three vectors from one corner make a slanting box with six faces. Its volume is the area of the base times the height. The size of a × b is the area of the base, and c · (a × b)/|a × b| is the height.',
    steps: ['Set the vectors a = a₁i, b = b₁i + b₂j and c = c₁i + c₃k.', 'Count the squares of the base in the view from above.', 'Read the height of the box on the ruler.', 'Change b₁ and c₁ only, and see what happens to the volume.', 'Compare with the determinant a₁b₂c₃ in at least five cases.'],
    care: ['Count cut squares in pairs: two halves make one square.', 'The height is measured at right angles to the base, not along c.'],
    setup: () => ({ a1: 3, b1: 1, b2: 2, c1: 1, c3: 3 }), controls: [['a1', 'a₁', 2, 4], ['b1', 'b₁', 0, 3], ['b2', 'b₂', 1, 3], ['c1', 'c₁', 0, 3], ['c3', 'c₃', 1, 4]].map(([key, label, min, max]) => ({ key, label, min, max, step: 1 })),
    draw: (k, s) => {
      const u = 36, P = k.space(60, 370, u, 18, 24), A = [s.a1, 0, 0], B = [s.b1, s.b2, 0], C = [s.c1, 0, s.c3], add = (...v) => v.reduce((p, q) => p.map((w, i) => w + q[i]), [0, 0, 0]), face = (o, p, q, fill) => k.poly([o, add(o, p), add(o, p, q), add(o, q)].map(P), { close: true, fill, alpha: 0.55 });
      face([0, 0, 0], A, B, '#f7dc8a'); face(B, A, C, '#cfe0f7'); face([0, 0, 0], B, C, '#cfe8d5'); face(A, B, C, '#cfe8d5'); face([0, 0, 0], A, C, '#cfe0f7'); face(C, A, B, '#f0b7cd'); for (const [v, t, color] of [[A, 'a', k.C.red], [B, 'b', k.C.green], [C, 'c', k.C.blue]]) { k.arrow(...P([0, 0, 0]), ...P(v), { color, w: 3.5 }); const m = P(v.map(q => q * 0.55)); k.text(t, m[0] + (t === 'a' ? 4 : -10), m[1] + (t === 'a' ? 16 : -10), { bold: true, color, align: 'center', size: 19 }); }
      const x0 = 430, y0 = 260, g = 34; k.text('The base from above', 550, 36, { align: 'center', size: 16 }); for (const i of range(0, 7)) k.line(x0 + i * g, 56, x0 + i * g, y0, { color: '#aebac6', w: 1 }); for (const j of range(0, 6)) k.line(x0, y0 - j * g, x0 + 7 * g, y0 - j * g, { color: '#aebac6', w: 1 }); k.poly([[0, 0], [s.a1, 0], [s.a1 + s.b1, s.b2], [s.b1, s.b2]].map(([p, q]) => [x0 + p * g, y0 - q * g]), { close: true, fill: '#f7dc8a', alpha: 0.7, w: 3 });
      k.text('Height of the box', 730, 36, { align: 'center', size: 16 }); const at = k.scale(735, 90, 300, 0, 6, { vertical: true, step: 0.1, big: 1 }); k.rect(695, at(s.c3), 40, at(0) - at(s.c3), { fill: '#cfe0f7' }); k.text(`a = (${s.a1}, 0, 0)   b = (${s.b1}, ${s.b2}, 0)   c = (${s.c1}, 0, ${s.c3})`, 400, 425, { align: 'center' });
    },
    columns: [...[['a1', 'a₁'], ['b1', 'b₁'], ['b2', 'b₂'], ['c1', 'c₁'], ['c3', 'c₃']].map(([key, label]) => ({ key, label, from: s => s[key] })), { key: 'S', label: 'Area of the base', read: s => s.a1 * s.b2, tol: 0.5 }, { key: 'H', label: 'Height', read: s => s.c3, tol: 0.1 }, { key: 'V', label: 'Area × height', calc: q => q.S * q.H, dp: 1 }, { key: 'T', label: 'a · (b × c)', calc: q => q.a1 * q.b2 * q.c3, dp: 0 }],
    unique: true, rows: 5,
    results: [
      { ask: 'Volume ÷ a · (b × c), mean of your table', from: rows => mean(rows.map(q => q.V / q.T)), true: () => 1, tol: 0.02 },
      { ask: 'When only b₁ or c₁ changes, the volume', pick: ['Grows', 'Becomes smaller', 'Stays the same'], answer: () => 'Stays the same' },
      { ask: 'If a · (b × c) = 0, the three vectors', pick: ['Lie in one plane', 'Are perpendicular to each other', 'Have equal length'], answer: () => 'Lie in one plane' },
    ],
    why: 'b₁ and c₁ only push the box over sideways, which changes neither the base area nor the height. The determinant with the rows a, b and c is a₁b₂c₃, the same number. Its sign tells you whether the vectors are right-handed.',
    trials: [[3, 1, 2, 1, 3], [3, 3, 2, 0, 3], [2, 0, 3, 2, 4], [4, 2, 1, 3, 2], [4, 1, 3, 1, 1], [2, 3, 2, 2, 2]].map(([a1, b1, b2, c1, c3]) => ({ set: { a1, b1, b2, c1, c3 } })),
    viva: [['What is the volume of the tetrahedron made by a, b and c?', 'One sixth of |a · (b × c)|.'], ['What happens if two of the vectors change places?', 'The product changes its sign.'], ['What is [a b b]?', '0, because two vectors are the same.']],
    problems: [
      r => { const p = r(1, 5, 1), q = r(1, 5, 1), t = r(1, 4, 1); return ask(`Find a · (b × c) for a = (1, ${p}, 0), b = (0, 1, ${q}), c = (${t}, 0, 1).`, 1 + p * q * t, `Determinant = 1(1 − 0) − ${p}(0 − ${q} × ${t}) = ${1 + p * q * t}.`); },
      r => { const a = r(1, 5, 1), b = r(1, 5, 1), c = 6 * r(1, 4, 1); return ask(`Find the volume of the tetrahedron with the corners O, (${a}, 0, 0), (0, ${b}, 0) and (0, 0, ${c}).`, (a * b * c) / 6, `|a · (b × c)|/6 = ${a} × ${b} × ${c}/6 = ${(a * b * c) / 6}.`); },
      r => { const p = r(2, 9, 1), q = r(2, 9, 1); return ask(`For which λ do (1, 1, 1), (1, ${p}, 1) and (${q}, 0, λ) lie in one plane?`, q, `The determinant is 1(${p}λ) − 1(λ − ${q}) + 1(0 − ${p * q}) = ${p - 1}(λ − ${q}). It is zero for λ = ${q}.`); },
    ],
  },
  {
    id: 'jm-13',
    aim: "Test Bayes' theorem with two bags of red and white balls.",
    needs: ['Two equal bags', '10 red or white balls for each bag', 'Fair coin', 'Table for tally marks'],
    idea: "A coin picks the bag, and one ball is drawn from it. Suppose the ball is red. How likely is it that it came from bag 1? By Bayes' theorem P(1 | red) = ½p₁/(½p₁ + ½p₂), where p₁ and p₂ are the parts of red balls in the bags.",
    steps: ['Set the number of red balls in each bag.', 'Draw 2000 times, always putting the ball back.', 'Read how many red balls came from bag 1 and how many from bag 2.', 'Work out the part of all red balls that came from bag 1.', 'Repeat with at least four fillings and compare with the theorem.'],
    care: ['Look only at the draws that gave a red ball.', 'P(1 | red) is not the same as P(red | 1).'],
    setup: () => ({ r1: 7, r2: 3, n1: 0, n2: 0, all: 0 }), controls: [{ key: 'r1', label: 'Red balls in bag 1', min: 1, max: 9, step: 1 }, { key: 'r2', label: 'Red balls in bag 2', min: 1, max: 9, step: 1 }, { label: 'Draw 500 times', act: s => { for (let i = 0; i < 500; i++) { const one = s.r(1, 2, 1) === 1, red = s.r(1, 10, 1) <= (one ? s.r1 : s.r2); s.all++; if (red) one ? s.n1++ : s.n2++; } }, when: s => s.all < 2000 }],
    change: s => { s.n1 = s.n2 = s.all = 0; },
    draw: (k, s) => {
      [['Bag 1', s.r1, 130], ['Bag 2', s.r2, 330]].forEach(([t, red, x]) => { k.poly([[x - 50, 90], [x - 80, 270], [x + 80, 270], [x + 50, 90]], { close: true, fill: '#f3ead6' }); range(0, 9).forEach(i => k.circle(x - 48 + (i % 4) * 32, 246 - floor(i / 4) * 36, 13, { fill: i < red ? k.C.red : k.C.white })); k.text(t, x, 66, { align: 'center', bold: true }); k.text(`${red} red, ${10 - red} white`, x, 296, { align: 'center', size: 16 }); });
      k.text(`Draws so far: ${s.all}`, 230, 350, { align: 'center' }); k.text('Red balls drawn', 620, 40, { align: 'center', bold: true }); eye(k, 530, 170, 76, s.n1, 'From bag 1', { step: 1, big: 10, min: 0 }); eye(k, 710, 170, 76, s.n2, 'From bag 2', { step: 1, big: 10, min: 0 }); k.text('Red balls only: which bag', 620, 300, { align: 'center', size: 16 }); k.text('did they come from?', 620, 324, { align: 'center', size: 16 });
    },
    columns: [{ key: 'r1', label: 'Red in bag 1', from: s => s.r1 }, { key: 'r2', label: 'Red in bag 2', from: s => s.r2 }, { key: 'n1', label: 'Red from bag 1', read: s => s.n1, tol: 1, when: s => s.all === 2000 || 'Draw 2000 times first.' }, { key: 'n2', label: 'Red from bag 2', read: s => s.n2, tol: 1 }, { key: 'e', label: 'Part from bag 1', calc: q => q.n1 / (q.n1 + q.n2), dp: 3 }, { key: 'b', label: "Bayes' theorem", calc: q => q.r1 / (q.r1 + q.r2), dp: 3 }],
    unique: true, rows: 4,
    results: [
      { ask: "Part from bag 1 ÷ Bayes' theorem, mean of your table", from: rows => mean(rows.map(q => q.e / q.b)), true: () => 1, tol: 0.08 },
      { ask: 'Bag 1 has 8 red balls and bag 2 has 2. A red ball came from bag 1 with the probability', from: () => 0.8, true: () => 0.8, tol: 0.005 },
      { ask: 'Without looking at the ball, the probability of bag 1 is', pick: ['1/2', 'p₁', 'p₁/(p₁ + p₂)'], answer: () => '1/2' },
    ],
    why: 'Before you see the ball, both bags have the probability ½. The red colour is a hint and changes this value. If both bags hold the same number of red balls, the colour tells you nothing and ½ stays.',
    trials: [[7, 3], [5, 5], [8, 4], [6, 9], [9, 3]].map(([r1, r2]) => ({ set: { r1, r2 }, do: Array(4).fill('Draw 500 times') })),
    viva: [['What are prior and posterior probability?', 'The probability before and after you use the new information.'], ['Which rule gives P(red)?', 'The theorem of total probability: ½p₁ + ½p₂.'], ['Why can a good medical test give many false alarms?', 'If the illness is rare, the few false results among many healthy people can outnumber the true ones.']],
    problems: [
      r => { const [a, b] = r([[3, 1], [6, 2], [1, 3], [2, 6], [4, 1], [1, 4], [8, 2], [5, 5]]); return ask(`Bag 1 has ${a} red balls out of 10 and bag 2 has ${b} out of 10. A bag is chosen at random and a red ball is drawn. Find P(bag 1 | red).`, a / (a + b), `${a}/(${a} + ${b}) = ${n(a / (a + b))}.`); },
      r => { const p = r([20, 40, 60, 80]), a = r(2, 8, 1), b = r(1, 9, 1); return ask(`A bag is chosen with P(1) = ${p / 100} and P(2) = ${(100 - p) / 100}. The parts of red balls are ${a / 10} and ${b / 10}. Find P(red).`, (p * a + (100 - p) * b) / 1000, `${p / 100} × ${a / 10} + ${(100 - p) / 100} × ${b / 10} = ${n((p * a + (100 - p) * b) / 1000)}.`); },
      r => { const m = r(2, 6, 1), p = r([0.5, 0.2, 0.1]); return ask(`An event has the probability ${p} in one trial. Find the variance of the number of times it happens in ${10 * m} independent trials.`, 10 * m * p * (1 - p), `np(1 − p) = ${10 * m} × ${p} × ${n(1 - p)} = ${n(10 * m * p * (1 - p))}.`); },
    ],
  },
  {
    id: 'jm-14',
    aim: 'Count the solutions of equations such as sin mx = c from the graph and find the rule.',
    needs: ['Graphs of sin, cos and tan', 'Ruler as a level line'],
    idea: 'The solutions of sin mx = c are the x-values where the curve y = sin mx meets the level line y = c. Between 0 and 2π the curve sin mx makes m complete waves, and a level line normally meets each wave twice.',
    steps: ['Choose the function, the number m and the level c.', 'Count the points where the line meets the curve for 0 ≤ x < 2π.', 'Try levels between −1 and 1, equal to 1, and above 1.', 'Take at least eight cases, with all three functions.', 'Write the rule for the number of solutions.'],
    care: ['x = 2π is not included. A meeting point at the right edge does not count.', 'A point where the line only touches the curve counts once.'],
    setup: () => ({ f: 'sin', m: 2, c: 0.5 }), controls: [{ key: 'f', label: 'Function', options: ['sin', 'cos', 'tan'] }, { key: 'm', label: 'm', min: 1, max: 4, step: 1 }, { key: 'c', label: 'Level c', min: -1.5, max: 1.5, step: 0.5 }],
    draw: (k, s) => {
      const g = k.graph(60, 60, 680, 310, { xmin: 0, xmax: 2 * PI, ymin: -2, ymax: 2, nx: 8, ny: 8, numbers: false }); ['0', 'π/2', 'π', '3π/2', '2π'].forEach((t, i) => k.text(t, g.X((i * PI) / 2), 388, { align: 'center', size: 15 })); [-2, -1, 1, 2].forEach(v => k.text(n(v), 50, g.Y(v), { align: 'right', size: 15 }));
      if (s.f === 'tan') for (const i of range(0, 2 * s.m)) g.plot(q => Math.tan(s.m * q), { w: 3 }, max(0, ((i - 0.5) * PI) / s.m + 1e-3), min(2 * PI, ((i + 0.5) * PI) / s.m - 1e-3)); else g.plot(q => Math[s.f](s.m * q), { w: 3 }); g.line([[0, s.c], [2 * PI, s.c]], { color: k.C.red, w: 2.5 });
      k.text(`${s.f} ${co(s.m)}x = ${n(s.c)}`, 400, 28, { align: 'center', bold: true, size: 20 }); k.text('Blue: the curve. Red: the level line. Count for 0 ≤ x < 2π.', 400, 424, { align: 'center', size: 16 });
    },
    columns: [{ key: 'f', label: 'Function', from: s => s.f }, { key: 'm', label: 'm', from: s => s.m }, { key: 'c', label: 'c', from: s => s.c }, { key: 'N', label: 'Number of solutions', read: solutions, tol: 0.1 }, { key: 'q', label: 'Solutions ÷ m', calc: q => q.N / q.m, dp: 1 }],
    unique: true, rows: 8,
    results: [
      { ask: 'Number of solutions of sin 10x = 0.3 for 0 ≤ x < 2π', from: rows => 10 * mean(rows.filter(q => q.f === 'sin' && abs(q.c) < 1).map(q => q.q)), true: () => 20, tol: 0.001 },
      { ask: 'Number of solutions of cos 7x = 1 for 0 ≤ x < 2π', from: rows => 7 * mean(rows.filter(q => q.f === 'cos' && q.c === 1).map(q => q.q)), true: () => 7, tol: 0.001 },
      { ask: 'Which equation has solutions for every c?', pick: ['sin x = c', 'cos x = c', 'tan x = c'], answer: () => 'tan x = c' },
    ],
    why: 'For |c| < 1, sin mx = c and cos mx = c have 2m solutions. For c = ±1 the line only touches each wave, which gives m solutions, and for |c| > 1 there are none. tan mx has the period π/m and meets every level once in each period, so it has 2m solutions.',
    trials: [['sin', 2, 0.5], ['sin', 3, -0.5], ['sin', 1, 1], ['sin', 4, 0], ['cos', 2, 1], ['cos', 3, 0.5], ['cos', 1, 1.5], ['tan', 2, 1.5], ['tan', 3, -1]].map(([f, m, c]) => ({ set: { f, m, c } })),
    viva: [['What is the general solution of sin x = sin α?', 'x = nπ + (−1)ⁿα.'], ['What is the general solution of tan x = tan α?', 'x = nπ + α.'], ['What is the greatest value of 3 sin x + 4 cos x?', '5.']],
    problems: [
      r => { const m = r(2, 9, 1); return ask(`How many solutions has sin ${m}x = 1/2 for 0 ≤ x < 2π?`, 2 * m, `There are ${m} waves with 2 solutions each: ${2 * m}.`); },
      r => { const [a, b, c] = r([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10]]), d = r(1, 9, 1); return ask(`Find the greatest value of ${a} sin x + ${b} cos x + ${d}.`, c + d, `√(${a}² + ${b}²) + ${d} = ${c} + ${d} = ${c + d}.`); },
      r => { const m = r(1, 5, 1); return ask(`How many solutions has 2 sin²(${co(m)}x) = 1 for 0 ≤ x < 2π?`, 4 * m, `sin ${co(m)}x = ±1/√2. Each sign gives ${2 * m} solutions, together ${4 * m}.`); },
    ],
  },
];
