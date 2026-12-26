import { ruler } from './m9a.js';

const { PI, sqrt, cos, sin, tan, abs, hypot, round, atan2 } = Math;
const mean = list => list.reduce((t, v) => t + v, 0) / list.length, tenth = v => +v.toFixed(1), each = (n, f) => Array.from({ length: n }, (_, i) => f(i)), rad = a => (a * PI) / 180, sub = n => String(n).replace('-', '−');
const PALE = '#cfe0f7', WARM = '#f7d5ae', LEAF = '#cfe8d5';
// A ruler from page point p to q, u page units to 1 cm.
const along = (k, p, q, u, side = 1) => ruler(k, p, (atan2(q[1] - p[1], q[0] - p[0]) * 180) / PI, u, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / u + 0.15), side);
const point = (k, t, p, dx = 0, dy = -17) => { k.circle(...p, 4, { fill: k.C.ink, color: null }); k.text(t, p[0] + dx, p[1] + dy, { align: 'center', bold: true, color: k.C.ink }); };
// Points of the ellipse with half axes a and b round (x, y).
const oval = (x, y, a, b) => each(73, i => [x + a * cos(rad(5 * i)), y - b * sin(rad(5 * i))]);

// 4: the cut plane makes the angle t with the axis of a double cone of half angle c, and meets the axis 3 units from the tip.
const kind = s => (s.t === 90 ? 'Circle' : s.t > s.c ? 'Ellipse' : s.t === s.c ? 'Parabola' : 'Hyperbola');
const halfWidth = (s, u) => (3 + u * cos(rad(s.t))) ** 2 * tan(rad(s.c)) ** 2 - (u * sin(rad(s.t))) ** 2;

// 10: octants by the signs of x, y and z.
const octants = { '+++': 'I', '-++': 'II', '--+': 'III', '+-+': 'IV', '++-': 'V', '-+-': 'VI', '---': 'VII', '+--': 'VIII' }, NONE = 'On a coordinate plane';
const octant = s => octants[[s.x, s.y, s.z].map(v => (v > 0 ? '+' : v < 0 ? '-' : '0')).join('')] ?? NONE;

// 13 and 14: a lamp with two switches.
const [GLOWS, DARK] = ['Glows', 'Stays dark'], [SHUT, OPEN] = ['Closed', 'Open'];
const circuit = ({ lit, wires, ...lab }) => ({
  setup: () => ({ p: OPEN, q: OPEN, on: false }), controls: [{ key: 'p', label: 'Switch S₁', options: [OPEN, SHUT] }, { key: 'q', label: 'Switch S₂', options: [OPEN, SHUT] }],
  draw: (k, s) => {
    k.wire([[120, 90], [120, 360], [330, 360]]); k.wire([[350, 360], [680, 360], [680, 245]]); k.wire([[680, 205], [680, 90]]); wires(k, s); k.cell(340, 360, 'Battery'); k.bulb(680, 225, lit(s) ? 1 : 0); k.text('Lamp', 740, 225, { align: 'center' });
    k.text('p: switch S₁ is closed', 260, 225); k.text('q: switch S₂ is closed', 260, 255); k.text(lab.says, 260, 285);
  },
  columns: [{ key: 'p', label: 'p', from: s => (s.p === SHUT ? 'True' : 'False') }, { key: 'q', label: 'q', from: s => (s.q === SHUT ? 'True' : 'False') }, { key: 'lamp', label: 'Lamp', pick: [GLOWS, DARK], read: s => (lit(s) ? GLOWS : DARK) }],
  unique: true, rows: 4, trials: [[SHUT, SHUT], [SHUT, OPEN], [OPEN, SHUT], [OPEN, OPEN]].map(([p, q]) => ({ set: { p, q } })), ...lab,
});

export default [
  {
    id: 'm11b-1',
    aim: 'Show that the arithmetic mean of two positive numbers is never less than their geometric mean.',
    needs: ['Paper with a drawn semicircle', 'Ruler and compass', 'Set square'],
    idea: 'Draw AC = a and CB = b in one line, and a semicircle with AB as its diameter. The radius OD is half of a + b, which is the arithmetic mean. The line CP perpendicular to AB has the length √(ab), the geometric mean.',
    steps: ['Set a and b.', 'Put the ruler on the radius OD and read it.', 'Put the ruler on CP and read it.', 'Repeat for at least five pairs, one of them with a = b.', 'Compare the two lengths.'],
    care: ['Read from the zero mark of the ruler.', 'CP must be perpendicular to AB.'],
    setup: () => ({ a: 8, b: 2, on: 'OD' }), controls: [{ key: 'a', label: 'a', min: 1, max: 9, step: 1, unit: 'cm' }, { key: 'b', label: 'b', min: 1, max: 9, step: 1, unit: 'cm' }, { key: 'on', label: 'Ruler on', options: ['OD', 'CP'] }],
    draw: (k, s) => {
      const u = Math.min(40, 340 / ((s.a + s.b) / 2)), R = ((s.a + s.b) / 2) * u, O = [400, 385], A = [400 - R, 385], B = [400 + R, 385], C = [A[0] + s.a * u, 385], P = [C[0], 385 - sqrt(s.a * s.b) * u], D = [400, 385 - R];
      k.arc(...O, R, 180, 360, { w: 2.5 }); k.line(...A, ...C, { color: k.C.blue, w: 4 }); k.line(...C, ...B, { color: k.C.orange, w: 4 }); k.line(...O, ...D, { color: k.C.green, w: 3 }); k.line(...C, ...P, { color: k.C.red, w: 3 }); s.on === 'OD' ? along(k, O, D, u, -1) : along(k, C, P, u, 1);
      point(k, 'A', A, 0, 18); point(k, 'B', B, 0, 18); point(k, 'O', O, s.a === s.b ? -20 : 0, 18); point(k, 'C', C, s.a === s.b ? 20 : 0, 18); point(k, 'D', D, -14, -14); point(k, 'P', P, 14, -14); k.text(`a = ${s.a} cm`, 24, 24, { color: k.C.blue }); k.text(`b = ${s.b} cm`, 24, 50, { color: k.C.orange });
    },
    columns: [{ key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => s.b }, { key: 'A', label: 'OD', unit: 'cm', read: s => (s.a + s.b) / 2, tol: 0.1 }, { key: 'G', label: 'CP', unit: 'cm', read: s => tenth(sqrt(s.a * s.b)), tol: 0.1 }, { key: 'd', label: 'OD − CP', unit: 'cm', calc: q => q.A - q.G, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'CP² ÷ (a × b), mean of your table', from: rows => mean(rows.map(q => q.G ** 2 / (q.a * q.b))), true: () => 1, tol: 0.03 }, { ask: 'The two means are equal only when', pick: ['a = b', 'a = 2b', 'a + b = 1'], answer: () => 'a = b' }],
    why: 'The triangles ACP and PCB are similar, so CP² = AC × CB = ab. No half chord is longer than the radius, so √(ab) ≤ (a + b)/2. They are equal only when C is at the centre.',
    trials: [[8, 2], [9, 4], [9, 1], [5, 5], [6, 3]].map(([a, b]) => ({ set: { a, b } })),
    viva: [['Give a proof with algebra.', '(√a − √b)² ≥ 0 gives a + b − 2√(ab) ≥ 0.'], ['What are the two means of 4 and 9?', '6.5 and 6.'], ['Why must the numbers be positive?', 'Otherwise √(ab) may not be a real number, or the rule may fail.']],
  },
  {
    id: 'm11b-2',
    aim: 'Show that 1³ + 2³ + … + n³ = (n(n + 1)/2)².',
    needs: ['Squared paper', 'Coloured pencils', 'Scissors'],
    idea: 'Start with one small square. Add an L-shaped strip 2 squares wide, then one 3 squares wide, and so on. The figure stays a square all the time. Count the small squares in each strip.',
    steps: ['Choose n.', 'Count the small squares along the side of the whole figure.', 'Count the small squares in the last strip.', 'Repeat for n = 1 to 5.', 'Compare the last strip with n³.'],
    care: ['Cut the strip into rectangles to count it quickly.', 'The colours change from strip to strip.'],
    setup: () => ({ n: 3 }), controls: [{ key: 'n', label: 'n', min: 1, max: 5, step: 1 }],
    draw: (k, s) => {
      const side = n => (n * (n + 1)) / 2, u = 25, y = 415; for (let i = s.n; i; i--) k.rect(60, y - side(i) * u, side(i) * u, side(i) * u, { fill: [LEAF, PALE, WARM][i % 3], w: 3 }); const L = side(s.n); for (let i = 1; i < L; i++) { k.line(60 + i * u, y, 60 + i * u, y - L * u, { color: k.C.soft, w: 1 }); k.line(60, y - i * u, 60 + L * u, y - i * u, { color: k.C.soft, w: 1 }); }
      k.text(`n = ${s.n}`, 500, 120, { bold: true, size: 22 }); k.text(`The last strip is ${s.n} ${s.n > 1 ? 'squares' : 'square'} wide.`, 500, 160);
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'L', label: 'Side of the figure', read: s => (s.n * (s.n + 1)) / 2, tol: 0.1 }, { key: 'A', label: 'All squares', calc: q => q.L ** 2, dp: 0 }, { key: 'l', label: 'Squares in the last strip', read: s => s.n ** 3, tol: 0.1 }],
    unique: true, rows: 5,
    results: [{ ask: 'The strips with n = 1 to 5 hold together', from: rows => rows.reduce((t, q) => t + q.l, 0), true: () => 225, tol: 0.001 }, { ask: '1³ + 2³ + … + 10³', from: rows => 3025 * mean(rows.map(q => sqrt(q.A) / ((q.n * (q.n + 1)) / 2))), true: () => 3025, tol: 0.001 }],
    why: 'The strip number n has the area n × (side before + side after) = n × n² = n³. So the cubes add up to the whole square, whose side is 1 + 2 + … + n = n(n + 1)/2.',
    trials: [1, 2, 3, 4, 5].map(n => ({ set: { n } })),
    viva: [['What is the link with 1 + 2 + … + n?', 'The sum of the cubes is the square of this sum.'], ['What is 1³ + 2³ + 3³ + 4³?', '10² = 100.'], ['Is this picture a proof?', 'Yes, once you show that every strip has the area n³. The picture for small n only suggests it.']],
  },
  {
    id: 'm11b-3',
    aim: 'Show that every line L₁ + λL₂ = 0 passes through the meeting point of the lines L₁ = 0 and L₂ = 0.',
    needs: ['Graph paper', 'Ruler and pencil', 'Coloured pencils'],
    idea: 'A point on both lines makes both L₁ and L₂ zero. Then it also makes L₁ + λL₂ zero, for every number λ. So all these lines form a family through one point.',
    steps: ['The blue line is L₁ = 0 and the orange line is L₂ = 0.', 'Choose a value of λ. The red line is L₁ + λL₂ = 0.', 'Read the coordinates of the point where the red line meets the blue one.', 'Repeat for at least five values of λ.', 'Find the line of the family that passes through the origin.'],
    care: ['Read x along the horizontal axis and y along the vertical one.', 'For λ = 0 the red line lies on the blue one. Choose another value.'],
    setup: r => { const p = r(1, 4, 1); return { p, q: r([1, 2, 3, 4].filter(v => v !== 2 * p)), m: 1 }; }, controls: [{ key: 'm', label: 'λ', min: -3, max: 3, step: 0.5 }],
    draw: (k, s) => {
      const g = k.graph(50, 30, 440, 380, { xmin: -2, xmax: 8, ymin: -2, ymax: 6, nx: 10, ny: 8 }), c1 = s.p + 2 * s.q, c2 = 2 * s.p - s.q, seg = (a, b, c, o) => g.line(abs(b) > 1e-9 ? [[-2, (c + 2 * a) / b], [8, (c - 8 * a) / b]] : [[c / a, -2], [c / a, 6]], o);
      seg(1, 2, c1, { color: k.C.blue, w: 3 }); seg(2, -1, c2, { color: k.C.orange, w: 3 }); seg(1 + 2 * s.m, 2 - s.m, c1 + s.m * c2, { color: k.C.red, w: 2.5, dash: [9, 5] });
      k.text(`L₁: x + 2y − ${c1} = 0`, 530, 90, { color: k.C.blue }); k.text(`L₂: 2x − y ${c2 < 0 ? '+' : '−'} ${abs(c2)} = 0`, 530, 122, { color: k.C.orange }); k.text(`Red: L₁ + (${sub(s.m)}) L₂ = 0`, 530, 154, { color: k.C.red });
    },
    columns: [{ key: 'm', label: 'λ', from: s => s.m }, { key: 'x', label: 'x of the meeting point', read: s => s.p, tol: 0.1, when: s => s.m !== 0 || 'The red and the blue line are the same now. Change λ.' }, { key: 'y', label: 'y of the meeting point', read: s => s.q, tol: 0.1 }],
    unique: true, rows: 5,
    results: [{ ask: 'x of the common point', from: rows => mean(rows.map(q => q.x)), true: s => s.p, tol: 0.02 }, { ask: 'y of the common point', from: rows => mean(rows.map(q => q.y)), true: s => s.q, tol: 0.02 }, { ask: 'Value of λ for which the line passes through (0, 0)', from: rows => { const x = mean(rows.map(q => q.x)), y = mean(rows.map(q => q.y)); return -(x + 2 * y) / (2 * x - y); }, true: s => -(s.p + 2 * s.q) / (2 * s.p - s.q), tol: 0.03 }],
    why: 'All red lines pass through the same point. To pick one line of the family you need one more condition. For the origin, put x = 0 and y = 0 in L₁ + λL₂ = 0 and solve for λ.',
    trials: [-2, -1, 0.5, 1, 2, 3].map(m => ({ set: { m } })),
    viva: [['Which line through the point is not in the family?', 'L₂ itself. No value of λ gives it.'], ['What if L₁ and L₂ are parallel?', 'Then the family consists of lines parallel to them.'], ['Why is this form useful?', 'You can find a line through the meeting point without working out the point first.']],
  },
  {
    id: 'm11b-4',
    aim: 'Get a circle, an ellipse, a parabola and a hyperbola by cutting a cone with a plane.',
    needs: ['Double cone of clear plastic or thermocol', 'Sheet of card as the plane', 'Coloured water or a knife', 'Protractor'],
    idea: 'Let α be the angle between the side of the cone and its axis, and β the angle between the plane and the axis. The shape of the cut depends only on how β compares with α.',
    steps: ['Choose the cone, that is α.', 'Turn the plane, that is β, and look at the shape of the cut.', 'Name the shape.', 'Find all four shapes, and try both cones.'],
    care: ['A parabola needs β to be exactly equal to α.', 'A hyperbola has two parts, one on each half of the cone.', 'The plane must not pass through the tip.'],
    setup: () => ({ c: 30, t: 90 }), controls: [{ key: 'c', label: 'Half angle α of the cone', min: 20, max: 40, step: 10, unit: '°' }, { key: 't', label: 'Angle β of the plane', min: 0, max: 90, step: 10, unit: '°' }],
    draw: (k, s) => {
      const O = [210, 215], u = 32, L = 6, w = L * tan(rad(s.c)); for (const d of [1, -1]) { k.poly([O, [O[0] - w * u, O[1] + d * L * u], [O[0] + w * u, O[1] + d * L * u]], { close: true, fill: '#f6e2b8', color: null }); k.ellipse(O[0], O[1] + d * L * u, w * u, w * u * 0.16, { fill: '#faeed3' }); k.line(...O, O[0] - w * u, O[1] + d * L * u); k.line(...O, O[0] + w * u, O[1] + d * L * u); }
      k.line(210, 12, 210, 432, { dash: [8, 5], w: 1, color: k.C.soft }); const D = [sin(rad(s.t)), cos(rad(s.t))], at = q => [O[0] + q * D[0] * u, O[1] + (3 + q * D[1]) * u]; k.inside(10, 8, 400, 430, () => k.line(...at(-14), ...at(14), { color: k.C.red, w: 3 })); k.text('Side view', 14, 204, { bold: true }); k.text('Red: the plane', 14, 230, { color: k.C.red, size: 16 });
      k.rect(440, 50, 330, 330, { fill: k.C.white }); k.text('The cut, seen from straight above the plane', 605, 28, { align: 'center', size: 15 });
      const xs = each(801, i => -20 + i / 20), inn = xs.filter(q => halfWidth(s, q) >= 0), mid = s.t > s.c ? (inn[0] + inn.at(-1)) / 2 : s.t === s.c ? 1 : -3 / cos(rad(s.t)), z = s.t > s.c ? Math.min(40, 145 / Math.max(1, inn.at(-1) - mid)) : 16;
      k.inside(440, 50, 330, 330, () => { let run = []; const flush = () => { if (run.length > 1) k.poly([...run.map(([x, v]) => [605 + v * z, 215 + (x - mid) * z]), ...run.reverse().map(([x, v]) => [605 - v * z, 215 + (x - mid) * z])], { fill: '#fbe3e8', color: k.C.red, w: 2.5, close: s.t > s.c }); run = []; }; for (const q of xs) { const h = halfWidth(s, q); h >= 0 ? run.push([q, sqrt(h)]) : flush(); } flush(); });
    },
    columns: [{ key: 'c', label: 'α', unit: '°', from: s => s.c }, { key: 't', label: 'β', unit: '°', from: s => s.t }, { key: 'k', label: 'Shape', pick: ['Circle', 'Ellipse', 'Parabola', 'Hyperbola'], read: kind }],
    unique: true, rows: 6,
    results: [{ ask: 'You get an ellipse when', pick: ['β < α', 'β = α', 'α < β < 90°'], answer: () => 'α < β < 90°' }, { ask: 'You get a hyperbola when', pick: ['β < α', 'β = α', 'α < β < 90°'], answer: () => 'β < α' }],
    why: 'If β is greater than α, the plane cuts all lines of one half of the cone, and the curve closes. If β = α, the plane is parallel to one line on the cone, and the curve stays open. If β is smaller, the plane meets both halves. The eccentricity is e = cos β/cos α.',
    trials: [[30, 90], [30, 60], [30, 30], [30, 10], [20, 50], [40, 40], [40, 20]].map(([c, t]) => ({ set: { c, t } })),
    viva: [['What do you get when the plane passes through the tip?', 'A point, one line or two lines that cross.'], ['Which conic is the path of a planet?', 'An ellipse, with the Sun at one focus.'], ['What is the eccentricity of a parabola?', '1.']],
  },
  {
    id: 'm11b-5',
    aim: 'Construct a parabola from its focus and directrix.',
    needs: ['Graph paper', 'Ruler, compass and set square', 'Pencil'],
    idea: 'Every point of a parabola is as far from the focus F as from the directrix. Draw a line at the distance d from the directrix, and cut it with an arc of radius d around F. The two crossing points belong to the parabola.',
    steps: ['Set the distance a from the vertex O to the focus.', 'Choose x. The line is at the distance x + a from the directrix, and the arc has the same radius.', 'Read y of the upper crossing point on the enlarged scale.', 'Repeat for at least five points, with two values of a.', 'Compare y² ÷ x with a.'],
    care: ['Keep the compass at the same opening as the distance from the directrix.', 'Join the points with a smooth curve, not with straight lines.'],
    setup: () => ({ a: 1, x: 2 }), controls: [{ key: 'a', label: 'Distance a from O to F', min: 1, max: 2, step: 0.5, unit: 'cm' }, { key: 'x', label: 'x of the point', min: 1, max: 8, step: 1, unit: 'cm' }],
    draw: (k, s) => {
      const g = k.graph(40, 26, 480, 390, { xmin: -2, xmax: 10, ymin: -8, ymax: 8, nx: 12, ny: 8, numbers: false }), y = sqrt(4 * s.a * s.x), P = [g.X(s.x), g.Y(y)], u = g.X(1) - g.X(0), v = g.Y(0) - g.Y(1);
      k.line(g.X(-s.a), 26, g.X(-s.a), 416, { color: k.C.green, w: 3 }); k.line(P[0], 26, P[0], 416, { color: k.C.blue, w: 1.5 }); k.inside(40, 26, 480, 390, () => k.ellipse(g.X(s.a), g.Y(0), (s.x + s.a) * u, (s.x + s.a) * v, { color: k.C.soft, w: 1.2, dash: [6, 4] }));
      each(s.x, i => i + 1).forEach(q => { for (const d of [1, -1]) g.dot(q, d * sqrt(4 * s.a * q), { r: 4 }); }); point(k, 'F', [g.X(s.a), g.Y(0)], 0, 17); k.text('O', g.X(0) - 10, g.Y(0) + 14, { align: 'center', bold: true }); k.line(g.X(-s.a), P[1], ...P, { color: k.C.red }); k.line(g.X(s.a), g.Y(0), ...P, { color: k.C.red }); point(k, 'P', P, 14, -12);
      k.text('Green: directrix', 40, 434, { size: 15, color: k.C.green }); k.text('y of the point P (cm)', 660, 120, { align: 'center' }); k.eyepiece(660, 240, 96, y, { step: 0.1, big: 1 });
    },
    columns: [{ key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'x', label: 'x', unit: 'cm', from: s => s.x }, { key: 'y', label: 'y', unit: 'cm', read: s => +sqrt(4 * s.a * s.x).toFixed(1), tol: 0.1 }, { key: 'q', label: 'y² ÷ x', unit: 'cm', calc: q => q.y ** 2 / q.x, dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: '(y² ÷ x) ÷ a, mean of your table', from: rows => mean(rows.map(q => q.q / q.a)), true: () => 4, tol: 0.03 }, { ask: 'Length of the latus rectum for a = 3 cm', unit: 'cm', from: rows => 3 * mean(rows.map(q => q.q / q.a)), true: () => 12, tol: 0.03 }],
    why: 'PF² = (x − a)² + y², and the distance from the directrix is x + a. If they are equal, y² = (x + a)² − (x − a)² = 4ax. This is the equation of the parabola.',
    trials: [[1, 2], [1, 4], [1, 6], [2, 3], [2, 5], [1.5, 8]].map(([a, x]) => ({ set: { a, x } })),
    viva: [['What is the latus rectum?', 'The chord through the focus perpendicular to the axis. Its length is 4a.'], ['Where is the vertex?', 'Half-way between the focus and the directrix.'], ['Name a use of the parabola.', 'Headlights and dish aerials: rays from the focus leave parallel to the axis.']],
  },
  {
    id: 'm11b-6',
    aim: 'Draw a parabola with a set square and a thread.',
    needs: ['Drawing board and pins', 'Ruler as directrix', 'Set square', 'Thread as long as one edge of the set square', 'Pencil'],
    idea: 'Fix one end of the thread to the tip A of the set square and the other end to the pin F. The thread is exactly as long as the edge AM. Keep it tight against the edge with the pencil at P while the set square slides along the ruler.',
    steps: ['Slide the set square along the ruler.', 'Read PF with the ruler, then PM.', 'Repeat for at least five places.', 'Compare the two lengths.'],
    care: ['Keep the thread tight all the time.', 'Do not let the ruler move.'],
    setup: () => ({ y: 3, on: 'PF' }), controls: [{ key: 'y', label: 'Slide the set square', min: -5, max: 5, step: 1, unit: 'cm' }, { key: 'on', label: 'Measure', options: ['PF', 'PM'] }],
    draw: (k, s) => {
      const u = 34, at = (x, y) => [90 + x * u, 225 - y * u], x = s.y ** 2 / 8 + 2, F = at(4, 0), P = at(x, s.y), M = at(0, s.y), A = at(10, s.y); // focus 4 cm from the directrix
      k.rect(56, 20, 34, 410, { fill: '#f5e7c8' }); k.poly([M, A, [M[0], M[1] - (s.y > 2 ? -1 : 1) * 70]], { close: true, fill: k.C.glass, alpha: 0.8 }); k.poly(each(61, i => at(((i - 30) / 6) ** 2 / 8 + 2, (i - 30) / 6)), { color: k.C.ink, w: 2, dash: [3, 6] }); k.line(...A, ...P, { color: k.C.red, w: 3 }); k.line(...P, ...F, { color: k.C.red, w: 3 });
      s.on === 'PF' ? along(k, F, P, u, 1) : along(k, M, P, u, s.y > 2 ? -1 : 1); point(k, 'F', F, s.y === 0 ? 14 : -14, 16); point(k, 'M', M, -14, 0); point(k, 'P', P, 6, s.y > 2 ? 18 : -17); point(k, 'A', A, 16, 0); k.text('Red: the thread', 560, 60, { color: k.C.red }); k.text('Dotted: path of the pencil', 560, 90, { color: k.C.ink }); k.text('Ruler', 73, 440, { align: 'center', size: 15 });
    },
    columns: [{ key: 'y', label: 'Place of the set square', unit: 'cm', from: s => s.y }, { key: 'f', label: 'PF', unit: 'cm', read: s => tenth(s.y ** 2 / 8 + 2), tol: 0.1 }, { key: 'm', label: 'PM', unit: 'cm', read: s => tenth(s.y ** 2 / 8 + 2), tol: 0.1 }, { key: 'e', label: 'PF ÷ PM', calc: q => q.f / q.m, dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: 'Eccentricity PF ÷ PM, mean of your table', from: rows => mean(rows.map(q => q.e)), true: () => 1, tol: 0.02 }, { ask: 'The ruler along which the set square slides is the', pick: ['Axis', 'Directrix', 'Latus rectum'], answer: () => 'Directrix' }],
    why: 'The thread has the length AP + PF, and the edge has the length AP + PM. They are equal, so PF = PM in every position. A point that is as far from F as from the ruler lies on a parabola.',
    trials: [-4, -2, 0, 1, 3, 5].map(y => ({ set: { y } })),
    viva: [['What changes if the pin F is farther from the ruler?', 'The parabola becomes wider.'], ['What is the smallest value of PF?', 'The distance from the focus to the vertex, a.'], ['What curve would you get with a thread longer than the edge?', 'Not this parabola: PF would always be greater than PM by the same amount.']],
  },
  {
    id: 'm11b-7',
    aim: 'Construct an ellipse inside a rectangle.',
    needs: ['Paper and ruler', 'Pencil', 'Set square'],
    idea: 'The rectangle has the sides 2a and 2b. Divide OA into n equal parts, and the side EA of the rectangle, from the corner E down to A, into n equal parts too. Lines from the two ends D and C of the short axis through marks with the same number cross on an ellipse.',
    steps: ['Set a and b.', 'Choose the number of the mark. The marks divide both lines into 5 parts.', 'Read the coordinates of the crossing point P.', 'Repeat for at least five points.', 'Work out x²/a² + y²/b².'],
    care: ['Count the marks on OA from O, and those on the side from E.', 'Join the points with a smooth curve.'],
    setup: () => ({ a: 6, b: 4, i: 2 }), controls: [{ key: 'a', label: 'Half length a', min: 5, max: 7, step: 1, unit: 'cm' }, { key: 'b', label: 'Half breadth b', min: 2, max: 4, step: 1, unit: 'cm' }, { key: 'i', label: 'Mark number', min: 1, max: 4, step: 1 }],
    draw: (k, s) => {
      const u = 36, O = [290, 215], at = (x, y) => [O[0] + x * u, O[1] - y * u], c = s.i / 5, [x, y] = [(2 * s.a * c) / (1 + c * c), (s.b * (1 - c * c)) / (1 + c * c)]; k.rect(...at(-s.a, s.b), 2 * s.a * u, 2 * s.b * u); k.line(...at(-s.a, 0), ...at(s.a, 0), { w: 1 }); k.line(...at(0, s.b), ...at(0, -s.b), { w: 1 });
      each(4, i => i + 1).forEach(i => { k.circle(...at((s.a * i) / 5, 0), 3, { fill: k.C.lead }); k.circle(...at(s.a, s.b * (1 - i / 5)), 3, { fill: k.C.lead }); const q = i / 5, X = (2 * s.a * q) / (1 + q * q), Y = (s.b * (1 - q * q)) / (1 + q * q); for (const e of [1, -1]) for (const f of [1, -1]) k.circle(...at(e * X, f * Y), 3, { fill: k.C.orange, color: null }); });
      k.line(...at(0, s.b), ...at(s.a, s.b * (1 - c)), { color: k.C.green }); k.line(...at(0, -s.b), ...at(x * 1.15, -s.b + (s.b + y) * 1.15), { color: k.C.blue }); for (const [t, p, dx, dy] of [['O', at(0, 0), -13, 14], ['A', at(s.a, 0), 15, 0], ['E', at(s.a, s.b), 14, -10], ['D', at(0, s.b), 0, -17], ['C', at(0, -s.b), 0, 17]]) point(k, t, p, dx, dy); k.circle(...at(x, y), 5, { fill: k.C.red, color: null }); k.text('P', at(x, y)[0] + 13, at(x, y)[1] - 14, { align: 'center', bold: true, color: k.C.red });
      k.text('x of P (cm)', 672, 26, { align: 'center' }); k.eyepiece(672, 112, 72, x, { step: 0.1, big: 1 }); k.text('y of P (cm)', 672, 226, { align: 'center' }); k.eyepiece(672, 312, 72, y, { step: 0.1, big: 1 });
    },
    columns: [{ key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => s.b }, { key: 'i', label: 'Mark', from: s => s.i }, { key: 'x', label: 'x', unit: 'cm', read: s => +((2 * s.a * s.i) / 5 / (1 + (s.i / 5) ** 2)).toFixed(1), tol: 0.1 }, { key: 'y', label: 'y', unit: 'cm', read: s => +((s.b * (1 - (s.i / 5) ** 2)) / (1 + (s.i / 5) ** 2)).toFixed(1), tol: 0.1 }, { key: 'q', label: 'x²/a² + y²/b²', calc: q => (q.x / q.a) ** 2 + (q.y / q.b) ** 2, dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: 'x²/a² + y²/b², mean of your table', from: rows => mean(rows.map(q => q.q)), true: () => 1, tol: 0.03 }, { ask: 'The rectangle becomes a square. The curve is then', pick: ['A circle', 'A parabola', 'Still a long ellipse'], answer: () => 'A circle' }],
    why: 'The slopes of DP and CP have the product −b²/a² for every pair of marks. If you write this with the coordinates of P, you get x²/a² + y²/b² = 1, the equation of an ellipse.',
    trials: [[6, 4, 1], [6, 4, 2], [6, 4, 3], [6, 4, 4], [7, 3, 2], [5, 2, 3]].map(([a, b, i]) => ({ set: { a, b, i } })),
    viva: [['Which lines are the axes of the ellipse?', 'The lines that join the middle points of opposite sides of the rectangle.'], ['What is the area of the ellipse?', 'πab.'], ['How do you get the other three quarters?', 'By reflecting the points in the two axes.']],
  },
  {
    id: 'm11b-8',
    aim: 'Construct an ellipse whose major and minor axes are given.',
    needs: ['Compass and ruler', 'Protractor', 'Paper and pencil'],
    idea: 'Draw two circles with the same centre, one with radius a and one with radius b. Draw a radius that makes the angle θ with the major axis. From the outer circle go straight down and from the inner circle go sideways. The lines meet at P(a cos θ, b sin θ).',
    steps: ['Set a and b.', 'Choose the angle θ of the radius.', 'Read x and y of the point P.', 'Repeat for at least five points.', 'Work out x²/a² + y²/b².'],
    care: ['θ is the angle of the drawn radius. It is not the angle of the line OP.', 'Take x from the outer circle and y from the inner one.'],
    setup: () => ({ a: 5, b: 3, t: 40 }), controls: [{ key: 'a', label: 'Half major axis a', min: 4, max: 5, step: 0.5, unit: 'cm' }, { key: 'b', label: 'Half minor axis b', min: 2, max: 3.5, step: 0.5, unit: 'cm' }, { key: 't', label: 'Angle θ', min: 0, max: 90, step: 10, unit: '°' }],
    draw: (k, s) => {
      const u = 40, O = [250, 222], x = s.a * cos(rad(s.t)) * u, y = s.b * sin(rad(s.t)) * u, Q = [O[0] + x, O[1] - s.a * sin(rad(s.t)) * u], R = [O[0] + s.b * cos(rad(s.t)) * u, O[1] - y], P = [O[0] + x, O[1] - y]; k.circle(...O, s.a * u, { w: 1.5 }); k.circle(...O, s.b * u, { w: 1.5 }); k.line(O[0] - 215, O[1], O[0] + 215, O[1], { w: 1 }); k.line(O[0], 10, O[0], 435, { w: 1 });
      k.poly(oval(...O, s.a * u, s.b * u), { color: k.C.ink, w: 2, dash: [3, 6] }); k.line(...O, ...Q, { color: k.C.green }); k.line(...Q, Q[0], O[1], { color: k.C.orange, dash: [6, 4] }); k.line(O[0], R[1], ...P, { color: k.C.blue, dash: [6, 4] }); k.circle(...Q, 4, { fill: k.C.orange }); k.circle(...R, 4, { fill: k.C.blue }); k.circle(...P, 6, { fill: k.C.red, color: null }); k.text('O', O[0] - 14, O[1] + 14, { bold: true, align: 'center' });
      k.text('x of P (cm)', 640, 26, { align: 'center' }); k.eyepiece(640, 112, 72, x / u, { step: 0.1, big: 1, min: 0 }); k.text('y of P (cm)', 640, 226, { align: 'center' }); k.eyepiece(640, 312, 72, y / u, { step: 0.1, big: 1, min: 0 }); k.text('Red: the point P', 640, 416, { align: 'center', color: k.C.red });
    },
    columns: [{ key: 'a', label: 'a', unit: 'cm', from: s => s.a }, { key: 'b', label: 'b', unit: 'cm', from: s => s.b }, { key: 't', label: 'θ', unit: '°', from: s => s.t }, { key: 'x', label: 'x', unit: 'cm', read: s => tenth(s.a * cos(rad(s.t))), tol: 0.1 }, { key: 'y', label: 'y', unit: 'cm', read: s => tenth(s.b * sin(rad(s.t))), tol: 0.1 }, { key: 'q', label: 'x²/a² + y²/b²', calc: q => (q.x / q.a) ** 2 + (q.y / q.b) ** 2, dp: 2 }],
    unique: true, rows: 5,
    results: [{ ask: 'x²/a² + y²/b², mean of your table', from: rows => mean(rows.map(q => q.q)), true: () => 1, tol: 0.03 }, { ask: 'Eccentricity of the ellipse with a = 5 cm and b = 3 cm', from: () => 0.8, true: () => 0.8, tol: 0.01 }],
    why: 'With x = a cos θ and y = b sin θ, x²/a² + y²/b² = cos²θ + sin²θ = 1. The outer circle is pressed flat in the ratio b/a. The foci lie at the distance c = √(a² − b²) from the centre, and e = c/a.',
    trials: [[5, 3, 0], [5, 3, 30], [5, 3, 50], [5, 3, 70], [4, 2, 40], [4.5, 3.5, 60]].map(([a, b, t]) => ({ set: { a, b, t } })),
    viva: [['What is θ called?', 'The eccentric angle of the point.'], ['What happens when b = a?', 'Both circles are the same, and the ellipse is that circle.'], ['Where are the foci for a = 5 and b = 4?', '3 units from the centre, on the major axis.']],
  },
  {
    id: 'm11b-9',
    aim: 'Draw an ellipse with two pins and a thread.',
    needs: ['Drawing board and two pins', 'Thread of fixed length', 'Pencil and ruler'],
    idea: 'Tie the ends of the thread to two pins at F₁ and F₂. Keep the thread tight with the pencil P and go around. The thread does not change its length, so PF₁ + PF₂ is the same everywhere.',
    steps: ['Move the pencil along the curve.', 'Read PF₁ on the ruler, then PF₂.', 'Repeat for at least five places.', 'Add the two lengths.', 'Work out the eccentricity F₁F₂ ÷ (PF₁ + PF₂).'],
    care: ['The thread must be longer than the distance between the pins.', 'Hold the pencil upright and keep the thread tight.'],
    setup: r => ({ L: r([10, 11, 12]), c: 4, t: 60, on: 'PF₁' }), controls: [{ key: 't', label: 'Move the pencil', min: 0, max: 340, step: 20, unit: '°' }, { key: 'c', label: 'Half distance of the pins', min: 2, max: 4, step: 1, unit: 'cm' }, { key: 'on', label: 'Ruler on', options: ['PF₁', 'PF₂'] }],
    draw: (k, s) => {
      const u = 40, O = [290, 225], a = s.L / 2, b = sqrt(a * a - s.c ** 2), P = [O[0] + a * cos(rad(s.t)) * u, O[1] - b * sin(rad(s.t)) * u * 0.999], F1 = [O[0] - s.c * u, O[1]], F2 = [O[0] + s.c * u, O[1]], up = s.t > 180 ? 1 : -1; k.poly(oval(...O, a * u, b * u), { color: k.C.ink, w: 1.5, dash: [3, 6] }); k.line(...F1, ...P, { color: k.C.red, w: 3 }); k.line(...F2, ...P, { color: k.C.red, w: 3 });
      s.on === 'PF₁' ? along(k, F1, P, u, up) : along(k, F2, P, u, -up); point(k, 'F₁', F1, -6, -up * 18); point(k, 'F₂', F2, 6, -up * 18); point(k, 'P', P, 0, up * 18); k.text(`F₁F₂ = ${2 * s.c} cm`, 610, 70); k.text('Red: the thread', 610, 98, { color: k.C.red });
    },
    columns: [{ key: 'c', label: 'F₁F₂', unit: 'cm', from: s => 2 * s.c }, { key: 't', label: 'Place', unit: '°', from: s => s.t }, ...[['p', 'PF₁', 1], ['q', 'PF₂', -1]].map(([key, label, d]) => ({ key, label, unit: 'cm', read: s => tenth(s.L / 2 + d * s.c * cos(rad(s.t))), tol: 0.1 })), { key: 'S', label: 'PF₁ + PF₂', unit: 'cm', calc: q => q.p + q.q, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Length of the thread', unit: 'cm', from: rows => mean(rows.map(q => q.S)), true: s => s.L, tol: 0.015 }, { ask: 'Eccentricity when the pins are 8 cm apart', from: rows => 8 / mean(rows.map(q => q.S)), true: s => 8 / s.L, tol: 0.015 }, { ask: 'When the pins are moved closer together, the ellipse looks', pick: ['Longer and flatter', 'More like a circle', 'The same'], answer: () => 'More like a circle' }],
    why: 'The constant sum is 2a, the length of the major axis. The distance between the foci is 2c, so e = 2c/2a = c/a. For e = 0 both foci fall together and the ellipse is a circle.',
    trials: [[4, 20], [4, 60], [4, 120], [4, 220], [2, 80], [3, 300]].map(([c, t]) => ({ set: { c, t } })),
    viva: [['Where is the pencil when PF₁ is greatest?', 'At the end of the major axis on the side of F₂.'], ['What is b if 2a = 10 cm and 2c = 8 cm?', 'b = √(25 − 16) = 3 cm.'], ['What curve has a constant difference of the distances?', 'A hyperbola.']],
  },
  {
    id: 'm11b-10',
    aim: 'Learn how three planes divide space into eight octants, and find the octant of a point.',
    needs: ['Three square sheets of card with slits, coloured differently', 'Wire and small beads', 'Ruler'],
    idea: 'The planes XY, YZ and ZX cross at right angles at the origin O and divide space into eight parts. The signs of x, y and z tell you the octant: I (+ + +), II (− + +), III (− − +), IV (+ − +). V to VIII have the same signs for x and y, with z negative.',
    steps: ['Set the coordinates of the point P.', 'Follow the dashed path: first along x, then parallel to y, then parallel to z.', 'Name the octant.', 'Place the point in all eight octants.', 'Try a point with one coordinate equal to zero.'],
    care: ['Octant I has three positive coordinates.', 'A point with a zero coordinate lies on a plane and in no octant.'],
    setup: () => ({ x: 2, y: 3, z: 2 }), controls: ['x', 'y', 'z'].map(key => ({ key, label: key, min: -3, max: 3, step: 1 })),
    draw: (k, s) => {
      const P = k.space(330, 230, 46, -120, 22), L = 3.6, face = (i, j, fill) => { const at = (a, b) => { const q = [0, 0, 0]; q[i] = a; q[j] = b; return P(q); }; k.poly([at(-L, -L), at(L, -L), at(L, L), at(-L, L)], { close: true, fill, alpha: 0.4, color: k.C.soft, w: 1 }); }; face(1, 2, '#cfe0f7'); face(0, 2, '#cfe8d5'); face(0, 1, '#f7d5ae');
      [[1, 0, 0, 'X'], [0, 1, 0, 'Y'], [0, 0, 1, 'Z']].forEach(([a, b, c, t]) => { k.line(...P([-4 * a, -4 * b, -4 * c]), ...P([0, 0, 0]), { w: 1, dash: [4, 4] }); k.arrow(...P([0, 0, 0]), ...P([4.1 * a, 4.1 * b, 4.1 * c]), { color: k.C.lead }); k.text(t, ...P([4.5 * a, 4.5 * b, 4.5 * c]), { align: 'center', bold: true }); });
      k.poly([P([0, 0, 0]), P([s.x, 0, 0]), P([s.x, s.y, 0]), P([s.x, s.y, s.z])], { color: k.C.red, w: 3, dash: [7, 5] }); k.circle(...P([s.x, s.y, s.z]), 7, { fill: k.C.red }); k.text('P', P([s.x, s.y, s.z])[0] + 16, P([s.x, s.y, s.z])[1] - 12, { align: 'center', bold: true, color: k.C.red }); k.text(`P(${[s.x, s.y, s.z].map(sub).join(', ')})`, 600, 80, { size: 22, bold: true });
    },
    columns: [{ key: 'x', label: 'x', from: s => s.x }, { key: 'y', label: 'y', from: s => s.y }, { key: 'z', label: 'z', from: s => s.z }, { key: 'o', label: 'Octant', pick: [...Object.values(octants), NONE], read: octant }],
    unique: true, rows: 8,
    results: [{ ask: 'The point (−2, 5, −1) lies in octant', pick: ['II', 'V', 'VI', 'VIII'], answer: () => 'VI' }, { ask: 'The point (0, 4, 3) lies on the plane', pick: ['XY', 'YZ', 'ZX'], answer: () => 'YZ' }],
    why: 'Each of the three planes halves the space, so there are 2 × 2 × 2 = 8 octants. A coordinate is the distance from a plane with a sign: x from the YZ-plane, y from the ZX-plane and z from the XY-plane.',
    trials: [[2, 3, 2], [-2, 3, 1], [-3, -1, 2], [2, -2, 3], [1, 2, -2], [-1, 3, -3], [-2, -2, -1], [3, -1, -2], [0, 2, 1]].map(([x, y, z]) => ({ set: { x, y, z } })),
    viva: [['What are the coordinates of a point on the x-axis?', '(x, 0, 0).'], ['How far is (3, 4, 5) from the XY-plane?', '5 units.'], ['What does the YZ-plane have as its equation?', 'x = 0.']],
  },
  {
    id: 'm11b-11',
    aim: 'Find the limit of f(x) = (x² − c²)/(x − c) when x comes close to c.',
    needs: ['Graph paper', 'Calculator', 'Pencil'],
    idea: 'At x = c the fraction is 0/0, so f has no value there. But the limit asks only what f(x) comes close to when x comes close to c, from the left and from the right.',
    steps: ['Choose c.', 'Choose how far x is from c and on which side.', 'Read f(x) on the enlarged scale of the y-axis.', 'Come closer and closer to c from both sides.', 'Write the value that f(x) comes close to.'],
    care: ['Never put x = c into the fraction.', 'Look at both sides. The limit exists only if they agree.'],
    setup: () => ({ c: 2, h: 0.5, side: 'Right of c' }), controls: [{ key: 'c', label: 'c', min: 1, max: 4, step: 1 }, { key: 'side', label: 'x is', options: ['Left of c', 'Right of c'] }, { key: 'h', label: 'Distance of x from c', options: [0.5, 0.2, 0.1, 0.01] }],
    draw: (k, s) => {
      const g = k.graph(60, 40, 400, 340, { xmin: 0, xmax: 5, ymin: 0, ymax: 10, nx: 5, ny: 10, xlabel: 'x', ylabel: 'f(x)' }), x = s.c + (s.side === 'Left of c' ? -1 : 1) * s.h; g.line([[0, s.c], [5, 5 + s.c]], { w: 3 }); g.dot(s.c, 2 * s.c, { r: 6, fill: k.C.white, color: k.C.ink, w: 2 }); k.line(g.X(x), 380, g.X(x), g.Y(x + s.c), { color: k.C.red, w: 1.5 }); k.line(60, g.Y(x + s.c), g.X(x), g.Y(x + s.c), { color: k.C.red, w: 1.5 });
      k.text(`f(x) = (x² − ${s.c ** 2})/(x − ${s.c})`, 640, 60, { align: 'center', bold: true }); k.text(`x = ${+x.toFixed(2)}`, 640, 92, { align: 'center' }); k.text('f(x), enlarged', 640, 140, { align: 'center' }); k.eyepiece(640, 260, 100, x + s.c, { step: 0.01, big: 0.1 }); k.text('Open circle: no value at x = c', 640, 394, { align: 'center', size: 15 });
    },
    columns: [{ key: 'c', label: 'c', from: s => s.c }, { key: 'x', label: 'x', from: s => +(s.c + (s.side === 'Left of c' ? -1 : 1) * s.h).toFixed(2) }, { key: 'f', label: 'f(x)', read: s => +(2 * s.c + (s.side === 'Left of c' ? -1 : 1) * s.h).toFixed(2), tol: 0.01 }],
    unique: true, rows: 6,
    results: [{ ask: 'Limit of f(x) ÷ c, from the rows closest to c', from: rows => mean(rows.filter(q => abs(q.x - q.c) < 0.02).map(q => q.f / q.c)), true: () => 2, tol: 0.01 }, { ask: 'Limit of (x² − 49)/(x − 7) when x comes close to 7', from: rows => 7 * mean(rows.filter(q => abs(q.x - q.c) < 0.02).map(q => q.f / q.c)), true: () => 14, tol: 0.01 }],
    why: 'For x ≠ c you may cancel: (x² − c²)/(x − c) = x + c. When x comes close to c, this comes close to 2c, from both sides. The graph is a straight line with one point missing.',
    trials: [['Left of c', 0.5], ['Left of c', 0.1], ['Left of c', 0.01], ['Right of c', 0.5], ['Right of c', 0.1], ['Right of c', 0.01]].map(([side, h]) => ({ set: { side, h } })),
    viva: [['Is f continuous at x = c?', 'No, because it has no value there. It becomes continuous if you define f(c) = 2c.'], ['What is the limit of (x³ − c³)/(x − c)?', '3c².'], ['What is the general rule?', 'The limit of (xⁿ − cⁿ)/(x − c) is n cⁿ⁻¹.']],
  },
  {
    id: 'm11b-12',
    aim: 'Show that the derivative of a function at a point is the slope of the tangent there.',
    needs: ['Graph paper with a drawn curve', 'Ruler', 'Calculator'],
    idea: 'The line through P(x, f(x)) and Q(x + h, f(x + h)) is a secant. Its slope is (f(x + h) − f(x))/h. When Q moves along the curve towards P, the secant turns into the tangent at P.',
    steps: ['Choose the point P.', 'Set h, the step from P to Q.', 'Read the rise from P to Q on the enlarged scale.', 'Make h smaller and smaller, on both sides of P.', 'Find the value that the slope comes close to.'],
    care: ['The rise is negative when Q is lower than P.', 'h must not be zero.'],
    setup: r => ({ m: r(0.3, 0.6, 0.05), x: 2, h: 1 }), controls: [{ key: 'x', label: 'x of the point P', min: 1, max: 3, step: 1 }, { key: 'h', label: 'Step h', options: [1, 0.5, 0.1, -0.1, -0.5, -1] }],
    draw: (k, s) => {
      const f = x => s.m * x * x, g = k.graph(60, 40, 400, 340, { xmin: 0, xmax: 5, ymin: 0, ymax: 10, nx: 5, ny: 5, xlabel: 'x', ylabel: 'f(x)' }), q = s.x + s.h, rise = f(q) - f(s.x), m = rise / s.h; g.plot(f, { w: 3 }); g.line([[0, f(s.x) - m * s.x], [5, f(s.x) + m * (5 - s.x)]], { color: k.C.red, w: 2 }); g.line([[s.x, f(s.x)], [q, f(s.x)], [q, f(q)]], { color: k.C.green, w: 2, dash: [5, 4] }); g.dot(q, f(q), { fill: k.C.green }); g.dot(s.x, f(s.x)); k.text('P', g.X(s.x) + 6, g.Y(f(s.x)) + (s.h > 0 ? 18 : -16), { align: 'center', bold: true });
      k.text('Red: the line through P and Q', 640, 60, { align: 'center', color: k.C.red, size: 16 }); k.text('Rise from P to Q', 640, 110, { align: 'center' }); k.eyepiece(640, 230, 100, rise, { step: 0.01, big: 0.1 });
    },
    columns: [{ key: 'x', label: 'x', from: s => s.x }, { key: 'h', label: 'h', from: s => s.h }, { key: 'd', label: 'Rise', read: s => +(s.m * ((s.x + s.h) ** 2 - s.x ** 2)).toFixed(2), tol: 0.011 }, { key: 'q', label: 'Slope = rise ÷ h', calc: q => q.d / q.h, dp: 2 }],
    unique: true, rows: 6,
    results: [{ ask: 'Slope of the tangent at x = 2 (mean of the two closest secants)', from: rows => mean(rows.filter(q => q.x === 2 && abs(q.h) < 0.2).map(q => q.q)), true: s => 4 * s.m, tol: 0.05 }, { ask: 'When Q moves towards P, the secant becomes the', pick: ['Normal', 'Tangent', 'Chord'], answer: () => 'Tangent' }],
    why: 'Here f(x) = kx², so the slope of the secant is k(2x + h). When h comes close to zero, this becomes 2kx. This limit is the derivative f′(x).',
    trials: [1, 0.5, 0.1, -0.1, -0.5, -1].map(h => ({ set: { x: 2, h } })),
    viva: [['What does f′(x) = 0 mean?', 'The tangent is parallel to the x-axis.'], ['What does the derivative of distance with respect to time give?', 'The speed at one moment.'], ['Has |x| a derivative at x = 0?', 'No. The slopes from the left and from the right are different, −1 and 1.']],
  },
  circuit({
    id: 'm11b-13', lit: s => s.p === SHUT || s.q === SHUT, says: 'Look at p or q',
    wires: (k, s) => { k.wire([[120, 90], [250, 90]]); k.wire([[250, 50], [250, 130]]); k.wire([[540, 50], [540, 130]]); k.wire([[540, 90], [680, 90]]); for (const [y, on, t] of [[50, s.p, 'S₁'], [130, s.q, 'S₂']]) { k.wire([[250, y], [380, y]]); k.wire([[412, y], [540, y]]); k.key(396, y, on === SHUT, t); } },
    aim: "Show the meaning of 'or' between two statements with switches in parallel.",
    needs: ['Two switches', 'Lamp', 'Battery', 'Connecting wires'],
    idea: "Two switches in parallel give the current two ways. Let p be 'S₁ is closed' and q be 'S₂ is closed'. When the lamp glows, the statement 'p or q' is true.",
    steps: ['Set both switches.', 'Look at the lamp.', 'Go through all four combinations.', "Compare your table with the truth table of 'p or q'."],
    care: ['Use a battery only, never the mains.', 'Open the switches when you change the wires.'],
    results: [{ ask: "'p or q' is false", pick: ['Only when both are false', 'Only when both are true', 'When one of them is false'], answer: () => 'Only when both are false' }, { ask: "The 'or' of this circuit also includes the case 'both'. It is called", pick: ['Inclusive or', 'Exclusive or'], answer: () => 'Inclusive or' }],
    why: "The current needs only one closed way. So 'p or q' is true if at least one of the statements is true. In everyday speech 'or' sometimes means only one of the two, but not in mathematics.",
    viva: [["What is the symbol for 'or'?", 'p ∨ q.'], ["What is the negation of 'p or q'?", 'Not p and not q.'], ['How are the lamps in a house connected?', 'In parallel, so each works on its own.']],
  }),
  circuit({
    id: 'm11b-14', lit: s => s.p === SHUT && s.q === SHUT, says: 'Look at p and q',
    wires: (k, s) => { k.wire([[120, 90], [264, 90]]); k.wire([[296, 90], [484, 90]]); k.wire([[516, 90], [680, 90]]); k.key(280, 90, s.p === SHUT, 'S₁'); k.key(500, 90, s.q === SHUT, 'S₂'); },
    aim: "Show the meaning of 'and' between two statements with switches in series.",
    needs: ['Two switches', 'Lamp', 'Battery', 'Connecting wires'],
    idea: "Two switches in series lie on the same way. Let p be 'S₁ is closed' and q be 'S₂ is closed'. When the lamp glows, the statement 'p and q' is true.",
    steps: ['Set both switches.', 'Look at the lamp.', 'Go through all four combinations.', "Compare your table with the truth table of 'p and q'."],
    care: ['Use a battery only, never the mains.', 'Open the switches when you change the wires.'],
    results: [{ ask: "'p and q' is true", pick: ['Only when both are true', 'When one of them is true', 'Always'], answer: () => 'Only when both are true' }, { ask: "The negation of 'p and q' is", pick: ['Not p and not q', 'Not p or not q', 'p or q'], answer: () => 'Not p or not q' }],
    why: "One open switch stops the current in the whole circuit. So 'p and q' is false as soon as one of the statements is false. This matches the intersection of two sets.",
    viva: [["What is the symbol for 'and'?", 'p ∧ q.'], ['Give an example from daily life.', 'A machine that starts only when the cover is shut and the button is pressed.'], ['How many rows has a truth table for three statements?', '2³ = 8.']],
  }),
  {
    id: 'm11b-15',
    aim: 'Write the sample space when one, two or three dice are thrown.',
    needs: ['Three dice of different colours', 'Paper and pencil'],
    idea: 'The sample space is the set of all possible outcomes. A throw of two dice is an ordered pair: (2, 5) and (5, 2) are different, because the dice are different.',
    steps: ['Choose the number of dice.', 'Count all outcomes on the page.', 'For three dice, each of the six tables belongs to one number on the green die.', 'Compare the counts with powers of 6.'],
    care: ['Write the numbers always in the same order: red, blue, green.', 'Do not count the headings of the table.'],
    setup: () => ({ n: 2 }), controls: [{ key: 'n', label: 'Number of dice', min: 1, max: 3, step: 1 }],
    draw: (k, s) => {
      const six = [1, 2, 3, 4, 5, 6]; if (s.n === 1) six.forEach((v, i) => { k.rect(100 + i * 100, 180, 70, 70, { fill: '#f7d9df', r: 10 }); k.text(v, 135 + i * 100, 215, { align: 'center', size: 26, bold: true }); });
      if (s.n === 2) { k.text('Blue die', 420, 24, { align: 'center', color: k.C.blue }); k.text('Red die', 80, 225, { align: 'center', color: k.C.red }); six.forEach((a, i) => six.forEach((b, j) => { k.rect(140 + j * 94, 50 + i * 62, 90, 58, { fill: k.C.white, w: 1 }); k.text(`(${a}, ${b})`, 185 + j * 94, 79 + i * 62, { align: 'center' }); })); }
      if (s.n === 3) six.forEach((c, t) => { const x = 60 + (t % 3) * 246, y = 40 + Math.floor(t / 3) * 206; k.text(`Green die: ${c}`, x + 90, y - 14, { align: 'center', size: 15, color: k.C.green }); six.forEach((a, i) => six.forEach((b, j) => k.rect(x + j * 30, y + i * 28, 30, 28, { fill: k.C.white, w: 1 }))); }); if (s.n === 3) k.text('Each small square is one outcome: rows for the red die, columns for the blue die.', 400, 432, { align: 'center', size: 15 });
    },
    columns: [{ key: 'n', label: 'Dice', from: s => s.n }, { key: 'N', label: 'Number of outcomes', read: s => 6 ** s.n, tol: 0.1 }, { key: 'l', label: 'Outcomes ÷ 6', calc: q => q.N / 6, dp: 0 }],
    unique: true, rows: 3,
    results: [{ ask: 'Number of outcomes with four dice', from: rows => 6 * rows.find(q => q.n === 3)?.N, true: () => 1296, tol: 0.001 }, { ask: 'With two dice, the sum 7 comes from how many outcomes?', pick: ['1', '3', '6', '7'], answer: () => '6' }],
    why: 'Each new die multiplies the number of outcomes by 6, so n dice have 6ⁿ outcomes. For the sum 7 with two dice the outcomes are (1, 6), (2, 5), (3, 4), (4, 3), (5, 2) and (6, 1).',
    trials: [1, 2, 3].map(n => ({ set: { n } })),
    viva: [['What is an event?', 'A part of the sample space, for example "the sum is 7".'], ['What is the probability of a double with two dice?', '6/36 = 1/6.'], ['Is the outcome different if the dice look the same?', 'No. They are still two separate dice, so there are still 36 equally likely outcomes.']],
  },
  {
    id: 'm11b-16',
    aim: 'Write the sample space when a coin is tossed one, two, three or four times.',
    needs: ['Coins', 'Paper and pencil'],
    idea: 'Draw a tree. Each toss makes every branch split in two, one for head (H) and one for tail (T). Each way from the left to the right end is one outcome.',
    steps: ['Choose the number of tosses.', 'Count all the ends of the tree.', 'Choose a number of heads, and count the outcomes with exactly so many heads.', 'Do this for 0 to 3 heads with three tosses.', 'Add rows for two and four tosses.'],
    care: ['HT and TH are two different outcomes.', 'Go from top to bottom so that you miss no end.'],
    setup: () => ({ n: 3, h: 1 }), controls: [{ key: 'n', label: 'Tosses', min: 1, max: 4, step: 1 }, { key: 'h', label: 'Number of heads', min: 0, max: 4, step: 1 }],
    draw: (k, s) => {
      const y = (d, i) => 225 + (i - (2 ** d - 1) / 2) * (400 / 2 ** d), x = d => 60 + d * 125; each(s.n, d => each(2 ** d, i => [0, 1].forEach(b => { k.line(x(d) + 14, y(d, i), x(d + 1) - 14, y(d + 1, 2 * i + b), { w: 1.5, color: b ? k.C.orange : k.C.blue }); k.text(b ? 'T' : 'H', x(d + 1), y(d + 1, 2 * i + b), { align: 'center', bold: true, color: b ? k.C.orange : k.C.blue }); }))); k.circle(x(0), 225, 6, { fill: k.C.lead });
      each(2 ** s.n, i => k.text(i.toString(2).padStart(s.n, '0').replace(/0/g, 'H').replace(/1/g, 'T'), x(s.n) + 40, y(s.n, i), { size: 16 })); k.text('Count the outcomes', 700, 40, { align: 'center', size: 16 }); k.text(`with ${s.h} ${s.h === 1 ? 'head' : 'heads'}`, 700, 64, { align: 'center', size: 16, bold: true });
    },
    columns: [{ key: 'n', label: 'Tosses', from: s => s.n }, { key: 'N', label: 'All outcomes', read: s => 2 ** s.n, tol: 0.1 }, { key: 'h', label: 'Heads', from: s => s.h }, { key: 'f', label: 'Outcomes with so many heads', read: s => each(2 ** s.n, i => i.toString(2).padStart(s.n, '0').split('0').length - 1).filter(v => v === s.h).length, tol: 0.1 }, { key: 'p', label: 'Probability', calc: q => q.f / q.N, dp: 3 }],
    unique: true, rows: 6,
    results: [{ ask: 'With three tosses, the probabilities for 0, 1, 2 and 3 heads add up to', from: rows => rows.filter(q => q.n === 3).reduce((t, q) => t + q.p, 0), true: () => 1, tol: 0.002 }, { ask: 'Number of outcomes with six tosses', from: rows => rows.find(q => q.n === 3)?.N ** 2, true: () => 64, tol: 0.001 }],
    why: "n tosses have 2ⁿ outcomes. The number of outcomes with h heads is ⁿCₕ, the same numbers as in Pascal's triangle: 1, 3, 3, 1 for three tosses.",
    trials: [[3, 0], [3, 1], [3, 2], [3, 3], [2, 1], [4, 2]].map(([n, h]) => ({ set: { n, h } })),
    viva: [['What is the probability of at least one head in three tosses?', '1 − 1/8 = 7/8.'], ['Is one toss of three coins the same as three tosses of one coin?', 'Yes, the sample spaces have the same form.'], ['What is an impossible event here?', 'Four heads in three tosses. Its probability is 0.']],
  },
];
