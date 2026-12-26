import { angleLab, ruler, protractor, angle, mark, block } from './m9a.js';

const { PI, cos, sin, sqrt, hypot, round } = Math;
const mean = list => list.reduce((t, v) => t + v, 0) / list.length, tenth = v => +v.toFixed(1), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const BLUE = '#b9dcee', GOLD = '#f7dc8a', PINK = '#f0b7cd', LEAF = '#c5e3c4';

// ---- Areas by counting squares on a grid of 16 by 10 squares of 1 cm ----
const G = 34, at = ([x, y]) => [40 + x * G, 385 - y * G];
const holds = (poly, x, y) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; } return odd; };
// More than half a square counts as 1, half as ½ and less as 0.
const count = poly => { let n = 0; for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) { let hit = 0; for (let q = 0; q < 100; q++) if (holds(poly, i + 0.05 + (q % 10) / 10, j + 0.05 + Math.floor(q / 10) / 10)) hit++; n += hit > 56 ? 1 : hit >= 44 ? 0.5 : 0; } return n; };
const gridLab = ({ shapes, moves, begin, areas, calc, from = moves, note = () => [], ...lab }) => ({
  setup: begin, controls: moves,
  draw: (k, s) => {
    k.rect(40, 45, 16 * G, 10 * G, { fill: k.C.white, color: null }); shapes(s).forEach(q => k.poly(q.pts.map(at), { close: true, fill: q.fill, alpha: 0.75, color: null }));
    for (const i of range(0, 16)) k.line(40 + i * G, 45, 40 + i * G, 385, { color: '#aebac6', w: 1 }); for (const j of range(0, 10)) k.line(40, 45 + j * G, 584, 45 + j * G, { color: '#aebac6', w: 1 });
    shapes(s).forEach(q => k.poly(q.pts.map(at), { close: true, w: 3, dash: q.dash, color: q.color ?? k.C.ink })); k.text('Each square is 1 cm by 1 cm', 40, 412, { size: 15, color: k.C.soft });
    ['More than half a square: 1', 'Half a square: ½', 'Less than half: 0', ...note(s)].forEach((t, i) => k.text(t, 598, 70 + i * 26, { size: 15 }));
  },
  columns: [...from.map(c => ({ key: c.key, label: c.label, unit: c.unit, from: s => s[c.key] })), ...areas.map(a => ({ key: a.key, label: a.label, unit: 'cm²', read: s => count(a.poly(s)), tol: 1.5 })), ...calc],
  unique: true, rows: 5, ...lab,
});
const slant = s => [[1, 1], [1 + s.b, 1], [1 + s.b + s.shift, 1 + s.h], [1 + s.shift, 1 + s.h]], peak = s => [[4, 1], [4 + s.b, 1], [s.p, 1 + s.h]];
const trap = s => [[1, 1], [1 + s.b, 1], [1 + s.shift + s.a, 1 + s.h], [1 + s.shift, 1 + s.h]];
const base = { key: 'b', label: 'Base', min: 4, max: 8, step: 1, unit: 'cm' }, height = { key: 'h', label: 'Height', min: 3, max: 7, step: 1, unit: 'cm' };

// ---- Circles for the angle activities ----
const O = [285, 262], R = 160, on = a => [O[0] + R * cos((a * PI) / 180), O[1] + R * sin((a * PI) / 180)];
const ring = (k, lines) => { k.circle(...O, R, { w: 2.5 }); lines.forEach(([a, b, color]) => k.line(...a, ...b, { w: 2.5, color: color ?? k.C.lead })); };

// ---- Solids ----
const ovals = (k, x, y, r, h, fill) => { k.rect(x - r, y - h, 2 * r, h, { fill, color: null }); k.ellipse(x, y, r, r * 0.26, { fill }); k.rect(x - r + 1, y - h, 2 * r - 2, h - 2, { fill, color: null }); k.line(x - r, y - h, x - r, y); k.line(x + r, y - h, x + r, y); k.ellipse(x, y - h, r, r * 0.26, { fill: k.C.white }); };
const [CONE, HALF, CYL] = ['Cone', 'Hemisphere', 'Cylinder'], volume = s => (PI * s.r3 ** 3 * { [CONE]: 1, [HALF]: 2, [CYL]: 3 }[s.solid]) / 3;
const avg = (rows, solid) => mean(rows.filter(q => q.solid === solid).map(q => q.q));
const thread = (s, whole) => (PI * s.r4 ** 2 * (whole ? 2 : 1)) / s.w;

// ---- 15: classes of a grouped table, 5 units wide or more ----
const classes = { '0 to 10': [0, 10], '10 to 15': [10, 15], '15 to 20': [15, 20], '20 to 30': [20, 30], '30 to 50': [30, 50] };

// ---- Chance: also used by m10b. faces are the outcomes, batch is how many throws one button press makes. ----
export const chance = ({ faces, batches, name, thing, top, ...lab }) => {
  const total = s => s.n.reduce((a, b) => a + b, 0);
  return {
    setup: () => ({ n: faces.map(() => 0), face: faces[0], last: 0 }),
    controls: [...batches.map(q => ({ label: `${name} ${q} times`, act: s => { for (let i = 0; i < q; i++) { s.last = s.r(0, faces.length - 1, 1); s.n[s.last]++; } }, when: s => total(s) + q <= top })), { label: 'Start again', act: s => { s.n = faces.map(() => 0); } }, { key: 'face', label: 'Look at', options: faces }],
    draw: (k, s) => {
      const max = Math.max(20, ...s.n) * 1.12, step = [2, 5, 10, 20, 50, 100].find(q => max / q <= 9), hi = step * Math.ceil(max / step), g = k.graph(64, 40, 420, 330, { xmin: 0, xmax: faces.length, ymin: 0, ymax: hi, nx: faces.length, ny: hi / step, numbers: false });
      for (const q of range(0, hi / step)) k.text(q * step, 57, g.Y(q * step), { size: 14, align: 'right' }); k.text('Frequency', 40, 20, { size: 15 });
      faces.forEach((f, i) => { const v = s.n[i]; k.rect(g.X(i + 0.2), g.Y(v), g.X(0.6) - g.X(0), g.Y(0) - g.Y(v), { fill: f === s.face ? k.C.yellow : BLUE }); k.text(f, g.X(i + 0.5), 392, { align: 'center', bold: true }); });
      thing(k, 640, 90, s); k.text(`Throws so far: ${total(s)}`, 640, 160, { align: 'center' }); k.text(`Top of the bar for ${s.face}`, 640, 206, { align: 'center' }); k.eyepiece(640, 312, 88, s.n[faces.indexOf(s.face)], { step: 1, big: 5, min: 0 });
    },
    columns: [
      { key: 'n', label: 'Throws', from: total }, { key: 'face', label: 'Outcome', from: s => s.face },
      { key: 'f', label: 'Frequency', read: s => s.n[faces.indexOf(s.face)], tol: 0.5, when: s => total(s) > 0 || `${name} first.` }, { key: 'p', label: 'Frequency ÷ throws', calc: q => q.f / q.n, dp: 3 },
    ],
    unique: true, ...lab,
  };
};
export const die = (k, x, y, s) => { k.rect(x - 34, y - 34, 68, 68, { fill: k.C.white, r: 10 }); const v = s.last + 1, d = 18; for (const [i, j, when] of [[0, 0, v % 2], [-1, -1, v > 1], [1, 1, v > 1], [1, -1, v > 3], [-1, 1, v > 3], [-1, 0, v === 6], [1, 0, v === 6]]) if (when) k.circle(x + i * d, y + j * d, 5.5, { fill: k.C.black, color: null }); };

// The net of a box of size [l, b, h], and the box itself.
function net(id, { moves, begin, size, faces, ...lab }) {
  return {
    id, setup: begin, controls: moves,
    draw: (k, s) => {
      const [l, b, h] = size(s), cube = l === b && b === h && moves.length === 1, u = Math.min(36, 400 / (2 * h + 2 * b), 420 / (l + 2 * h)), x = 230 - (l * u) / 2, colors = cube ? [BLUE, BLUE, BLUE] : [BLUE, GOLD, PINK]; let y = 225 - (h + b) * u;
      const piece = (px, py, w, d, fill) => { k.rect(px, py, w * u, d * u, { fill, color: null }); for (const i of range(1, Math.max(1, w - 1))) if (i < w) k.line(px + i * u, py, px + i * u, py + d * u, { color: k.C.soft, w: 1 }); for (const j of range(1, Math.max(1, d - 1))) if (j < d) k.line(px, py + j * u, px + w * u, py + j * u, { color: k.C.soft, w: 1 }); k.rect(px, py, w * u, d * u, { w: 2.5 }); };
      for (const [d, fill, wings] of [[h, colors[0]], [b, colors[1], true], [h, colors[0]], [b, colors[1]]]) { piece(x, y, l, d, fill); if (wings) { piece(x - h * u, y, h, d, colors[2]); piece(x + l * u, y, h, d, colors[2]); } y += d * u; }
      const v = Math.min(26, 130 / Math.max(l, b, h)); block(k, k.space(610, 260, v, 30, 20), { at: [-l / 2, -b / 2, 0], size: [l, b, h], fill: cube ? BLUE : GOLD }); k.text('The net, opened out', 230, 438, { align: 'center' }); k.text('The solid', 620, 330, { align: 'center' }); k.text('Each square is 1 cm²', 620, 360, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [...moves.map(c => ({ key: c.key, label: c.label, unit: 'cm', from: s => s[c.key] })), ...faces.map(f => ({ key: f.key, label: f.label, unit: f.unit ?? 'cm²', read: f.of, tol: 0.1 })), ...lab.calc], unique: true, ...lab,
  };
}

const SIDES = { AB: ['A', 'B'], BC: ['B', 'C'], CA: ['C', 'A'] }, tri = s => ({ A: [130 + s.x * 40, 330 - s.y * 34], B: [140, 330], C: [500, 330] }), len = (s, q) => { const P = tri(s), [a, b] = SIDES[q].map(n => P[n]); return hypot(a[0] - b[0], a[1] - b[1]) / 40; };
const corner = { A: ['B', 'A', 'C'], B: ['A', 'B', 'C'], C: ['A', 'C', 'B'] }, turn = (s, n) => { const P = tri(s); return angle(...corner[n].map(q => P[q])); };

export default [
  {
    id: 'm9b-1',
    aim: 'Show that in a triangle the greater angle is opposite the longer side.',
    needs: ['Card triangles with unequal sides', 'Ruler', 'Protractor'],
    idea: 'Each angle of a triangle looks at the side opposite to it: A at BC, B at CA and C at AB. If you open an angle wider without changing its two arms, the opposite side gets longer.',
    steps: ['Move A to make a triangle with three unequal sides.', 'Put the ruler on each side and read its length.', 'Put the protractor on each angle and read it.', 'Compare the order of the sides with the order of the opposite angles.', 'Repeat for at least three triangles.'],
    care: ['Read lengths from the zero mark of the ruler, not from its edge.', 'Compare a side with the angle opposite to it, not with one next to it.'],
    setup: () => ({ x: 2, y: 5, tool: 'Ruler on AB' }),
    controls: [{ key: 'x', label: 'Move A sideways', min: 0, max: 9, step: 1 }, { key: 'y', label: 'Move A up', min: 3, max: 6, step: 1 }, { key: 'tool', label: 'Measure', options: ['Ruler on AB', 'Ruler on BC', 'Ruler on CA', 'Protractor on A', 'Protractor on B', 'Protractor on C'] }],
    draw: (k, s) => {
      const P = tri(s), q = s.tool.split(' on ')[1]; k.poly([P.A, P.B, P.C], { close: true, fill: '#eef4f8', w: 2.5 });
      if (s.tool[0] === 'R') { const [a, b] = SIDES[q].map(n => P[n]), flip = a[0] > b[0], [p, e] = flip ? [b, a] : [a, b]; ruler(k, p, (Math.atan2(e[1] - p[1], e[0] - p[0]) * 180) / PI, 40, Math.ceil(len(s, q) + 0.2), q === 'BC' ? 1 : -1); } else protractor(k, ...corner[q].map(n => P[n]), [690, 330]);
      for (const [n, dx, dy] of [['A', 0, -17], ['B', -17, 6], ['C', 17, 6]]) k.text(n, P[n][0] + dx, P[n][1] + dy, { align: 'center', bold: true, color: k.C.ink }); k.text('Angle A is opposite BC', 575, 60, { size: 15 }); k.text('Angle B is opposite CA', 575, 86, { size: 15 }); k.text('Angle C is opposite AB', 575, 112, { size: 15 });
    },
    columns: [...['BC', 'CA', 'AB'].map(q => ({ key: q, label: q, unit: 'cm', read: s => tenth(len(s, q)), tol: 0.1 })), ...['A', 'B', 'C'].map(n => ({ key: n, label: `Angle ${n}`, unit: '°', read: s => round(turn(s, n)), tol: 1 }))], rows: 3,
    results: [
      { ask: 'The greatest angle is always opposite', pick: ['The shortest side', 'The longest side', 'The side BC'], answer: () => 'The longest side' },
      { ask: 'In triangle PQR, PQ = 7 cm, QR = 5 cm and RP = 6 cm. The smallest angle is', pick: ['P', 'Q', 'R'], answer: () => 'P' },
    ],
    why: 'In every triangle the order of the angles is the same as the order of the opposite sides. If two sides are equal, the angles opposite to them are equal too. The angles are not proportional to the sides: twice the side does not mean twice the angle.',
    trials: [[2, 5], [0, 6], [8, 4], [9, 6]].map(([x, y]) => ({ set: { x, y } })),
    viva: [['Which side of a right triangle is the longest?', 'The hypotenuse, because it is opposite the greatest angle, 90°.'], ['Can the sides of a triangle be 3 cm, 4 cm and 8 cm?', 'No. Two sides together must be longer than the third.'], ['What can you say about the angles of an isosceles triangle?', 'The angles opposite the equal sides are equal.']],
  },
  gridLab({
    id: 'm9b-2', moves: [base, { ...height, max: 7 }, { key: 'shift', label: 'Slide the top edge', min: 0, max: 7, step: 1, unit: 'cm' }], begin: () => ({ b: 6, h: 4, shift: 3 }),
    shapes: s => [{ pts: slant({ ...s, shift: 0 }), fill: '#f3f6f8', color: '#6f7884', dash: [6, 5] }, { pts: slant(s), fill: BLUE }], areas: [{ key: 'n', label: 'Squares counted', poly: slant }], calc: [{ key: 'bh', label: 'Base × height', unit: 'cm²', calc: q => q.b * q.h, dp: 0 }],
    aim: 'Show that parallelograms on the same base and between the same parallels are equal in area.',
    needs: ['Squared paper of 1 cm', 'Card strips or a geoboard with rubber bands', 'Ruler'],
    idea: 'Keep the base fixed and slide the opposite side along a line parallel to the base. The slanting sides get longer, but the height does not change. The dashed rectangle has the same base and height.',
    steps: ['Set the base and the height.', 'Slide the top edge and count the squares inside the parallelogram.', 'Keep the base and height, slide again and count again.', 'Do this for at least five parallelograms, with more than one height.', 'Compare your count with base × height.'],
    care: ['Count in rows, so that you miss no square.', 'Counting cut squares is not exact. A difference of one square is normal.'],
    results: [{ ask: 'Squares counted ÷ (base × height), mean of your table', from: rows => mean(rows.map(q => q.n / q.bh)), true: () => 1, tol: 0.06 }, { ask: 'When the top edge slides and the height stays the same, the area', pick: ['Grows', 'Becomes smaller', 'Stays the same'], answer: () => 'Stays the same' }],
    why: 'Cut the triangle from one end of the parallelogram and place it at the other end. You get the rectangle with the same base and height. So the area is base × height, and the slant does not matter.',
    trials: [[6, 4, 0], [6, 4, 3], [6, 4, 7], [5, 6, 2], [8, 3, 5]].map(([b, h, shift]) => ({ set: { b, h, shift } })),
    viva: [['What does "between the same parallels" mean?', 'The bases lie on one line and the opposite sides on another line parallel to it.'], ['Do these parallelograms have equal perimeters?', 'No. The more it slants, the longer the slanting sides.'], ['Is a rectangle a parallelogram?', 'Yes, one with right angles.']],
  }),
  gridLab({
    id: 'm9b-3', moves: [base, height, { key: 'p', label: 'Move the top corner', min: 0, max: 15, step: 1, unit: 'cm' }], begin: () => ({ b: 6, h: 6, p: 5 }),
    shapes: s => [{ pts: peak(s), fill: GOLD }], areas: [{ key: 'n', label: 'Squares counted', poly: peak }], calc: [{ key: 'half', label: '½ × base × height', unit: 'cm²', calc: q => (q.b * q.h) / 2, dp: 1 }],
    aim: 'Show that triangles on the same base and between the same parallels are equal in area.',
    needs: ['Squared paper of 1 cm', 'Geoboard with rubber bands', 'Ruler'],
    idea: 'Hold the base of a rubber band triangle and move the third corner along a line parallel to the base. The shape changes a lot, but the height stays the same.',
    steps: ['Set the base and the height.', 'Move the top corner and count the squares inside the triangle.', 'Keep the base and height, move the corner again and count again.', 'Do this for at least five triangles, with more than one height.', 'Compare your count with ½ × base × height.'],
    care: ['Count in rows, and count half squares as ½.', 'In a thin slanting triangle the count is less exact.'],
    results: [{ ask: 'Squares counted ÷ (base × height), mean of your table', from: rows => mean(rows.map(q => q.n / (2 * q.half))), true: () => 0.5, tol: 0.08 }, { ask: 'A median divides a triangle into two triangles of', pick: ['Equal area', 'Equal perimeter', 'The same shape'], answer: () => 'Equal area' }],
    why: 'A triangle is half of a parallelogram with the same base and height, so its area is ½ × base × height. Moving the corner along the parallel line changes neither the base nor the height.',
    trials: [[6, 6, 4], [6, 6, 7], [6, 6, 10], [8, 5, 6], [7, 7, 2], [8, 7, 13]].map(([b, h, p]) => ({ set: { b, h, p } })),
    viva: [['Two triangles have equal areas and the same base. What about their heights?', 'The heights are equal, so their third corners lie on a line parallel to the base.'], ['What is the area of a triangle with base 10 cm and height 7 cm?', '35 cm².'], ['Are triangles of equal area always congruent?', 'No. They can have quite different shapes.']],
  }),
  gridLab({
    id: 'm9b-4', moves: [{ ...base, max: 7 }, height, { key: 'shift', label: 'Slide the parallelogram', min: 0, max: 4, step: 1, unit: 'cm' }, { key: 'p', label: 'Move the corner of the triangle', min: 0, max: 15, step: 1, unit: 'cm' }], begin: () => ({ b: 6, h: 6, shift: 2, p: 9 }),
    shapes: s => [{ pts: [[4, 1], [4 + s.b, 1], [4 + s.b + s.shift, 1 + s.h], [4 + s.shift, 1 + s.h]], fill: BLUE }, { pts: peak(s), fill: GOLD, color: '#c8324b' }],
    areas: [{ key: 'P', label: 'Parallelogram (blue outline)', poly: s => [[4, 1], [4 + s.b, 1], [4 + s.b + s.shift, 1 + s.h], [4 + s.shift, 1 + s.h]] }, { key: 'T', label: 'Triangle (red outline)', poly: peak }], calc: [{ key: 'q', label: 'Triangle ÷ parallelogram', calc: q => q.T / q.P, dp: 2 }],
    aim: 'Show that a triangle has half the area of a parallelogram on the same base and between the same parallels.',
    needs: ['Squared paper of 1 cm', 'Card, scissors and coloured pencils', 'Ruler'],
    idea: 'A diagonal cuts a parallelogram into two equal triangles. Any other triangle on the same base with the same height has the same area as one of them.',
    steps: ['Set the base and height, and slide both figures as you like.', 'Count the squares inside the parallelogram.', 'Count the squares inside the triangle.', 'Repeat for at least five pairs.', 'Work out triangle ÷ parallelogram.'],
    care: ['The two figures overlap. Follow one outline at a time.', 'Count half squares as ½.'],
    results: [{ ask: 'Triangle ÷ parallelogram, mean of your table', from: rows => mean(rows.map(q => q.q)), true: () => 0.5, tol: 0.08 }, { ask: 'A parallelogram has an area of 48 cm². A triangle on the same base and between the same parallels has', pick: ['24 cm²', '48 cm²', '96 cm²'], answer: () => '24 cm²' }],
    why: 'The ratio is one half for every pair, however far the figures slide. That is the reason for the ½ in the formula of the triangle.',
    trials: [[6, 6, 2, 9], [6, 6, 4, 6], [7, 5, 0, 8], [7, 7, 3, 6], [6, 7, 1, 12]].map(([b, h, shift, p]) => ({ set: { b, h, shift, p } })),
    viva: [['When does the triangle lie completely inside the parallelogram?', 'When its corner is on the side opposite to the base.'], ['How would you prove the rule?', 'Draw a parallelogram on the triangle by adding an equal triangle. It has the same base and height as the first one.'], ['What if the triangle has twice the height?', 'Then its area equals that of the parallelogram.']],
  }),
  angleLab({
    id: 'm9b-5',
    aim: 'Show that the angle at the centre is twice the angle at the circle on the same arc.',
    needs: ['Circle drawn on paper', 'Thread, pins and drawing board', 'Protractor'],
    idea: 'The arc AB is seen from the centre O and from a point P on the rest of the circle. The angle AOB is at the centre and APB is at the circle.',
    steps: ['Choose the size of the arc AB.', 'Read the angle AOB with the protractor.', 'Read the angle APB.', 'Move P and read again.', 'Repeat for at least five cases with different arcs.'],
    care: ['Mark the centre exactly.', 'P must be on the major arc, on the other side from AB.', 'Read the scale that starts at zero on one arm.'],
    begin: () => ({ c: 80, p: 4 }), moves: [{ key: 'c', label: 'Size of the arc', min: 60, max: 160, step: 10 }, { key: 'p', label: 'Move P', min: 1, max: 7, step: 1 }],
    figure: s => ({ O, A: on(90 + s.c / 2), B: on(90 - s.c / 2), P: on(218 + s.p * 13) }), arms: { AOB: ['A', 'O', 'B'], APB: ['A', 'P', 'B'] }, glass: [670, 330],
    scene: (k, s, { A, B, P }) => ring(k, [[A, O], [B, O], [A, P, k.C.green], [B, P, k.C.green]]), calc: [{ key: 'q', label: 'AOB ÷ APB', calc: q => q.AOB / q.APB, dp: 2 }], rows: 5,
    results: [{ ask: 'AOB ÷ APB, mean of your table', from: rows => mean(rows.map(q => q.q)), true: () => 2, tol: 0.03 }, { ask: 'An arc makes 130° at the centre. At the circle it makes', unit: '°', from: rows => 130 / mean(rows.map(q => q.q)), true: () => 65, tol: 0.03 }],
    why: 'Draw PO and make it longer. It cuts the figure into isosceles triangles, because all radii are equal. Each exterior angle at O is twice the angle at P, so the whole angle AOB is twice APB.',
    trials: [[80, 4], [80, 2], [120, 5], [100, 6], [150, 3]].map(([c, p]) => ({ set: { c, p } })),
    viva: [['What is the angle in a semicircle?', '90°, because the angle at the centre is 180°.'], ['What if P is on the minor arc?', 'Then APB is half of the reflex angle AOB.'], ['Does the size of the circle matter?', 'No.']],
  }),
  angleLab({
    id: 'm9b-6',
    aim: 'Show that angles in the same segment of a circle are equal.',
    needs: ['Circle drawn on paper', 'Card, scissors and pins', 'Protractor'],
    idea: 'A chord AB cuts a circle into two segments. From every point on the same arc the chord is seen under the same angle, although the distances to A and B are different.',
    steps: ['Choose a chord AB.', 'Read the angle at P and the angle at Q.', 'Move P and Q along the arc and read again.', 'Repeat with another chord until you have at least five rows.', 'Compare the angles in each row.'],
    care: ['P and Q must be on the same side of AB.', 'Place the centre of the protractor exactly on the point.'],
    begin: () => ({ c: 100, p: 1, q: 6 }), moves: [{ key: 'c', label: 'Size of the arc AB', min: 60, max: 180, step: 20 }, { key: 'p', label: 'Move P', min: 0, max: 3, step: 1 }, { key: 'q', label: 'Move Q', min: 5, max: 8, step: 1 }],
    figure: s => ({ A: on(90 + s.c / 2), B: on(90 - s.c / 2), P: on(212 + s.p * 14.5), Q: on(212 + s.q * 14.5) }), arms: { APB: ['A', 'P', 'B'], AQB: ['A', 'Q', 'B'] }, glass: [670, 330],
    scene: (k, s, { A, B, P, Q }) => ring(k, [[A, B], [A, P, k.C.green], [B, P, k.C.green], [A, Q, k.C.violet], [B, Q, k.C.violet]]), calc: [{ key: 'd', label: 'Difference', unit: '°', calc: q => Math.abs(q.APB - q.AQB), dp: 0 }], rows: 5,
    results: [{ ask: 'Angles in the same segment are', pick: ['Equal', 'Supplementary', 'In the ratio 2 : 1'], answer: () => 'Equal' }, { ask: 'When AB is a diameter, the angle at the circle is', unit: '°', from: rows => mean(rows.filter(q => q.APB > 85).map(q => (q.APB + q.AQB) / 2)), true: () => 90, tol: 0.02 }],
    why: 'Both angles stand on the same arc AB, so each is half of the angle that this arc makes at the centre. With a diameter that angle is 180°, so the angle at the circle is a right angle.',
    trials: [[100, 1, 6], [100, 3, 8], [140, 0, 5], [60, 2, 7], [180, 1, 7]].map(([c, p, q]) => ({ set: { c, p, q } })),
    viva: [['What is a segment of a circle?', 'The region between a chord and one of its arcs.'], ['How can a carpenter find the centre of a round table with a set square?', 'Place the right angle on the edge. Its arms cut off a diameter. Two diameters cross at the centre.'], ['What are concyclic points?', 'Points that lie on one circle.']],
  }),
  angleLab({
    id: 'm9b-7',
    aim: 'Show that the opposite angles of a cyclic quadrilateral add up to 180°.',
    needs: ['Circle drawn on paper', 'Ruler, scissors and coloured pencils', 'Protractor'],
    idea: 'A quadrilateral with all four corners on one circle is called cyclic. The angles A and C stand on the two arcs that together make the whole circle.',
    steps: ['Move the corners along the circle.', 'Read all four angles with the protractor.', 'Add A + C and B + D.', 'Repeat for at least four quadrilaterals.'],
    care: ['All four corners must be on the circle.', 'Measure each angle inside the quadrilateral.'],
    begin: () => ({ a: 2, b: 2, d: 2 }), moves: [{ key: 'a', label: 'Move A', min: 0, max: 4, step: 1 }, { key: 'b', label: 'Move B', min: 0, max: 4, step: 1 }, { key: 'd', label: 'Move D', min: 0, max: 4, step: 1 }],
    figure: s => ({ A: on(200 + s.a * 12), B: on(125 + s.b * 12), C: on(35), D: on(290 + s.d * 12) }), arms: { A: ['B', 'A', 'D'], B: ['A', 'B', 'C'], C: ['B', 'C', 'D'], D: ['A', 'D', 'C'] }, glass: [680, 330],
    scene: (k, s, { A, B, C, D }) => { k.poly([A, B, C, D], { close: true, fill: '#eef4f8', color: null }); ring(k, [[A, B], [B, C], [C, D], [D, A]]); }, calc: [{ key: 'ac', label: 'A + C', unit: '°', calc: q => q.A + q.C, dp: 0 }, { key: 'bd', label: 'B + D', unit: '°', calc: q => q.B + q.D, dp: 0 }], rows: 4,
    results: [{ ask: 'Mean of A + C', unit: '°', from: rows => mean(rows.map(q => q.ac)), true: () => 180, tol: 0.012 }, { ask: 'In a cyclic quadrilateral one angle is 75°. The opposite angle is', unit: '°', from: rows => mean(rows.map(q => (q.ac + q.bd) / 2)) - 75, true: () => 105, tol: 0.02 }],
    why: 'Angle A is half of one arc BCD and angle C is half of the other arc BAD. The two arcs together make 360°, so A + C = 180°. The converse is also true: if opposite angles add up to 180°, the four points lie on a circle.',
    trials: [[2, 2, 2], [0, 4, 1], [4, 0, 3], [1, 3, 4], [3, 1, 0]].map(([a, b, d]) => ({ set: { a, b, d } })),
    viva: [['Is every rectangle cyclic?', 'Yes. Opposite angles add up to 180°. The circle has its centre where the diagonals cross.'], ['Is every parallelogram cyclic?', 'Only if it is a rectangle, because opposite angles are equal.'], ['What is an exterior angle of a cyclic quadrilateral equal to?', 'The interior opposite angle.']],
  }),
  gridLab({
    id: 'm9b-8', moves: [{ key: 'a', label: 'Top side a', min: 2, max: 6, step: 1, unit: 'cm' }, { key: 'b', label: 'Bottom side b', min: 6, max: 9, step: 1, unit: 'cm' }, { ...height, label: 'Height h' }, { key: 'shift', label: 'Slide the top side', min: 0, max: 5, step: 1, unit: 'cm' }], begin: () => ({ a: 4, b: 8, h: 4, shift: 2 }),
    shapes: s => [{ pts: trap(s), fill: BLUE }, ...(1 + s.b + s.a + Math.max(0, s.b - s.a) <= 16 ? [{ pts: [[1 + s.b, 1], [1 + s.b + s.a, 1], [1 + s.shift + s.a + s.b, 1 + s.h], [1 + s.shift + s.a, 1 + s.h]].filter(p => p[0] <= 16.5), fill: LEAF, color: '#6f7884', dash: [6, 5] }] : [])], areas: [{ key: 'n', label: 'Squares in the trapezium', poly: trap }], calc: [{ key: 'q', label: '½(a + b)h', unit: 'cm²', calc: q => ((q.a + q.b) * q.h) / 2, dp: 1 }],
    note: () => ['', 'Blue: the trapezium', 'Green: an equal one,', 'turned upside down'],
    aim: 'Find a formula for the area of a trapezium.',
    needs: ['Two equal trapeziums cut from card', 'Squared paper of 1 cm', 'Ruler and glue'],
    idea: 'Turn one of two equal trapeziums upside down and place it next to the other. Together they make a parallelogram with base a + b and height h. The trapezium is half of it.',
    steps: ['Set the parallel sides a and b and the height h.', 'Count the squares inside the blue trapezium.', 'Look at the parallelogram that both make together.', 'Repeat for at least five trapeziums.', 'Compare your count with ½(a + b)h.'],
    care: ['The height is the distance between the parallel sides, not the slanting side.', 'Count half squares as ½.'],
    results: [{ ask: 'Squares counted ÷ ½(a + b)h, mean of your table', from: rows => mean(rows.map(q => q.n / q.q)), true: () => 1, tol: 0.06 }, { ask: 'Area of a trapezium with parallel sides 10 cm and 14 cm and height 5 cm', unit: 'cm²', from: rows => 60 * mean(rows.map(q => q.n / q.q)), true: () => 60, tol: 0.06 }],
    why: 'The two trapeziums form a parallelogram of area (a + b)h, so one of them has ½(a + b)h. If a = 0 the formula gives a triangle, and if a = b it gives a parallelogram.',
    trials: [[4, 8, 4, 2], [2, 6, 6, 1], [6, 9, 5, 0], [3, 7, 3, 4], [5, 8, 7, 2]].map(([a, b, h, shift]) => ({ set: { a, b, h, shift } })),
    viva: [['What is a trapezium?', 'A quadrilateral with one pair of parallel sides.'], ['How else can you find its area?', 'Cut it along a diagonal into two triangles with areas ½ah and ½bh.'], ['What is the area if a = 3 cm, b = 5 cm and h = 4 cm?', '16 cm².']],
  }),
  net('m9b-9', {
    moves: [{ key: 'a', label: 'Edge of the cube', min: 1, max: 5, step: 1, unit: 'cm' }], begin: () => ({ a: 2 }), size: s => [s.a, s.a, s.a],
    faces: [{ key: 'one', label: 'Squares in one face', of: s => s.a ** 2 }, { key: 'k', label: 'Number of faces', unit: '', of: () => 6 }], calc: [{ key: 'all', label: 'Surface area', unit: 'cm²', calc: q => q.one * q.k, dp: 0 }],
    aim: 'Find a formula for the surface area of a cube from its net.', needs: ['Card, squared paper and scissors', 'Ruler and glue'],
    idea: 'If you cut a cube along some edges and open it out flat, you get its net. The surface area of the cube is the area of the whole net.',
    steps: ['Choose the edge of the cube.', 'Count the squares in one face of the net.', 'Count the faces.', 'Repeat for at least four cubes.', 'Write the surface area with the edge a.'], care: ['Leave small flaps when you cut a real net, or you cannot glue it.', 'Not every pattern of six squares folds into a cube.'], rows: 4,
    results: [{ ask: 'Surface area of a cube with an edge of 9 cm', unit: 'cm²', from: rows => 81 * mean(rows.map(q => q.all / q.a ** 2)), true: () => 486, tol: 0.005 }, { ask: 'When the edge is doubled, the surface area is', pick: ['Doubled', '4 times as large', '8 times as large'], answer: () => '4 times as large' }],
    why: 'All six faces are equal squares of area a², so the surface area is 6a². The four side faces alone give the lateral surface area, 4a².', trials: [1, 2, 3, 4, 5].map(a => ({ set: { a } })),
    viva: [['How many different nets has a cube?', '11.'], ['What is the edge of a cube with surface area 150 cm²?', '6a² = 150, so a = 5 cm.'], ['What is lateral surface area?', 'The area of the side faces only, without the top and the bottom.']],
  }),
  net('m9b-10', {
    moves: [{ key: 'l', label: 'Length l', min: 3, max: 6, step: 1, unit: 'cm' }, { key: 'b', label: 'Breadth b', min: 1, max: 4, step: 1, unit: 'cm' }, { key: 'h', label: 'Height h', min: 1, max: 4, step: 1, unit: 'cm' }], begin: () => ({ l: 4, b: 3, h: 2 }), size: s => [s.l, s.b, s.h],
    faces: [{ key: 'top', label: 'Top (yellow)', of: s => s.l * s.b }, { key: 'front', label: 'Front (blue)', of: s => s.l * s.h }, { key: 'side', label: 'Side (pink)', of: s => s.b * s.h }], calc: [{ key: 'all', label: '2 × (top + front + side)', unit: 'cm²', calc: q => 2 * (q.top + q.front + q.side), dp: 0 }],
    aim: 'Find a formula for the surface area of a cuboid from its net.', needs: ['Card, squared paper and scissors', 'Ruler and glue', 'An empty box'],
    idea: 'A cuboid has six rectangular faces in three equal pairs: top and bottom, front and back, left and right. Opened out, they form its net.',
    steps: ['Choose the length, breadth and height.', 'Count the squares in one yellow, one blue and one pink face.', 'Check that each colour appears twice.', 'Repeat for at least four cuboids.', 'Write the surface area with l, b and h.'], care: ['Count each kind of face once and double it at the end.', 'Use the same unit for l, b and h.'], rows: 4,
    results: [{ ask: 'Surface area of a box 10 cm × 8 cm × 5 cm', unit: 'cm²', from: rows => 340 * mean(rows.map(q => q.all / (2 * (q.l * q.b + q.b * q.h + q.l * q.h)))), true: () => 340, tol: 0.005 }, { ask: 'The surface area of a cuboid is', pick: ['lbh', '2(lb + bh + hl)', '2h(l + b)'], answer: () => '2(lb + bh + hl)' }],
    why: 'The pairs have areas lb, lh and bh, so the total is 2(lb + bh + hl). The four walls alone have 2h(l + b), which is what you need to paint a room without its ceiling and floor.', trials: [[4, 3, 2], [6, 4, 1], [5, 2, 3], [3, 3, 3], [6, 1, 4]].map(([l, b, h]) => ({ set: { l, b, h } })),
    viva: [['When is a cuboid a cube?', 'When l = b = h. Then 2(lb + bh + hl) becomes 6a².'], ['What is the area of the four walls of a room 5 m × 4 m × 3 m?', '2 × 3 × (5 + 4) = 54 m².'], ['How many edges and corners has a cuboid?', '12 edges and 8 corners.']],
  }),
  {
    id: 'm9b-11',
    aim: 'Find the curved surface area of a cone by rolling up a sector of a circle.',
    needs: ['Sector cut from paper', 'Protractor and ruler', 'Sticky tape'],
    idea: 'When a sector is rolled up, its radius becomes the slant height l of the cone and its arc becomes the edge of the base. So the curved surface of the cone has the same area as the sector.',
    steps: ['Choose the radius and the angle of the sector.', 'Roll it up into a cone.', 'Read the diameter of the base with the ruler.', 'Repeat for at least five sectors.', 'Compare πrl with the area of the sector.'],
    care: ['Join the two straight edges without any overlap.', 'The slant height is not the height of the cone.'],
    setup: () => ({ l: 6, q: 180, t: 0, roll: false }), controls: [{ key: 'l', label: 'Radius of the sector', min: 4, max: 7, step: 1, unit: 'cm' }, { key: 'q', label: 'Angle of the sector', min: 90, max: 270, step: 30, unit: '°' }, { label: 'Roll it into a cone', act: s => { s.roll = true; }, when: s => !s.roll }], change: s => { s.roll = false; s.t = 0; }, tick: (s, dt) => { if (s.roll) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const u = 26, L = s.l * u, c = [200, 215], r = ((s.l * s.q) / 360) * u, from = -90 - s.q / 2, rim = range(0, 40).map(i => from + (s.q * i) / 40).map(a => [c[0] + L * cos((a * PI) / 180), c[1] + L * sin((a * PI) / 180)]);
      k.poly([c, ...rim], { close: true, fill: GOLD, w: 2.5 }); k.text(`Sector: radius ${s.l} cm, angle ${s.q}°`, 200, 430, { align: 'center' });
      if (s.t > 0) { const h = sqrt(L * L - r * r), y = 340, x = 590; k.ellipse(x, y, r, r * 0.22, { fill: GOLD }); k.poly([[x - r, y], [x, y - h * s.t], [x + r, y]], { fill: GOLD, w: 2.5 }); if (s.t === 1) { ruler(k, [x - r, y + 38], 0, u, Math.ceil((2 * r) / u + 0.3)); for (const e of [-r, r]) k.line(x + e, y, x + e, y + 38, { color: k.C.red, w: 1.5, dash: [4, 4] }); } k.text('l', x - r / 2 - 14, y - h / 2 - 6, { align: 'center', bold: true }); k.text('l is the slant height', x, 430, { align: 'center', size: 15 }); } else k.text('Roll the sector up', 590, 220, { align: 'center', color: k.C.soft });
    },
    columns: [{ key: 'l', label: 'l', unit: 'cm', from: s => s.l }, { key: 'q', label: 'Angle', unit: '°', from: s => s.q }, { key: 'd', label: 'Diameter of the base', unit: 'cm', read: s => tenth((2 * s.l * s.q) / 360), tol: 0.1, when: s => s.t === 1 || 'Roll the sector into a cone first.' }, { key: 'cone', label: 'π × r × l', unit: 'cm²', calc: q => (PI * q.d * q.l) / 2, dp: 1 }, { key: 'sec', label: 'Area of the sector', unit: 'cm²', calc: q => (q.q / 360) * PI * q.l ** 2, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'πrl ÷ area of the sector, mean of your table', from: rows => mean(rows.map(q => q.cone / q.sec)), true: () => 1, tol: 0.02 }, { ask: 'Curved surface area of a cone with r = 7 cm and l = 10 cm (π = 22/7)', unit: 'cm²', from: rows => 220 * mean(rows.map(q => q.cone / q.sec)), true: () => 220, tol: 0.02 }],
    why: 'The arc of the sector is 2πr, because it becomes the edge of the base. A sector with arc s and radius l has the area ½sl, so the curved surface is ½ × 2πr × l = πrl.',
    trials: [[6, 180], [5, 120], [7, 90], [4, 270], [6, 240], [7, 150]].map(([l, q]) => ({ set: { l, q }, do: ['Roll it into a cone'], wait: 1.2 })),
    viva: [['How are l, h and r related?', 'l² = h² + r², from the right triangle inside the cone.'], ['What happens to the cone when the angle of the sector grows?', 'It becomes wider and flatter.'], ['What is the total surface area of a closed cone?', 'πrl + πr² = πr(l + r).']],
  },
  {
    id: 'm9b-12',
    aim: 'Compare the volumes of a cone, a hemisphere and a cylinder with equal radius and height.',
    needs: ['Hollow cone, hemisphere and cylinder with the same radius, and height equal to the radius', 'Water', 'Measuring cylinder', 'Ruler'],
    idea: 'All three vessels have radius r and height r. Fill each one with water and pour it into a measuring cylinder. 1 mL of water takes up 1 cm³.',
    steps: ['Choose the radius and a vessel.', 'Fill it to the edge and pour the water into the measuring cylinder.', 'Read the volume.', 'Do this for all three vessels, then again with another radius.', 'Compare the three volumes.'],
    care: ['Read the bottom of the meniscus with your eye at its level.', 'Shake out the last drops.', 'Fill each vessel exactly to the edge.'],
    setup: () => ({ r3: 3, solid: CONE, t: 0, pour: false }), controls: [{ key: 'r3', label: 'Radius', min: 3, max: 5, step: 0.5, unit: 'cm' }, { key: 'solid', label: 'Vessel', options: [CONE, HALF, CYL] }, { label: 'Fill it and pour', act: s => { s.pour = true; }, when: s => !s.pour }], change: s => { s.pour = false; s.t = 0; }, tick: (s, dt) => { if (s.pour) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const r = s.r3 * 22, x = 190, y = 240, V = volume(s) * s.t, full = s.pour ? k.C.white : k.C.water; k.bench();
      if (s.solid === CONE) k.poly([[x - r, y - r], [x, y], [x + r, y - r]], { fill: full }); if (s.solid === HALF) k.arc(x, y - r, r, 0, 180, { fill: full }); if (s.solid === CYL) { k.rect(x - r, y - r, 2 * r, r, { fill: full }); }
      k.ellipse(x, y - r, r, r * 0.2, { fill: full }); k.line(x, y - r, x + r, y - r, { color: k.C.red }); k.text(`r = ${s.r3} cm`, x, y - r - r * 0.2 - 16, { align: 'center' }); k.text(`Height = ${s.r3} cm`, x, y + 24, { align: 'center' }); k.text(s.solid, x, 330, { align: 'center', bold: true });
      const Y = q => 400 - q * 0.86; k.rect(400, 40, 70, 366, { fill: k.C.white }); k.rect(402, Y(V), 66, 404 - Y(V), { fill: k.C.water, color: null }); k.scale(476, Y(400), 344, 0, 400, { vertical: true, step: 10, big: 100, body: null }); k.text('mL', 505, 30, { align: 'center', size: 15 });
      k.text('Close-up (mL)', 660, 76, { align: 'center' }); k.eyepiece(660, 190, 96, V, { step: 1, big: 10, liquid: k.C.water, min: 0 });
    },
    columns: [{ key: 'r3', label: 'Radius', unit: 'cm', from: s => s.r3 }, { key: 'solid', label: 'Vessel', from: s => s.solid }, { key: 'V', label: 'Volume', unit: 'mL', read: s => round(volume(s)), tol: 1, when: s => s.t === 1 || 'Fill the vessel and pour the water first.' }, { key: 'q', label: 'Volume ÷ r³', calc: q => q.V / q.r3 ** 3, dp: 2 }],
    unique: true, rows: 6,
    results: [{ ask: 'Volume of the cylinder ÷ volume of the cone', from: rows => avg(rows, CYL) / avg(rows, CONE), true: () => 3, tol: 0.03 }, { ask: 'Volume of the hemisphere ÷ volume of the cone', from: rows => avg(rows, HALF) / avg(rows, CONE), true: () => 2, tol: 0.03 }],
    why: 'The volumes are in the ratio 1 : 2 : 3. The cylinder holds πr² × r = πr³, so the cone holds ⅓πr³ and the hemisphere ⅔πr³. A whole sphere is twice the hemisphere, 4/3 πr³.',
    trials: [3, 4.5].flatMap(r3 => [CONE, HALF, CYL].map(solid => ({ set: { r3, solid }, do: ['Fill it and pour'], wait: 1.2 }))),
    viva: [['What is the volume of a cone with radius r and height h?', '⅓πr²h.'], ['How does the volume of a sphere change when the radius is doubled?', 'It becomes 8 times as large.'], ['What is the volume of a sphere of radius 3 cm?', '4/3 × π × 27 = 113 cm³.']],
  },
  {
    id: 'm9b-13',
    aim: 'Find the curved surface area of a cylinder by unrolling a sheet of paper.',
    needs: ['Tin or cardboard cylinder', 'Sheet of paper', 'Ruler', 'Scissors and tape'],
    idea: 'Wrap a sheet of paper once around the cylinder and open it out. It is a rectangle. One side is the height h, and the other side went once around the base, so it is the circumference.',
    steps: ['Choose a cylinder.', 'Read the diameter of its base with the ruler.', 'Unroll the paper and read its length.', 'Repeat for at least five cylinders.', 'Work out length ÷ diameter each time.'],
    care: ['The paper must go around exactly once, without an overlap.', 'Measure the diameter at the widest place.'],
    setup: () => ({ r5: 2, h: 5, t: 0, open: false }), controls: [{ key: 'r5', label: 'Radius of the cylinder', min: 1, max: 3, step: 0.5, unit: 'cm' }, { key: 'h', label: 'Height h', min: 3, max: 8, step: 1, unit: 'cm' }, { label: 'Unroll the paper', act: s => { s.open = true; }, when: s => !s.open }], change: s => { s.open = false; s.t = 0; }, tick: (s, dt) => { if (s.open) s.t = Math.min(1, s.t + dt); },
    draw: (k, s) => {
      const u = 24, r = s.r5 * u, h = s.h * u, x = 130, y = 330, w = 2 * PI * r; ovals(k, x, y, r, h, s.t ? '#e7ebef' : BLUE); ruler(k, [x - r, y + 34], 0, u, Math.ceil(2 * s.r5 + 0.5)); for (const e of [-r, r]) k.line(x + e, y, x + e, y + 34, { color: k.C.red, w: 1.5, dash: [4, 4] });
      if (s.t) { k.rect(300, y - h, w * s.t, h, { fill: BLUE }); if (s.t === 1) ruler(k, [300, y + 4], 0, u, Math.ceil(2 * PI * s.r5 + 0.2)); k.text(`h = ${s.h} cm`, 300, y - h - 16); } else k.text('Unroll the paper', 540, 230, { align: 'center', color: k.C.soft }); k.text('Diameter', x, y + 86, { align: 'center', size: 15 });
    },
    columns: [{ key: 'h', label: 'Height h', unit: 'cm', from: s => s.h }, { key: 'd', label: 'Diameter', unit: 'cm', read: s => 2 * s.r5, tol: 0.1 }, { key: 'w', label: 'Length of the paper', unit: 'cm', read: s => tenth(2 * PI * s.r5), tol: 0.1, when: s => s.t === 1 || 'Unroll the paper first.' }, { key: 'q', label: 'Length ÷ diameter', calc: q => q.w / q.d, dp: 2 }, { key: 'A', label: 'Length × h', unit: 'cm²', calc: q => q.w * q.h, dp: 1 }],
    rows: 5,
    results: [{ ask: 'Length ÷ diameter, mean of your table', from: rows => mean(rows.map(q => q.q)), true: () => PI, tol: 0.02 }, { ask: 'Curved surface area of a cylinder with radius 7 cm and height 10 cm', unit: 'cm²', from: rows => 140 * mean(rows.map(q => q.q)), true: () => 140 * PI, tol: 0.02 }],
    why: 'The paper is a rectangle of length 2πr and height h, so the curved surface area is 2πrh. Length ÷ diameter gives π every time. With the two circles at the ends, the total surface area is 2πr(r + h).',
    trials: [[1, 4], [1.5, 8], [2, 5], [2.5, 6], [3, 3]].map(([r5, h]) => ({ set: { r5, h }, do: ['Unroll the paper'], wait: 1.2 })),
    viva: [['What is the total surface area of a closed cylinder?', '2πrh + 2πr² = 2πr(h + r).'], ['Can one sheet make two different cylinders?', 'Yes. Roll it along its length or along its breadth. The curved areas are equal, but the volumes are not.'], ['What is the volume of a cylinder?', 'πr²h.']],
  },
  {
    id: 'm9b-14',
    aim: 'Find the surface area of a sphere by winding thread.',
    needs: ['Wooden ball cut in half', 'Thread of even thickness', 'Pins', 'Card circle with the same radius', 'Tape measure'],
    idea: 'Wind thread closely over the curved surface of half a ball, and wind the same thread as a flat spiral over a circle of the same radius. The length of thread shows how much surface it covers.',
    steps: ['Choose the radius of the ball.', 'Wind thread on the circle, unwind it and read its length on the tape.', 'Wind thread on the curved part of the half ball and read its length.', 'Repeat for at least four radii.', 'Compare the two lengths.'],
    care: ['Lay the turns next to each other, without gaps and without overlap.', 'Do not stretch the thread.'],
    setup: r => ({ r4: 3, w: r(0.2, 0.3, 0.01) }), controls: [{ key: 'r4', label: 'Radius of the ball', min: 2, max: 6, step: 0.5, unit: 'cm' }],
    draw: (k, s) => {
      const r = s.r4 * 17, spin = (x, y, squash) => { const n = Math.round(s.r4 * 2); for (const i of range(1, n)) k.ellipse(x, y, (r * i) / n, ((r * i) / n) * squash, { color: k.C.red, w: 3 }); };
      k.circle(130, 150, r, { fill: '#f7f2e6' }); spin(130, 150, 1); k.text('Circle', 130, 278, { align: 'center', bold: true });
      k.arc(370, 200, r, 180, 360, { fill: '#e8cfa4' }); for (const i of range(0, 7)) { const a = (i * PI) / 16; k.arc(370, 200 - r * sin(a), r * cos(a) || 1, 0, 180, { color: null }); k.line(370 - r * cos(a), 200 - r * sin(a), 370 + r * cos(a), 200 - r * sin(a), { color: k.C.red, w: 3 }); } k.text('Half ball', 370, 278, { align: 'center', bold: true });
      k.text(`r = ${s.r4} cm for both`, 250, 320, { align: 'center' }); k.text('Tape: thread from the circle (cm)', 650, 26, { align: 'center', size: 15 }); k.eyepiece(650, 116, 76, thread(s), { step: 1, big: 10 }); k.text('Tape: thread from the half ball (cm)', 650, 226, { align: 'center', size: 15 }); k.eyepiece(650, 316, 76, thread(s, true), { step: 1, big: 10 });
    },
    columns: [{ key: 'r4', label: 'Radius', unit: 'cm', from: s => s.r4 }, { key: 'a', label: 'Thread on the circle', unit: 'cm', read: s => round(thread(s)), tol: 1 }, { key: 'b', label: 'Thread on the half ball', unit: 'cm', read: s => round(thread(s, true)), tol: 1 }, { key: 'q', label: 'Half ball ÷ circle', calc: q => q.b / q.a, dp: 2 }],
    unique: true, rows: 4,
    results: [{ ask: 'Surface of the whole ball ÷ area of the circle', from: rows => 2 * mean(rows.map(q => q.q)), true: () => 4, tol: 0.02 }, { ask: 'Surface area of a sphere with radius 7 cm (π = 22/7)', unit: 'cm²', from: rows => 154 * 2 * mean(rows.map(q => q.q)), true: () => 616, tol: 0.02 }],
    why: 'The half ball needs twice as much thread as the circle, so the whole ball has 4 times the area of the circle, 4πr². Archimedes found that this is also the curved surface of the cylinder that just holds the ball.',
    trials: [2.5, 3, 4, 5, 6].map(r4 => ({ set: { r4 } })),
    viva: [['What is the total surface area of a solid hemisphere?', '2πr² + πr² = 3πr².'], ['How does the surface change when the radius is tripled?', 'It becomes 9 times as large.'], ['Why is a drop of water round?', 'A sphere has the smallest surface for its volume, and surface tension makes the surface as small as possible.']],
  },
  {
    id: 'm9b-15',
    aim: 'Draw a histogram for classes of equal and unequal width.',
    needs: ['Table of data', 'Graph paper', 'Ruler and pencil'],
    idea: 'In a histogram the area of each bar stands for the frequency. If all classes are equally wide, the heights are proportional to the frequencies. If they are not, each height must be corrected: height = frequency × (smallest width ÷ width of the class).',
    steps: ['Each dot is one person, placed above the class of their age.', 'Choose a class. Read its width from the axis and count its dots.', 'Work out the corrected height.', 'Switch to the bars and read the height for the same class.', 'Do this for all five classes.'],
    care: ['Leave no gaps between the bars of a histogram.', 'Write on the axis what one unit of height means.'],
    setup: r => ({ cls: '0 to 10', view: 'Dots', f: [r(6, 14, 2), r(4, 9, 1), r(6, 12, 1), r(8, 16, 2), r(8, 16, 4)] }), controls: [{ key: 'cls', label: 'Class', options: Object.keys(classes) }, { key: 'view', label: 'Show', options: ['Dots', 'Bars with corrected height'] }],
    draw: (k, s) => {
      const g = k.graph(60, 40, 520, 320, { xmin: 0, xmax: 50, ymin: 0, ymax: 16, nx: 10, ny: 8, xlabel: 'Age (years)', ylabel: s.view === 'Dots' ? '' : 'People for each 5 years' }), i0 = Object.keys(classes).indexOf(s.cls);
      if (s.view === 'Dots') k.rect(20, 28, 37, 342, { fill: k.C.paper, color: null }); // The upright axis means nothing for dots.
      Object.values(classes).forEach(([a, b], i) => { const w = g.X(b) - g.X(a), f = s.f[i]; if (s.view === 'Dots') { const per = Math.max(2, Math.floor(w / 24)); for (let j = 0; j < f; j++) k.circle(g.X(a) + 14 + (j % per) * 24, 350 - Math.floor(j / per) * 24, 8, { fill: i === i0 ? k.C.yellow : BLUE, w: 1.5 }); k.line(g.X(b), 40, g.X(b), 360, { color: k.C.soft, w: 1.5 }); } else { const h = (f * 5) / (b - a); k.rect(g.X(a), g.Y(h), w, 360 - g.Y(h), { fill: i === i0 ? k.C.yellow : BLUE }); } });
      k.text(`Class: ${s.cls}`, 690, 80, { align: 'center', bold: true }); k.text('Smallest width: 5', 690, 110, { align: 'center' }); k.text(s.view === 'Dots' ? 'One dot is one person.' : 'Area shows the people.', 690, 150, { align: 'center', size: 15 });
    },
    columns: [{ key: 'cls', label: 'Class', from: s => s.cls }, { key: 'w', label: 'Width', read: s => classes[s.cls][1] - classes[s.cls][0], tol: 0.1 }, { key: 'f', label: 'Frequency', read: s => s.f[Object.keys(classes).indexOf(s.cls)], tol: 0.1 }, { key: 'h', label: 'Corrected height', calc: q => (q.f * 5) / q.w, dp: 1 }],
    unique: true, rows: 5,
    results: [{ ask: 'Number of people in all', from: rows => rows.reduce((t, q) => t + q.f, 0), true: s => s.f.reduce((a, b) => a + b, 0), tol: 0.001 }, { ask: 'Height of the bar for the class 30 to 50', from: rows => rows.find(q => q.cls === '30 to 50')?.h, true: s => s.f[4] / 4, tol: 0.01 }, { ask: 'If the heights are not corrected, a wide class looks', pick: ['Too important', 'Not important enough', 'Right'], answer: () => 'Too important' }],
    why: 'The class 30 to 50 is four times as wide as the smallest one, so its bar must be a quarter as high as its frequency. Then equal areas stand for equal numbers of people, and the picture does not mislead.',
    trials: Object.keys(classes).map(cls => ({ set: { cls } })),
    viva: [['What is the difference between a bar graph and a histogram?', 'A bar graph shows separate things and has gaps. A histogram shows a continuous quantity and has no gaps, and its areas count.'], ['What is a frequency polygon?', 'A line that joins the middle points of the tops of the bars.'], ['To which class does the value 20 belong here?', 'To 20 to 30. The upper limit is not included in a class.']],
  },
  {
    id: 'm9b-16',
    aim: 'Find the experimental probability of each last digit in a list of phone numbers.',
    needs: ['A page of phone numbers, with only the last four digits shown', 'Pencil and paper for tally marks'],
    idea: 'Experimental probability = number of times the event happens ÷ number of trials. The last digit of a phone number is given out without any plan, so no digit is favoured. In a small list the counts still differ by chance.',
    steps: ['Choose a digit from 0 to 9.', 'Go through the page and count the numbers that end with this digit.', 'Write the count in your table.', 'Do this for all ten digits.', 'Check that your counts add up to 40.'],
    care: ['Look at the last digit only.', 'Go row by row and make tally marks.', 'Real phone numbers are private. Use only the last digits, never names.'],
    setup: r => ({ list: range(1, 40).map(() => range(1, 4).map(() => r(0, 9, 1)).join('')), d: 0 }), controls: [{ key: 'd', label: 'Last digit', min: 0, max: 9, step: 1 }],
    draw: (k, s) => { k.rect(30, 20, 540, 410, { fill: k.C.white }); k.text('Page of 40 numbers', 300, 44, { align: 'center', bold: true }); s.list.forEach((n, i) => k.text(`…${n}`, 60 + (i % 5) * 104, 84 + Math.floor(i / 5) * 44, { size: 21 })); k.text('Count the numbers', 680, 130, { align: 'center' }); k.text('that end with', 680, 156, { align: 'center' }); k.text(s.d, 680, 216, { align: 'center', size: 64, bold: true, color: k.C.ink }); },
    columns: [{ key: 'd', label: 'Last digit', from: s => s.d }, { key: 'n', label: 'Count', read: s => s.list.filter(q => +q[3] === s.d).length, tol: 0.1 }, { key: 'p', label: 'Probability', calc: q => q.n / 40, dp: 3 }],
    unique: true, rows: 10,
    results: [{ ask: 'All ten probabilities add up to', from: rows => rows.reduce((t, q) => t + q.p, 0), true: () => 1, tol: 0.001 }, { ask: 'Probability of an even last digit in this list', from: rows => rows.filter(q => q.d % 2 === 0).reduce((t, q) => t + q.p, 0), true: s => s.list.filter(q => +q[3] % 2 === 0).length / 40, tol: 0.001 }, { ask: 'With a list of 10 000 numbers, each probability would be close to', pick: ['0.1', '0.5', '1'], answer: () => '0.1' }],
    why: 'The counts are not all 4, although no digit is favoured. Chance makes small samples uneven. With a much longer list the probability of each digit comes close to 1/10.',
    trials: range(0, 9).map(d => ({ set: { d } })),
    viva: [['Can a probability be greater than 1?', 'No. It lies between 0 (never) and 1 (always).'], ['Would the first digit work as well?', 'No. First digits follow a plan, so some of them are far more common.'], ['What is a trial here?', 'Looking at one phone number.']],
  },
  chance({
    id: 'm9b-17', faces: ['1', '2', '3', '4', '5', '6'], batches: [1, 10, 50], name: 'Throw the die', thing: die, top: 500,
    aim: 'Find the experimental probability of each number on a die.',
    needs: ['A fair die', 'Cup to shake it', 'Paper for tally marks'],
    idea: 'Experimental probability = number of times a face comes up ÷ number of throws. On a fair die no face is favoured, so in the long run each should come up in about 1/6 of the throws, which is 0.167.',
    steps: ['Throw the die 50 times.', 'Read the frequency of each face from the bars.', 'Work out frequency ÷ throws for all six faces.', 'Throw until you have at least 200 throws, and look at some faces again.', 'Compare the results with 1/6.'],
    care: ['Shake the die well and let it roll on a flat table.', 'Do not leave out throws that you do not like.'], rows: 8,
    results: [{ ask: 'The six probabilities after 50 throws add up to', from: rows => rows.filter(q => q.n === 50).reduce((t, q) => t + q.p, 0), true: () => 1, tol: 0.002 }, { ask: 'As you throw more and more, frequency ÷ throws', pick: ['Moves closer to 1/6', 'Becomes exactly 1/6', 'Goes to zero'], answer: () => 'Moves closer to 1/6' }],
    why: 'After 50 throws the six values can differ a lot. After several hundred throws they lie much closer to 1/6. The die has no memory: a face that has not come up for a long time is not more likely on the next throw.',
    trials: [...range(1, 6).map(i => ({ set: { face: String(i) }, do: i === 1 ? ['Throw the die 50 times'] : [] })), { set: { face: '3' }, do: Array(4).fill('Throw the die 50 times') }, { set: { face: '5' } }],
    viva: [['What is the probability of an even number?', '3/6 = 1/2.'], ['What is the probability of a 7?', '0. It cannot happen.'], ['How could you find out that a die is not fair?', 'Throw it many times. If one face stays far from 1/6 even after hundreds of throws, the die is loaded.']],
  }),
];
