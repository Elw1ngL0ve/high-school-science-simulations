const G = 9.8;
// Close-up of a level scale with a red hairline at value, for reading 0.1 of a division.
const loupe = (k, x, y, r, value, big = 1) => {
  const X = q => x + ((q - value) / 0.9) * r, at = (q, n) => Math.abs(q / n - Math.round(q / n)) < 1e-6;
  k.zoom(x, y, r, 1, x, y, () => {
    k.rect(x - r, y, 2 * r, r, { fill: '#f5e7c8', color: null }); k.line(x - r, y, x + r, y, { w: 1.5 });
    for (let i = Math.floor((value - 1) * 10); i <= Math.ceil((value + 1) * 10); i++) { const q = i / 10, main = at(q, big); k.line(X(q), y, X(q), y + (main ? 26 : at(q, big / 2) ? 19 : 11), { w: 1.5 }); if (main) k.text(Math.round(q), X(q), y + 40, { bold: true, align: 'center' }); }
    k.line(x, y - r, x, y + 28, { color: k.C.red, w: 1.5 });
  });
};

// p9-1: heights in cm, bob released d cm to the side. One pass loses 0.5% of the energy to air.
const height = s => s.L - Math.sqrt(s.L ** 2 - s.d ** 2), LOSS = 0.005;
const gate = s => 20 / Math.sqrt(2 * G * (height(s) / 100) * (1 - LOSS)); // ms for a bob 2 cm wide

// p9-2: pulse speed on the cord, and its slow-motion factor on the page.
const pulls = { 'Gentle, 2 N': 2, 'Strong, 8 N': 8 }, speed = (s, pull = s.pull) => Math.sqrt(pulls[pull] / s.mu), SLOW = 0.5;
const cordTime = s => (s.n * s.L) / speed(s);
const mean = q => q.reduce((a, b) => a + b, 0) / q.length;

// p9-4: friction is small and hidden. p9-5: a solid ball rolls with 5/7 of g sin θ.
const pullAcc = s => ((s.m / 1000) * G - s.drag) / s.M, runTime = s => Math.sqrt(2 / pullAcc(s));
const rollAcc = s => (5 / 7) * G * 100 * Math.sin((s.tilt * Math.PI) / 180), rolled = (s, t) => 0.5 * rollAcc(s) * t * t;

export default [
  {
    id: 'p9-1',
    aim: 'Compare the potential energy a pendulum bob starts with and the kinetic energy it has at its lowest point.',
    needs: ['Pendulum with a metal bob 2.0 cm wide', 'Two upright scales', 'Light gate with a timer reading 0.01 ms', 'Bobs of 50 g, 100 g and 200 g'],
    idea: 'A bob lifted by height h has potential energy mgh. As it swings down this changes into kinetic energy ½mv², which is greatest at the lowest point. The bob blocks the light gate for a time t while it moves 2.0 cm, so its speed there is v = 2.0 cm ÷ t. If energy is conserved, ½mv² at the bottom equals mgh at the start.',
    steps: ['Choose a bob and pull it to one side with the thread tight.', 'Read its height above the lowest point on the left scale.', 'Release it. Read the time on the light gate.', 'Read the height it reaches on the other side.', 'Repeat for at least five heights and look at the graph of kinetic energy against potential energy.'],
    care: ['Let the bob go without pushing it.', 'Measure both heights to the centre of the bob, from its lowest position.', 'The gate must be exactly at the lowest point and in line with the centre of the bob.', 'Keep your face away from the swinging bob.'],
    setup: r => ({ L: r(95, 110, 1), d: 40, m: '100 g', t: 0, on: false, done: false }),
    controls: [
      { key: 'm', label: 'Bob', options: ['50 g', '100 g', '200 g'] },
      { key: 'd', label: 'Pull the bob aside by', min: 25, max: 60, step: 5, unit: 'cm' },
      { label: 'Release the bob', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; s.t = Math.min(1, s.t + dt); if (s.t >= 1) { s.on = false; s.done = true; } },
    draw: (k, s) => {
      const { C } = k, px = 3, low = 345, top = low - px * s.L, h1 = height(s), h2 = h1 * (1 - 2 * LOSS), end = h => Math.acos(1 - h / s.L);
      const a = -Math.cos(Math.PI * s.t) * end(s.t > 0.5 ? h2 : h1), x = 400 + px * s.L * Math.sin(a), y = top + px * s.L * Math.cos(a), passed = s.t > 0.5;
      k.bench(); k.rect(340, top - 14, 120, 12, { fill: C.wood });
      k.line(400, top, 400, low - 12, { color: C.soft, w: 1, dash: [5, 6] });
      for (const side of [-1, 1]) k.scale(400 + side * 200, low - 25 * px, 25 * px, 0, 25, { vertical: true, step: 1, big: 10, side });
      k.line(200, low, 600, low, { color: C.soft, w: 1, dash: [3, 5] });
      k.line(201, low - h1 * px, 400 - px * s.d - 14, low - h1 * px, { color: C.red, w: 1.5 }); if (s.done) k.line(599, low - h2 * px, x + 14, low - h2 * px, { color: C.red, w: 1.5 });
      k.rect(372, low - 16, 8, 81, { fill: C.metal }); k.rect(420, low - 16, 8, 81, { fill: C.metal }); k.line(380, low, 420, low, { color: C.red, w: 1, dash: [2, 3] });
      k.line(400, top, x, y, { w: 1.5 }); k.circle(x, y, { '50 g': 9, '100 g': 10, '200 g': 11 }[s.m], { fill: C.brass });
      k.eyepiece(100, 150, 72, h1, { step: 0.1, big: 1 }); k.eyepiece(700, 150, 72, s.done ? h2 : 0, { step: 0.1, big: 1, min: 0 });
      k.text('Start height, cm', 100, 52, { align: 'center' }); k.text('Height reached, cm', 700, 52, { align: 'center' });
      k.label('Light gate', 545, 385, 429, 372); k.digital(270, 385, passed ? gate(s).toFixed(2) : '0.00', 'ms', { width: 130 });
      k.text(s.on ? 'Swinging' : s.done ? 'Caught at its highest point' : 'Held to one side', 400, 430, { align: 'center' });
    },
    columns: [
      { key: 'm', label: 'Mass m', unit: 'g', from: s => parseInt(s.m, 10) },
      { key: 'h', label: 'Start height h', unit: 'cm', read: s => +height(s).toFixed(1), tol: 0.1 },
      { key: 't', label: 'Gate time t', unit: 'ms', read: s => +gate(s).toFixed(2), tol: 0.01, when: s => s.done || 'Release the bob and wait until it is caught on the other side.' },
      { key: 'h2', label: 'Height reached', unit: 'cm', read: s => +(height(s) * (1 - 2 * LOSS)).toFixed(1), tol: 0.1 },
      { key: 'v', label: 'Speed v', unit: 'm/s', calc: r => 20 / r.t, dp: 2 },
      { key: 'pe', label: 'mgh', unit: 'mJ', calc: r => (r.m * G * r.h) / 100, dp: 1 },
      { key: 'ke', label: '½mv²', unit: 'mJ', calc: r => 0.5 * r.m * (20 / r.t) ** 2, dp: 1 },
    ],
    rows: 5,
    graph: { x: 'pe', y: 'ke', fit: 'origin' },
    results: [
      { ask: 'Kinetic energy at the bottom divided by potential energy at the start', from: (rows, line) => line.m, true: () => 1, tol: 0.03 },
      { ask: 'On the way down, at half the start height, the energy of the bob is', pick: ['All kinetic', 'All potential', 'Half kinetic and half potential'], answer: () => 'Half kinetic and half potential' },
    ],
    why: 'The slope is almost exactly 1, so the potential energy at the start becomes kinetic energy at the bottom, for every mass and height. The bob then climbs to nearly the same height. The tiny difference is energy passed to the air.',
    trials: [['100 g', 25], ['100 g', 35], ['100 g', 45], ['100 g', 60], ['50 g', 50], ['200 g', 40]].map(([m, d]) => ({ set: { m, d }, do: ['Release the bob'], wait: 2 })),
    viva: [
      ['Where is the kinetic energy of the bob greatest?', 'At its lowest point, where its potential energy is least.'],
      ['Does the speed at the bottom depend on the mass of the bob?', 'No. From mgh = ½mv² we get v = √(2gh), which has no mass in it.'],
      ['Why does a pendulum stop after some time?', 'Its energy slowly passes to the air and to the support as heat.'],
      ['Does the pull of the thread do any work on the bob?', 'No. It always acts at right angles to the motion.'],
    ],
  },
  {
    id: 'p9-2',
    aim: 'Measure the speed of a pulse that travels along a stretched cord, and see what changes it.',
    needs: ['Long thick cord', 'Hook in the wall', 'Spring balance', 'Metre scale and chalk', 'Stopwatch reading 0.01 s'],
    idea: 'A jerk at one end sends a pulse along the cord. Each part of the cord only moves up and down, while the pulse moves along it. The pulse turns back at each end, so in n journeys along a length L it covers a distance nL, and its speed is v = nL ÷ t.',
    steps: ['Set the length of cord between the hook and the spring balance, and choose how hard to pull.', 'Choose how many journeys along the cord to time.', 'Give the cord a jerk and count the journeys.', 'Read the stopwatch and write down the time.', 'Take at least three readings with the gentle pull and three with the strong pull, using different lengths.'],
    care: ['Keep the pull steady while the pulse is moving.', 'Use one short, sharp jerk, not a slow wave of the hand.', 'Time several journeys, because one is over in less than a second.', 'The page runs at half speed so that you can follow the pulse. The stopwatch shows the real time.'],
    setup: r => ({ L: 4, n: 6, pull: 'Gentle, 2 N', mu: r(0.035, 0.06, 0.001), t: 0, on: false, done: false, slip: 0 }),
    controls: [
      { key: 'pull', label: 'Pull on the cord', options: Object.keys(pulls) },
      { key: 'L', label: 'Length of the cord', min: 3, max: 6, step: 0.5, unit: 'm' },
      { key: 'n', label: 'Journeys to time', min: 4, max: 10, step: 2 },
      { label: 'Give the cord a jerk', act: s => { s.t = 0; s.on = true; s.done = false; s.slip = s.r(-0.03, 0.03, 0.01); }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; const end = cordTime(s) + s.slip; s.t += dt * SLOW; if (s.t >= end) { s.t = end; s.on = false; s.done = true; } },
    draw: (k, s) => {
      const { C } = k, x0 = 70, px = 95, y = 130, end = x0 + s.L * px, gone = Math.min(s.n - 1e-6, (s.t * speed(s)) / s.L), j = Math.floor(gone), part = gone - j, at = x0 + (j % 2 ? 1 - part : part) * s.L * px;
      const up = s.on ? 38 * (j % 2 ? -1 : 1) * 0.93 ** gone : 0, pts = [];
      for (let q = x0; q <= end; q += 4) pts.push([q, y - up * Math.exp(-(((q - at) / 17) ** 2)) * Math.min(1, (q - x0) / 20, (end - q) / 20)]);
      k.rect(40, 60, 22, 150, { fill: C.wood }); k.circle(66, y, 5, { fill: C.metal });
      k.poly([...pts, [end, y]], { color: C.copper, w: 5 });
      k.rect(end + 8, y - 18, 86, 44, { fill: C.white, r: 5 }); k.line(end, y, end + 8, y, { w: 3 });
      k.scale(end + 16, y - 10, 70, 0, 10, { step: 1, big: 5, thick: 20, body: null }); k.line(end + 16 + 7 * pulls[s.pull], y - 15, end + 16 + 7 * pulls[s.pull], y + 5, { color: C.red, w: 3 });
      k.line(end, y + 30, end, 238, { color: C.soft, w: 1, dash: [4, 5] }); k.scale(x0, 240, 6 * px, 0, 6, { step: 0.1, big: 1 });
      k.label('Hook in the wall', 110, 40, 67, y - 6); k.label('Spring balance, N', end - 40, 60, end + 40, y - 19, { align: 'right' }); k.text('Chalk marks on the floor, m', 355, 298, { align: 'center' });
      k.clock(250, 358, s.t, { dp: 2, r: 36 });
      k.text(s.done ? `${s.n} journeys done` : s.on ? `Journey ${j + 1}` : 'Ready', 430, 360, { size: 21, bold: true });
    },
    columns: [
      { key: 'pull', label: 'Pull', from: s => s.pull },
      { key: 'L', label: 'Length L', unit: 'm', from: s => s.L },
      { key: 'n', label: 'Journeys n', from: s => s.n },
      { key: 't', label: 'Time t', unit: 's', read: s => +s.t.toFixed(2), tol: 0.01, when: s => s.done || 'Give the cord a jerk and wait until the journeys are done.' },
      { key: 'D', label: 'Distance nL', unit: 'm', calc: r => r.n * r.L, dp: 1 },
      { key: 'v', label: 'Speed v', unit: 'm/s', calc: r => (r.n * r.L) / r.t, dp: 2 },
    ],
    rows: 6,
    graph: { x: 't', y: 'D', fit: 'none' },
    results: [
      ...Object.keys(pulls).map(pull => ({ ask: `Speed of the pulse with the ${pull.split(',')[0].toLowerCase()} pull`, unit: 'm/s', from: rows => mean(rows.filter(r => r.pull === pull).map(r => r.v)), true: s => speed(s, pull), tol: 0.03 })),
      { ask: 'With the same pull, what does a longer cord do to the speed?', pick: ['It makes the pulse faster', 'It makes the pulse slower', 'It does not change the speed'], answer: () => 'It does not change the speed' },
    ],
    why: 'Your points lie on two straight lines through zero, one for each pull, so the speed is steady and does not depend on the length. Pulling four times harder makes the pulse twice as fast. A heavier cord would carry it more slowly.',
    trials: [['Gentle, 2 N', 3, 6], ['Gentle, 2 N', 4, 8], ['Gentle, 2 N', 6, 10], ['Strong, 8 N', 3, 10], ['Strong, 8 N', 5, 8], ['Strong, 8 N', 6, 10]].map(([pull, L, n]) => ({ set: { pull, L, n }, do: ['Give the cord a jerk'], wait: 22 })),
    viva: [
      ['Does the cord itself move from one end to the other?', 'No. Each part moves up and down about its place. Only the pulse and its energy travel along the cord.'],
      ['Is this pulse transverse or longitudinal?', 'Transverse, because the cord moves at right angles to the direction of the pulse. A push along a slinky makes a longitudinal pulse.'],
      ['What happens to the pulse at the fixed end?', 'It comes back upside down.'],
      ['Why does the pulse get smaller?', 'It loses energy to the air and inside the cord. Its speed stays the same.'],
    ],
  },
  {
    id: 'p9-3',
    aim: 'Measure the mechanical advantage of a lever and find how it depends on the two arms.',
    needs: ['Metre rule', 'Wedge as the fulcrum', 'Bag of sand as the load', 'Two spring balances'],
    idea: 'A lever turns about a fixed point called the fulcrum. When it is balanced, load × load arm = effort × effort arm. The mechanical advantage is load ÷ effort, so for a good lever it equals effort arm ÷ load arm.',
    steps: ['Choose the load arm and the effort arm, both measured from the fulcrum at the 50 cm mark.', 'Pull the effort balance down until the rule is level.', 'Read the load on the left balance and the effort on the right balance.', 'Repeat for at least five different pairs of arms.', 'Use the slope of the graph to say how the mechanical advantage depends on the arms.'],
    care: ['Balance the bare rule on the wedge first, so that its own weight has no turning effect.', 'Pull straight down and read the balance when the rule is level.', 'Keep your feet away from under the load.'],
    setup: r => ({ a: 20, b: 20, W: r(8, 13, 0.2), level: 0 }),
    controls: [
      { key: 'a', label: 'Load arm', min: 10, max: 25, step: 5, unit: 'cm' },
      { key: 'b', label: 'Effort arm', min: 20, max: 40, step: 5, unit: 'cm' },
      { label: 'Pull until the rule is level', act: s => { s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.on = false; s.level = 0; },
    tick: (s, dt) => { if (s.on) s.level = Math.min(1, s.level + dt / 1.5); },
    draw: (k, s) => {
      const { C } = k, y0 = 214, tilt = (1 - s.level) * 5, t = k.rad(tilt), E = (s.W * s.a) / s.b * s.level, on = q => [400 + (q - 50) * 7 * Math.cos(t), y0 - (q - 50) * 7 * Math.sin(t)];
      const side = (q, d) => { const [x, y] = on(q); return [x + d * Math.sin(t), y + d * Math.cos(t)]; };
      k.bench(); k.poly([[400, y0 + 26], [372, 410], [428, 410]], { close: true, fill: C.wood });
      k.poly([side(0, 0), side(100, 0), side(100, 26), side(0, 26)], { close: true, fill: '#f5e7c8' });
      for (let q = 0; q <= 100; q++) k.line(...side(q, 0), ...side(q, q % 10 ? (q % 5 ? 5 : 8) : 11), { w: 1 });
      for (let q = 10; q <= 90; q += 10) k.text(q, ...side(q, 18), { size: 14, align: 'center', angle: -tilt });
      const balance = (q, v) => { const [x, y] = side(q, 26); k.line(x, y, x, y + 14, { w: 1.5 }); k.rect(x - 11, y + 14, 22, 82, { fill: C.white, r: 4 }); for (let i = 0; i <= 15; i++) k.line(x - 8, y + 21 + i * 4.6, x - (i % 5 ? 2 : -3), y + 21 + i * 4.6, { w: 1 }); k.line(x - 9, y + 21 + v * 4.6, x + 9, y + 21 + v * 4.6, { color: C.red, w: 3 }); return [x, y + 96]; };
      const [lx, ly] = balance(50 - s.a, s.W), [ex, ey] = balance(50 + s.b, E);
      k.line(lx, ly, lx, ly + 8, { w: 1.5 }); k.poly([[lx - 7, ly + 8], [lx + 7, ly + 8], [lx + 23, ly + 26], [lx + 18, ly + 46], [lx - 18, ly + 46], [lx - 23, ly + 26]], { close: true, fill: C.brass }); k.text('Load', lx - 30, ly + 34, { align: 'right' });
      if (s.on) k.arrow(ex, ey, ex, 402, { w: 3 }); k.text('Effort', ex + 16, 392);
      k.label('Fulcrum', 470, 340, 414, 330);
      k.eyepiece(160, 98, 70, s.W, { step: 0.1, big: 1, down: true }); k.eyepiece(640, 98, 70, E, { step: 0.1, big: 1, down: true, min: 0 });
      k.text('Load balance, N', 245, 98); k.text('Effort balance, N', 555, 98, { align: 'right' }); k.text(s.level >= 1 ? 'Rule is level' : 'Rule is not level', 400, 140, { align: 'center', color: C.soft });
    },
    columns: [
      { key: 'a', label: 'Load arm', unit: 'cm', from: s => s.a },
      { key: 'b', label: 'Effort arm', unit: 'cm', from: s => s.b },
      { key: 'W', label: 'Load', unit: 'N', read: s => +s.W.toFixed(1), tol: 0.1, when: s => s.level >= 1 || 'Pull until the rule is level, then read both balances.' },
      { key: 'E', label: 'Effort', unit: 'N', read: s => +((s.W * s.a) / s.b).toFixed(1), tol: 0.1 },
      { key: 'x', label: 'Effort arm ÷ load arm', calc: r => r.b / r.a, dp: 2 },
      { key: 'ma', label: 'Load ÷ effort', calc: r => r.W / r.E, dp: 2 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'x', y: 'ma', fit: 'origin' },
    results: [
      { ask: 'Use your graph: what is the mechanical advantage when the effort arm is 3 times the load arm?', from: (rows, line) => 3 * line.m, true: () => 3, tol: 0.03 },
      { ask: 'You want to lift the same load with less effort. What should you do?', pick: ['Move the effort nearer to the fulcrum', 'Move the load further from the fulcrum', 'Move the effort further from the fulcrum'], answer: () => 'Move the effort further from the fulcrum' },
    ],
    why: 'The slope is 1, so load ÷ effort equals effort arm ÷ load arm. A long effort arm lets a small effort lift a large load, but the effort then moves through a longer distance. The work done is the same, so a lever saves force and not energy.',
    trials: [[20, 20], [20, 30], [20, 40], [10, 25], [10, 40], [15, 40]].map(([a, b]) => ({ set: { a, b }, do: ['Pull until the rule is level'], wait: 2 })),
    viva: [
      ['What kind of lever is this?', 'First class, because the fulcrum is between the load and the effort, as in a see-saw or scissors.'],
      ['Has mechanical advantage a unit?', 'No. It is one force divided by another.'],
      ['Can a lever have a mechanical advantage below 1?', 'Yes. In tongs and in the forearm the effort is larger than the load, but the load moves further and faster.'],
    ],
  },
  {
    id: 'p9-4',
    aim: 'Pull a trolley with hanging masses and find how its acceleration depends on the force.',
    needs: ['Trolley on a smooth runway', 'Light pulley and thread', 'Hanger with five 20 g slotted masses', 'Electronic timer with two light gates, 1.00 m apart', 'Balance'],
    idea: 'Newton’s second law says that force = mass × acceleration. The weight of the hanging masses, F = mg, pulls the trolley and the hanging masses together. Starting from rest, they cover s in time t with acceleration a = 2s/t². Masses that are not on the hanger ride on the trolley, so the total moving mass M stays the same.',
    steps: ['Choose how much mass hangs from the thread. The rest rides on the trolley.', 'Release the trolley from the first gate.', 'Read the time it takes to cover 1.00 m.', 'Repeat with at least five hanging masses.', 'The graph of a against F has slope 1/M. Use it to find M in kilograms.'],
    care: ['Move masses between the trolley and the hanger. If you add new ones, the total mass changes too.', 'Keep the thread level and start from rest without a push.', 'Stop the trolley before it hits the pulley, and put a soft pad under the hanger.', 'The pulley is taken as light and free to turn.'],
    setup: r => ({ m: 60, M: r(0.8, 1.2, 0.05), drag: r(0.01, 0.04, 0.005), t: 0, on: false, done: false }),
    controls: [
      { key: 'm', label: 'Hanging mass', min: 20, max: 100, step: 20, unit: 'g' },
      { label: 'Release the trolley', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; s.t = Math.min(runTime(s), s.t + dt); if (s.t >= runTime(s)) { s.on = false; s.done = true; } },
    draw: (k, s) => {
      const { C } = k, px = 240, gone = Math.min(1, 0.5 * pullAcc(s) * s.t ** 2) * px, y = 130, x = 180 + gone, hang = 120 + gone, n = s.m / 20;
      k.rect(-4, 440, 808, 14, { fill: '#e4ddd0', color: null }); k.line(0, 440, 800, 440); k.rect(500, 428, 60, 12, { fill: C.pink });
      k.rect(40, y, 455, 12, { fill: C.wood }); k.rect(70, y + 12, 12, 298, { fill: C.wood }); k.rect(440, y + 12, 12, 298, { fill: C.wood });
      k.line(x, y - 32, 520, y - 32, { w: 1.5 }); k.line(533, y - 19, 533, hang, { w: 1.5 });
      k.poly([[490, y], [520, y - 19]], { w: 4 }); k.circle(520, y - 19, 13, { fill: C.metal }); k.circle(520, y - 19, 3, { fill: C.lead });
      k.rect(x - 105, y - 44, 105, 28, { fill: '#8fb4d6', r: 4 }); for (const d of [-86, -20]) k.circle(x + d, y - 9, 9, { fill: C.lead });
      for (let i = 0; i < 5 - n; i++) k.rect(x - 96 + i * 19, y - 52, 16, 8, { fill: C.brass, w: 1 });
      k.line(533, hang, 533, hang + 66, { w: 2 }); for (let i = 0; i < n; i++) k.rect(515, hang + 56 - i * 10, 36, 9, { fill: C.brass, w: 1 });
      for (const gx of [180, 180 + px]) { k.rect(gx - 4, y - 74, 8, 74, { fill: C.metal, w: 1 }); k.circle(gx, y - 66, 3, { fill: C.red, color: null }); }
      k.line(180, 188, 180 + px, 188, { color: C.soft, w: 1 }); for (const gx of [180, 180 + px]) k.line(gx, 148, gx, 196, { color: C.soft, w: 1, dash: [3, 4] }); k.text('1.00 m', 300, 206, { align: 'center' });
      k.text('Trolley', x - 52, y - 30, { align: 'center', size: 15 }); k.label('Light gates', 300, 34, 186, y - 72); k.label('Pulley', 600, 70, 531, y - 26); k.label('Hanging masses', 600, 300, 553, hang + 50); k.label('Soft pad', 600, 415, 561, 432);
      k.text('Timer', 700, 130, { align: 'center' }); k.digital(700, 165, s.t.toFixed(2), 's'); k.text(s.on ? 'Moving' : s.done ? 'At the second gate' : 'Held at the first gate', 700, 205, { align: 'center' });
    },
    columns: [
      { key: 'm', label: 'Hanging mass m', unit: 'g', from: s => s.m },
      { key: 'F', label: 'Force F = mg', unit: 'N', calc: r => (r.m / 1000) * G, dp: 3 },
      { key: 't', label: 'Time for 1.00 m', unit: 's', read: s => +s.t.toFixed(2), tol: 0.01, when: s => s.done || 'Release the trolley and wait until it reaches the second gate.' },
      { key: 'a', label: 'Acceleration a', unit: 'm/s²', calc: r => 2 / r.t ** 2, dp: 3 },
    ],
    rows: 5,
    graph: { x: 'F', y: 'a', fit: 'line' },
    results: [
      { ask: 'Total moving mass M (trolley and all the slotted masses)', unit: 'kg', from: (rows, line) => 1 / line.m, true: s => s.M, tol: 0.04 },
      { ask: 'The mass stays the same and the force is doubled. What happens to the acceleration?', pick: ['It stays the same', 'It becomes half', 'It doubles'], answer: () => 'It doubles' },
    ],
    why: 'The graph is a straight line, so acceleration grows in step with force when the mass is fixed. It meets the force axis a little to the right of zero, because a small part of the force only balances friction. The slope is 1/M, so a heavier trolley would give a flatter line.',
    trials: [20, 40, 60, 80, 100].map(m => ({ set: { m }, do: ['Release the trolley'], wait: 5 })),
    viva: [
      ['Why do the unused masses ride on the trolley?', 'The pull has to move the trolley and the hanging masses, so their total must stay the same while only the force changes.'],
      ['Is the tension in the thread equal to mg while the trolley moves?', 'No. It is a little less than mg, because the hanging masses are also accelerating.'],
      ['Which line would a heavier trolley give?', 'A line with a smaller slope, because a = F/M.'],
      ['How can you cancel friction?', 'Tilt the runway slightly until the trolley moves at a steady speed after a small push.'],
    ],
  },
  {
    id: 'p9-5',
    aim: 'Follow a ball down a slope, plot its velocity against time and compare the two graphs of its motion.',
    needs: ['Grooved track 2 m long with a scale in centimetres', 'Wooden blocks', 'Steel ball', 'Camera with a flash that fires twice, 0.4 s apart'],
    idea: 'A ball rolling down a slope speeds up evenly. Its average velocity between two flashes is distance moved ÷ 0.4 s. For even speeding up, this is its velocity at the middle of the interval. The slope of a velocity-time graph is the acceleration, and the area under it is the distance moved.',
    steps: ['Choose when the first flash fires.', 'Release the ball from the zero mark.', 'Read both positions of the ball on the scale through the two magnifiers.', 'Repeat for at least five flash times.', 'Find the acceleration from the slope of your velocity-time graph. Compare it with the distance-time curve on the left page.'],
    care: ['Let the ball go without a push, always from the zero mark.', 'Read the scale at the centre of the ball, with your eye straight above it.', 'Keep the same slope for the whole experiment.'],
    setup: r => ({ t1: 0.8, tilt: r(2, 4, 0.25), t: 0, on: false, done: false }),
    controls: [
      { key: 't1', label: 'First flash at', min: 0.2, max: 2.4, step: 0.2, unit: 's' },
      { label: 'Release the ball', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; const end = s.t1 + 0.4; s.t = Math.min(end, s.t + dt); if (s.t >= end) { s.on = false; s.done = true; } },
    draw: (k, s) => {
      const { C } = k, A = rolled(s, s.t1), B = rolled(s, s.t1 + 0.4), now = rolled(s, s.t), slope = Math.tan(k.rad(s.tilt)), X = q => 50 + 3.5 * q, Y = q => 100 - (200 - q) * 3.5 * slope;
      // Side view.
      k.line(20, 118, 780, 118, { color: C.soft }); k.poly([[50, Y(0)], [750, 100], [750, 107], [50, Y(0) + 7]], { close: true, fill: C.wood }); k.rect(62, Y(0) + 8, 36, 110 - Y(0), { fill: '#caa66f' }); k.rect(735, 107, 12, 11, { fill: '#caa66f' });
      k.circle(X(now), Y(now) - 8, 8, { fill: C.metal }); k.label('Track from the side', 400, 28, 330, Y(80) - 1); k.text('Blocks', 106, 100, { color: C.soft });
      // The same track from above, with a scale along it.
      k.rect(50, 150, 700, 36, { fill: '#ead6b4' }); k.line(50, 168, 750, 168, { color: C.soft, w: 1 }); k.scale(50, 186, 700, 0, 200, { step: 2, big: 20 });
      if (!s.done) k.circle(X(now), 168, 9, { fill: C.metal });
      for (const [q, x] of [[A, 130], [B, 330]]) if (s.done || (q === A && s.t >= s.t1)) { k.circle(X(q), 168, 9, { fill: C.metal }); k.line(X(q), 152, X(q), 200, { color: C.red, w: 1.5 }); loupe(k, x, 318, 74, q, 1); } else { k.circle(x, 318, 74, { fill: C.white, w: 4, color: C.soft }); k.text('No flash yet', x, 318, { align: 'center' }); }
      k.text('First flash, cm', 130, 412, { align: 'center' }); k.text('Second flash, cm', 330, 412, { align: 'center' }); k.text('Magnifiers on the scale', 230, 437, { align: 'center', color: C.soft });
      const g = k.graph(480, 262, 170, 130, { xmin: 0, xmax: 2.8, ymin: 0, ymax: 200, numbers: false, xlabel: 'Time', ylabel: 'Distance' }); if (s.t > 0) { g.plot(t => rolled(s, t), { w: 3 }, 0, s.t); g.dot(s.t, now); }
      k.digital(725, 300, s.t.toFixed(1), 's', { width: 90 }); k.text(s.on ? 'Rolling' : s.done ? 'Two flashes' : 'Ready', 725, 345, { align: 'center' });
    },
    columns: [
      { key: 't1', label: 'First flash', unit: 's', from: s => s.t1 },
      { key: 'A', label: 'Position at first flash', unit: 'cm', read: s => +rolled(s, s.t1).toFixed(1), tol: 0.1, when: s => s.done || 'Release the ball and wait for both flashes.' },
      { key: 'B', label: 'Position 0.4 s later', unit: 'cm', read: s => +rolled(s, s.t1 + 0.4).toFixed(1), tol: 0.1 },
      { key: 'tm', label: 'Middle time', unit: 's', calc: r => r.t1 + 0.2, dp: 1 },
      { key: 'v', label: 'Velocity', unit: 'cm/s', calc: r => (r.B - r.A) / 0.4, dp: 1 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'tm', y: 'v', fit: 'origin' },
    results: [
      { ask: 'Acceleration of the ball', unit: 'cm/s²', from: (rows, line) => line.m, true: rollAcc, tol: 0.03 },
      { ask: 'Distance covered in the first 2.0 s, from the area under your velocity-time graph', unit: 'cm', from: (rows, line) => 0.5 * 2 * (line.m * 2), true: s => rolled(s, 2), tol: 0.03 },
      { ask: 'What is the shape of the distance-time graph?', pick: ['A straight line through zero', 'A curve that gets steeper', 'A level line'], answer: () => 'A curve that gets steeper' },
    ],
    why: 'The velocity-time graph is a straight line through zero, so the velocity rises by the same amount every second: the acceleration is uniform. The distance-time graph curves upwards because the ball covers more distance in each new second. The acceleration is less than g sin θ because part of the energy goes into spinning the ball.',
    trials: [0.4, 0.8, 1.2, 1.6, 2, 2.4].map(t1 => ({ set: { t1 }, do: ['Release the ball'], wait: 3 })),
    viva: [
      ['What does the slope of a distance-time graph give?', 'The speed at that moment.'],
      ['What does the slope of a velocity-time graph give?', 'The acceleration.'],
      ['How would the velocity-time graph change on a steeper track?', 'It would still be a straight line through zero, but steeper.'],
      ['What would the velocity-time graph look like at steady speed?', 'A level line, because the velocity does not change.'],
    ],
  },
];
