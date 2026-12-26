import { round, fit } from '../src/engine.js';

const G = 9.8, period = L => 2 * Math.PI * Math.sqrt(L / 100 / G);
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
// A centred name with its pointer starting above or below the words.
const tag = (k, t, x, y, toX, toY) => { k.line(x, y + (toY > y ? 11 : -11), toX, toY, { color: k.C.soft, w: 1 }); k.text(t, x, y, { align: 'center', color: k.C.soft }); };
// Moves an instrument's jaws or screw from s.q to s.goal (mm) at a steady speed.
const slide = (s, dt, speed) => { if (s.goal !== null) s.q = s.q > s.goal ? Math.max(s.goal, s.q - speed * dt) : Math.min(s.goal, s.q + speed * dt); };

// Labs 1: callipers.
const [BALL, WIDE, DEEP] = ['Ball: outer diameter', 'Beaker: inner diameter', 'Beaker: depth'], sides = ['First place', 'Second place'];
const openJaws = s => { s.on = 'open'; s.goal = null; s.q = s.size[s.item][sides.indexOf(s.place)] + (s.item === BALL ? 10 : -10); };
const main = s => Math.floor(s.q + 1e-6);

// Labs 2 and 3: a screw gauge. s.q is the real gap in mm and the scales show s.q + s.e, where s.e is the zero error.
const spots = ['1', '2', '3'];
const size = s => s.size[s.item][spots.indexOf(s.spot)], shown = s => round(s.q + s.e, 2);
const openGauge = s => { s.on = 'open'; s.goal = null; s.q = round(size(s) + 1.2, 2); };
const gauge = {
  buttons: [
    { label: 'Close the empty gauge', act: s => { openGauge(s); s.on = 'empty'; s.goal = 0; } },
    { label: 'Close it on the object', act: s => { openGauge(s); s.on = 'object'; s.goal = size(s); } },
  ],
  tick: (s, dt) => { slide(s, dt, 1); if (s.on === 'empty' && s.q === 0) s.zero = true; },
  held: s => (s.on === 'object' && s.q === s.goal) || 'Close the gauge on the object first.',
  error: { key: 'e', label: 'Zero error, with sign', unit: 'mm', read: s => s.e, tol: 0.01, when: s => s.zero || 'What does this gauge show when it is closed with nothing in it? Find out first.' },
  // The gap is drawn 26 times bigger, the same as the main scale. x is the face of the anvil, xs the start of the sleeve.
  draw: (k, s, x, y, xs) => {
    const tip = x + s.q * 26, edge = xs + 20 + Math.max(0, s.q + s.e) * 26;
    k.poly([[x - 18, y], [x - 18, y + 55], [x + 25, y + 105], [xs - 30, y + 105], [xs + 14, y + 55], [xs + 14, y + 20]], { w: 20, color: k.C.metal });
    k.rect(x - 34, y - 14, 34, 28, { fill: k.C.metal }); k.rect(tip, y - 11, xs - tip, 22, { fill: k.C.metal });
    if (s.on !== 'empty') { const t = size(s) * 26; s.item === 'Wire' ? k.circle(x + t / 2, y, t / 2, { fill: k.C.copper }) : k.rect(x, y - 85, t, 130, { fill: '#9fb4c4' }); }
    k.screw(xs, y, s.q + s.e); k.rect(edge + 118, y - 13, 22, 26, { fill: k.C.metal });
  },
};
const reading = [
  { key: 'lsr', label: 'Main scale', unit: 'mm', read: s => Math.floor(shown(s) + 1e-6), tol: 0.1, when: gauge.held },
  { key: 'csr', label: 'Circular scale', unit: 'div', read: s => Math.round((shown(s) - Math.floor(shown(s) + 1e-6)) * 100), tol: 1 },
];
const errors = [-0.06, -0.05, -0.04, -0.03, 0.03, 0.04, 0.05, 0.06];

// Lab 3: the outline of the lamina is a wavy circle. Lengths are in cm.
const reach = (s, t) => s.R * (1 + s.waves.reduce((sum, [a, p], i) => sum + a * Math.cos((i + 1) * t + p), 0));
const area = s => Math.PI * s.R ** 2 * (1 + s.waves.reduce((sum, [a]) => sum + a * a, 0) / 2);
const squares = (s, [cx, cy]) => {
  let n = 0;
  for (let i = 0; i < 100; i++) {
    let hit = 0;
    for (let j = 0; j < 144; j++) { const x = (i % 10) + ((j % 12) + 0.5) / 12 - cx, y = Math.floor(i / 10) + (Math.floor(j / 12) + 0.5) / 12 - cy; if (Math.hypot(x, y) < reach(s, Math.atan2(y, x))) hit++; }
    if (hit >= 72) n++;
  }
  return n;
};

// Lab 4: spherometer. Fresh readings differ by up to 0.01 mm.
const settle = (s, r) => { s.b = round(s.a + s.h + r([-0.01, 0, 0.01]), 2); s.on = 'plane'; s.goal = null; s.q = s.a + 1; s.did = {}; };
const lower = on => s => { s.on = on; s.goal = on === 'plane' ? s.a : s.b; s.q = s.goal + 1; };

// Lab 5: rest point of the pointer in divisions. It moves towards the lighter pan, 2 divisions for each gram.
const rest = s => Math.max(-12, Math.min(12, 2 * (s.mass[s.item] - s.m)));
const pointer = s => (s.up ? rest(s) * (s.t >= 6 ? 1 : 1 - Math.exp(-s.t / 1.4) * Math.cos(3 * s.t)) : 0);
const weigh = item => rows => { const f = fit(rows.filter(r => r.item === item).map(r => [r.m, r.d])); return f ? -f.c / f.m : NaN; };

// Lab 6: angles of the two threads from the upright, and the depth of the knot below the pulleys (pixels, pulleys 280 apart).
const per = { '1 cm = 25 g wt': 25, '1 cm = 50 g wt': 50 };
const knot = s => {
  const a = (s.P ** 2 + s.W ** 2 - s.Q ** 2) / (2 * s.P * s.W), b = (s.Q ** 2 + s.W ** 2 - s.P ** 2) / (2 * s.Q * s.W);
  if (s.P + s.Q <= s.W) return { bad: 'P and Q are too small, so the unknown sinks to the bench. Make them larger.' };
  if (a < 0.1 || b < 0.1) return { bad: 'One side pulls the knot up to its pulley. Make P and Q more equal.' };
  const p = Math.acos(a), q = Math.acos(b), depth = 280 / (Math.tan(p) + Math.tan(q));
  return depth > 225 ? { bad: 'P and Q are too small, so the unknown sinks to the bench. Make them larger.' } : { p, q, depth };
};

// Lab 8: balls 2.5 cm across. Mass in g from the density of each material.
const bobs = { Wood: [6, '#dcbd8f'], Aluminium: [22, '#d5dbe0'], Iron: [64, '#7d858e'], Brass: [70, '#c99a3b'], Lead: [93, '#5a6068'] };

// Lab 8 uses the same pendulum, with other bobs.
const seconds = {
  id: 'p11a-7',
  aim: 'Find how the time period of a pendulum depends on its length, and use the graph to find the length of a seconds pendulum.',
  needs: ['Stand with a split cork', 'Cotton thread', 'Brass bob', 'Stopwatch reading 0.1 s', 'Metre scale'],
  idea: 'For small swings T = 2π√(L/g), so T² grows in step with L and the graph of T² against L is a straight line through zero. A seconds pendulum takes 2 s for one full swing, so T² = 4 s².',
  steps: ['Set the length from the cork to the centre of the bob.', 'Release the bob and let the stopwatch time 20 full swings.', 'Read the stopwatch and write the time in your table.', 'Repeat for at least five lengths.', 'Use the slope of the graph to find the length for which T² = 4 s².'],
  care: ['Keep the swing small, under about 10°.', 'Measure the length to the centre of the bob, not to its top.'],
  setup: r => ({ L: 60, t: 0, on: false, done: false, slip: r(-0.1, 0.1, 0.1) }),
  controls: [
    { key: 'L', label: 'Length', min: 40, max: 120, step: 10, unit: 'cm' },
    { label: 'Release the bob', act: s => { s.t = 0; s.on = true; s.done = false; s.slip = s.r(-0.1, 0.1, 0.1); } },
  ],
  change: s => { s.t = 0; s.on = s.done = false; },
  // The clock runs 6 times faster than real life, so 20 swings don't take a minute.
  tick: (s, dt) => { if (!s.on) return; const end = 20 * period(s.L) + s.slip; s.t += dt * 6; if (s.t >= end) { s.t = end; s.on = false; s.done = true; } },
  draw: (k, s) => {
    const top = 46, px = 2.75, a = k.rad(s.on || s.done ? 8 * Math.cos((2 * Math.PI * s.t) / period(s.L)) : 0), x = 330 + s.L * px * Math.sin(a), y = top + s.L * px * Math.cos(a);
    k.bench(); k.stand(190, 24, 410, 330, 40); k.rect(318, 32, 24, 14, { fill: k.C.wood });
    k.scale(560, top, 120 * px, 120, 0, { vertical: true, step: 2, big: 20 });
    k.line(330, top, x, y, { w: 1.5 }); k.circle(x, y, 13, { fill: bobs[s.bob]?.[1] ?? k.C.brass });
    k.line(x + 16, y, 556, y, { color: k.C.soft, w: 1, dash: [4, 5] });
    k.label('Split cork', 400, 24, 343, 38); k.label('Bob', x - 50, y + 4, x - 14, y);
    k.clock(700, 120, s.t); k.text(s.done ? '20 swings done' : s.on ? `Swing ${Math.floor(s.t / period(s.L)) + 1}` : 'Ready', 700, 230, { align: 'center' });
  },
  columns: [
    { key: 'L', label: 'Length L', unit: 'cm', from: s => s.L },
    { key: 't', label: 'Time for 20 swings', unit: 's', read: s => +s.t.toFixed(1), tol: 0.1, when: s => s.done || 'Release the bob and wait for 20 swings.' },
    { key: 'T', label: 'Period T', unit: 's', calc: r => r.t / 20, dp: 3 },
    { key: 'T2', label: 'T²', unit: 's²', calc: r => (r.t / 20) ** 2, dp: 2 },
  ],
  rows: 5,
  graph: { x: 'L', y: 'T2', fit: 'origin' },
  results: [{ ask: 'Length of the seconds pendulum', unit: 'cm', from: (rows, line) => 4 / line.m, true: () => (G / Math.PI ** 2) * 100, tol: 0.03 }],
  why: 'T² is proportional to L, so doubling the length does not double the period. The slope is 4π²/g, which also gives you g.',
  trials: [40, 60, 80, 100, 120].map(L => ({ set: { L }, do: ['Release the bob'], wait: 8 })),
  viva: [
    ['Why do we time 20 swings and not one?', 'The error in starting and stopping the watch is shared over 20 swings, so the period is more accurate.'],
    ['What happens to the period on the Moon?', 'Gravity is weaker there, so the period is longer.'],
    ['Does a heavier bob swing slower?', 'No. The period depends on length and g, not on mass.'],
  ],
};

export default [
  {
    id: 'p11a-1',
    aim: 'Measure the diameter of a ball and the inner diameter and depth of a beaker with vernier callipers, and find their volumes.',
    needs: ['Vernier callipers', 'Metal ball', 'Small glass beaker'],
    idea: 'Ten vernier divisions cover 9 mm, so each is 0.1 mm shorter than a main scale division. This gives a least count of 0.01 cm. Reading = main scale reading + (matching vernier line × 0.01 cm). The volume of a ball is πd³/6, and a beaker of inner diameter D and depth h holds πD²h/4.',
    steps: ['Close the empty jaws and check that the two zeros meet.', 'Choose what to measure and fit the jaws to it.', 'Read the main scale in cm just before the vernier zero.', 'Find the vernier line that is exactly in line with a main scale line.', 'Take each measurement at two places, then work out the volumes from the mean values.'],
    care: ['Use the lower jaws for the outside, the upper jaws for the inside and the thin rod for the depth.', 'Hold the jaws gently. Pressing hard gives a small reading.', 'Look straight at the scale to avoid parallax.'],
    setup: r => {
      const two = v => [v, round(v + r([-0.1, 0, 0.1]), 1)], s = { item: BALL, place: sides[0], size: { [BALL]: two(r(18, 26, 0.1)), [WIDE]: two(r(45, 60, 0.1)), [DEEP]: two(r(70, 92, 0.1)) } };
      openJaws(s); return s;
    },
    controls: [
      { key: 'item', label: 'Measure', options: [BALL, WIDE, DEEP] },
      { key: 'place', label: 'Place on the object', options: sides },
      { label: 'Close the empty jaws', act: s => { s.on = 'empty'; s.goal = 0; } },
      { label: 'Fit the jaws to the object', act: s => { openJaws(s); s.on = 'object'; s.goal = s.size[s.item][sides.indexOf(s.place)]; } },
    ],
    change: openJaws,
    tick: (s, dt) => slide(s, dt, s.on === 'empty' ? 40 : 8),
    draw: (k, s) => {
      const x = 110, end = x + 360, X = x + s.q * 3, d = s.size[s.item][sides.indexOf(s.place)] * 3, glass = { w: 6, color: '#8fb3c4' };
      if (s.on !== 'empty') {
        if (s.item === BALL) k.circle(x + d / 2, 167 + d / 2, d / 2, { fill: k.C.metal });
        if (s.item === WIDE) k.poly([[x - 3, 128], [x - 3, 40], [x + d + 3, 40], [x + d + 3, 128]], glass);
        if (s.item === DEEP) k.poly([[end, 105], [end + d + 3, 105], [end + d + 3, 199], [end, 199]], glass);
      }
      k.rect(end, 149, s.q * 3, 6, { fill: k.C.metal });
      k.poly([[x, 160], [x, 232], [x - 14, 220], [x - 26, 160]], { close: true, fill: k.C.metal }); k.poly([[x, 144], [x, 98], [x + 6, 104], [x + 14, 144]], { close: true, fill: k.C.metal });
      k.rect(x - 26, 140, 386, 24, { fill: '#e7ebef' });
      k.poly([[X, 160], [X, 232], [X + 14, 220], [X + 26, 160]], { close: true, fill: '#f6f8fa' }); k.poly([[X, 144], [X, 98], [X - 6, 104], [X - 14, 144]], { close: true, fill: '#f6f8fa' });
      k.rect(X - 14, 134, 78, 36, { fill: '#f6f8fa', r: 3 });
      tag(k, 'Upper jaws', 50, 66, x + 3, 100); tag(k, 'Lower jaws', 50, 256, x - 6, 226);
      k.label('Depth rod', 600, 232, end + s.q * 1.5, 156);
      k.text('Close-up of the scales', 138, 288); k.vernier(150, 350, s.q, { px: 28, count: (Math.max(0, main(s) - 3) + 18) % 10 ? 18 : 17 }); k.text('Main scale', 676, 327); k.text('Vernier scale', 676, 372);
    },
    columns: [
      { key: 'item', label: 'Measured', from: s => s.item },
      { key: 'place', label: 'Place', from: s => s.place },
      { key: 'msr', label: 'Main scale', unit: 'cm', read: s => main(s) / 10, tol: 0.01, when: s => (s.on === 'object' && s.q === s.goal) || 'Fit the jaws to the object first.' },
      { key: 'vsr', label: 'Matching vernier line', read: s => Math.round((s.q - main(s)) * 10), tol: 1 },
      { key: 'd', label: 'Reading', unit: 'cm', calc: r => r.msr + r.vsr * 0.01, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Volume of the ball', unit: 'cm³', from: rows => (Math.PI / 6) * mean(rows.filter(r => r.item === BALL).map(r => r.d)) ** 3, true: s => (Math.PI / 6) * (mean(s.size[BALL]) / 10) ** 3, tol: 0.03 },
      { ask: 'Volume the beaker can hold', unit: 'cm³', from: rows => (Math.PI / 4) * mean(rows.filter(r => r.item === WIDE).map(r => r.d)) ** 2 * mean(rows.filter(r => r.item === DEEP).map(r => r.d)), true: s => ((Math.PI / 4) * mean(s.size[WIDE]) ** 2 * mean(s.size[DEEP])) / 1000, tol: 0.03 },
    ],
    why: 'The diameter is cubed in the volume of the ball, so an error of 1% in the diameter becomes 3% in the volume. That is why a finer instrument than a ruler is worth using.',
    trials: [BALL, WIDE, DEEP].flatMap(item => sides.map(place => ({ set: { item, place }, do: ['Fit the jaws to the object'], wait: 2 }))),
    viva: [
      ['What is the least count of these callipers?', 'One main scale division minus one vernier division: 1 mm − 0.9 mm = 0.1 mm, or 0.01 cm.'],
      ['How do you know the callipers have no zero error?', 'With the jaws closed, the zero of the vernier is exactly in line with the zero of the main scale.'],
      ['Why do we measure each size at more than one place?', 'The object may not be perfectly round or even, so the mean is closer to the true size.'],
    ],
  },
  {
    id: 'p11a-2',
    aim: 'Measure the diameter of a wire and the thickness of a metal sheet with a screw gauge, and correct for its zero error.',
    needs: ['Screw gauge with pitch 1 mm and 100 divisions', 'Copper wire', 'Metal sheet'],
    idea: 'One full turn of the screw moves it 1 mm, and the thimble has 100 divisions, so the least count is 0.01 mm. Observed reading = main scale + circular scale × 0.01 mm. If the closed gauge does not show zero, that reading is the zero error. Correct size = observed reading − zero error, with its sign.',
    steps: ['Close the empty gauge and look at the circular scale. If its zero has passed below the main line the error is positive, and if it is still above the line the error is negative.', 'Choose the wire or the sheet and a spot on it, and close the gauge on it.', 'Read the last main scale line you can see, then the circular scale division on the main line.', 'Measure at three spots for the wire and three for the sheet.', 'Find the mean of the corrected values for each.'],
    care: ['Turn the screw by the ratchet and stop when it clicks, so the object is not squeezed.', 'For a negative error, count back from 100: a reading of 97 means −0.03 mm.', 'Turn the screw in one direction only while closing it, to avoid backlash error.'],
    setup: r => {
      const three = v => spots.map(() => round(v + r([-0.01, 0, 0.01]), 2)), s = { item: 'Wire', spot: '1', e: r(errors), zero: false, size: { Wire: three(r(0.65, 1.3, 0.01)), 'Metal sheet': three(r(1.4, 2.5, 0.01)) } };
      openGauge(s); return s;
    },
    controls: [{ key: 'item', label: 'Object', options: ['Wire', 'Metal sheet'] }, { key: 'spot', label: 'Spot on the object', options: spots }, ...gauge.buttons],
    change: openGauge,
    tick: gauge.tick,
    draw: (k, s) => {
      gauge.draw(k, s, 160, 200, 400);
      k.label('Anvil', 60, 130, 140, 186); k.label('Screw', 330, 120, 310, 188); k.label('Frame', 60, 330, 170, 296);
      k.label('Main scale (mm)', 470, 60, 430, 184); tag(k, 'Ratchet', 720, 330, 420 + Math.max(0, s.q + s.e) * 26 + 129, 214);
      tag(k, 'Circular scale, 100 divisions', 560, 380, 420 + Math.max(0, s.q + s.e) * 26 + 40, 264);
      if (s.on !== 'empty') k.label(s.item, 230, 60, 160 + size(s) * 13, s.item === 'Wire' ? 200 - size(s) * 13 : 116);
    },
    columns: [
      { key: 'item', label: 'Object', from: s => s.item },
      { key: 'spot', label: 'Spot', from: s => s.spot },
      ...reading,
      { key: 'obs', label: 'Observed', unit: 'mm', calc: r => r.lsr + r.csr * 0.01, dp: 2 },
      gauge.error,
      { key: 'd', label: 'Corrected', unit: 'mm', calc: r => r.lsr + r.csr * 0.01 - r.e, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Kind of zero error in this gauge', pick: ['Positive', 'Negative', 'No zero error'], answer: s => (s.e > 0 ? 'Positive' : 'Negative') },
      { ask: 'Mean diameter of the wire', unit: 'mm', from: rows => mean(rows.filter(r => r.item === 'Wire').map(r => r.d)), true: s => mean(s.size.Wire), tol: 0.02 },
      { ask: 'Mean thickness of the sheet', unit: 'mm', from: rows => mean(rows.filter(r => r.item === 'Metal sheet').map(r => r.d)), true: s => mean(s.size['Metal sheet']), tol: 0.02 },
    ],
    why: 'The same zero error enters every reading, so taking more readings cannot remove it. It has to be measured and subtracted. For a thin wire it can change the answer by several percent.',
    trials: ['Wire', 'Metal sheet'].flatMap(item => spots.map(spot => ({ set: { item, spot }, do: ['Close the empty gauge', 'Close it on the object'], wait: 4 }))),
    viva: [
      ['What is the pitch of a screw gauge?', 'The distance the screw moves forward in one full turn. Here it is 1 mm.'],
      ['What does the ratchet do?', 'It slips and clicks when the object is held, so every reading is taken with the same light pressure.'],
      ['What is backlash error?', 'The screw is slightly loose in its nut, so when you reverse it the thimble turns a little before the screw moves. Turning in one direction avoids it.'],
      ['Why is the diameter of a wire measured at several spots?', 'The wire may not be perfectly round or of even thickness, so a mean is more reliable.'],
    ],
  },
  {
    id: 'p11a-3',
    aim: 'Find the volume of a thin sheet of irregular shape from its area on graph paper and its thickness by screw gauge.',
    needs: ['Irregular metal lamina', 'Graph paper with 1 cm squares', 'Screw gauge with least count 0.01 mm', 'Sharp pencil'],
    idea: 'Volume = area × thickness. Trace the lamina on graph paper and count the 1 cm squares inside: count a square if half or more of it is inside, and leave it out if less than half is. The parts left out and the parts added nearly cancel. Take the zero error of the screw gauge away from its reading.',
    steps: ['Count the squares inside the outline: all the full ones, and those at the edge that are half or more inside.', 'Close the empty gauge and note its zero error with the sign.', 'Close the gauge on the lamina and note its reading in mm.', 'Trace the lamina at the other two positions and repeat. The gauge also moves to a new spot.', 'Take the mean of the three volumes.'],
    care: ['Change the thickness from mm to cm before you multiply.', 'Keep the pencil upright and close to the edge while tracing.', 'Turn the gauge by its ratchet only.'],
    setup: r => {
      const t = r(1.1, 2.4, 0.01), s = { item: 'Lamina', spot: '1', e: r(errors), zero: false, size: { Lamina: spots.map(() => round(t + r([-0.01, 0, 0.01]), 2)) } };
      // Keep a shape whose count comes within 3% of its true area, so good counting gives a good answer.
      do {
        s.R = r(2.9, 3.4, 0.05); s.waves = [0.08, 0.13, 0.08].map(a => [r(a / 2, a), r(0, 6.28)]);
        s.at = spots.map(() => [r(4.6, 5.4), r(4.6, 5.4)]); s.count = s.at.map(c => squares(s, c));
      } while (s.count.some(n => Math.abs(n / area(s) - 1) > 0.03));
      openGauge(s); return s;
    },
    controls: [{ key: 'spot', label: 'Position on the paper and spot for the gauge', options: spots }, ...gauge.buttons],
    change: openGauge,
    tick: gauge.tick,
    draw: (k, s) => {
      const [cx, cy] = s.at[spots.indexOf(s.spot)], pts = [];
      for (let i = 0; i < 90; i++) { const t = k.rad(i * 4), d = reach(s, t); pts.push([30 + 32 * (cx + d * Math.cos(t)), 60 + 32 * (cy + d * Math.sin(t))]); }
      k.text('Graph paper, 1 cm squares', 30, 36); k.rect(30, 60, 320, 320, { fill: k.C.white, color: null });
      k.poly(pts, { close: true, fill: '#c9d9e6', color: null });
      for (let i = 0; i <= 10; i++) { k.line(30 + 32 * i, 60, 30 + 32 * i, 380, { w: 1, color: '#7fae95' }); k.line(30, 60 + 32 * i, 350, 60 + 32 * i, { w: 1, color: '#7fae95' }); }
      k.poly(pts, { close: true, color: k.C.ink });
      k.text('Pencil outline of the lamina', 190, 402, { align: 'center' });
      gauge.draw(k, s, 430, 200, 530); k.text(s.on === 'empty' ? 'Gauge closed with nothing in it' : 'Lamina in the screw gauge', 590, 36, { align: 'center' });
      k.text('Main scale in mm', 590, 350, { align: 'center' }); k.text('100 divisions on the circular scale', 590, 374, { align: 'center' });
    },
    columns: [
      { key: 'spot', label: 'Position', from: s => s.spot },
      { key: 'n', label: 'Area (squares counted)', unit: 'cm²', read: s => s.count[spots.indexOf(s.spot)], tol: 2 },
      { key: 'g', label: 'Gauge reading', unit: 'mm', read: shown, tol: 0.01, when: gauge.held },
      gauge.error,
      { key: 't', label: 'Thickness', unit: 'mm', calc: r => r.g - r.e, dp: 2 },
      { key: 'V', label: 'Volume', unit: 'cm³', calc: r => (r.n * (r.g - r.e)) / 10, dp: 2 },
    ],
    unique: true,
    rows: 3,
    results: [{ ask: 'Mean volume of the lamina', unit: 'cm³', from: rows => mean(rows.map(r => r.V)), true: s => (area(s) * mean(s.size.Lamina)) / 10, tol: 0.06 }],
    why: 'Counting squares can be wrong by a few percent, while the screw gauge is good to about 1%. So the area limits the accuracy here, and smaller squares would improve it.',
    trials: spots.map(spot => ({ set: { spot }, do: ['Close the empty gauge', 'Close it on the object'], wait: 4 })),
    viva: [
      ['Why do we ignore squares that are less than half inside?', 'They make up for the squares that we count as full although a part of them is outside.'],
      ['How else could you find this volume?', 'Lower the lamina into water in a measuring cylinder and note the rise, or divide its mass by its density.'],
      ['How would you make the area more accurate?', 'Use graph paper with smaller squares, such as 1 mm, because less area is left in doubt at the edge.'],
    ],
  },
  {
    id: 'p11a-4',
    aim: 'Find the radius of curvature of a convex glass surface with a spherometer.',
    needs: ['Spherometer with pitch 1 mm and 100 divisions', 'Flat glass plate', 'Convex glass surface', 'Paper and half-metre scale'],
    idea: 'The three legs stand on the curved surface and the central screw touches its top. The screw is then higher than on flat glass by the height h. If l is the distance between two legs, R = l²/6h + h/2, with all lengths in the same unit.',
    steps: ['Read the distance between the two leg marks that lie along the scale.', 'Lower the screw on to the flat glass and read the spherometer: whole mm from the upright scale, hundredths from the disc.', 'Lower the screw on to the convex surface and read it again.', 'Repeat for the other two sides of the leg triangle.', 'Use the mean l and the mean h, both in cm, to find R.'],
    care: ['Stop turning when the tip just touches its own image in the glass. If you go on, the legs lift and the instrument rocks.', 'Turn the screw one way only, to avoid backlash error.', 'The curve of the glass is drawn much stronger than it really is.'],
    setup: r => { const l = r(3.4, 4.2, 0.1), R = r(14, 20, 0.5), s = { side: 'AB', l, R, a: r(0.05, 0.45, 0.01), h: (R - Math.sqrt(R * R - (l * l) / 3)) * 10 }; settle(s, r); return s; },
    controls: [
      { key: 'side', label: 'Side of the leg triangle on the scale', options: ['AB', 'BC', 'CA'] },
      { label: 'Lower the screw on the flat glass', act: lower('plane') },
      { label: 'Lower the screw on the convex glass', act: lower('convex') },
    ],
    change: s => settle(s, s.r),
    tick: (s, dt) => { slide(s, dt, 0.7); if (s.q === s.goal) s.did[s.on] = true; },
    draw: (k, s) => {
      const x = 130, dome = s.on === 'convex' ? 18 : 0, tip = 372 - dome - (s.goal === null ? 1 : s.q - s.goal) * 24, Y = 204 - s.q * 36, turn = s.q * 100, name = [...'ABCAB'].slice('ABC'.indexOf(s.side[0]));
      // The spherometer on the glass.
      if (dome) { const arc = []; for (let d = -84; d <= 84; d += 6) arc.push([x + d, 354 + 18 * (d / 60) ** 2]); k.poly([[x - 84, 400], ...arc, [x + 84, 400]], { close: true, fill: k.C.glass }); } else k.rect(x - 90, 372, 180, 14, { fill: k.C.glass });
      k.rect(x - 3, tip - 150, 6, 142, { fill: k.C.metal }); k.poly([[x - 3, tip - 8], [x + 3, tip - 8], [x, tip]], { close: true, fill: k.C.lead });
      for (const d of [-60, 60]) k.poly([[x + d, 372], [x + d * 0.95, 306]], { w: 6 }); k.rect(x - 64, 294, 128, 14, { fill: k.C.metal });
      k.line(x + 52, 296, x + 52, 190, { w: 6, color: k.C.brass }); k.ellipse(x, tip - 122, 48, 8, { fill: '#f6f8fa' }); k.rect(x - 10, tip - 168, 20, 18, { fill: k.C.metal });
      k.text(dome ? 'On the convex glass' : 'On the flat glass', x, 425, { align: 'center' }); tag(k, 'Disc', 36, 200, x - 44, tip - 120);
      // Close-up of the upright scale (mm) and the edge of the disc.
      k.text('Close-up of the scales', 290, 28);
      k.rect(250, 48, 40, 168, { fill: '#f5e7c8', w: 1 }); k.scale(290, 60, 144, 0, 4, { vertical: true, step: 1, big: 1, side: -1, body: null }); k.rect(290, Y, 144, 44, { fill: '#f6f8fa' });
      k.inside(290, Y, 144, 44, () => { for (let i = Math.floor(turn) - 7; i <= turn + 7; i++) { const p = 362 + (i - turn) * 12; k.line(p, Y, p, Y + (i % 5 ? 10 : 17), { w: 1.5 }); if (i % 5 === 0) k.text(((i % 100) + 100) % 100, p, Y + 31, { size: 15, align: 'center' }); } });
      k.line(362, Y - 12, 362, Y + 18, { color: k.C.red }); tag(k, 'Index line', 420, 270, 363, Y + 46); k.text('mm', 268, 230, { align: 'center' });
      // The leg marks on paper.
      const w = s.l * 58; k.rect(462, 70, 330, 330, { fill: k.C.white, color: k.C.faint });
      const marks = [[490, 318], [490 + w, 318], [490 + w / 2, 318 - w * 0.866]]; k.poly(marks, { close: true, w: 1, dash: [4, 4] });
      marks.forEach(([p, q], i) => { k.circle(p, q, 3, { fill: k.C.red, color: null }); k.text(name[i], p + (i === 1 ? 14 : i ? 0 : -14), q - (i === 2 ? 15 : 8), { align: 'center' }); });
      k.scale(490, 326, 290, 0, 5, { step: 0.1, big: 1 }); k.text('Marks of the three legs, scale in cm', 627, 382, { align: 'center' });
    },
    columns: [
      { key: 'side', label: 'Side', from: s => s.side },
      { key: 'l', label: 'Length l', unit: 'cm', read: s => s.l, tol: 0.1 },
      { key: 'a', label: 'Reading on flat glass', unit: 'mm', read: s => s.a, tol: 0.01, when: s => !!s.did.plane || 'Lower the screw on the flat glass first.' },
      { key: 'b', label: 'Reading on convex glass', unit: 'mm', read: s => s.b, tol: 0.01, when: s => !!s.did.convex || 'Lower the screw on the convex glass as well.' },
      { key: 'h', label: 'Height h', unit: 'mm', calc: r => r.b - r.a, dp: 2 },
    ],
    unique: true,
    rows: 3,
    results: [{ ask: 'Radius of curvature R', unit: 'cm', from: rows => { const l = mean(rows.map(r => r.l)), h = mean(rows.map(r => r.h)) / 10; return (l * l) / (6 * h) + h / 2; }, true: s => s.R, tol: 0.04 }],
    why: 'The height h is only a millimetre or so, but R comes out in tens of centimetres. A tiny error in h makes a large error in R, which is why the spherometer must read to 0.01 mm. The term h/2 is so small here that it hardly matters.',
    trials: ['AB', 'BC', 'CA'].map(side => ({ set: { side }, do: ['Lower the screw on the flat glass', 'Lower the screw on the convex glass'], wait: 2 })),
    viva: [
      ['Why is the instrument called a spherometer?', 'It is made to measure the radius of a sphere from a small part of its surface.'],
      ['Why does the reading on flat glass matter if it is not zero?', 'Only the difference between the two readings is used, so any zero error cancels.'],
      ['How would the readings change for a concave surface?', 'The tip would have to go lower than on flat glass, so the second reading would be smaller. The size of the difference is still h.'],
    ],
  },
  {
    id: 'p11a-5',
    aim: 'Find the masses of two objects with a beam balance, using the rest points of its pointer.',
    needs: ['Beam balance with a pointer scale', 'Box of known masses', 'Stone', 'Brass cylinder'],
    idea: 'The beam is level when the masses on the two pans are equal. If they are not, the pointer rests on the side of the lighter pan, and its distance from zero grows in step with the difference in mass. So if you know the rest points for two or three masses near the right one, you can work out the exact mass that brings the pointer to zero.',
    steps: ['Choose an object. It goes on the left pan.', 'Put known masses on the right pan and release the beam.', 'If the pointer goes off the scale, change the masses and try again.', 'When it settles on the scale, read the rest point: left of zero is negative.', 'Find at least three masses near balance for each object, some too light and some too heavy.', 'From the change in rest point per gram, work out the mass that gives zero.'],
    care: ['Rest the beam before you change the masses, so its knife edge is not damaged. The page does this for you.', 'Hold the masses with forceps. Sweat and dirt change them.', 'This balance is already level and its pointer is set to zero for empty pans.'],
    setup: r => ({ item: 'Stone', m: 0, up: false, t: 0, mass: { Stone: r(47, 53, 0.1), 'Brass cylinder': r(22, 28, 0.1) } }),
    controls: [
      { key: 'item', label: 'Object on the left pan', options: ['Stone', 'Brass cylinder'] },
      { key: 'm', label: 'Known masses on the right pan', min: 0, max: 100, step: 1, unit: 'g' },
      { label: 'Release the beam', act: s => { s.up = true; s.t = 0; } },
    ],
    change: s => { s.up = false; s.t = 0; },
    tick: (s, dt) => { if (s.up) s.t = Math.min(6, s.t + dt); },
    draw: (k, s) => {
      const d = pointer(s), a = k.rad(-d * 0.9), x = 250, y = 80, arm = 150, ends = [-1, 1].map(q => [x + q * arm * Math.cos(a), y + q * arm * Math.sin(a)]);
      k.bench(); k.rect(x - 90, 392, 180, 18, { fill: k.C.wood }); k.rect(x - 6, y, 12, 312, { fill: k.C.metal });
      k.poly(ends, { w: 9, color: k.C.brass }); k.poly([[x - 9, y - 14], [x + 9, y - 14], [x, y + 4]], { close: true, fill: k.C.lead });
      ends.forEach(([p, q], i) => {
        k.poly([[p - 48, q + 190], [p, q], [p + 48, q + 190]], { w: 1.5 }); k.rect(p - 54, q + 190, 108, 7, { fill: k.C.metal, r: 3 });
        if (i) for (let left = s.m, n = 0; left > 0; n++) { const b = [50, 20, 10, 5, 2, 1].find(v => v <= left), w = 10 + b * 0.22, h = 14 + b * 0.6; left -= b; k.rect(p - 48 + n * 18, q + 190 - h, w, h, { fill: k.C.brass, w: 1 }); }
        else s.item === 'Stone' ? k.ellipse(p, q + 170, 32, 20, { fill: '#a39a8c' }) : k.rect(p - 15, q + 140, 30, 50, { fill: k.C.brass });
      });
      k.line(x, y, x - 250 * Math.sin(a), y + 250 * Math.cos(a), { color: k.C.red }); k.rect(x - 50, 330, 100, 14, { fill: k.C.white, w: 1 });
      k.text(s.item, 100, 368, { align: 'center' }); k.text('Known masses', 400, 368, { align: 'center' }); k.text(s.up ? 'Beam released' : 'Beam at rest on its support', x, 30, { align: 'center' });
      // Close-up of the pointer scale.
      k.text('Close-up of the pointer scale', 635, 170, { align: 'center' });
      const X = k.scale(515, 290, 240, -10, 10, { step: 1, big: 5, body: k.C.white }); k.inside(500, 190, 270, 104, () => k.poly([[X(d) - 3, 190], [X(d) + 3, 190], [X(d), 293]], { close: true, fill: k.C.red, color: null }));
      k.rect(500, 190, 270, 140, { color: k.C.soft }); k.text('Left (−)', 515, 348, { size: 15 }); k.text('Right (+)', 755, 348, { size: 15, align: 'right' });
    },
    columns: [
      { key: 'item', label: 'Object', from: s => s.item },
      { key: 'm', label: 'Known mass', unit: 'g', from: s => s.m },
      { key: 'd', label: 'Rest point', unit: 'div', read: s => Math.round(rest(s) * 2) / 2, tol: 0.5, when: s => (!(s.up && s.t >= 6) ? 'Release the beam and wait for the pointer to settle.' : Math.abs(rest(s)) <= 10 || 'The pointer is off the scale. Change the known masses.') },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Mass of the stone', unit: 'g', from: weigh('Stone'), true: s => s.mass.Stone, tol: 0.015 },
      { ask: 'Mass of the brass cylinder', unit: 'g', from: weigh('Brass cylinder'), true: s => s.mass['Brass cylinder'], tol: 0.02 },
    ],
    why: 'The balance compares two weights at the same place, so g cancels and you get the mass itself. Reading the pointer lets you go beyond the smallest mass in the box: you found tenths of a gram with 1 g masses.',
    trials: [['Stone', 48], ['Stone', 50], ['Stone', 52], ['Brass cylinder', 23], ['Brass cylinder', 25], ['Brass cylinder', 27]].map(([item, m]) => ({ set: { item, m }, do: ['Release the beam'], wait: 7 })),
    viva: [
      ['Does a beam balance measure mass or weight?', 'It compares weights, but g is the same on both pans, so the result is the mass. It would be the same on the Moon.'],
      ['What is the sensitivity of a balance?', 'The change in rest point for a small extra mass. Here it is 2 divisions for each gram.'],
      ['Why must the two arms be equal in length?', 'The beam compares turning effects. With unequal arms, equal turning effects would not mean equal masses.'],
    ],
  },
  {
    id: 'p11a-6',
    aim: 'Find the weight of an unknown body with the parallelogram law of vectors.',
    needs: ["Gravesand's board with two pulleys", 'Slotted weights', 'Unknown body and thread', 'Drawing paper, scale and pencil'],
    idea: 'When the knot is at rest, the pulls P and Q along the two threads together balance the weight W of the unknown. Draw OA and OB along the threads, with lengths that stand for P and Q. The diagonal OC of the parallelogram then stands for their resultant R, and W = R.',
    steps: ['Set the weights P and Q and let the knot come to rest between the pulleys.', 'Choose a scale for the drawing. OA, OB and the diagonal OC are then drawn from the thread directions.', 'Read the length of the diagonal OC in cm. The round close-up shows the scale at C.', 'Multiply by the scale to get the resultant.', 'Repeat for at least four pairs of P and Q and take the mean.'],
    care: ['The weights must hang freely and not touch the board.', 'Oil the pulleys. Friction would change the pull in the threads.', 'A larger drawing gives a smaller error in the length.'],
    setup: r => ({ P: 100, Q: 100, scale: '1 cm = 50 g wt', W: r(180, 240, 5) }),
    controls: [
      { key: 'P', label: 'Weight P', min: 50, max: 300, step: 10, unit: 'g wt' },
      { key: 'Q', label: 'Weight Q', min: 50, max: 300, step: 10, unit: 'g wt' },
      { key: 'scale', label: 'Scale of the drawing', options: Object.keys(per) },
    ],
    draw: (k, s) => {
      const t = knot(s), [x, y] = t.bad ? [70 + (280 * s.Q) / (s.P + s.Q), 285] : [70 + t.depth * Math.tan(t.p), 60 + t.depth];
      k.bench(); k.rect(20, 24, 380, 386, { fill: '#efe2c8' });
      for (const [px, side, name] of [[70, -1, 'P'], [350, 1, 'Q']]) { k.poly([[x, y], [px, 48], [px + side * 12, 60], [px + side * 12, 180]], { w: 1.5 }); k.circle(px, 60, 12, { fill: k.C.metal }); k.weight(px + side * 12, 180, 38, 40, name); }
      k.line(x, y, x, y + 40, { w: 1.5 }); k.weight(x, y + 40, 60, 40, 'W', { fill: '#a39a8c' }); k.circle(x, y, 4, { fill: k.C.red }); k.text('O', x + 14, y + 12);
      k.rect(415, 14, 375, 392, { fill: k.C.white, color: k.C.faint });
      if (t.bad) return void k.text('No drawing yet: the knot is not at rest', 602, 200, { align: 'center' });
      const cm = 26, ox = 602, oy = 385, a = (s.P / per[s.scale]) * cm, b = (s.Q / per[s.scale]) * cm, len = s.W / per[s.scale], A = [ox - a * Math.sin(t.p), oy - a * Math.cos(t.p)], B = [ox + b * Math.sin(t.q), oy - b * Math.cos(t.q)], C = [ox, oy - len * cm];
      k.inside(415, 14, 375, 392, () => {
        k.scale(ox, oy - 11 * cm, 11 * cm, 0, 11, { vertical: true, step: 0.5, big: 2, thick: 34 });
        k.poly([A, C, B], { w: 1.5, dash: [6, 5] }); k.arrow(ox, oy, ...A); k.arrow(ox, oy, ...B); k.arrow(ox, oy, ...C, { color: k.C.red });
        k.text('A', A[0] - 8, A[1] - 14, { align: 'center' }); k.text('B', B[0] + 4, B[1] - 14, { align: 'center' }); k.text('C', ox - 14, C[1] - 8, { align: 'center' }); k.text('O', ox - 14, oy + 8, { align: 'center' });
      });
      k.eyepiece(730, 78, 54, len, { step: 0.1, big: 1 }); k.text('Scale at C (cm)', 666, 38, { align: 'right', size: 15 });
    },
    columns: [
      { key: 'P', label: 'P', unit: 'g wt', from: s => s.P },
      { key: 'Q', label: 'Q', unit: 'g wt', from: s => s.Q },
      { key: 'scale', label: 'Scale', from: s => s.scale },
      { key: 'oc', label: 'Diagonal OC', unit: 'cm', read: s => round(s.W / per[s.scale], 1), tol: 0.1, when: s => knot(s).bad ?? true },
      { key: 'R', label: 'Resultant R', unit: 'g wt', calc: r => r.oc * per[r.scale], dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Weight of the unknown body', unit: 'g wt', from: rows => mean(rows.map(r => r.R)), true: s => s.W, tol: 0.03 },
      { ask: 'Direction of the resultant of P and Q', pick: ['Straight up, opposite to the unknown weight', 'Straight down, along the unknown weight', 'Along the larger of P and Q'], answer: () => 'Straight up, opposite to the unknown weight' },
    ],
    why: 'However you change P and Q, the knot moves until their resultant is the same upward pull, equal to the unknown weight. The angle between the threads adjusts itself to make this true.',
    trials: [[150, 150, 0], [150, 200, 0], [200, 200, 0], [200, 150, 1]].map(([P, Q, i]) => ({ set: { P, Q, scale: Object.keys(per)[i] } })),
    viva: [
      ['State the parallelogram law of vectors.', 'If two vectors are drawn as the two sides of a parallelogram from one point, their resultant is the diagonal from that point.'],
      ['Can the resultant be smaller than both P and Q?', 'Yes. When the angle between them is large, more than 120° for equal forces, the resultant is smaller than each.'],
      ['Why does the knot rise when P and Q are increased?', 'The resultant must stay equal to W, so with larger pulls the threads open to a wider angle, and the knot moves up.'],
    ],
  },
  seconds,
  {
    id: 'p11a-8',
    aim: 'Find how the period of a pendulum changes when bobs of the same size but different mass are used.',
    needs: ['Five balls 2.5 cm across: wood, aluminium, iron, brass and lead', 'Thread and stand', 'Stopwatch reading 0.1 s', 'Metre scale'],
    idea: 'Gravity pulls a heavier bob harder, but a heavier bob is also harder to move. If the two effects cancel exactly, the period T = 2π√(L/g) has no mass in it. To test this, only the mass may change: the length and the swing must stay the same.',
    steps: ['Choose one length and keep it for the whole experiment.', 'Choose a bob, release it and let the stopwatch time 20 full swings.', 'Read the stopwatch and write the time in your table.', 'Repeat with all five bobs.', 'Compare the periods, and use them to work out g.'],
    care: ['All the bobs have the same size, so the length to the centre stays the same.', 'Keep the swing under about 10°.', 'A light wooden bob loses its swing soonest because of the air, but its period stays almost the same. The page leaves this small effect out.'],
    setup: r => ({ bob: 'Wood', L: 100, t: 0, on: false, done: false, slip: r(-0.1, 0.1, 0.1) }),
    controls: [{ key: 'bob', label: 'Bob', options: Object.keys(bobs) }, { key: 'L', label: 'Length', min: 60, max: 120, step: 10, unit: 'cm' }, seconds.controls[1]],
    change: seconds.change,
    tick: seconds.tick,
    draw: seconds.draw,
    columns: [
      { key: 'bob', label: 'Bob', from: s => s.bob },
      { key: 'm', label: 'Mass', unit: 'g', from: s => bobs[s.bob][0] },
      { key: 'L', label: 'Length L', unit: 'cm', from: s => s.L },
      { key: 't', label: 'Time for 20 swings', unit: 's', read: s => +s.t.toFixed(1), tol: 0.1, when: s => s.done || 'Release the bob and wait for 20 swings.' },
      { key: 'T', label: 'Period T', unit: 's', calc: r => r.t / 20, dp: 3 },
    ],
    rows: 5,
    graph: { x: 'm', y: 'T', fit: 'none' },
    results: [
      { ask: 'When the mass of the bob increases, the period', pick: ['Increases', 'Decreases', 'Stays the same'], answer: () => 'Stays the same' },
      { ask: 'Value of g from your mean period', unit: 'm/s²', from: rows => mean(rows.map(r => (4 * Math.PI ** 2 * r.L) / 100 / r.T ** 2)), true: () => G, tol: 0.02 },
    ],
    why: 'The times differ only by about 0.1 s in 40 s, which is the error of the stopwatch and your hand. The lead ball is about 15 times heavier than the wooden one, yet both keep the same time. The mass that gravity pulls and the mass that resists motion are equal, so mass cancels out.',
    trials: Object.keys(bobs).map(bob => ({ set: { bob }, do: ['Release the bob'], wait: 8 })),
    viva: [
      ['Why must all the bobs have the same size?', 'The length is measured to the centre of the bob. A bigger bob would change the length and so the period.'],
      ['Which bob is best for a pendulum, and why?', 'A small heavy one, such as brass or lead. Air resistance slows it least, so it swings for longer.'],
      ['Would a hollow ball half filled with water give the same period?', 'Not exactly. Its centre of mass is below the centre of the ball, so the effective length and the period are a little larger.'],
    ],
  },
  {
    id: 'p11a-9',
    aim: 'Find how limiting friction depends on the normal reaction, and find the coefficient of static friction between a block and a table.',
    needs: ['Wooden block of mass 200 g with a hook', 'Masses to load the block', 'Table with a pulley', 'Light pan, sand and thread', 'Spring balance reading 0.1 N'],
    idea: 'Friction grows to match the pull until it reaches its greatest value, the limiting friction F. Just past that the block slides. F = μN, where N is the normal reaction, equal here to the weight of the block and its load. So the graph of F against N is a straight line through zero, and its slope is the coefficient μ.',
    steps: ['Choose the load on the block and which face it stands on.', 'Pour sand slowly into the pan. Your partner stops as soon as the block moves.', 'Read the spring balance that carries the pan. This pull equals the limiting friction.', 'Repeat for at least five loads.', 'Stand the block on its small face with one of the same loads and compare.', 'Find the slope of the graph.'],
    care: ['Keep the thread level, or part of the pull will lift the block.', 'Pour slowly near the end and tap the table lightly.', 'Keep the surfaces clean and dry. The pulley is taken as free of friction here.'],
    setup: r => ({ load: 0, face: 'Large face', mu: r(0.25, 0.45, 0.01), F: 0, lim: 0, on: false, slid: false, x: 0 }),
    controls: [
      { key: 'load', label: 'Load on the block', min: 0, max: 1000, step: 100, unit: 'g' },
      { key: 'face', label: 'Block stands on its', options: ['Large face', 'Small face'] },
      { label: 'Pour sand slowly', act: s => { s.F = s.x = 0; s.slid = false; s.on = true; s.lim = s.mu * (0.2 + s.load / 1000) * G * s.r(0.99, 1.01); } },
    ],
    change: s => { s.F = s.x = 0; s.on = s.slid = false; },
    tick: (s, dt) => { if (s.on) { s.F += dt; if (s.F >= s.lim) { s.F = s.lim; s.on = false; s.slid = true; } } if (s.slid) s.x = Math.min(60, s.x + 40 * dt); },
    draw: (k, s) => {
      const [w, h] = s.face === 'Large face' ? [110, 44] : [44, 110], x = 110 + s.x, top = 230 - h, load = s.load / 25, drop = s.x;
      k.bench(); k.rect(30, 230, 420, 14, { fill: k.C.wood }); for (const p of [50, 415]) k.rect(p, 244, 14, 166, { fill: k.C.wood });
      k.rect(x, top, w, h, { fill: '#c79a63' }); if (load) k.rect(x + w / 2 - 20, top - load, 40, load, { fill: k.C.brass });
      k.line(x + w, 212, 470, 212, { w: 1.5 }); k.line(450, 236, 470, 224, { w: 5, color: k.C.metal }); k.circle(470, 224, 12, { fill: k.C.metal });
      k.line(482, 224, 482, 240 + drop, { w: 1.5 }); k.rect(472, 240 + drop, 20, 62, { fill: '#e7ebef', r: 4 }); k.line(482, 302 + drop, 482, 316 + drop, { w: 1.5 });
      k.poly([[454, 342 + drop], [482, 316 + drop], [510, 342 + drop]], { w: 1.5 });
      if (s.F) k.poly([[460, 343 + drop], [482, 343 + drop - Math.min(24, 4 + s.F * 4)], [504, 343 + drop]], { close: true, fill: '#d9c08a', color: null }); k.rect(452, 342 + drop, 60, 6, { fill: k.C.metal, r: 3 });
      if (s.on) k.line(482, 324, 482, 338, { color: '#c9a95e', w: 3, dash: [3, 4] });
      tag(k, 'Block', 60, 150, x + 4, 206); if (load) k.label('Load', 270, 80, x + w / 2 + 22, top - load / 2);
      k.label('Spring balance', 560, 290, 494, 262 + drop); k.label('Pan with sand', 560, 380, 514, 345 + drop);
      k.eyepiece(660, 150, 84, s.F, { step: 0.1, big: 0.5, down: true, min: 0 }); k.text('Close-up of the spring balance (N)', 660, 40, { align: 'center' });
      k.text(s.slid ? 'The block has just moved' : s.on ? 'The block is still at rest' : 'Ready', 240, 40, { align: 'center' });
    },
    columns: [
      { key: 'load', label: 'Load', unit: 'g', from: s => s.load },
      { key: 'face', label: 'Stands on', from: s => s.face },
      { key: 'N', label: 'Normal reaction N', unit: 'N', calc: r => ((200 + r.load) / 1000) * G, dp: 2 },
      { key: 'F', label: 'Limiting friction F', unit: 'N', read: s => round(s.F, 1), tol: 0.1, when: s => s.slid || 'Pour sand until the block just moves.' },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'N', y: 'F', fit: 'origin' },
    results: [
      { ask: 'Coefficient of static friction μ', unit: '', from: (rows, line) => line.m, true: s => s.mu, tol: 0.04 },
      { ask: 'With the same load, standing the block on its small face makes the limiting friction', pick: ['Smaller', 'Larger', 'About the same'], answer: () => 'About the same' },
    ],
    why: 'Limiting friction is proportional to the normal reaction and does not depend on the area that touches. On a smaller face the block presses harder on each point, and the two effects cancel.',
    trials: [[0, 'Large face'], [200, 'Large face'], [400, 'Large face'], [600, 'Large face'], [800, 'Large face'], [400, 'Small face']].map(([load, face]) => ({ set: { load, face }, do: ['Pour sand slowly'], wait: 7 })),
    viva: [
      ['What is limiting friction?', 'The greatest friction that can act just before one surface starts to slide over the other.'],
      ['Is sliding friction smaller or larger than limiting friction?', 'It is a little smaller. That is why the block speeds up once it starts to move.'],
      ['Why has the coefficient of friction no unit?', 'It is one force divided by another, so the units cancel.'],
    ],
  },
  {
    id: 'p11a-10',
    aim: 'Find the force that gravity exerts on a roller along an inclined plane, and how it depends on the angle of the plane.',
    needs: ['Smooth plank that can be tilted', 'Metal roller', 'Spring balance reading 0.1 N', 'Thread', 'Protractor'],
    idea: 'The part of the weight W that acts down the slope is W sin θ. Rolling friction also acts, always against the motion. So the pull needed is a little more than W sin θ on the way up and a little less on the way down. The mean of the two pulls removes the friction, and its graph against sin θ is a straight line through zero with slope W.',
    steps: ['Set the angle of the plane.', 'Pull the roller up slowly and read the spring balance while it moves.', 'Let the roller down slowly and read the balance again.', 'Repeat for at least five angles.', 'Use the slope of the graph to find the weight of the roller.'],
    care: ['Pull along the slope and at a slow steady speed. A jerk needs extra force.', 'Keep the plane and the roller clean, so the friction stays small.', 'Hold on to the thread. A loose roller can hurt your feet.'],
    setup: r => ({ angle: 15, w: r(5, 9, 0.1), roll: r(0.015, 0.03, 0.005), pos: 0.3, dir: 0, did: {} }),
    controls: [
      { key: 'angle', label: 'Angle of the plane', min: 15, max: 60, step: 5, unit: '°' },
      { label: 'Pull it up slowly', act: s => { s.dir = 1; s.pos = 0.3; } },
      { label: 'Let it down slowly', act: s => { s.dir = -1; s.pos = 0.6; } },
    ],
    change: s => { s.dir = 0; s.pos = 0.3; s.did = {}; },
    tick: (s, dt) => { if (!s.dir) return; s.pos = Math.max(0.3, Math.min(0.6, s.pos + s.dir * 0.2 * dt)); if (s.pos === (s.dir > 0 ? 0.6 : 0.3)) s.did[s.dir] = true; },
    draw: (k, s) => {
      const a = k.rad(s.angle), P = (d, n) => [70 + d * Math.cos(a) - n * Math.sin(a), 390 - d * Math.sin(a) - n * Math.cos(a)], d = s.pos * 400;
      k.bench(); k.poly([P(0, 0), P(400, 0)], { w: 9, color: k.C.wood }); k.line(P(385, 0)[0], P(385, 0)[1] + 5, P(385, 0)[0], 408, { w: 7, color: k.C.metal });
      k.line(70, 390, 200, 390, { w: 1, dash: [4, 4] }); k.arc(70, 390, 64, -s.angle, 0, { w: 1.5 }); k.text('θ', 70 + 80 * Math.cos(a / 2), 390 - 80 * Math.sin(a / 2), { align: 'center' });
      k.poly([P(d, 27), P(d + 200, 27)], { w: 1.5 }); k.circle(...P(d, 27), 22, { fill: k.C.metal }); k.circle(...P(d, 27), 4, { fill: k.C.lead });
      k.poly([P(d + 50, 27), P(d + 120, 27)], { w: 16, color: '#8d98a3' }); k.poly([P(d + 200, 27), P(d + 208, 27)], { w: 9, color: k.C.brass });
      const S = P(d + 85, 36), O = P(d, 50); tag(k, 'Spring balance', 64, 40, S[0], S[1]); tag(k, 'Roller', 40, 220, O[0], O[1]);
      if (s.dir) k.arrow(...P(d + 100 - 30 * s.dir, -26), ...P(d + 100 + 30 * s.dir, -26), { color: k.C.green });
      k.eyepiece(660, 170, 88, s.dir ? s.w * (Math.sin(a) + s.dir * s.roll * Math.cos(a)) : 0, { step: 0.1, big: 0.5, down: true, min: 0 });
      k.text('Close-up of the spring balance (N)', 660, 50, { align: 'center' }); k.text(['Coming down the plane', 'Roller at rest on a stop', 'Going up the plane'][s.dir + 1], 660, 290, { align: 'center' });
    },
    columns: [
      { key: 'angle', label: 'Angle θ', unit: '°', from: s => s.angle },
      { key: 'sin', label: 'sin θ', calc: r => Math.sin((r.angle * Math.PI) / 180), dp: 3 },
      { key: 'up', label: 'Pull going up', unit: 'N', read: s => round(s.w * (Math.sin((s.angle * Math.PI) / 180) + s.roll * Math.cos((s.angle * Math.PI) / 180)), 1), tol: 0.1, when: s => !!s.did[1] || 'Pull the roller up and read the balance.' },
      { key: 'down', label: 'Pull coming down', unit: 'N', read: s => round(s.w * (Math.sin((s.angle * Math.PI) / 180) - s.roll * Math.cos((s.angle * Math.PI) / 180)), 1), tol: 0.1, when: s => !!s.did[-1] || 'Now let the roller down and read the balance again.' },
      { key: 'F', label: 'Mean force F', unit: 'N', calc: r => (r.up + r.down) / 2, dp: 2 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'sin', y: 'F', fit: 'origin' },
    results: [
      { ask: 'Weight of the roller', unit: 'N', from: (rows, line) => line.m, true: s => s.w, tol: 0.03 },
      { ask: 'The force along the plane is proportional to', pick: ['θ', 'sin θ', 'cos θ', 'tan θ'], answer: () => 'sin θ' },
    ],
    why: 'The force along the slope is W sin θ. It is zero on level ground and would equal the full weight if the plane stood upright. Doubling the angle does not double the force, because sin θ does not double.',
    trials: [20, 30, 40, 50, 60].map(angle => ({ set: { angle }, do: ['Pull it up slowly', 'Let it down slowly'], wait: 2 })),
    viva: [
      ['Why do we take readings both up and down the plane?', 'Friction adds to the pull on the way up and takes away from it on the way down, so it cancels in the mean.'],
      ['Why must the roller move at a steady speed?', 'Then there is no acceleration, so the forces along the slope balance and the pull is easy to interpret.'],
      ['Why is it easier to push a drum up a long ramp than a short one of the same height?', 'The long ramp has a smaller angle, so W sin θ is smaller. The work done against gravity is the same.'],
    ],
  },
];
