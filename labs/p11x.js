import { round, fit } from '../src/engine.js';

const G = 9.8;
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
// Magnifying glass over a level scale in cm with mm lines. The red line marks value.
const peek = (k, x, y, r, value) => k.zoom(x, y, r, 1, 0, 0, () => {
  for (let i = Math.floor((value - 1.2) * 10); i <= (value + 1.2) * 10; i++) {
    const p = (i / 10 - value) * r * 0.95; k.line(p, 8, p, i % 10 ? (i % 5 ? 20 : 27) : 34, { w: 1.5 });
    if (i % 10 === 0) k.text(i / 10, p, 46, { size: 16, align: 'center', bold: true });
  }
  k.line(-r, 8, r, 8, { w: 1.5 }); k.line(0, -r, 0, 36, { color: k.C.red, w: 1.5 });
});

// Lab 1: a 10 cm strip in equal parts.
const strips = ['10 parts', '20 parts', '50 parts', '100 parts'], least = s => 10 / parseInt(s.parts);
// Keep lengths that are clearly nearer to one mark than to the next on every strip.
const clear = v => [1, 0.5, 0.2, 0.1].every(d => Math.abs(((v / d) % 1) - 0.5) > 0.15);
const thing = (r, min, max) => { let v; do v = r(min, max, 0.01); while (!clear(v)); return v; };

// Lab 2: how far from the wedge the known mass must hang, in cm.
const arm = s => (s.M * s.a) / parseInt(s.m);

// Lab 3: velocity in m/s at 1 to 6 s, each reading uncertain by E.
const E = 0.8, ends = ['Top of bar', 'Middle', 'Bottom of bar'], off = end => [E, 0, -E][ends.indexOf(end)];
const drawn = (s, t) => { const a = s.v[0] + off(s.left), b = s.v[5] + off(s.right); return a + ((b - a) * (t - 1)) / 5; };

// Lab 4: typical coefficients for a metal roller on each surface, [rolling, sliding], as [least, greatest].
const floors = { Glass: [[0.008, 0.012], [0.2, 0.25]], Wood: [[0.016, 0.022], [0.3, 0.38]], Cloth: [[0.035, 0.05], [0.42, 0.5]] };
const ways = ['Rolls freely', 'Locked, so it slides'], grip = s => s.mu[s.floor][ways.indexOf(s.way)];

// Lab 6: share of its height that the ball gets back. mu is the rolling friction and the first plane is at 30 degrees.
const cot = d => 1 / Math.tan((d * Math.PI) / 180);
const share = (s, slope) => (1 - s.mu * cot(30)) / (1 + s.mu * cot(slope));

// Lab 7: period of the 1 m pendulum, and its amplitude in cm after s.t seconds.
const T = 2 * Math.PI * Math.sqrt(1 / G), amplitude = s => s.A0 * Math.exp(-s.b * s.t);

export default [
  {
    id: 'p11x-1',
    aim: 'Make a paper scale with the least count written on your task card, and use it to measure lengths.',
    needs: ['Strip of paper 10 cm long', 'Fine pencil and ruler', 'A leaf and a key to measure'],
    idea: 'The least count of a scale is the smallest length it can show, which is the distance between two marks next to each other. If a strip of length L is divided into n equal parts, least count = L/n. With more parts the marks are closer, and the reading can be nearer to the true length.',
    steps: ['Read the task card and work out how many equal parts a 10 cm strip needs.', 'Choose the number of parts and rule the marks.', 'Lay the leaf along the scale from zero and read the mark nearest to its tip.', 'Measure the same leaf with the other strips too, and see how the reading changes.', 'Measure the key with any one strip.'],
    care: ['Use a sharp pencil and keep the lines thin, or the marks themselves take up space.', 'Put one end of the object exactly at zero.', 'Give the reading to the nearest mark only. The scale cannot show anything smaller than its least count.'],
    setup: r => ({ parts: strips[0], item: 'Leaf', n: 0, on: false, goal: r([0.2, 0.5]), size: { Leaf: thing(r, 6.6, 9.6), Key: thing(r, 4.2, 6.2) } }),
    controls: [
      { key: 'parts', label: 'Divide the strip into', options: strips },
      { key: 'item', label: 'Object', options: ['Leaf', 'Key'] },
      { label: 'Rule the marks', act: s => { s.on = true; s.n = 0; } },
    ],
    change: (s, key) => { if (key === 'parts') { s.on = false; s.n = 0; } },
    tick: (s, dt) => { if (s.on) s.n = Math.min(parseInt(s.parts), s.n + (parseInt(s.parts) * dt) / 2); },
    draw: (k, s) => {
      const x = 80, px = 64, y = 270, len = s.size[s.item] * px, parts = parseInt(s.parts), d = 10 / parts;
      k.rect(230, 24, 340, 56, { fill: k.C.white, color: k.C.soft, r: 4 }); k.text(`Task card: least count ${s.goal} cm`, 400, 52, { align: 'center', bold: true });
      if (s.item === 'Leaf') {
        const edge = side => Array.from({ length: 21 }, (_, i) => [x + (len * i) / 20, 185 + side * 44 * Math.sin((Math.PI * i) / 20) ** 0.8]);
        k.poly([...edge(-1), ...edge(1).reverse()], { close: true, fill: '#a9cf9b' }); k.line(x, 185, x + len, 185, { color: k.C.green });
        for (let i = 2; i < 9; i++) for (const side of [-1, 1]) k.line(x + (len * i) / 10, 185, x + (len * (i + 0.8)) / 10, 185 + side * 26 * Math.sin((Math.PI * i) / 10), { color: k.C.green, w: 1 });
      } else { k.circle(x + 34, 185, 34, { fill: k.C.brass }); k.circle(x + 34, 185, 15, { fill: k.C.paper }); k.rect(x + 67, 178, len - 67, 14, { fill: k.C.brass }); for (const q of [14, 32, 50]) k.rect(x + len - q, 192, 10, q === 32 ? 22 : 15, { fill: k.C.brass }); }
      k.line(x, 140, x, y, { w: 1, dash: [4, 4], color: k.C.soft }); k.line(x + len, 140, x + len, y, { w: 1, dash: [4, 4], color: k.C.soft });
      k.rect(x - 14, y, 10 * px + 28, 62, { fill: k.C.white });
      for (let i = 0; i <= s.n; i++) { const q = i * d, whole = Math.abs(q - Math.round(q)) < 1e-6, half = Math.abs(q * 2 - Math.round(q * 2)) < 1e-6; if (s.on) k.line(x + q * px, y, x + q * px, y + (whole ? 24 : half ? 17 : 11), { w: 1 }); if (s.on && whole) k.text(Math.round(q), x + q * px, y + 40, { align: 'center', size: 15 }); }
      k.text(s.on ? 'Your paper scale, numbered in cm' : 'Plain paper strip, 10 cm long. Choose the parts and rule the marks.', 400, 362, { align: 'center' }); k.text(s.item, x + len + 14, 185);
    },
    columns: [
      { key: 'parts', label: 'Strip divided into', from: s => s.parts },
      { key: 'lc', label: 'Least count', unit: 'cm', calc: r => 10 / parseInt(r.parts), dp: 1 },
      { key: 'item', label: 'Object', from: s => s.item },
      { key: 'len', label: 'Length, nearest mark', unit: 'cm', read: s => round(Math.round(s.size[s.item] / least(s)) * least(s), 1), tol: 0.2, when: s => (s.on && s.n >= parseInt(s.parts)) || 'Rule the marks on the strip first.' },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Equal parts a 10 cm strip needs for the least count on your task card', unit: 'parts', from: (rows, line, s) => parseInt(rows.find(r => r.lc === s.goal)?.parts), true: s => 10 / s.goal, tol: 0.001 },
      { ask: 'Length of the leaf, read with the scale on your task card', unit: 'cm', from: (rows, line, s) => rows.find(r => r.lc === s.goal && r.item === 'Leaf')?.len ?? NaN, true: s => s.size.Leaf, tol: 0.03 },
      { ask: 'If the same strip is divided into more parts, its least count', pick: ['Becomes smaller', 'Becomes larger', 'Does not change'], answer: () => 'Becomes smaller' },
    ],
    why: 'Every reading may be wrong by up to half the least count. With 10 parts the leaf is known to within 0.5 cm, and with 100 parts to within 0.05 cm. A pencil line is about 0.02 cm thick, so a paper scale cannot be made much finer than this.',
    trials: [...strips.map(parts => ({ set: { parts, item: 'Leaf' }, do: ['Rule the marks'], wait: 3 })), { set: { item: 'Key' } }],
    viva: [
      ['What is the least count of an instrument?', 'The smallest measurement that it can show correctly.'],
      ['How many parts does a 15 cm strip need for a least count of 0.5 cm?', '15 ÷ 0.5 = 30 equal parts.'],
      ['Why not divide a strip into 1000 parts?', 'The pencil lines would touch each other. A vernier or a screw is used to read smaller lengths.'],
    ],
  },
  {
    id: 'p11x-2',
    aim: 'Find an unknown mass by balancing a metre scale on a wedge.',
    needs: ['Metre scale', 'Sharp wedge', 'Unknown body', 'Known masses of 50 g, 100 g and 200 g', 'Thread loops'],
    idea: 'The bare scale balances with the wedge under its centre of gravity, so its own weight has no turning effect. When it balances again with a mass on each side, the two moments are equal: M × a = m × d. Here a and d are the distances of the unknown M and the known mass m from the wedge.',
    steps: ['The bare scale is already balanced. Read the mark that stands over the wedge.', 'Hang the unknown at a distance a on the left, and choose a known mass for the right.', 'Slide the known mass out until the scale is level.', 'Read the mark where its thread hangs. The page subtracts the wedge mark to get d.', 'Repeat for at least five settings. The slope of m × d against a is the unknown mass.'],
    care: ['The wedge mark need not be exactly 50 cm, so read it.', 'If the known mass reaches the end of the scale, bring the unknown nearer or choose a larger known mass.', 'Keep the scale a little above the table, so that it can tip freely.'],
    setup: r => ({ a: 20, m: '100 g', M: r(60, 140, 1), g: r(49.4, 50.6, 0.1), d: 3, on: false, done: false, end: false }),
    controls: [
      { key: 'a', label: 'Distance of the unknown from the wedge', min: 10, max: 40, step: 5, unit: 'cm' },
      { key: 'm', label: 'Known mass', options: ['50 g', '100 g', '200 g'] },
      { label: 'Slide the known mass out', act: s => { s.d = 3; s.on = true; s.done = s.end = false; } },
    ],
    change: s => { s.d = 3; s.on = s.done = s.end = false; },
    tick: (s, dt) => { if (!s.on) return; s.d += 14 * dt; const stop = Math.min(48, arm(s)); if (s.d >= stop) { s.d = stop; s.on = false; s.done = arm(s) <= 48; s.end = !s.done; } },
    draw: (k, s) => {
      const y = 120, px = 7, x = 50 + s.g * px, a = k.rad(s.done ? 0 : -Math.min(6, 2 + (arm(s) - s.d) * 0.2)), P = (q, n = 0) => [x + (q - s.g) * px * Math.cos(a) + n * Math.sin(a), y + (q - s.g) * px * Math.sin(a) - n * Math.cos(a)];
      k.bench(300); k.poly([[x, y + 1], [x - 26, y + 60], [x + 26, y + 60]], { close: true, fill: k.C.wood }); k.rect(x - 40, y + 60, 80, 120, { fill: k.C.wood });
      k.poly([P(0), P(100), P(100, 30), P(0, 30)], { close: true, fill: '#f5e7c8' });
      for (let q = 0; q <= 100; q++) k.line(...P(q), ...P(q, q % 10 ? (q % 5 ? 6 : 9) : 13), { w: 1 }); for (let q = 0; q <= 100; q += 10) k.text(q, ...P(Math.max(1, Math.min(98, q)), 21), { size: 14, align: 'center', angle: (a * 180) / Math.PI });
      for (const [q, w, fill] of [[s.g - s.a, 46, '#a39a8c'], [s.g + s.d, 18 + parseInt(s.m) * 0.14, k.C.brass]]) { const [p, t] = P(q, 15); k.line(p, t, p, t + 84, { w: 1.5 }); k.rect(p - w / 2, t + 84, w, w * 0.9, { fill, r: 3 }); }
      const [ux] = P(s.g - s.a), [mx] = P(s.g + s.d); k.text('Unknown M', Math.min(ux, x - 92), 276, { align: 'center' }); k.text(`Known ${s.m}`, Math.min(730, Math.max(mx, x + 95)), 276, { align: 'center' });
      peek(k, 260, 376, 66, s.g); peek(k, 560, 376, 66, s.g + s.d); k.text('Mark over the wedge', 184, 360, { align: 'right' }); k.text('Mark at the thread', 640, 350); k.text('of the known mass', 640, 372);
      k.text(s.end ? 'The known mass is at the end and the scale still tips' : s.done ? 'The scale is level' : 'The scale tips to the left', 400, 36, { align: 'center' });
    },
    columns: [
      { key: 'a', label: 'Distance a', unit: 'cm', from: s => s.a },
      { key: 'm', label: 'Known mass m', unit: 'g', from: s => parseInt(s.m) },
      { key: 'g', label: 'Wedge mark', unit: 'cm', read: s => s.g, tol: 0.1 },
      { key: 'x', label: 'Mark of known mass', unit: 'cm', read: s => round(s.g + s.d, 1), tol: 0.1, when: s => (s.end ? 'The scale cannot balance like this. Bring the unknown nearer or use a larger known mass.' : s.done || 'Slide the known mass out until the scale is level.') },
      { key: 'd', label: 'Distance d', unit: 'cm', calc: r => r.x - r.g, dp: 1 },
      { key: 'md', label: 'm × d', unit: 'g cm', calc: r => r.m * (r.x - r.g), dp: 0 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'a', y: 'md', fit: 'origin' },
    results: [
      { ask: 'Unknown mass M', unit: 'g', from: (rows, line) => line.m, true: s => s.M, tol: 0.03 },
      { ask: 'If the unknown is moved to twice its distance from the wedge, the same known mass must be moved to', pick: ['Half its distance', 'The same distance', 'Twice its distance'], answer: () => 'Twice its distance' },
    ],
    why: 'A small mass far from the wedge can balance a large mass near it, because the moment depends on both mass and distance. The scale itself drops out of the sum only because the wedge is under its centre of gravity.',
    trials: [[10, '50 g'], [15, '50 g'], [20, '100 g'], [25, '100 g'], [30, '100 g']].map(([a, m]) => ({ set: { a, m }, do: ['Slide the known mass out'], wait: 5 })),
    viva: [
      ['State the principle of moments.', 'When a body is balanced, the total clockwise moment about any point equals the total anticlockwise moment about it.'],
      ['Why is the wedge put at the centre of gravity of the scale?', 'Then the weight of the scale acts through the wedge and has no moment about it.'],
      ['Does this method give mass or weight?', 'Mass. The value of g is the same on both sides and cancels.'],
    ],
  },
  {
    id: 'p11x-3',
    aim: 'Plot given readings with suitable scales and error bars, draw the best line, and find the slope with its uncertainty.',
    needs: ['Table of velocity and time for a trolley', 'Graph paper, 12 by 10 large squares', 'Pencil and long ruler'],
    idea: 'Choose scales so that the points fill more than half of the paper each way and each square has an easy value. An error bar shows the range in which the true value may lie. The best line passes evenly through the points. The steepest and the flattest lines that still cross every bar show how uncertain the slope is: uncertainty = (greatest slope − least slope)/2.',
    steps: ['Look at the table of readings and choose a scale for each axis.', 'Draw the best line through the middle of the first and last bars. Check that it passes evenly between the other points.', 'Read the velocity on your line at t = 0 and at t = 6 s, and write it down.', 'Move the ends of the line to get the steepest line that crosses all the bars, and read it the same way.', 'Do the same for the flattest line.'],
    care: ['Avoid scales such as 3 or 7 units to a square. They make points hard to plot and read.', 'Find the slope from two points far apart on the line, not from two readings.', 'Each small square is one fifth of a large one. Read to half a small square.'],
    setup: r => { const u = r(1.5, 3, 0.1), a = r(1.5, 2.2, 0.05); return { xs: '2 s', ys: '5 m/s', left: ends[0], right: ends[0], a, v: [0, 1, 2, 3, 4, 5].map(i => round(u + a * (i + 1) + (i % 5 ? r(-0.3, 0.3, 0.1) : 0), 2)) }; },
    controls: [
      { key: 'xs', label: 'Time axis: one large square is', options: ['0.2 s', '0.5 s', '1 s', '2 s'] },
      { key: 'ys', label: 'Velocity axis: one large square is', options: ['1 m/s', '2 m/s', '5 m/s'] },
      { key: 'left', label: 'Line passes the first bar at its', options: ends },
      { key: 'right', label: 'Line passes the last bar at its', options: ends },
    ],
    draw: (k, s) => {
      const sx = parseFloat(s.xs), sy = parseFloat(s.ys), xmax = 12 * sx, ymax = 10 * sy, x = 62, y = 44, n = 33;
      const g = k.graph(x, y, 12 * n, 10 * n, { xmin: 0, xmax, ymin: 0, ymax, nx: 12, ny: 10, xlabel: 'Time (s)', ylabel: 'Velocity (m/s)' });
      for (let i = 1; i < 60; i++) k.line(x + (i * n) / 5, y, x + (i * n) / 5, y + 10 * n, { w: i % 5 ? 0.5 : 1.2, color: '#a9c4b5' }); for (let i = 1; i < 50; i++) k.line(x, y + (i * n) / 5, x + 12 * n, y + (i * n) / 5, { w: i % 5 ? 0.5 : 1.2, color: '#a9c4b5' });
      g.plot(t => drawn(s, t));
      s.v.forEach((v, i) => {
        const t = i + 1, cap = (xmax * 5) / (12 * n);
        for (const q of [v - E, v + E]) g.line([[t - cap, q], [t + cap, q]], { color: k.C.red }); g.line([[t, v - E], [t, v + E]], { color: k.C.red });
        if (t <= xmax && v <= ymax) g.dot(t, v, { r: 3.5 });
      });
      k.text('Readings to plot', 640, 60, { align: 'center', bold: true }); k.text('t (s)', 575, 96, { align: 'center' }); k.text('v (m/s)', 690, 96, { align: 'center' }); k.line(530, 112, 760, 112, { w: 1 });
      s.v.forEach((v, i) => { k.text(i + 1, 575, 132 + i * 27, { align: 'center' }); k.text(`${v.toFixed(2)} ± ${E}`, 690, 132 + i * 27, { align: 'center' }); });
      k.text('Red bars show the uncertainty', 640, 320, { align: 'center', size: 15 }); k.text('of ± 0.8 m/s in each velocity.', 640, 342, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'left', label: 'First bar', from: s => s.left },
      { key: 'right', label: 'Last bar', from: s => s.right },
      { key: 'v0', label: 'v on the line at t = 0', unit: 'm/s', read: s => round(Math.round(drawn(s, 0) * 5) / 5, 1), tol: 0.2, when: s => {
        const w = 6 / parseFloat(s.xs), h = (Math.max(...s.v) + E) / parseFloat(s.ys);
        return w > 12 || h > 10 ? 'Some points are off the paper. Give each large square a larger value.' : w < 6 || h < 5 ? 'The points fill less than half of the paper. Give each large square a smaller value.' : true;
      } },
      { key: 'v6', label: 'v on the line at t = 6 s', unit: 'm/s', read: s => round(Math.round(drawn(s, 6) * 5) / 5, 1), tol: 0.2 },
      { key: 'slope', label: 'Slope', unit: 'm/s²', calc: r => (r.v6 - r.v0) / 6, dp: 2 },
    ],
    unique: true,
    rows: 3,
    results: [
      { ask: 'Acceleration of the trolley, from the best line', unit: 'm/s²', from: rows => rows.find(r => r.left === 'Middle' && r.right === 'Middle')?.slope ?? NaN, true: s => s.a, tol: 0.05 },
      { ask: 'Uncertainty in the acceleration', unit: 'm/s²', from: rows => (Math.max(...rows.map(r => r.slope)) - Math.min(...rows.map(r => r.slope))) / 2, true: () => (2 * E) / 5, tol: 0.25 },
      { ask: 'To get the steepest line, pass it through', pick: ['The bottom of the first bar and the top of the last', 'The top of the first bar and the bottom of the last', 'The top of both bars'], answer: () => 'The bottom of the first bar and the top of the last' },
    ],
    why: 'The slope of a velocity-time graph is the acceleration, and the line meets the velocity axis at the starting velocity. A result is complete only with its uncertainty, such as 1.8 ± 0.3 m/s². Smaller error bars or a longer time would make the slope more certain.',
    trials: [['Middle', 'Middle'], ['Bottom of bar', 'Top of bar'], ['Top of bar', 'Bottom of bar']].map(([left, right]) => ({ set: { xs: '0.5 s', ys: '2 m/s', left, right } })),
    viva: [
      ['What does an error bar show?', 'The range within which the true value of that reading is expected to lie.'],
      ['Why should the graph fill most of the paper?', 'A larger graph can be read more exactly, so the slope has a smaller error.'],
      ['Must the best line pass through every point?', 'No. It should pass through or near the error bars, with the points spread evenly on both sides.'],
    ],
  },
  {
    id: 'p11x-4',
    aim: 'Measure the force that just starts a roller rolling on a level plane, and compare it with the force needed to make it slide.',
    needs: ['Metal roller in a light frame with a locking pin', 'Glass, wooden and cloth-covered planes', 'Thread and frictionless pulley', 'Light pan and dry sand', 'Digital balance reading 0.1 g'],
    idea: 'A roller and the surface under it are pressed slightly out of shape, and this gives a small force against rolling. Sand in the pan pulls the roller until it just begins to move. The pull is then F = mg, where m is the mass of the pan and sand. The coefficient is F/W, where W is the weight of the roller, printed on it.',
    steps: ['Choose a surface and let the roller roll freely.', 'Pour sand slowly into the pan. Your partner stops as soon as the roller moves and puts the pan on the balance.', 'Read the mass of the pan with sand.', 'Repeat on the other two surfaces.', 'Lock the roller with the pin and measure the pull that makes it slide on each surface.'],
    care: ['Check that the plane is level. A small slope can pull harder than rolling friction does.', 'Keep the thread level and in line with the roller.', 'Add sand a little at a time when the roller is about to move.', 'The friction of the pulley is taken as zero here. In a real laboratory, oil it well.'],
    setup: r => ({ floor: 'Glass', way: ways[0], W: r(6, 10, 0.5), mu: Object.fromEntries(Object.entries(floors).map(([f, two]) => [f, two.map(([a, b]) => r(a, b))])), m: 0, on: false, moved: false, x: 0 }),
    controls: [
      { key: 'floor', label: 'Surface', options: Object.keys(floors) },
      { key: 'way', label: 'Roller', options: ways },
      { label: 'Pour sand slowly', act: s => { s.m = s.x = 0; s.moved = false; s.on = true; } },
    ],
    change: s => { s.m = s.x = 0; s.on = s.moved = false; },
    tick: (s, dt) => { const end = ((grip(s) * s.W) / G) * 1000; if (s.on) { s.m = Math.min(end, s.m + (end * dt) / 3); if (s.m >= end) { s.on = false; s.moved = true; } } if (s.moved) s.x = Math.min(50, s.x + 40 * dt); },
    draw: (k, s) => {
      const x = 150 + s.x, y = 220, locked = s.way === ways[1], a = locked ? 0 : s.x / 34, on = s.moved, px = on ? 670 : 482, py = on ? 340 : 330;
      k.bench(); k.rect(30, y, 420, 14, { fill: { Glass: '#cfe6ee', Wood: k.C.wood, Cloth: '#b56a7a' }[s.floor] }); for (const p of [50, 415]) k.rect(p, y + 14, 14, 176, { fill: k.C.wood });
      k.circle(x, y - 34, 34, { fill: k.C.metal }); for (let i = 0; i < 4; i++) { const t = a + (i * Math.PI) / 2; k.line(x + 24 * Math.cos(t), y - 34 + 24 * Math.sin(t), x + 32 * Math.cos(t), y - 34 + 32 * Math.sin(t), { w: 1.5 }); }
      k.text(`${s.W} N`, x, y - 34, { align: 'center', size: 15, bold: true });
      k.poly([[x + 34, y - 26], [x + 48, y - 26]], { w: 5, color: k.C.brass }); if (locked) k.circle(x + 34, y - 26, 6, { fill: k.C.red });
      k.line(x + 48, y - 26, 470, y - 26, { w: 1.5 }); k.line(450, y + 4, 470, y - 14, { w: 5, color: k.C.metal }); k.circle(470, y - 14, 12, { fill: k.C.metal }); k.line(482, y - 14, 482, on ? 262 : py - 30, { w: 1.5 });
      k.rect(610, 352, 120, 46, { fill: k.C.metal, r: 5 }); k.rect(620, 346, 100, 7, { fill: '#e7ebef' }); k.digital(670, 376, on ? s.m.toFixed(1) : '0.0', 'g', { width: 100 });
      if (s.m) k.poly([[px - 24, py], [px, py - Math.min(24, 5 + s.m * 0.1)], [px + 24, py]], { close: true, fill: '#d9c08a', color: null }); k.poly([[px - 28, py], [px, py - 30], [px + 28, py]], { w: 1.5 }); k.rect(px - 32, py, 64, 6, { fill: k.C.metal, r: 3 });
      k.label('Roller', 90, 120, x - 26, y - 58); k.label(`Surface: ${s.floor.toLowerCase()}`, 250, 290, 300, y + 15); if (locked) k.label('Locking pin', 270, 130, x + 38, y - 32);
      k.label('Pulley', 540, 170, 482, y - 18); k.label('Pan with sand', 575, 290, px + (on ? -20 : 28), py - 8); k.text('Digital balance', 670, 425, { align: 'center' });
      k.text(on ? 'The roller has just moved. The pan is on the balance.' : s.on ? 'Pouring sand. The roller is still at rest.' : 'Ready', 400, 36, { align: 'center' });
    },
    columns: [
      { key: 'floor', label: 'Surface', from: s => s.floor },
      { key: 'way', label: 'Roller', from: s => s.way },
      { key: 'W', label: 'Weight W', unit: 'N', from: s => s.W },
      { key: 'm', label: 'Pan and sand m', unit: 'g', read: s => round(s.m, 1), tol: 0.1, when: s => s.moved || 'Pour sand until the roller just moves.' },
      { key: 'F', label: 'Force F', unit: 'N', calc: r => (r.m / 1000) * G, dp: 3 },
      { key: 'mu', label: 'F/W', calc: r => ((r.m / 1000) * G) / r.W, dp: 3 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Coefficient of rolling friction on wood', unit: '', from: rows => rows.find(r => r.floor === 'Wood' && r.way === ways[0])?.mu ?? NaN, true: s => s.mu.Wood[0], tol: 0.04 },
      { ask: 'On wood, how many times larger is the force for sliding than for rolling?', unit: 'times', from: rows => { const F = way => rows.find(r => r.floor === 'Wood' && r.way === way)?.F ?? NaN; return F(ways[1]) / F(ways[0]); }, true: s => s.mu.Wood[1] / s.mu.Wood[0], tol: 0.05 },
      { ask: 'Rolling friction is greatest on', pick: Object.keys(floors), answer: () => 'Cloth' },
    ],
    why: 'Rolling needs far less force than sliding, which is why we use wheels and ball bearings. Rolling friction is greatest on the soft cloth, because the roller sinks in and keeps climbing out of the small hollow that it makes.',
    trials: ways.flatMap(way => Object.keys(floors).map(floor => ({ set: { floor, way }, do: ['Pour sand slowly'], wait: 5 }))),
    viva: [
      ['Why is rolling friction smaller than sliding friction?', 'The part of the roller that touches the surface does not rub along it. Only the small bending of the surfaces resists the motion.'],
      ['Why are ball bearings used in machines?', 'They change sliding into rolling, so less energy is lost as heat and the parts wear out more slowly.'],
      ['Why does a cycle with flat tyres need more effort?', 'A soft tyre bends much more where it touches the road, so rolling friction is larger.'],
    ],
  },
  {
    id: 'p11x-5',
    aim: 'Find how the range of a projectile changes with the angle at which it is thrown, and find its launch speed.',
    needs: ['Spring gun that turns on a protractor', 'Small steel ball', 'Tray of sand 120 cm long', 'Metre scale'],
    idea: 'A ball thrown at speed u and angle θ lands at the same level after covering the range R = u² sin 2θ/g. The spring gives the same u each time, so R depends only on the angle. The graph of R against sin 2θ is a straight line through zero with slope u²/g.',
    steps: ['Set the angle of the gun.', 'Fire the ball and find the mark it leaves in the sand.', 'Read the distance of the mark from the gun. Use the round close-up.', 'Repeat for at least five angles, some below 45° and some above.', 'Compare the ranges and use the slope of the graph to find u. Change the slope to metres first.'],
    care: ['Push the spring in to the same notch every time.', 'Nobody should stand in front of the gun. Wear safety glasses.', 'Air resistance is left out. For a small steel ball at this speed it is very small.', 'The flight is shown four times slower than real life.'],
    setup: r => ({ angle: 20, u: r(2.4, 3.2, 0.05), t: 0, on: false, done: false, R: 0 }),
    controls: [
      { key: 'angle', label: 'Angle of the gun', min: 10, max: 80, step: 5, unit: '°' },
      { label: 'Fire the ball', act: s => { s.t = 0; s.on = true; s.done = false; s.R = ((s.u ** 2 * Math.sin((s.angle * Math.PI) / 90)) / G) * 100 + s.r(-0.3, 0.3); } },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; const end = (2 * s.u * Math.sin((s.angle * Math.PI) / 180)) / G; s.t = Math.min(end, s.t + dt / 4); if (s.t === end) { s.on = false; s.done = true; } },
    draw: (k, s) => {
      const x = 70, y = 340, px = 5.4, a = k.rad(s.angle), end = (2 * s.u * Math.sin(a)) / G, fly = t => [x + ((s.R * t) / end) * px, y - (s.u * Math.sin(a) * t - (G * t * t) / 2) * 100 * px];
      k.rect(x - 40, y, 120 * px + 74, 18, { fill: '#e6cf9c' }); k.scale(x, y + 20, 120 * px, 0, 120, { step: 1, big: 10 });
      k.arc(x, y, 56, -90, 0, { w: 1 }); for (let q = 0; q <= 90; q += 10) k.line(x + 50 * Math.cos(k.rad(q)), y - 50 * Math.sin(k.rad(q)), x + 56 * Math.cos(k.rad(q)), y - 56 * Math.sin(k.rad(q)), { w: 1 });
      k.line(x - 14 * Math.cos(a), y + 14 * Math.sin(a), x + 40 * Math.cos(a), y - 40 * Math.sin(a), { w: 13, color: '#7d858e' }); k.circle(x, y, 5, { fill: k.C.lead });
      if (s.on || s.done) { k.poly(Array.from({ length: 41 }, (_, i) => fly((s.t * i) / 40)), { w: 1.5, dash: [3, 6], color: k.C.ink }); const [p, q] = fly(s.t); k.circle(p, q - 4, 6, { fill: k.C.metal }); }
      if (s.done) { k.ellipse(x + s.R * px, y + 5, 9, 4, { fill: '#a98a4c', color: null }); peek(k, 700, 90, 72, s.R); k.text('Close-up at the mark (cm)', 616, 40, { align: 'right' }); k.line(x + s.R * px, y - 14, 676, 160, { w: 1, color: k.C.soft, dash: [4, 4] }); }
      k.text('Spring', 34, 284, { align: 'center' }); k.text('gun', 34, 304, { align: 'center' }); k.text('Tray of sand with a scale in cm', 394, 415, { align: 'center' });
    },
    columns: [
      { key: 'angle', label: 'Angle θ', unit: '°', from: s => s.angle },
      { key: 's2', label: 'sin 2θ', calc: r => Math.sin((r.angle * Math.PI) / 90), dp: 3 },
      { key: 'R', label: 'Range R', unit: 'cm', read: s => round(s.R, 1), tol: 0.3, when: s => s.done || 'Fire the ball and wait for it to land.' },
    ],
    rows: 5,
    graph: { x: 's2', y: 'R', fit: 'origin' },
    results: [
      { ask: 'The range is greatest at an angle of', pick: ['30°', '45°', '60°', '90°'], answer: () => '45°' },
      { ask: 'Two different angles that give the same range add up to', pick: ['45°', '90°', '180°'], answer: () => '90°' },
      { ask: 'Launch speed u of the ball', unit: 'm/s', from: (rows, line) => Math.sqrt((line.m / 100) * G), true: s => s.u, tol: 0.03 },
    ],
    why: 'At a small angle the ball lands too soon, and at a large angle it moves forward too slowly. The best balance is at 45°. Angles such as 30° and 60° give the same range because sin 60° = sin 120°, but the ball rises higher and stays longer in the air at 60°.',
    trials: [15, 30, 45, 60, 75].map(angle => ({ set: { angle }, do: ['Fire the ball'], wait: 3 })),
    viva: [
      ['Which part of the velocity stays the same during the flight?', 'The horizontal part, because no horizontal force acts if air resistance is left out.'],
      ['What is the velocity at the highest point?', 'It is horizontal and equal to u cos θ. Only the vertical part is zero there.'],
      ['Would the best angle still be 45° if the ball landed below the gun?', 'No. It would be a little less than 45°, because the ball gets extra time to move forward.'],
    ],
  },
  {
    id: 'p11x-6',
    aim: 'Compare the height a ball reaches on a second inclined plane with the height it started from on the first.',
    needs: ['Two grooved planes joined by a smooth curve', 'Steel ball', 'Upright scale', 'Chalk to mark the highest point'],
    idea: 'At the top of the first plane the ball has potential energy mgh₁. This changes to kinetic energy at the bottom and back to potential energy mgh₂ on the second plane. With no loss h₂ would equal h₁. Rolling friction takes away a small part, so h₂/h₁ is the share of the energy that is kept.',
    steps: ['Set the starting height and the slope of the second plane.', 'Release the ball. The page holds it at its highest point on the second plane.', 'Read that height on the upright scale, using the round close-up.', 'Repeat for five starting heights with the second plane at 25°.', 'Change the slope of the second plane for one of these heights and compare.'],
    care: ['Let the ball go without a push.', 'The join at the bottom must be smooth, or the ball loses energy in a jump.', 'Both heights are measured at the centre of the ball, from its level at the bottom.'],
    setup: r => ({ h: 20, slope: '25°', mu: r(0.01, 0.025, 0.001), p: 0, on: false }),
    controls: [
      { key: 'h', label: 'Starting height', min: 10, max: 30, step: 5, unit: 'cm' },
      { key: 'slope', label: 'Slope of the second plane', options: ['15°', '25°', '35°'] },
      { label: 'Release the ball', act: s => { s.p = 0; s.on = true; } },
    ],
    change: s => { s.p = 0; s.on = false; },
    // p goes from 0 to 1 down the first plane and from 1 to 2 up the second.
    tick: (s, dt) => { if (s.on) { s.p = Math.min(2, s.p + dt / (s.p < 1 ? 1.2 : 1.6)); if (s.p === 2) s.on = false; } },
    draw: (k, s) => {
      const slope = parseInt(s.slope), px = 3.9, x = 230, y = 372, up = s.h * share(s, slope), at = (h, c) => [x + h * px * c, y - 14 - h * px];
      const [bx, by] = s.p <= 1 ? at(s.h * (1 - s.p ** 2), -cot(30)) : at(up * (1 - (2 - s.p) ** 2), cot(slope)), line = { w: 7, color: k.C.wood };
      k.bench(384); k.poly([[x - 32 * px * cot(30), y - 32 * px], [x, y], [x + 32 * px * cot(slope), y - 32 * px]], line);
      k.line(x - 29 * px * cot(30), y - 29 * px + 6, x - 29 * px * cot(30), 384, { color: k.C.metal, w: 6 }); k.line(x + 29 * px * cot(slope), y - 29 * px + 6, x + 29 * px * cot(slope), 384, { color: k.C.metal, w: 6 });
      k.scale(724, y - 14 - 32 * px, 32 * px, 0, 32, { vertical: true, step: 1, big: 10 });
      const sx = x - s.h * px * cot(30); k.line(sx, y - 14 - s.h * px, x + 20, y - 14 - s.h * px, { w: 1, dash: [4, 5], color: k.C.soft }); k.text('Starting level', x + 26, y - 14 - s.h * px);
      k.circle(bx, by, 9, { fill: k.C.metal });
      if (s.p === 2) { k.line(bx + 12, by, 722, by, { w: 1, dash: [4, 5], color: k.C.red }); k.eyepiece(620, 100, 74, up, { step: 0.1, big: 0.5 }); k.text('Close-up of the scale (cm)', 534, 60, { align: 'right' }); }
      k.text('First plane, 30°', 130, 412, { align: 'center' }); k.text(`Second plane, ${s.slope}`, 480, 412, { align: 'center' });
      k.text(s.p === 2 ? 'Highest point on the second plane' : s.on ? 'The ball is rolling' : 'Ready', 40, 30);
    },
    columns: [
      { key: 'h', label: 'Starting height h₁', unit: 'cm', from: s => s.h },
      { key: 'slope', label: 'Second plane', from: s => s.slope },
      { key: 'h2', label: 'Height reached h₂', unit: 'cm', read: s => round(s.h * share(s, parseInt(s.slope)), 1), tol: 0.1, when: s => s.p === 2 || 'Release the ball and wait until it stops on the second plane.' },
      { key: 'part', label: 'h₂/h₁', calc: r => r.h2 / r.h, dp: 3 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'h', y: 'h2', fit: 'origin' },
    results: [
      { ask: 'Share of the energy kept with the second plane at 25°, in percent', unit: '%', from: rows => (fit(rows.filter(r => r.slope === '25°').map(r => [r.h, r.h2]), 'origin')?.m ?? NaN) * 100, true: s => share(s, 25) * 100, tol: 0.02 },
      { ask: 'When the second plane is made less steep, the ball', pick: ['Goes much farther and reaches nearly the same height', 'Goes the same distance along the plane', 'Reaches a much greater height'], answer: () => 'Goes much farther and reaches nearly the same height' },
    ],
    why: 'The ball almost gets back its starting height whatever the slope, because height decides its energy and not the path. The small loss goes into heat through rolling friction. It is a little larger on a gentle slope, where the ball rolls farther. Galileo used this idea to argue that on a level track with no friction the ball would never stop.',
    trials: [...[10, 15, 20, 25, 30].map(h => ({ set: { h, slope: '25°' }, do: ['Release the ball'], wait: 4 })), { set: { h: 30, slope: '15°' }, do: ['Release the ball'], wait: 4 }],
    viva: [
      ['What kinds of kinetic energy does the ball have at the bottom?', 'Energy of moving forward and energy of spinning. For a solid ball that rolls without slipping, two sevenths of the total is in the spin.'],
      ['Why does the ball not reach its starting height?', 'Rolling friction and air resistance change a little of its energy into heat and sound.'],
      ['Does the mass of the ball matter?', 'No. Mass is in both mgh₁ and mgh₂, so it cancels when the two are compared.'],
    ],
  },
  {
    id: 'p11x-7',
    aim: 'Study how a pendulum loses energy, by plotting the square of its amplitude against time.',
    needs: ['Heavy bob on a thread 1 m long', 'Rigid support', 'Level scale with zero under the bob', 'Stopwatch reading 0.1 s'],
    idea: 'The energy of a pendulum is proportional to the square of its amplitude A. Air resistance takes away the same fraction of the energy in each swing, so A² falls quickly at first and slowly later. This is called exponential decay. The time in which the energy falls to half is the same wherever you start on the curve.',
    steps: ['Pull the bob aside, and read the starting amplitude and the time.', 'Choose how many swings to watch and let the pendulum swing.', 'The page holds the bob at the end of its last swing. Read the stopwatch and the amplitude.', 'Go on until you have at least six readings, then look at the curve of A² against time.', 'Read from the curve how long A² takes to fall to half of its starting value.'],
    care: ['Release the bob without a push, so that it swings in one plane.', 'Keep away from fans and open windows.', 'Do not pull the bob aside again in the middle of a set. That starts a new set from zero time.', 'The thread is drawn shorter than it is, and the clock runs 12 times faster than real life.'],
    setup: r => ({ n: '20 swings', A0: r(10, 13, 0.1), b: r(0.003, 0.0055, 0.0001), t: 0, until: 0, on: false, out: false }),
    controls: [
      { key: 'n', label: 'Watch for', options: ['10 swings', '20 swings', '30 swings'] },
      { label: 'Pull the bob aside', act: s => { s.t = s.until = 0; s.on = false; s.out = true; } },
      { label: 'Let it swing', act: s => { s.until = s.t + parseInt(s.n) * T; s.on = true; }, when: s => s.out && !s.on },
    ],
    tick: (s, dt) => { if (s.on) { s.t = Math.min(s.until, s.t + 12 * dt); if (s.t === s.until) s.on = false; } },
    draw: (k, s) => {
      const x = 360, px = 21, swing = s.out ? amplitude(s) * (s.on ? Math.cos((2 * Math.PI * s.t) / T) : 1) : 0, bx = x + swing * px, by = 268 - swing ** 2 * 0.12;
      k.rect(x - 70, 18, 140, 14, { fill: k.C.wood }); k.line(x, 32, bx, by, { w: 1.5 }); k.circle(bx, by, 17, { fill: k.C.brass }); k.circle(bx, by, 2.5, { fill: k.C.lead });
      k.line(x, 32, x, 300, { w: 1, dash: [4, 6], color: k.C.soft }); k.line(bx, by + 18, bx, 304, { w: 1, color: k.C.red });
      k.scale(x - 15 * px, 304, 30 * px, -15, 15, { step: 0.5, big: 5 }); k.text('Distance from the rest position (cm)', x, 358, { align: 'center' });
      k.text(s.out ? `${Math.round(s.t / T - (s.on ? 0.5 : 0))} swings done` : 'The bob is at rest', x, 400, { align: 'center' });
      k.clock(90, 92, s.t); if (s.out && !s.on) { peek(k, 690, 100, 76, swing); k.text('Close-up under the bob', 690, 198, { align: 'center' }); }
    },
    columns: [
      { key: 't', label: 'Time t', unit: 's', read: s => round(s.t, 1), tol: 0.1, when: s => (!s.out ? 'Pull the bob aside first.' : !s.on || 'Wait until the last swing is over.') },
      { key: 'A', label: 'Amplitude A', unit: 'cm', read: s => round(amplitude(s), 1), tol: 0.1 },
      { key: 'A2', label: 'A²', unit: 'cm²', calc: r => r.A ** 2, dp: 1 },
    ],
    rows: 6,
    graph: { x: 't', y: 'A2', fit: 'smooth' },
    results: [
      { ask: 'Time in which the energy falls to half', unit: 's', from: rows => -Math.LN2 / (fit(rows.map(r => [r.t, Math.log(r.A2)]))?.m ?? NaN), true: s => Math.LN2 / (2 * s.b), tol: 0.06 },
      { ask: 'When the amplitude has fallen to half, the energy left is', pick: ['Half', 'One quarter', 'One eighth'], answer: () => 'One quarter' },
    ],
    why: 'In equal times the energy falls by the same fraction, not by the same amount, so the curve gets flatter and never quite touches zero. The lost energy warms the air and the support. A larger or lighter bob would lose its swing sooner.',
    trials: [{ do: ['Pull the bob aside'] }, ...Array.from({ length: 5 }, () => ({ do: ['Let it swing'], wait: 4 }))],
    viva: [
      ['Why is the energy proportional to the square of the amplitude?', 'At the end of a swing the bob has risen by h = A²/2L for a small swing, and its energy there is mgh.'],
      ['Does the period change as the swing dies down?', 'Hardly at all. For small swings the period does not depend on the amplitude.'],
      ['How is a wall clock kept swinging?', 'A falling weight, a spring or a battery gives the pendulum a small push in each swing to replace the lost energy.'],
    ],
  },
];
