import { protractor } from './m9a.js';

const rad = d => (d * Math.PI) / 180, deg = a => (a * 180) / Math.PI, mean = list => list.reduce((t, v) => t + v, 0) / list.length;
const near = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = a => Math.hypot(...a), unit = a => a.map(v => v / size(a)), go = (a, t, d) => a.map((v, i) => v + t * d[i]);

// Ruler with its zero at (x, y), pointing along `angle` (clockwise from the right), px pixels to 1 unit, n units long.
const ruler = (k, x, y, angle, px, n) => {
  const c = Math.cos(rad(angle)), d = Math.sin(rad(angle)), at = (a, b) => [x + c * a - d * b, y + d * a + c * b];
  k.poly([at(-8, 0), at(n * px + 8, 0), at(n * px + 8, 32), at(-8, 32)], { close: true, fill: '#f5e7c8', w: 1 });
  for (let i = 0; i <= n * 10; i++) { k.poly([at((i * px) / 10, 0), at((i * px) / 10, i % 10 ? (i % 5 ? 6 : 10) : 14)], { w: 1 }); if (i % 10 === 0) k.text(i / 10, ...at((i * px) / 10, 23), { size: 14, align: 'center' }); }
};
// Best parabola through the points near the highest reading. Returns where it peaks and how high.
const peak = (rows, x, y, reach) => {
  const top = rows.reduce((a, b) => (b[y] > a[y] ? b : a)), p = rows.filter(r => Math.abs(r[x] - top[x]) <= reach).map(r => [r[x] - top[x], r[y]]);
  const S = n => p.reduce((t, q) => t + q[0] ** n, 0), T = n => p.reduce((t, q) => t + q[0] ** n * q[1], 0), M = [[S(4), S(3), S(2)], [S(3), S(2), S(1)], [S(2), S(1), S(0)]], v = [T(2), T(1), T(0)];
  const det = m => dot(m[0], cross(m[1], m[2])), [a, b, c] = [0, 1, 2].map(i => det(M.map((row, j) => row.map((q, n) => (n === i ? v[j] : q)))) / det(M));
  return { x: top[x] - b / (2 * a), y: c - (b * b) / (4 * a) };
};
// The same turning as k.space, in units instead of pixels.
const onPage = s => ([a, b, z]) => { const t = rad(s.turn), u = rad(s.tilt); return [a * Math.cos(t) - b * Math.sin(t), z * Math.cos(u) + (a * Math.sin(t) + b * Math.cos(t)) * Math.sin(u)]; };
const VIEW = [{ key: 'turn', label: 'Turn the view', min: 0, max: 90, step: 5, unit: '°' }, { key: 'tilt', label: 'Look from above', min: 0, max: 90, step: 5, unit: '°' }];

// m12b-1
const PARTS = { '−2 to 2': [-2, 2], '0 to 3': [0, 3], '−2 to 0': [-2, 0] };
const road = (s, x) => s.base + s.sign * 0.55 * (x ** 3 / 3 - ((s.p + s.q) * x * x) / 2 + s.p * s.q * x);
const inPart = (rows, part) => rows.filter(r => r.part === part).map(r => r.y);
const extremes = (s, part) => { const [a, b] = PARTS[part]; return [a, b, s.p, s.q].filter(x => x >= a && x <= b).map(x => road(s, x)); };

// m12b-2
const sheet = s => s.sheets[s.name], volume = s => { const [L, B] = sheet(s); return 2 * s.x < B ? s.x * (L - 2 * s.x) * (B - 2 * s.x) : 0; };
const jar = s => (volume(s) > 500 ? { max: 1500, step: 20, big: 100 } : { max: 500, step: 10, big: 50 });
const bestCut = ([L, B]) => (L + B - Math.sqrt(L * L + B * B - L * B)) / 6;

// m12b-5: the curve is low + bend x² on 0 to 4.
const curve = (s, x) => s.low + s.bend * x * x;
const heights = s => Array.from({ length: s.n }, (_, i) => curve(s, ((i + (s.kind === 'Above the curve' ? 1 : 0)) * 4) / s.n)), total = s => heights(s).reduce((t, v) => t + v, 0);
const strip = s => [10, 20, 50].find(q => q >= total(s));

// m12b-6: heights above the base line a, with the sign of the sine.
const tall = (s, which) => (which !== 'c' ? s.b * Math.sin(rad(s.B)) : 0) + (which !== 'b' ? s.c * Math.sin(rad(s.C)) : 0);
const along = (s, which) => (which !== 'c' ? s.b * Math.cos(rad(s.B)) : 0) + (which !== 'b' ? s.c * Math.cos(rad(s.C)) : 0);

// m12b-7
const PLACES = { 'On the semicircle': 1, Inside: 0.7, Outside: 1.25 }, spot = s => { const a = rad(180 - 18 * s.at), d = s.R * PLACES[s.place]; return [d * Math.cos(a), d * Math.sin(a)]; };

// m12b-8: pegs on a 5 by 5 board, foot at [x, y]. The board turns about its middle.
const FEET = { A: [0, 1], B: [4, 1], C: [4, 4], D: [1, 5] }, PAIRS = { 'A and B': 'AB', 'A and C': 'AC', 'B and D': 'BD', 'C and D': 'CD' };
const top = (s, n) => [FEET[n][0] - 2.5, FEET[n][1] - 2.5, s.tall[n]], ends = s => [...PAIRS[s.pair]].map(n => top(s, n)).sort((a, b) => a[2] - b[2]);
const seen = s => { const [a, b] = ends(s).map(onPage(s)); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
const gapOf = s => { const [a, b] = ends(s); return size(go(b, -1, a)); };

// m12b-9: plane with unit normal n at distance d from O.
const bead = s => [s.x, s.y, s.drop ? (s.d - s.n[0] * s.x - s.n[1] * s.y) / s.n[2] : s.z];

// m12b-10 and 11: planes by their equations, as [normal, right-hand side].
const FIRST = { 'x + 2y + 2z = 6': [[1, 2, 2], 6], '2x + 3y + 6z = 7': [[2, 3, 6], 7], 'x + y = 2': [[1, 1, 0], 2] }, SECOND = { '2x − y + 2z = 3': [[2, -1, 2], 3], 'x − 2y + 2z = 1': [[1, -2, 2], 1], 'z = 1': [[0, 0, 1], 1] };
const cosine = (p, q) => Math.abs(dot(FIRST[p][0], SECOND[q][0])) / size(FIRST[p][0]) / size(SECOND[q][0]);
const away = s => { const [n, d] = FIRST[s.plane]; return (dot(n, [s.x, s.y, s.z]) - d) / size(n); };

// m12b-12 and jm-11: beads P and Q on two straight rods that do not meet. The rods come closest at p0 and q0, h apart, and make the angle phi.
const thread = s => { const a = s.p - s.p0, b = s.q - s.q0; return Math.sqrt(s.h ** 2 + a * a + b * b - 2 * a * b * Math.cos(rad(s.phi))); };
export const skew = ({ begin, info, ...lab }) => {
  let page;
  return {
    setup: r => (page = { p: 0, q: 0, turn: 25, tilt: 25, ...begin(r) }), controls: [{ key: 'p', label: 'Bead P', min: 0, max: 8, step: 1, unit: 'cm' }, { key: 'q', label: 'Bead Q', min: 0, max: 8, step: 1, unit: 'cm' }, ...VIEW],
    draw: (k, s) => {
      const X = k.space(280, 222, 28, s.turn, s.tilt), one = q => [q - s.p0, 0, -s.h / 2], two = q => [(q - s.q0) * Math.cos(rad(s.phi)), (q - s.q0) * Math.sin(rad(s.phi)), s.h / 2];
      for (const [f, color, name] of [[one, k.C.blue, 'Rod 1'], [two, k.C.green, 'Rod 2']]) { k.line(...X(f(-0.6)), ...X(f(8.6)), { color, w: 4 }); for (let i = 0; i <= 8; i++) { const [x, y] = X(f(i)); k.circle(x, y, 3, { fill: k.C.white, w: 1 }); if (i % 4 === 0) k.text(i, x, y + 16, { size: 14, align: 'center', color }); } k.text(name, X(f(8.6))[0] + 8, X(f(8.6))[1] - 12, { size: 15, color }); }
      const [P, Q] = [X(one(s.p)), X(two(s.q))]; k.line(...P, ...Q, { color: k.C.red, w: 2.5 }); k.circle(...P, 7, { fill: k.C.blue }); k.circle(...Q, 7, { fill: k.C.green }); k.text('P', P[0] - 14, P[1] - 12, { bold: true, align: 'center' }); k.text('Q', Q[0] - 14, Q[1] - 12, { bold: true, align: 'center' });
      k.text('Length of the thread PQ (cm)', 660, 40, { align: 'center', size: 16 }); k.eyepiece(660, 150, 92, thread(s), { step: 0.02, big: 0.1 }); info(s).forEach((t, i) => k.text(t, 545, 290 + i * 28, { size: 16 }));
    },
    columns: [{ key: 'p', label: 'P at', unit: 'cm', from: s => s.p }, { key: 'q', label: 'Q at', unit: 'cm', from: s => s.q }, { key: 'd', label: 'PQ', unit: 'cm', read: s => near(thread(s), 0.01), tol: 0.02 }, { key: 'd2', label: 'PQ²', unit: 'cm²', calc: q => q.d ** 2, dp: 2 }],
    unique: true, rows: 6, trials: [[0, 0], [8, 0], [0, 8], [8, 8], null, [4, 0]].map(v => ({ set: v ? { p: v[0], q: v[1] } : { get p() { return page.p0; }, get q() { return page.q0; } } })), ...lab,
  };
};
export const closest = rows => rows.reduce((a, b) => (b.d < a.d ? b : a));

// m12b-13: events for a red and a blue die.
const EVENTS = { 'Sum is 8': (a, b) => a + b === 8, 'Sum is 10 or more': (a, b) => a + b >= 10, 'Both dice show the same': (a, b) => a === b, 'At least one 5': (a, b) => a === 5 || b === 5 }, KNOWN = { 'Red die shows 4': a => a === 4, 'Red die is even': a => a % 2 === 0, 'Sum is even': (a, b) => (a + b) % 2 === 0, 'Sum is more than 6': (a, b) => a + b > 6 };
const throws = f => [1, 2, 3, 4, 5, 6].flatMap(a => [1, 2, 3, 4, 5, 6].filter(b => f(a, b)).map(b => [a, b])).length;

export default [
  {
    id: 'm12b-1',
    aim: 'Find the greatest and the least value of a function on three different closed intervals.',
    needs: ['Curve on graph paper', 'Two gates that mark the ends of the interval', 'Reading lens for the y scale'],
    idea: 'A continuous function on a closed interval a ≤ x ≤ b always has a greatest and a least value there. Each of them is found either at an end of the interval or at a turning point inside it. So only a few points need checking.',
    steps: ['Choose an interval. The gates close off the rest of the curve.', 'Move the point to each end and read the height in the close-up.', 'Move it to every turning point between the gates and read again.', 'Say what kind of point each one is.', 'Do this for all three intervals, then pick out the greatest and the least height in each.'],
    care: ['A turning point is not always the greatest or least value. Compare it with both ends.', 'Points outside the gates do not count, even if they are higher.'],
    setup: r => { const [p, q] = r([[-1.5, 1], [-1, 1.5]]), sign = r([1, -1]); return { part: '−2 to 2', x: 0, p, q, sign, base: sign > 0 ? r(2, 2.2, 0.1) : r(3.9, 4.1, 0.1) }; },
    controls: [{ key: 'part', label: 'Interval for x', options: Object.keys(PARTS) }, { key: 'x', label: 'x of the point', min: -2, max: 3, step: 0.5 }],
    draw: (k, s) => {
      const [a, b] = PARTS[s.part], y = road(s, s.x), g = k.graph(55, 30, 450, 360, { xmin: -2, xmax: 3, ymin: 0, ymax: 6, nx: 5, ny: 6, xlabel: 'x' });
      for (const [u, v] of [[-2, a], [b, 3]]) if (v > u) k.rect(g.X(u), 30, g.X(v) - g.X(u), 360, { fill: '#d9d4c8', color: null });
      g.plot(x => road(s, x), { color: k.C.faint }); g.plot(x => road(s, x), { w: 3 }, a, b);
      for (const v of [a, b]) k.line(g.X(v), 30, g.X(v), 390, { color: k.C.green, w: 5 });
      k.line(55, g.Y(y), g.X(s.x), g.Y(y), { color: k.C.red, w: 1, dash: [5, 4] }); g.dot(s.x, y, { r: 6 });
      k.eyepiece(660, 175, 105, y, { step: 0.02, big: 0.1 }); k.text('Close-up of the y scale', 660, 304, { align: 'center' });
      k.line(560, 350, 560, 380, { color: k.C.green, w: 5 }); k.text('Gate at an end of the interval', 575, 365, { size: 15 });
    },
    columns: [
      { key: 'part', label: 'Interval', from: s => s.part },
      { key: 'x', label: 'x', from: s => s.x },
      { key: 'y', label: 'Height f(x)', read: s => near(road(s, s.x), 0.02), tol: 0.02, when: s => (s.x >= PARTS[s.part][0] && s.x <= PARTS[s.part][1]) || 'This point is outside the gates. Move it into the interval.' },
      { key: 'kind', label: 'Kind of point', pick: ['End', 'Turning point', 'Neither'], read: s => (PARTS[s.part].includes(s.x) ? 'End' : s.x === s.p || s.x === s.q ? 'Turning point' : 'Neither') },
    ],
    unique: true,
    rows: 10,
    results: [
      { ask: 'Greatest value for x from −2 to 2', from: rows => Math.max(...inPart(rows, '−2 to 2')), true: s => Math.max(...extremes(s, '−2 to 2')), tol: 0.02 },
      { ask: 'Least value for x from −2 to 2', from: rows => Math.min(...inPart(rows, '−2 to 2')), true: s => Math.min(...extremes(s, '−2 to 2')), tol: 0.02 },
      { ask: 'Greatest value for x from 0 to 3', from: rows => Math.max(...inPart(rows, '0 to 3')), true: s => Math.max(...extremes(s, '0 to 3')), tol: 0.02 },
      { ask: 'Least value for x from −2 to 0', from: rows => Math.min(...inPart(rows, '−2 to 0')), true: s => Math.min(...extremes(s, '−2 to 0')), tol: 0.02 },
      { ask: 'Where can the greatest value on a closed interval be?', pick: ['Only at a turning point', 'Only at an end', 'At a turning point or at an end'], answer: () => 'At a turning point or at an end' },
    ],
    why: 'The same curve gives different answers when the interval changes. Between the ends and the turning points the curve only rises or only falls, so no other point can be the greatest or the least. That is why the method of checking a few points works.',
    trials: [['−2 to 2', [-2, -1.5, -1, 1, 1.5, 2]], ['0 to 3', [0, 1, 1.5, 3]], ['−2 to 0', [-2, -1.5, -1, 0]]].flatMap(([part, list]) => list.map(x => ({ set: { part, x } }))),
    viva: [
      ['What if the ends are left out of the interval?', 'Then a greatest or least value may not exist. For y = x on 0 < x < 1 there is neither.'],
      ['Can the greatest value occur at two places?', 'Yes. A curve can reach the same height at two points. The value is one, the places are two.'],
      ['How do you find the turning points without a graph?', "Solve f'(x) = 0 and keep the solutions inside the interval."],
    ],
  },
  {
    id: 'm12b-2',
    aim: 'Cut equal squares from the corners of a sheet, fold an open box, and find the cut that gives the greatest volume.',
    needs: ['One square and one long rectangular sheet of card', 'Scissors and tape', 'Fine dry sand', 'Measuring cylinder'],
    idea: 'If squares of side x are cut from a sheet L by B, the box has length L − 2x, breadth B − 2x and height x. So V = x(L − 2x)(B − 2x). A very small cut makes a flat box and a very large cut makes a narrow one, so the best cut lies in between.',
    steps: ['Choose a sheet and the side x of the squares.', 'The box is filled level with sand, and the sand is poured into the cylinder. Read its volume.', 'Check which cylinder is used: one small part is 10 mL on the 500 mL cylinder and 20 mL on the 1500 mL cylinder.', 'Try at least five cuts for each sheet, close together near the highest volume.', 'Plot V against x, and find the best cut for each sheet.'],
    care: ['1 mL of sand fills 1 cm³. Level the sand before you read.', 'The cut must be less than half of the shorter side, or nothing is left for the base.'],
    setup: r => ({ name: 'Square sheet', x: 1, sheets: { 'Square sheet': r([[21, 21], [24, 24], [27, 27]]), 'Long sheet': r([[16, 10], [24, 9], [24, 15]]) } }),
    controls: [{ key: 'name', label: 'Sheet', options: ['Square sheet', 'Long sheet'] }, { key: 'x', label: 'Side of each cut square', min: 0.5, max: 6, step: 0.5, unit: 'cm' }],
    draw: (k, s) => {
      const [L, B] = sheet(s), px = 9.5, x0 = 20, y0 = 90, e = s.x * px, w = L * px, h = B * px, ok = 2 * s.x < B, J = jar(s), V = volume(s);
      k.text(`Sheet: ${L} cm by ${B} cm`, x0, 60, { bold: true }); k.rect(x0, y0, w, h, { fill: '#fbe9c6' });
      if (ok) {
        for (const X of [x0, x0 + w - e]) for (const Y of [y0, y0 + h - e]) k.rect(X, Y, e, e, { fill: k.C.paper, dash: [4, 4], color: k.C.red });
        k.rect(x0 + e, y0 + e, w - 2 * e, h - 2 * e, { dash: [6, 5], color: k.C.soft });
        const P = k.space(455, 340, 6.4, 30, 28), a = L / 2 - s.x, b = B / 2 - s.x, box = [[-a, -b], [a, -b], [a, b], [-a, b]], side = (i, o) => { const [p, q] = [box[i], box[(i + 1) % 4]]; k.poly([P([...p, 0]), P([...q, 0]), P([...q, s.x]), P([...p, s.x])], { close: true, ...o }); };
        k.poly(box.map(q => P([...q, 0])), { close: true, fill: '#f0d9a8' }); side(1, { fill: '#f6e3ba' }); side(2, { fill: '#f6e3ba' }); side(0, { fill: '#fbe9c6', alpha: 0.75 }); side(3, { fill: '#fbe9c6', alpha: 0.75 });
        k.text('Folded box', 455, 420, { align: 'center' });
      } else k.text('Nothing is left for the base.', 455, 300, { align: 'center', color: k.C.red });
      k.rect(665, 26, 92, 368, { fill: k.C.glass, r: 4 }); k.rect(645, 394, 132, 12, { fill: k.C.metal, r: 3 });
      const at = q => 390 - (q / J.max) * 345; if (V) k.rect(667, at(V), 88, 392 - at(V), { fill: '#d9b36c', color: null });
      k.scale(667, 45, 345, 0, J.max, { vertical: true, step: J.step, big: J.big, body: null }); k.text(`Sand in a ${J.max} mL cylinder`, 790, 428, { align: 'right' });
    },
    columns: [
      { key: 'name', label: 'Sheet', from: s => s.name },
      { key: 'x', label: 'Cut x', unit: 'cm', from: s => s.x },
      { key: 'V', label: 'Volume of sand', unit: 'cm³', read: s => near(volume(s), jar(s).step / 2), tol: 15, when: s => volume(s) > 0 || 'This cut leaves no base. Make it smaller.' },
    ],
    unique: true,
    rows: 10,
    graph: { x: 'x', y: 'V', fit: 'none' },
    results: ['Square sheet', 'Long sheet'].map(name => ({ ask: `Best cut for the ${name.toLowerCase()}`, unit: 'cm', from: rows => { const p = rows.filter(r => r.name === name); return p.length < 3 ? NaN : peak(p, 'x', 'V', 1).x; }, true: s => bestCut(s.sheets[name]), tol: 0.08 })).concat([
      { ask: 'What decides the best cut?', pick: ['It is always 3 cm', 'The length and breadth of the sheet', 'Only the area of the sheet'], answer: () => 'The length and breadth of the sheet' },
    ]),
    why: "For a square sheet of side a the best cut is a/6. For a sheet L by B, V'(x) = 0 gives x = (L + B − √(L² + B² − LB))/6. The other solution is too large to leave a base.",
    trials: [['Square sheet', [1, 2, 3, 3.5, 4, 4.5, 5, 5.5]], ['Long sheet', [1, 1.5, 2, 2.5, 3, 3.5, 4]]].flatMap(([name, list]) => list.map(x => ({ set: { name, x } }))),
    viva: [
      ['For what values of x does V = x(L − 2x)(B − 2x) make sense?', 'Only for 0 < x < B/2, where B is the shorter side.'],
      ['How do you check that the cut gives a greatest and not a least volume?', "V'(x) changes from positive to negative there, or V''(x) is negative."],
      ['Why is the graph zero at both ends?', 'With no cut the box has no height, and with a cut of B/2 it has no breadth.'],
    ],
  },
  {
    id: 'm12b-3',
    aim: 'Watch a rectangle whose length shrinks while its breadth grows, and find the moment when its area is greatest.',
    needs: ['Rectangle with sliding sides on centimetre squares', 'Rulers along the length and the breadth', 'Timer'],
    idea: 'After t minutes the length is L − pt and the breadth is B + qt, so A = (L − pt)(B + qt). At first the growing breadth wins and later the shrinking length wins. The area is greatest when dA/dt = 0.',
    steps: ['Read the length and the breadth at the start, when t = 0.', 'Run the timer for 1 minute. The sides move at the given rates.', 'Read both rulers again and write them down.', 'Go on to at least 8 minutes.', 'Plot area against time and find the top of the curve.'],
    care: ['Read the length on the lower ruler and the breadth on the upright one.', 'The timer runs fast here: 1 minute passes in half a second.'],
    setup: r => { const [L, B, p, q] = r([[16, 6, 1, 1], [18, 6, 1, 1], [20, 6, 1, 1], [18, 6, 1.5, 1], [20, 6, 1, 0.5], [18, 5, 1, 0.5]]); return { L, B, p, q, t: 0, end: 0 }; },
    controls: [
      { label: 'Run for 1 minute', act: s => { s.end += 1; }, when: s => s.t === s.end && s.end < 10 },
      { label: 'Start again', act: s => { s.t = s.end = 0; }, when: s => s.end > 0 },
    ],
    tick: (s, dt) => { s.t = Math.min(s.end, s.t + 2 * dt); },
    draw: (k, s) => {
      const px = 24, x = 60, y = 405, L = s.L - s.p * s.t, B = s.B + s.q * s.t;
      k.rect(x, y - B * px, L * px, B * px, { fill: k.C.water, color: null });
      for (let i = 0; i <= 20; i++) k.line(x + i * px, y - 16 * px, x + i * px, y, { color: k.C.faint, w: 1 }); for (let i = 0; i <= 16; i++) k.line(x, y - i * px, x + 20 * px, y - i * px, { color: k.C.faint, w: 1 });
      k.rect(x, y - B * px, L * px, B * px, { w: 3, color: k.C.ink });
      k.scale(x, y, 20 * px, 0, 20, { step: 0.5, big: 1 }); k.scale(x, y - 16 * px, 16 * px, 0, 16, { vertical: true, step: 0.5, big: 1, side: -1 });
      k.text('Timer', 680, 60, { align: 'center' }); k.digital(680, 95, s.t.toFixed(1), 'min');
      k.text('Length shrinks', 680, 170, { align: 'center' }); k.text(`${s.p} cm every minute`, 680, 193, { align: 'center', bold: true }); k.text('Breadth grows', 680, 235, { align: 'center' }); k.text(`${s.q} cm every minute`, 680, 258, { align: 'center', bold: true });
      k.text('Rulers are in cm', 680, 310, { align: 'center' });
    },
    columns: [
      { key: 't', label: 'Time t', unit: 'min', from: s => +s.t.toFixed(1) },
      { key: 'L', label: 'Length', unit: 'cm', read: s => near(s.L - s.p * s.t, 0.5), tol: 0.25, when: s => s.t === s.end || 'Wait until the timer stops.' },
      { key: 'B', label: 'Breadth', unit: 'cm', read: s => near(s.B + s.q * s.t, 0.5), tol: 0.25 },
      { key: 'A', label: 'Area', unit: 'cm²', calc: r => r.L * r.B, dp: 1 },
    ],
    unique: true,
    rows: 8,
    graph: { x: 't', y: 'A', fit: 'smooth' },
    results: [
      { ask: 'Time when the area is greatest', unit: 'min', from: rows => peak(rows, 't', 'A', 10).x, true: s => (s.L * s.q - s.B * s.p) / (2 * s.p * s.q), tol: 0.04 },
      { ask: 'Greatest area', unit: 'cm²', from: rows => peak(rows, 't', 'A', 10).y, true: s => (s.L * s.q + s.B * s.p) ** 2 / (4 * s.p * s.q), tol: 0.02 },
      { ask: 'What is true at that moment?', pick: ['The area gained each minute equals the area lost', 'The length stops shrinking', 'The rectangle has no area'], answer: () => 'The area gained each minute equals the area lost' },
    ],
    why: 'Setting dA/dt = 0 gives t = (Lq − Bp)/(2pq). At that moment the strip gained by the growing breadth, q × length, is as large as the strip lost by the shrinking length, p × breadth. If both rates are the same, the rectangle is a square then.',
    trials: [{}, ...Array.from({ length: 9 }, () => ({ do: ['Run for 1 minute'], wait: 1 }))],
    viva: [
      ['When would the area only fall from the start?', 'When Lq is not more than Bp. Then the loss is already as large as the gain at t = 0.'],
      ['When does the area become zero?', 'When the length becomes 0, at t = L/p.'],
      ['Why is the graph of area against time a parabola?', 'A = (L − pt)(B + qt) is a quadratic in t, and the t² term is −pq, so it opens downwards.'],
    ],
  },
  {
    id: 'm12b-4',
    aim: 'Make rectangles from one loop of string, and find which one encloses the greatest area.',
    needs: ['Pin board with pins 1 cm apart', 'Closed loop of string', 'Rulers along the edges'],
    idea: 'All rectangles made with the same loop have the same perimeter P. If the length is x, the breadth is P/2 − x, and the area is A = x(P/2 − x). The question is which x makes this largest.',
    steps: ['Choose a length. The loop is pulled tight around four pins.', 'Read the breadth on the upright ruler.', 'Count the squares inside the string. A quick way is to count one row and the number of rows.', 'Record at least seven rectangles.', 'Plot area against length and find the top of the curve.'],
    care: ['Pull the string tight every time, or the perimeter changes.', 'Count squares, not pins. A side with 7 pins is only 6 cm long.'],
    setup: r => ({ L: 3, half: r([12, 14, 16, 18]) }),
    controls: [{ key: 'L', label: 'Length', min: 2, max: 11, step: 1, unit: 'cm' }],
    draw: (k, s) => {
      const px = 22, x = 70, y = 405, B = s.half - s.L;
      k.rect(x, y - 17 * px, 14 * px, 17 * px, { fill: '#f3e6cd', color: null }); k.rect(x, y - B * px, s.L * px, B * px, { fill: '#cfe6d6', color: null });
      for (let i = 0; i <= 14; i++) k.line(x + i * px, y - 17 * px, x + i * px, y, { color: '#d8cdb4', w: 1 }); for (let i = 0; i <= 17; i++) k.line(x, y - i * px, x + 14 * px, y - i * px, { color: '#d8cdb4', w: 1 });
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 17; j++) k.circle(x + i * px, y - j * px, 2, { fill: k.C.soft, color: null });
      k.rect(x, y - B * px, s.L * px, B * px, { color: k.C.red, w: 3 });
      k.scale(x, y, 14 * px, 0, 14, { step: 0.5, big: 2 }); k.scale(x, y - 17 * px, 17 * px, 0, 17, { vertical: true, step: 0.5, big: 1, side: -1 });
      k.label('Loop of string', 480, 90, x + s.L * px, y - B * px); k.text('The same loop is used for', 480, 170); k.text('every rectangle.', 480, 193); k.text('One small square is 1 cm².', 480, 235); k.text('Rulers are in cm.', 480, 258);
    },
    columns: [
      { key: 'L', label: 'Length', unit: 'cm', from: s => s.L },
      { key: 'B', label: 'Breadth', unit: 'cm', read: s => s.half - s.L, tol: 0.2 },
      { key: 'P', label: 'Perimeter', unit: 'cm', calc: r => 2 * (r.L + r.B), dp: 0 },
      { key: 'A', label: 'Squares counted', unit: 'cm²', read: s => s.L * (s.half - s.L), tol: 1 },
    ],
    unique: true,
    rows: 7,
    graph: { x: 'L', y: 'A', fit: 'smooth' },
    results: [
      { ask: 'Length of the rectangle with the greatest area', unit: 'cm', from: rows => rows.reduce((a, b) => (b.A > a.A ? b : a)).L, true: s => s.half / 2, tol: 0.02 },
      { ask: 'What shape is this rectangle?', pick: ['A long thin rectangle', 'A square', 'A rectangle twice as long as it is broad'], answer: () => 'A square' },
      { ask: 'Greatest area this loop can enclose as a rectangle', unit: 'cm²', from: rows => Math.max(...rows.map(r => r.A)), true: s => s.half ** 2 / 4, tol: 0.02 },
    ],
    why: "A'(x) = P/2 − 2x is 0 when x = P/4, which is a square. You can also see it without calculus: if one side is d longer than P/4 and the other d shorter, the area is (P/4)² − d², always less than that of the square.",
    trials: [3, 4, 5, 6, 7, 8, 9, 10].map(L => ({ set: { L } })),
    viva: [
      ['Which rectangle of a given area has the least perimeter?', 'Again the square. The two facts are two sides of the same rule.'],
      ['If the loop need not be a rectangle, which shape encloses most?', 'A circle encloses more than any other shape with the same perimeter.'],
      ['Why is the graph the same on both sides of its top?', 'Lengths x and P/2 − x give the same rectangle turned on its side.'],
    ],
  },
  {
    id: 'm12b-5',
    aim: 'Find the area under a curve from x = 0 to x = 4 by adding thinner and thinner rectangles.',
    needs: ['Curve on graph paper', 'Paper rectangles of equal width', 'Long scale'],
    idea: 'Cut the interval into n equal parts of width h = 4/n and stand a rectangle on each. Their total area is h × (sum of the heights). As n grows, this sum comes to a fixed number, the definite integral of f from 0 to 4.',
    steps: ['Choose n, and rectangles that stay below the curve.', 'The rectangles are laid end to end under the graph. Read the sum of their heights on the long scale.', 'The table multiplies this sum by the width h.', 'Do the same with rectangles that reach above the curve.', 'Repeat for at least three values of n, up to n = 20.', 'The true area lies between the two sums. Find it from the sums with the largest n.'],
    care: ['The long scale changes with n. Check what one small part is worth before you read.', 'Lower rectangles use the height at the left edge, and upper ones the height at the right edge. This is right only because the curve rises.'],
    setup: r => ({ n: 4, kind: 'Below the curve', low: r([0.4, 0.6, 0.8, 1]), bend: r([0.1, 0.15, 0.2]) }),
    controls: [{ key: 'n', label: 'Number of rectangles n', options: [2, 4, 5, 10, 20] }, { key: 'kind', label: 'Rectangles', options: ['Below the curve', 'Above the curve'] }],
    draw: (k, s) => {
      const g = k.graph(60, 24, 520, 270, { xmin: 0, xmax: 4, ymin: 0, ymax: 5, nx: 4, ny: 5 }), tint = ['#bcd9ee', '#f4d9a6'], max = strip(s), at = q => 60 + (q / max) * 700, w = 4 / s.n; let sum = 0;
      heights(s).forEach((h, i) => { k.rect(g.X(i * w), g.Y(h), g.X(w) - g.X(0), g.Y(0) - g.Y(h), { fill: tint[i % 2], w: 1 }); k.rect(at(sum), 350, at(sum + h) - at(sum), 26, { fill: tint[i % 2], w: 1 }); sum += h; });
      g.plot(x => curve(s, x), { w: 3 }); k.scale(60, 378, 700, 0, max, { step: max / 100, big: max / 10 });
      k.text('y = f(x)', 605, 60, { color: k.C.ink, bold: true }); k.text(`n = ${s.n}`, 605, 95); k.text(s.kind, 605, 122);
      k.text('Heights laid end to end', 60, 334); k.text('Sum of the heights', 760, 430, { align: 'right' });
    },
    columns: [
      { key: 'n', label: 'n', from: s => s.n },
      { key: 'kind', label: 'Rectangles', from: s => s.kind },
      { key: 'h', label: 'Width h = 4/n', from: s => 4 / s.n },
      { key: 'sum', label: 'Sum of the heights', read: s => near(total(s), strip(s) / 200), tol: 0.25 },
      { key: 'A', label: 'Total area', calc: r => r.h * r.sum, dp: 2 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'h', y: 'A', fit: 'none' },
    results: [
      { ask: 'Area under the curve from 0 to 4', from: rows => { const n = Math.max(...rows.map(r => r.n)), of = kind => mean(rows.filter(r => r.n === n && r.kind === kind).map(r => r.A)); return (of('Below the curve') + of('Above the curve')) / 2; }, true: s => 4 * s.low + (s.bend * 64) / 3, tol: 0.02 },
      { ask: 'What happens to the two sums as n grows?', pick: ['Both keep growing', 'They come closer to the same number', 'They become zero'], answer: () => 'They come closer to the same number' },
    ],
    why: 'The difference between the two sums is only h × (f(4) − f(0)), because all the other rectangles are shared. It goes to 0 with h, so both sums are squeezed to one number. For f(x) = p + qx² this number is 4p + 64q/3, which is what integration gives.',
    trials: [2, 4, 10, 20].flatMap(n => ['Below the curve', 'Above the curve'].map(kind => ({ set: { n, kind } }))),
    viva: [
      ['Why does one kind of sum come out too small?', 'Each lower rectangle leaves a small gap under the curve. The sum of the gaps shrinks as n grows.'],
      ['Which rectangles are below the curve if it falls from left to right?', 'Those that use the height at the right edge.'],
      ['Can a definite integral be negative?', 'Yes. Where the curve is below the x axis the heights are negative.'],
    ],
  },
  {
    id: 'm12b-6',
    aim: 'Show by measuring areas that a × (b + c) = a × b + a × c.',
    needs: ['Three upright rulers with zero on the base line', 'Strips for the vectors a, b and c', 'Set square'],
    idea: 'The size of a × b is the area of the parallelogram on a and b, which is base × height. Its direction is at right angles to both. Here all three vectors lie in the page, so a × b points out of the page if b is above a, and into the page if b is below a. We count the second kind as negative.',
    steps: ['Set the length of a and the directions of b and c.', 'Read the height of each parallelogram from the base line. If it lies below the base line, write a minus sign.', 'The table multiplies each height by the length of a.', 'Take at least six settings. In two of them put c below the base line.', 'Plot the third area against the sum of the first two.'],
    care: ['Read the height straight up from the base line, not along the sloping side.', 'One small part of these rulers is 0.2 cm. Read to 0.1 cm.'],
    setup: r => ({ a: 3, B: 60, C: 100, b: r(3, 4.4, 0.1), c: r(2, 3, 0.1) }),
    controls: [{ key: 'a', label: 'Length of a', min: 2, max: 4, step: 0.5, unit: 'cm' }, { key: 'B', label: 'Direction of b', min: 40, max: 90, step: 10, unit: '°' }, { key: 'C', label: 'Direction of c', min: -50, max: 120, step: 10, unit: '°' }],
    draw: (k, s) => {
      const px = 24, y = 280;
      k.line(0, y, k.W, y, { color: k.C.soft, w: 1, dash: [6, 5] });
      [['b', 52, 'a and b', '#bcd9ee'], ['c', 300, 'a and c', '#f4d9a6'], ['sum', 540, 'a and b + c', '#cfe6d6']].forEach(([which, x, name, fill]) => {
        const h = tall(s, which) * px, d = along(s, which) * px, o = x + (which === 'c' ? 62 : 24), w = s.a * px;
        k.scale(x, y - 8 * px, 11 * px, -3, 8, { vertical: true, step: 0.2, big: 1, side: -1 });
        k.poly([[o, y], [o + w, y], [o + w + d, y - h], [o + d, y - h]], { close: true, fill, w: 1 }); k.line(x, y - h, o + d + w, y - h, { color: k.C.red, w: 1, dash: [5, 4] });
        if (which === 'sum') { const e = along(s, 'b') * px, f = tall(s, 'b') * px; k.arrow(o, y, o + e, y - f, { color: k.C.blue, w: 1.5 }); k.arrow(o + e, y - f, o + d, y - h, { color: k.C.orange, w: 1.5 }); }
        k.arrow(o, y, o + w, y, { w: 3 }); k.arrow(o, y, o + d, y - h, { color: { b: k.C.blue, c: k.C.orange, sum: k.C.green }[which], w: 3 });
        k.text(name, x + 90, 40, { bold: true, align: 'center' });
      });
      k.text('Dark arrow: a', 52, 410, { color: k.C.ink }); k.text('Blue: b', 220, 410, { color: k.C.blue }); k.text('Orange: c', 340, 410, { color: k.C.orange }); k.text('Green: b + c', 470, 410, { color: k.C.green }); k.text('Rulers are in cm', 640, 410);
    },
    columns: [
      { key: 'a', label: 'a', unit: 'cm', from: s => s.a },
      { key: 'dir', label: 'Directions of b, c', from: s => `${s.B}°, ${String(s.C).replace('-', '−')}°` },
      ...[['b', 'Height for b'], ['c', 'Height for c'], ['sum', 'Height for b + c']].map(([key, label]) => ({ key, label, unit: 'cm', read: s => near(tall(s, key), 0.1) + 0, tol: 0.15 })),
      { key: 'two', label: 'a × b + a × c', unit: 'cm²', calc: r => r.a * (r.b + r.c), dp: 1 },
      { key: 'one', label: 'a × (b + c)', unit: 'cm²', calc: r => r.a * r.sum, dp: 1 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'two', y: 'one', fit: 'origin' },
    results: [
      { ask: 'Slope of the graph of a × (b + c) against a × b + a × c', from: (rows, line) => line.m, true: () => 1, tol: 0.03 },
      { ask: 'If c lies below the base line, a × c points', pick: ['into the page', 'out of the page', 'along a'], answer: () => 'into the page' },
    ],
    why: 'All three parallelograms stand on the same base a. The height of b + c is the height of b plus the height of c, so the areas add too. This proves the rule for vectors in one plane. It is also true in space, which this drawing does not show.',
    trials: [[3, 60, 100], [4, 40, 60], [2, 90, 30], [3.5, 70, -30], [4, 50, -50], [2.5, 80, 120], [3, 40, 0]].map(([a, B, C]) => ({ set: { a, B, C } })),
    viva: [
      ['Is a × b the same as b × a?', 'No. They have the same size but opposite directions, so a × b = −(b × a).'],
      ['What is a × c if c is parallel to a?', 'The zero vector, because the parallelogram has no height.'],
      ['Does the sideways lean of b change the area?', 'No. Only the height above a matters. Sliding the top edge along itself keeps the area.'],
    ],
  },
  {
    id: 'm12b-7',
    aim: 'Use vectors to show that the angle in a semicircle is a right angle, and see what happens inside and outside it.',
    needs: ['Semicircle on graph paper with its centre at O', 'Moving point P', 'Two strings from P to the ends of the diameter'],
    idea: 'Let the diameter end at A(−r, 0) and B(r, 0), and let P be (x, y). Then PA · PB = (−r − x)(r − x) + y² = x² + y² − r². Two vectors are perpendicular when their dot product is 0. A positive product means an acute angle and a negative one an obtuse angle.',
    steps: ['Read the radius r from the x axis at B. It is also filled in for you in the table.', 'Put P on the semicircle and read x and y from the axes.', 'Let the table work out PA · PB and the angle between PA and PB.', 'Take at least four positions on the semicircle.', 'Then take two positions inside and two outside.'],
    care: ['x is negative on the left of O. Keep the sign.', 'Read to half a small square, 0.1. Because of this the dot product comes out near 0, not exactly 0.'],
    setup: r => ({ place: 'On the semicircle', at: 3, R: r([4, 4.4, 4.6, 5]) }),
    controls: [{ key: 'place', label: 'Put P', options: Object.keys(PLACES) }, { key: 'at', label: 'Position of P, left to right', min: 1, max: 9, step: 1 }],
    draw: (k, s) => {
      const [x, y] = spot(s), g = k.graph(60, 25, 624, 364, { xmin: -6, xmax: 6, ymin: 0, ymax: 7, nx: 12, ny: 7, xlabel: 'x' }), thin = { color: '#e4e9ee', w: 1 };
      for (let i = 1; i < 60; i++) if (i % 5) k.line(60 + i * 10.4, 25, 60 + i * 10.4, 389, thin); for (let i = 1; i < 35; i++) if (i % 5) k.line(60, 25 + i * 10.4, 684, 25 + i * 10.4, thin);
      k.line(g.X(0), 25, g.X(0), 389); k.line(60, 389, 684, 389); k.arc(g.X(0), g.Y(0), s.R * 52, 180, 360, { color: k.C.ink, w: 3 });
      k.line(g.X(x), g.Y(y), g.X(x), 389, { color: k.C.soft, w: 1, dash: [5, 4] }); k.line(g.X(x), g.Y(y), 60, g.Y(y), { color: k.C.soft, w: 1, dash: [5, 4] });
      for (const [t, q] of [['A', -s.R], ['B', s.R]]) { k.arrow(g.X(x), g.Y(y), g.X(q), g.Y(0), { color: k.C.red, w: 2.5 }); k.text(t, g.X(q) + (q < 0 ? -15 : 15), 374, { bold: true, align: 'center' }); }
      k.circle(g.X(x), g.Y(y), 6, { fill: k.C.red, color: null }); k.text('P', g.X(x) + (x < 0 ? -13 : 13), g.Y(y) - 13, { bold: true, align: 'center', color: k.C.red });
      k.text('1 small', 700, 60, { size: 15 }); k.text('square', 700, 80, { size: 15 }); k.text('is 0.2', 700, 100, { size: 15 });
    },
    columns: [
      { key: 'place', label: 'P is', from: s => s.place },
      { key: 'r', label: 'r', from: s => s.R },
      { key: 'x', label: 'x of P', read: s => near(spot(s)[0], 0.1) + 0, tol: 0.1 },
      { key: 'y', label: 'y of P', read: s => near(spot(s)[1], 0.1), tol: 0.1 },
      { key: 'dot', label: 'PA · PB', calc: q => q.x ** 2 + q.y ** 2 - q.r ** 2, dp: 1 },
      { key: 'angle', label: 'Angle APB', unit: '°', calc: q => deg(Math.acos((q.x ** 2 + q.y ** 2 - q.r ** 2) / (Math.hypot(q.r + q.x, q.y) * Math.hypot(q.r - q.x, q.y)))), dp: 0 },
    ],
    rows: 8,
    results: [
      { ask: 'Average angle APB when P is on the semicircle', unit: '°', from: rows => mean(rows.filter(r => r.place === 'On the semicircle').map(r => r.angle)), true: () => 90, tol: 0.02 },
      { ask: 'When P is inside the semicircle, PA · PB is', pick: ['positive and the angle is acute', 'negative and the angle is obtuse', 'zero and the angle is 90°'], answer: () => 'negative and the angle is obtuse' },
      { ask: 'When P is outside the semicircle, PA · PB is', pick: ['positive and the angle is acute', 'negative and the angle is obtuse', 'zero and the angle is 90°'], answer: () => 'positive and the angle is acute' },
    ],
    why: 'On the semicircle x² + y² = r², so the dot product is exactly 0 and the angle is 90° wherever P is. Inside, OP is shorter than r, so the product is negative. Outside, OP is longer and the product is positive.',
    trials: [['On the semicircle', [2, 4, 6, 7, 8]], ['Inside', [3, 6]], ['Outside', [2, 7]]].flatMap(([place, list]) => list.map(at => ({ set: { place, at } }))),
    viva: [
      ['Prove the result without coordinates.', 'With OA = −b, OB = b and OP = p, PA · PB = (−b − p) · (b − p) = |p|² − |b|², which is 0 since both are radii.'],
      ['Is the converse true?', 'Yes. If angle APB is 90°, then P lies on the circle with AB as diameter.'],
      ['Why is the dot product useful for right angles?', 'It contains cos θ, and cos 90° = 0. So a zero product shows a right angle at once.'],
    ],
  },
  {
    id: 'm12b-8',
    aim: 'Locate points in space, measure the straight distance between two of them, and confirm it with the distance formula.',
    needs: ['Board marked with x and y axes', 'Four pegs A, B, C and D of different heights', 'String', 'Ruler', 'Upright scale'],
    idea: 'A point in space needs three numbers: x and y on the board, and the height z. The distance between two points is √((x₂ − x₁)² + (y₂ − y₁)² + (z₂ − z₁)²). A string looks shorter when it points towards you or away from you, so it must be measured from the right side.',
    steps: ['Choose two pegs. A string joins their tops.', 'Look from straight above (90°). Count the squares between the feet along x and along y.', 'Look from the side (0°). Read the heights of the two tops on the upright scale and find their difference.', 'Turn the view until the string looks longest. Now it lies straight across your view, and the ruler shows its true length.', 'Compare the ruler with the formula. Do all four pairs.'],
    care: ['Write the differences without a sign. They are squared, so the sign does not matter.', 'If the ruler reading still grows when you turn the view, you are not there yet.'],
    setup: r => ({ pair: 'A and B', turn: 30, tilt: 25, tall: { A: r(0.5, 1.5, 0.5), B: r(2.5, 4, 0.5), C: r(1, 3.5, 0.5), D: r([0.5, 1, 3.5, 4]) } }),
    controls: [{ key: 'pair', label: 'String between', options: Object.keys(PAIRS) }, { ...VIEW[0], min: -90 }, VIEW[1]],
    draw: (k, s) => {
      const px = 46, oy = 248, P = k.space(420, oy, px, s.turn, s.tilt), on = (x, y, z = 0) => P([x - 2.5, y - 2.5, z]), names = [...PAIRS[s.pair]];
      k.poly([on(0, 0), on(5, 0), on(5, 5), on(0, 5)], { close: true, fill: '#f3e6cd' });
      for (let i = 0; i <= 5; i++) { k.line(...on(i, 0), ...on(i, 5), { color: '#cdbf9f', w: 1 }); k.line(...on(0, i), ...on(5, i), { color: '#cdbf9f', w: 1 }); if (s.tilt >= 20) { k.text(i, ...on(i, -0.35), { size: 14, align: 'center', color: k.C.blue }); if (i) k.text(i, ...on(-0.35, i), { size: 14, align: 'center', color: k.C.green }); } }
      if (s.tilt >= 20) { k.text('x', ...on(5.6, -0.35), { bold: true, align: 'center', color: k.C.blue }); k.text('y', ...on(-0.35, 5.6), { bold: true, align: 'center', color: k.C.green }); }
      for (const [n, [x, y]] of Object.entries(FEET)) k.line(...on(x, y), ...on(x, y, s.tall[n]), { w: 6, color: names.includes(n) ? k.C.brass : '#cbb98c' });
      const [a, b] = ends(s).map(P), L = seen(s);
      if (L > 0.3) k.inside(0, 0, k.W, k.H, () => ruler(k, ...a, deg(Math.atan2(b[1] - a[1], b[0] - a[0])), px, Math.ceil(L + 0.1)));
      k.line(...a, ...b, { color: k.C.red, w: 2.5 });
      for (const [n, [x, y]] of Object.entries(FEET)) { const q = on(x, y, s.tall[n]), main = names.includes(n); k.circle(...q, 5, { fill: main ? k.C.red : k.C.soft, color: null }); if (main) k.text(n, q[0], q[1] - 17, { bold: true, align: 'center', size: 19 }); }
      if (s.tilt === 0) { k.scale(110, oy - 5 * px, 5 * px, 0, 5, { vertical: true, step: 0.1, big: 1, side: -1 }); for (const q of [a, b]) k.line(110, q[1], ...q, { color: k.C.soft, w: 1, dash: [4, 5] }); k.text('Height z', 87, oy + 22, { align: 'center', size: 15 }); }
      else { k.text('The upright scale works', 20, 30, { size: 15 }); k.text('when you look from the side (0°).', 20, 50, { size: 15 }); }
      k.text('1 square and 1 ruler unit are 1 cm', 780, 432, { align: 'right', size: 15 });
    },
    columns: [
      { key: 'pair', label: 'Points', from: s => s.pair },
      ...['x', 'y', 'z'].map((q, i) => ({ key: q, label: `Difference in ${q}`, unit: 'cm', read: s => { const [a, b] = ends(s); return near(Math.abs(a[i] - b[i]), 0.1); }, tol: 0.1 })),
      { key: 'd', label: 'Distance by formula', unit: 'cm', calc: r => Math.hypot(r.x, r.y, r.z), dp: 2 },
      { key: 'L', label: 'Ruler reading', unit: 'cm', read: s => near(seen(s), 0.1), tol: 0.1, when: s => seen(s) > 0.994 * gapOf(s) || 'The string is not straight across your view yet. Look from the side and turn until the ruler reading is largest.' },
    ],
    unique: true,
    rows: 4,
    results: [
      ...['A and C', 'B and D'].map(pair => ({ ask: `Distance between ${pair}`, unit: 'cm', from: rows => rows.find(r => r.pair === pair)?.L ?? NaN, true: s => gapOf({ ...s, pair }), tol: 0.02 })),
      { ask: 'From other directions the string looks', pick: ['shorter than it is', 'longer than it is', 'sometimes shorter and sometimes longer'], answer: () => 'shorter than it is' },
    ],
    why: "The formula is Pythagoras' theorem used twice: first on the board, where the feet are √((Δx)² + (Δy)²) apart, and then in the upright triangle with height Δz. A view from the wrong side hides part of the length but can never add to it.",
    trials: [['A and B', 0], ['A and C', -35], ['B and D', 55], ['C and D', 20]].map(([pair, turn]) => ({ set: { pair, turn, tilt: 0 } })),
    viva: [
      ['Where is a point whose z coordinate is 0?', 'On the board, which is the xy plane.'],
      ['How far is (x, y, z) from the z axis?', '√(x² + y²), because only the distance on the board counts.'],
      ['How many octants are there?', 'Eight. The three coordinate planes cut space into eight parts.'],
    ],
  },
  {
    id: 'm12b-9',
    aim: 'Find the direction cosines of the normal to a plane and its distance from the origin, and write the plane as lx + my + nz = d.',
    needs: ['Sheet of card held as a plane', 'Rod through O at right angles to the sheet, marked in cm', 'Bead with three sliders for x, y and z', 'Set square'],
    idea: 'Let n be the unit vector (l, m, n) along the rod, and r the position of the bead. The shadow of r on the rod, dropped at right angles, has length r · n = lx + my + nz. Every point of the plane has the same shadow d, the distance of the plane from O. So r · n = d is the equation of the plane.',
    steps: ['Put the bead at (4, 0, 0). Read the shadow on the rod in the close-up. Divided by 4, it gives l.', 'Do the same at (0, 4, 0) for m and at (0, 0, 4) for n.', 'Now set x and y to 0, 1 or 2, and slide the bead to the plane. Read the shadow again.', 'Repeat at two more places on the plane, and compare the shadows.', 'Turn the view to see that the plane is at right angles to the rod.'],
    care: ['The bead is only on the plane after you press the button. Any slider moves it off again.', 'The rod is marked in true centimetres, so its marks look closer together when it leans away from you.'],
    setup: r => ({ x: 4, y: 0, z: 0, drop: false, turn: 20, tilt: 20, n: r([[2 / 3, 2 / 3, 1 / 3], [1 / 3, 2 / 3, 2 / 3], [2 / 3, 1 / 3, 2 / 3], [6 / 7, 2 / 7, 3 / 7], [2 / 7, 6 / 7, 3 / 7], [2 / 7, 3 / 7, 6 / 7]]), d: r(1.4, 2, 0.1) }),
    controls: [...['x', 'y', 'z'].map(q => ({ key: q, label: q, min: 0, max: 4, step: 1, unit: 'cm' })), { label: 'Slide the bead to the plane', act: s => { s.drop = true; }, when: s => { const z = bead({ ...s, drop: true })[2]; return !s.drop && z > -1 && z < 6.1; } }, ...VIEW],
    change: (s, key) => { if (key !== 'turn' && key !== 'tilt') s.drop = false; },
    draw: (k, s) => {
      const P = k.space(300, 330, 42, s.turn, s.tilt), O = [0, 0, 0], B = bead(s), p = dot(B, s.n), F = go(O, p, s.n), N = go(O, s.d, s.n), u = unit(cross(s.n, [0, 0, 1])), v = cross(s.n, u), side = unit(cross(s.n, [Math.sin(rad(s.turn)) * Math.cos(rad(s.tilt)), Math.cos(rad(s.turn)) * Math.cos(rad(s.tilt)), -Math.sin(rad(s.tilt))]));
      [[5, 0, 0], [0, 5, 0], [0, 0, 5]].forEach((e, i) => { k.arrow(...P(O), ...P(e), { color: k.C.soft, w: 1.5 }); k.text('xyz'[i], ...P(e.map(q => q * 1.07)), { color: k.C.soft, align: 'center', bold: true }); });
      k.poly([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => P(go(go(N, 2.6 * a, u), 2.6 * b, v))), { close: true, fill: '#9cc4e4', alpha: 0.45, color: k.C.blue, w: 1.5 });
      k.line(...P(O), ...P(go(O, 7, s.n)), { color: k.C.brass, w: 5 });
      for (let i = 0; i <= 28; i++) { const q = go(O, i / 4, s.n); k.line(...P(q), ...P(go(q, i % 4 ? 0.12 : 0.25, side)), { w: 1 }); if (i % 4 === 0 && i) k.text(i / 4, ...P(go(q, 0.5, side)), { size: 14, align: 'center' }); }
      k.line(...P([B[0], B[1], 0]), ...P(B), { color: k.C.green, w: 1.5, dash: [4, 4] }); k.line(...P(O), ...P(B), { color: k.C.ink, w: 2 }); k.line(...P(B), ...P(F), { color: k.C.red, w: 2, dash: [6, 4] });
      k.circle(...P(F), 4, { fill: k.C.red, color: null }); k.circle(...P(B), 8, { fill: k.C.orange });
      k.eyepiece(675, 170, 95, p, { step: 0.02, big: 0.1 }); k.text('Close-up of the rod where', 675, 288, { align: 'center' }); k.text('the red line meets it (cm)', 675, 310, { align: 'center' });
      k.text(s.drop ? 'The bead touches the plane.' : 'The bead is held by the sliders.', 675, 420, { align: 'center', size: 16 });
    },
    columns: [
      { key: 'x', label: 'x', unit: 'cm', from: s => s.x },
      { key: 'y', label: 'y', unit: 'cm', from: s => s.y },
      { key: 'z', label: 'z', unit: 'cm', from: s => +bead(s)[2].toFixed(2) },
      { key: 'on', label: 'Bead on the plane?', from: s => (s.drop ? 'Yes' : 'Not set') },
      { key: 'p', label: 'Shadow on the rod', unit: 'cm', read: s => near(dot(bead(s), s.n), 0.02), tol: 0.02 },
    ],
    unique: true,
    rows: 6,
    results: [
      ...[['l', 'x', 0], ['m', 'y', 1], ['n', 'z', 2]].map(([name, key, i]) => ({ ask: `Direction cosine ${name}`, from: rows => { const r = rows.find(q => q.on !== 'Yes' && q[key] > 0 && q.x + q.y + q.z === q[key]); return r ? r.p / r[key] : NaN; }, true: s => s.n[i], tol: 0.03 })),
      { ask: 'Distance d of the plane from O', unit: 'cm', from: rows => mean(rows.filter(r => r.on === 'Yes').map(r => r.p)), true: s => s.d, tol: 0.02 },
    ],
    why: 'Every bead on the plane has the same shadow, so lx + my + nz = d describes the plane and nothing else. Check that l² + m² + n² = 1 with your values, because (l, m, n) is a unit vector. A bead off the plane has a larger or smaller shadow.',
    trials: [{ set: { x: 4, y: 0, z: 0 } }, { set: { x: 0, y: 4 } }, { set: { y: 0, z: 4 } }, ...[[1, 1], [0, 1], [2, 0]].map(([x, y]) => ({ set: { x, y }, do: ['Slide the bead to the plane'] }))],
    viva: [
      ['How do you write 2x + 2y + z = 6 in normal form?', 'Divide by √(4 + 4 + 1) = 3: (2/3)x + (2/3)y + (1/3)z = 2. So the plane is 2 units from O.'],
      ['What does d = 0 mean?', 'The plane passes through the origin.'],
      ['Are 2, 2 and 1 direction cosines?', 'No. They are direction ratios. Direction cosines must have squares that add up to 1.'],
    ],
  },
  {
    id: 'm12b-10',
    aim: 'Measure the angle between two planes and compare it with the angle from their normals.',
    needs: ['Two sheets of thick card with a slit', 'Two pins as normals', 'Protractor', 'Paper and pencil'],
    idea: 'Two planes meet in a line. If you look along this line, both planes look like straight lines, and you can measure the angle between them. The normals n₁ and n₂ make the same angle, so cos θ = |n₁ · n₂|/(|n₁||n₂|).',
    steps: ['Choose the two planes.', 'Look at the drawing on the right, which shows both planes from the side.', 'Read the angle with the protractor.', 'Repeat for at least five pairs.', 'Compare your reading with the angle from the formula.'],
    care: ['Look exactly along the line where the planes meet. From any other side the angle looks different.', 'Take the acute angle between the planes.'],
    setup: () => ({ one: 'x + 2y + 2z = 6', two: '2x − y + 2z = 3' }), controls: [{ key: 'one', label: 'Plane 1', options: Object.keys(FIRST) }, { key: 'two', label: 'Plane 2', options: Object.keys(SECOND) }],
    draw: (k, s) => {
      const a = FIRST[s.one][0], b = SECOND[s.two][0], d = unit(cross(a, b)), P = k.space(165, 250, 62, 30, 24), board = (n, fill, color) => { const v = unit(cross(n, d)), at = (i, j) => P(go(go([0, 0, 0], i * 1.5, d), j * 1.5, v)); k.poly([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], { close: true, fill, alpha: 0.65, color }); k.arrow(...P([0, 0, 0]), ...P(go([0, 0, 0], 1.4, unit(n))), { color, w: 3 }); };
      board(a, '#cfe0f7', k.C.blue); board(b, '#f7d5ae', '#a5530f'); k.line(...P(go([0, 0, 0], -1.7, d)), ...P(go([0, 0, 0], 1.7, d)), { color: k.C.red, w: 3 }); k.text('Both planes and their normals', 165, 30, { align: 'center', size: 16 }); k.text('Red: the line where they meet', 165, 425, { align: 'center', size: 15, color: k.C.red });
      const t = Math.acos(cosine(s.one, s.two)), O = [420, 330], A = [600, 330], B = [420 + 180 * Math.cos(t), 330 - 180 * Math.sin(t)]; k.line(...O, ...A, { color: k.C.blue, w: 4 }); k.line(...O, ...B, { color: '#a5530f', w: 4 }); protractor(k, A, O, B, [705, 200]); k.text('Seen along the red line', 500, 30, { align: 'center', size: 16 }); k.text('Plane 1', 612, 348, { color: k.C.blue, size: 15 });
    },
    columns: [{ key: 'one', label: 'Plane 1', from: s => s.one }, { key: 'two', label: 'Plane 2', from: s => s.two }, { key: 't', label: 'Angle measured', unit: '°', read: s => Math.round(deg(Math.acos(cosine(s.one, s.two)))), tol: 1 }, { key: 'c', label: '|n₁ · n₂| ÷ (|n₁||n₂|)', calc: q => cosine(q.one, q.two), dp: 3 }, { key: 'f', label: 'Angle from the formula', unit: '°', calc: q => deg(Math.acos(cosine(q.one, q.two))), dp: 1 }],
    unique: true, rows: 5,
    results: [
      { ask: 'Measured angle ÷ angle from the formula, mean of your table', from: rows => mean(rows.map(q => q.t / q.f)), true: () => 1, tol: 0.02 },
      { ask: 'Two planes are perpendicular when', pick: ['n₁ · n₂ = 0', 'n₁ × n₂ = 0', '|n₁| = |n₂|'], answer: () => 'n₁ · n₂ = 0' },
    ],
    why: 'Each normal is perpendicular to its plane. If you turn both planes by 90° around their common line, they fall on the normals, so the angles are equal. The right-hand sides of the equations do not matter: they only shift the planes.',
    trials: [[0, 0], [0, 1], [1, 0], [2, 2], [1, 2], [0, 2]].map(([i, j]) => ({ set: { one: Object.keys(FIRST)[i], two: Object.keys(SECOND)[j] } })),
    viva: [['When are two planes parallel?', 'When their normals are parallel, that is n₁ = λn₂.'], ['What is the direction of the line where two planes meet?', 'n₁ × n₂.'], ['What is the angle between the planes x = 1 and y = 2?', '90°.']],
  },
  {
    id: 'm12b-11',
    aim: 'Measure the distance of a point from a plane and compare it with the formula.',
    needs: ['Card as the plane', 'Pin with a bead as the point P', 'Set square and ruler'],
    idea: 'The distance is the length of the perpendicular from P to the plane. For P(x₁, y₁, z₁) and the plane ax + by + cz = d it is |ax₁ + by₁ + cz₁ − d|/√(a² + b² + c²).',
    steps: ['Choose the plane and the point P.', 'Read the length of the perpendicular PF on the ruler.', 'Repeat for at least five cases, with two planes.', 'Compare with the formula.'],
    care: ['Measure along the perpendicular. Every other line from P to the plane is longer.', 'Put the set square firmly on the plane.'],
    setup: () => ({ plane: 'x + 2y + 2z = 6', x: 3, y: 2, z: 4 }), controls: [{ key: 'plane', label: 'Plane', options: Object.keys(FIRST) }, ...['x', 'y', 'z'].map(q => ({ key: q, label: `${q} of P`, min: 0, max: 4, step: 1, unit: 'cm' }))],
    draw: (k, s) => {
      const P = k.space(190, 330, 34, 30, 22), n = unit(FIRST[s.plane][0]), D = away(s), B = [s.x, s.y, s.z], F = go(B, -D, n), u = unit(cross(n, Math.abs(n[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])), v = cross(n, u); [[5, 0, 0], [0, 5, 0], [0, 0, 5]].forEach((e, i) => { k.arrow(...P([0, 0, 0]), ...P(e), { color: k.C.soft, w: 1.5 }); k.text('xyz'[i], ...P(e.map(q => q * 1.08)), { color: k.C.soft, align: 'center', bold: true }); });
      k.poly([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => P(go(go(F, 1.9 * a, u), 1.9 * b, v))), { close: true, fill: '#9cc4e4', alpha: 0.5, color: k.C.blue }); k.line(...P(B), ...P(F), { color: k.C.red, w: 3 }); k.circle(...P(F), 4, { fill: k.C.red, color: null }); k.circle(...P(B), 7, { fill: k.C.orange }); k.text(`P(${B.join(', ')})`, 24, 26, { bold: true }); k.text(s.plane, 24, 52, { color: k.C.blue });
      const y = 385, u2 = 60; k.text('Seen from the side of the plane', 610, 26, { align: 'center', size: 16 }); k.line(470, y, 750, y, { color: k.C.blue, w: 4 }); k.text('Plane', 500, y + 20, { color: k.C.blue, align: 'center', size: 15 }); k.line(600, y, 600, y - Math.abs(D) * u2, { color: k.C.red, w: 3 }); ruler(k, 602, y, -90, u2, Math.ceil(Math.abs(D) + 0.2)); k.circle(600, y - Math.abs(D) * u2, 7, { fill: k.C.orange }); k.text('P', 580, y - Math.abs(D) * u2 - 6, { align: 'center', bold: true }); k.text('F', 584, y + 18, { align: 'center', bold: true });
    },
    columns: [{ key: 'plane', label: 'Plane', from: s => s.plane }, ...['x', 'y', 'z'].map(q => ({ key: q, label: q, from: s => s[q] })), { key: 'D', label: 'PF', unit: 'cm', read: s => near(Math.abs(away(s)), 0.1), tol: 0.1, when: s => Math.abs(away(s)) > 0.05 || 'P lies on the plane. Choose another point.' }, { key: 'f', label: 'Formula', unit: 'cm', calc: q => Math.abs(away(q)), dp: 2 }],
    unique: true, rows: 5,
    results: [
      { ask: 'PF ÷ formula, mean of your table', from: rows => mean(rows.map(q => q.D / q.f)), true: () => 1, tol: 0.03 },
      { ask: 'Distance of the origin from the plane 2x + 3y + 6z = 7', from: () => 1, true: () => 1, tol: 0.01 },
    ],
    why: 'The vector from any point of the plane to P has a part along the normal and a part in the plane. Only the part along the unit normal counts for the distance. The sign before you take the absolute value tells you on which side of the plane P lies.',
    trials: [[0, 3, 2, 4], [0, 0, 1, 0], [0, 4, 4, 1], [1, 2, 3, 1], [1, 4, 1, 3], [2, 4, 3, 0]].map(([i, x, y, z]) => ({ set: { plane: Object.keys(FIRST)[i], x, y, z } })),
    viva: [['How far apart are the parallel planes x + 2y + 2z = 3 and x + 2y + 2z = 9?', '|9 − 3|/3 = 2.'], ['What is the foot of the perpendicular?', 'The point F of the plane that is nearest to P.'], ['How far is (1, 2, 3) from the plane z = 0?', '3.']],
  },
  skew({
    id: 'm12b-12',
    aim: 'Find the shortest distance between two skew lines by measuring.',
    needs: ['Two rods fixed at different heights and in different directions', 'Two beads that slide on the rods', 'Thread and ruler', 'Set square'],
    idea: 'Skew lines are not parallel and do not meet. Join a point P of one line to a point Q of the other. The length PQ is shortest when PQ is perpendicular to both lines.',
    steps: ['Put the beads P and Q somewhere on the rods and read PQ.', 'Move P until PQ is as short as possible.', 'Then move Q until PQ is as short as possible.', 'Go on in turn until PQ no longer gets shorter.', 'Turn the view and look at the angles at P and Q.'],
    care: ['Keep the thread straight.', 'Moving P alone is not enough. The best place of P depends on Q.'],
    begin: r => ({ p0: r(2, 6, 1), q0: r(2, 6, 1), h: r(1.6, 3, 0.1), phi: r([50, 60, 70]) }), info: () => ['The marks on the rods', 'are 1 cm apart.'],
    results: [
      { ask: 'Shortest distance between the rods', unit: 'cm', from: rows => closest(rows).d, true: s => s.h, tol: 0.02 },
      { ask: 'At the shortest distance, PQ is perpendicular to', pick: ['Rod 1 only', 'Rod 2 only', 'Both rods'], answer: () => 'Both rods' },
    ],
    why: 'If PQ were not perpendicular to a rod, you could slide the bead along that rod and make PQ shorter. For the lines r = a₁ + λb₁ and r = a₂ + μb₂ the shortest distance is |(a₂ − a₁) · (b₁ × b₂)|/|b₁ × b₂|.',
    viva: [['What is the shortest distance of two lines that meet?', '0.'], ['Can two lines in one plane be skew?', 'No. In one plane they meet or are parallel.'], ['Give an example of skew lines in a room.', 'An edge of the ceiling and an edge of the floor that is not parallel to it.']],
  }),
  {
    id: 'm12b-13',
    aim: 'Find the conditional probability of an event A when an event B has already happened, for a throw of two dice.',
    needs: ['Two dice, one red and one blue', 'Table of the 36 outcomes', 'Coloured counters'],
    idea: 'If you know that B has happened, only the outcomes in B are left. So P(A | B) = n(A and B)/n(B). The yellow squares of the table are the outcomes in B, and a red ring marks the outcomes in A.',
    steps: ['Choose the event A and the known event B.', 'Count the yellow squares, n(B).', 'Count the yellow squares with a red ring, n(A and B).', 'Repeat for at least six pairs of events.', 'Compare P(A | B) with P(A).'],
    care: ['Count rings on yellow squares only.', 'P(A | B) and P(B | A) are different in general.'],
    setup: () => ({ A: 'Sum is 8', B: 'Red die shows 4' }), controls: [{ key: 'A', label: 'Event A', options: Object.keys(EVENTS) }, { key: 'B', label: 'Known event B', options: Object.keys(KNOWN) }],
    draw: (k, s) => {
      k.text('Blue die', 330, 22, { align: 'center', color: k.C.blue }); k.text('Red die', 52, 238, { align: 'center', color: k.C.red }); for (let i = 1; i <= 6; i++) { k.text(i, 98, 85 + (i - 1) * 62, { align: 'center', bold: true, color: k.C.red }); k.text(i, 154 + (i - 1) * 74, 44, { align: 'center', bold: true, color: k.C.blue }); }
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const x = 118 + (b - 1) * 74, y = 56 + (a - 1) * 62; k.rect(x, y, 70, 58, { fill: KNOWN[s.B](a, b) ? '#f9e08c' : k.C.white, w: 1 }); if (EVENTS[s.A](a, b)) k.ellipse(x + 35, y + 29, 30, 21, { color: k.C.red, w: 3 }); k.text(`${a}, ${b}`, x + 35, y + 29, { align: 'center' }); }
      k.text('Red ring: event A', 590, 120, { color: k.C.red }); k.text(s.A, 590, 146, { bold: true, size: 16 }); k.text('Yellow: known event B', 590, 200); k.text(s.B, 590, 226, { bold: true, size: 16 });
    },
    columns: [{ key: 'A', label: 'A', from: s => s.A }, { key: 'B', label: 'B', from: s => s.B }, { key: 'n', label: 'n(B)', read: s => throws(KNOWN[s.B]), tol: 0.1 }, { key: 'm', label: 'n(A and B)', read: s => throws((a, b) => EVENTS[s.A](a, b) && KNOWN[s.B](a, b)), tol: 0.1 }, { key: 'p', label: 'P(A | B)', calc: q => q.m / q.n, dp: 3 }],
    unique: true, rows: 6,
    results: [
      { ask: 'P(sum is 8 | red die shows 4)', from: rows => rows.find(q => q.A === 'Sum is 8' && q.B === 'Red die shows 4')?.p, true: () => 1 / 6, tol: 0.005 },
      { ask: 'P(both dice show the same | sum is even)', from: rows => rows.find(q => q.A === 'Both dice show the same' && q.B === 'Sum is even')?.p, true: () => 1 / 3, tol: 0.005 },
      { ask: 'A and B are independent when', pick: ['P(A | B) = P(A)', 'P(A | B) = 0', 'P(A | B) = P(B)'], answer: () => 'P(A | B) = P(A)' },
    ],
    why: 'Dividing both counts by 36 gives P(A | B) = P(A and B)/P(B). For a double and a red 4, P(A | B) = 1/6 = P(A), so these events are independent. For a double and an even sum, B makes A more likely: 1/3 instead of 1/6.',
    trials: [['Sum is 8', 'Red die shows 4'], ['Both dice show the same', 'Sum is even'], ['Both dice show the same', 'Red die shows 4'], ['Sum is 10 or more', 'Sum is more than 6'], ['At least one 5', 'Red die is even'], ['Sum is 8', 'Sum is even']].map(([A, B]) => ({ set: { A, B } })),
    viva: [['What is P(B | B)?', '1.'], ['What is P(A | B) if A and B cannot happen together?', '0.'], ['State the multiplication rule.', 'P(A and B) = P(B) × P(A | B).']],
  },
];
