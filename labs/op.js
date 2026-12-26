import { fit, round } from '../src/engine.js';

const G = 9.8, PI = Math.PI;
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

// Close-up of a level scale. The red line stands at value and the student reads it.
const closeUp = (k, x, y, w, value, name, step = 0.1, gap = 14) => {
  const mid = x + w / 2, at = value / step, n = Math.ceil(w / 2 / gap) + 1;
  k.text(name, mid, y - 13, { size: 15, align: 'center' });
  k.rect(x, y, w, 58, { fill: k.C.white, color: null });
  k.inside(x, y, w, 58, () => {
    for (let i = Math.max(0, Math.floor(at) - n); i <= at + n; i++) {
      const p = mid + (i - at) * gap;
      k.line(p, y, p, y + (i % 10 ? (i % 5 ? 12 : 19) : 27), { w: 1.5 });
      if (i % 10 === 0) k.text(round(i * step, 1), p, y + 42, { bold: true, align: 'center' });
    }
    k.line(mid, y, mid, y + 58, { color: k.C.red, w: 1.5 });
  });
  k.rect(x, y, w, 58, { color: k.C.soft, w: 3 });
};
// A stopwatch run that is faster than real life. end is worked out when the clock starts.
const go = (s, end) => { s.t = 0; s.end = end; s.on = true; s.done = false; };
const clock = speed => (s, dt) => { if (!s.on) return; s.t += dt * speed; if (s.t >= s.end) { s.t = s.end; s.on = false; s.done = true; } };
const idle = { t: 0, end: 0, on: false, done: false };

// op-1. A thin uniform tube (cm and g) with a small heavy slug fixed inside.
const TL = 40, TM = 60;
const tubeCentre = s => (TM * TL / 2 + s.m * s.x) / (TM + s.m);
const tubePeriod = s => {
  const x = s.end1 === 'End A' ? s.x : TL - s.x, c = s.end1 === 'End A' ? tubeCentre(s) : TL - tubeCentre(s);
  return 2 * PI * Math.sqrt((TM * TL * TL / 3 + s.m * x * x) / ((TM + s.m) * G * 100 * c));
};
// k2 is the moment of inertia about the centre of mass divided by the whole mass.
const solveTube = rows => {
  const c = mean(rows.map(r => r.c)), d = c - TL / 2;
  const k2 = mean(rows.map(r => { const h = r.end1 === 'End A' ? c : TL - c; return (G * 100 * r.T ** 2 / (4 * PI ** 2)) * h - h * h; }));
  const b = TM * (k2 - TL * TL / 12 - d * d), m = (-b + Math.sqrt(b * b + 4 * k2 * (TM * d) ** 2)) / (2 * k2);
  return { m, x: c + (TM * d) / m };
};

// op-2. Resistors: [A, B, C arms] for a star, [AB, BC, CA sides] for a delta. Each set has standard values one way only.
const boxes = [['star', 120, 330, 220], ['delta', 150, 470, 330], ['star', 390, 180, 220], ['delta', 220, 120, 390], ['star', 270, 560, 180], ['delta', 470, 180, 270], ['star', 150, 270, 470], ['delta', 180, 560, 220]];
const starOf = ([x, y, z]) => { const t = x + y + z; return [x * z / t, x * y / t, y * z / t]; };
const deltaOf = ([a, b, c]) => { const p = a * b + b * c + c * a; return [p / c, p / a, p / b]; };
const ends = { 'A and B': [0, 1, 2], 'B and C': [1, 2, 0], 'C and A': [2, 0, 1] };
const between = s => { const [p, q, o] = ends[s.pair], a = s.arms; return a[q] + (s.third === 'Left open' ? a[p] : a[p] * a[o] / (a[p] + a[o])); };
const ranges = { '200 Ω': [200, v => v.toFixed(1), 'Ω', 1], '2 kΩ': [2000, v => (v / 1000).toFixed(3), 'kΩ', 1000], '20 kΩ': [20000, v => (v / 1000).toFixed(2), 'kΩ', 1000] };
const shown = s => { const [max, f, unit, times] = ranges[s.range], v = between(s); return v >= max ? null : { text: f(v), unit, ohm: round(+f(v) * times, 1) }; };
const openPair = (rows, pair) => rows.find(r => r.pair === pair && r.third === 'Left open')?.R ?? NaN;
const armsFrom = rows => { const x = openPair(rows, 'A and B'), y = openPair(rows, 'B and C'), z = openPair(rows, 'C and A'); return [(x + z - y) / 2, (x + y - z) / 2, (y + z - x) / 2]; };

// op-3. Bar of 1 m and 1.2 kg with two 0.4 kg collars at equal distances d (cm) from the centre.
const barK2 = d => (1.2 * 100 * 100 / 12 + 0.8 * d * d) / 2;
const barPeriod = s => 2 * PI * Math.sqrt((barK2(s.d) + s.h * s.h) / (G * 100 * s.h));

// op-4. Two rods of 1 m with 0.500 kg bobs, joined by a spring at a cm below the pivots.
const w1 = Math.sqrt(G), w2 = s => Math.sqrt(G + 2 * s.k * (s.a / 100) ** 2 / 0.5);
const clear4 = s => Object.assign(s, idle, { mode: '', m1: null, m2: null, m3: null });

// op-5. First-order angle in a grating of 600 lines per mm, and the voltage at I µA. 0.0518 V is 2kT/e at 300 K.
const ledAngle = s => (Math.asin(s.nm[s.led] * 600 / 1e6) * 180) / PI;
const ledVolt = s => 1239.84 / s.nm[s.led] - s.off + 0.0518 * Math.log(s.I / 10);

// op-6. Pipe with inner radius 0.7 cm and wall w (mm). shell is in cm⁻³. Drag = DRAG × μ² × shell × v in SI units.
const shell = w => 1 / 0.7 ** 3 - 1 / (0.7 + w / 10) ** 3;
const DRAG = (15 / 1024) * (4e-7 * PI) ** 2 * 5.8e7;
const fall = s => (0.006 * G) / (DRAG * s.mu ** 2 * shell(s.w) * 1e6);

// op-7. Distance of the spot from the middle in cm, and the length of the spiral in km for a track distance d in nm.
const nm = s => +s.laser.split(' ')[1];
const spot = s => { const S = (s.m * nm(s)) / s.d; return S < 1 ? (s.D * S) / Math.sqrt(1 - S * S) : Infinity; };
const spiral = d => (PI * (0.058 ** 2 - 0.025 ** 2)) / (d * 1e-9) / 1000;

// op-8. The filament settles where the electrical power equals radiation plus a little conduction. Wires add 0.15 Ω.
const lamp = s => {
  let low = 300, high = 4000;
  for (let i = 0; i < 60; i++) {
    const T = (low + high) / 2, R = s.R0 * (T / 300) ** 1.2, I = s.Vs / (R + 0.15);
    if (I * I * R > 5.67e-8 * 1.25e-4 * s.A * 1e-6 * (T ** 5 - 300 ** 5) + 1e-4 * (T - 300)) low = T; else high = T;
  }
  const R = s.R0 * (low / 300) ** 1.2, I = s.Vs / (R + 0.15);
  return { T: low, I, V: I * R };
};

export default [
  {
    id: 'op-1',
    aim: 'A sealed tube has a small heavy slug fixed somewhere inside. Find the mass of the slug and its distance from end A without opening the tube.',
    needs: ['Sealed tube, 40.0 cm long, with a slug stuck inside', 'Label: the same tube without the slug has a mass of 60.0 g', 'Knife edge and centimetre scale', 'Thin pin through a hole at each end, and a stand', 'Stopwatch reading 0.1 s'],
    idea: 'There are two unknowns, so you need two different facts about the tube. The balance point gives the centre of mass. The period about a pin at distance h from the centre of mass is T = 2π√((k² + h²)/(gh)), where (total mass) × k² is the moment of inertia about the centre of mass. An empty uniform tube has a moment of inertia ML²/12 about its own middle.',
    steps: ['Find the balance point and read the scale at the knife edge.', 'Choose an end for the pin and the number of swings to time. Think about which choice gives the smaller error.', 'Release the tube and read the stopwatch.', 'Repeat for the other end and take at least four rows.', 'Write one equation for balance and one for the period, with the same two unknowns, and solve them.'],
    care: ['Keep the swing under about 10°, since the formula is for small swings.', 'Time many swings. A small error in T makes a much larger error in the mass.', 'Treat the slug as a point. It is about 1 cm long, so this changes the answer by less than 0.1%.'],
    setup: r => ({ m: r(45, 80, 1), x: r([r(28, 35, 0.5), r(5, 12, 0.5)]), end1: 'End A', n: 50, knife: 20, finding: false, ...idle, turns: 0 }),
    controls: [
      { key: 'end1', label: 'Pin through', options: ['End A', 'End B'] },
      { key: 'n', label: 'Swings to time', options: [10, 20, 50] },
      { label: 'Find the balance point', act: s => { s.finding = true; } },
      { label: 'Release the tube', act: s => { s.turns = s.n; go(s, s.n * tubePeriod(s) + s.r(-0.1, 0.1, 0.1)); } },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    // The clock runs 8 times faster than real life.
    tick: (s, dt) => { clock(8)(s, dt); if (s.finding) { const to = tubeCentre(s), d = to - s.knife; s.knife = Math.abs(d) < 6 * dt ? to : s.knife + Math.sign(d) * 6 * dt; } },
    draw: (k, s) => {
      const X = q => 50 + q * 11, kx = X(s.knife), tip = k.rad(Math.max(-4, Math.min(4, (tubeCentre(s) - s.knife) * 3))), level = s.finding && Math.abs(tubeCentre(s) - s.knife) < 1e-9;
      const spin = ([px, py]) => [kx + (px - kx) * Math.cos(tip) - (py - 336) * Math.sin(tip), 336 + (px - kx) * Math.sin(tip) + (py - 336) * Math.cos(tip)];
      k.bench();
      k.poly([[X(0), 318], [X(TL), 318], [X(TL), 336], [X(0), 336]].map(spin), { close: true, fill: k.C.metal });
      k.text('A', ...spin([X(0) - 14, 327]), { align: 'center', bold: true }); k.text('B', ...spin([X(TL) + 14, 327]), { align: 'center', bold: true });
      k.poly([[kx, 337], [kx - 9, 370], [kx + 9, 370]], { close: true, fill: k.C.lead });
      k.scale(50, 370, 440, 0, 40, { step: 1, big: 10 });
      closeUp(k, 60, 222, 340, s.knife, 'Close-up of the scale at the knife edge (cm)');
      k.text(level ? 'Level' : 'Not level yet', 414, 250, { size: 16 });
      k.stand(745, 24, 410, 640, 46);
      const a = k.rad(s.on || s.done ? 8 * Math.cos((2 * PI * s.t) / tubePeriod(s)) : 0), P = (d, w) => [640 + d * Math.sin(a) + w * Math.cos(a), 46 + d * Math.cos(a) - w * Math.sin(a)];
      k.poly([P(-6, -9), P(320, -9), P(320, 9), P(-6, 9)], { close: true, fill: k.C.metal }); k.circle(640, 46, 4, { fill: k.C.lead });
      const [top, low] = s.end1 === 'End A' ? ['A', 'B'] : ['B', 'A'];
      k.text(top, 616, 62, { align: 'center', bold: true }); k.text(low, ...P(338, 0), { align: 'center', bold: true });
      k.label('Pin', 580, 26, 634, 44);
      k.clock(100, 70, s.t); k.text(s.done ? `${s.turns} swings done` : s.on ? `Swing ${Math.min(s.turns, Math.floor(s.t / tubePeriod(s)) + 1)} of ${s.turns}` : 'Ready', 180, 60);
      k.text('Empty tube: 60.0 g, 40.0 cm long', 180, 90);
    },
    columns: [
      { key: 'end1', label: 'Pin at', from: s => s.end1 },
      { key: 'n', label: 'Swings', from: s => s.n },
      { key: 'c', label: 'Balance point from A', unit: 'cm', read: s => round(s.knife, 1), tol: 0.1, when: s => (s.finding && Math.abs(tubeCentre(s) - s.knife) < 1e-9) || 'Find the balance point first.' },
      { key: 't', label: 'Time for all swings', unit: 's', read: s => round(s.t, 1), tol: 0.1, when: s => s.done || 'Release the tube and wait for the swings to finish.' },
      { key: 'T', label: 'Period T', unit: 's', calc: r => r.t / r.n, dp: 4 },
    ],
    rows: 4,
    results: [
      { ask: 'Mass of the slug', unit: 'g', from: rows => solveTube(rows).m, true: s => s.m, tol: 0.07 },
      { ask: 'Distance of the slug from end A', unit: 'cm', from: rows => solveTube(rows).x, true: s => s.x, tol: 0.04 },
    ],
    why: 'Let M = 60 g, L = 40 cm, and let the balance point be c from end A, so its distance from the middle is d = c − L/2. Balance gives m(x − c) = Md. The period gives k² = (gT²/4π²)h − h², and adding up the inertia of tube and slug about the centre of mass gives (M + m)k² = M(L²/12 + d²) + M²d²/m. This is a quadratic for m with only one positive root, and then x = c + Md/m. The end nearer the centre of mass gives the better value, because the same timing error makes a smaller error in k².',
    trials: ['End A', 'End B', 'End A', 'End B', 'End A', 'End B'].map(end1 => ({ set: { end1, n: 50 }, do: ['Find the balance point', 'Release the tube'], wait: 8 })),
    viva: [
      ['Why is the balance point alone not enough?', 'A light slug far from the middle and a heavy slug near the middle can give the same balance point.'],
      ['Why does the total mass not appear in the period formula?', 'Both the turning force and the inertia are proportional to the total mass, so it cancels. Only the way the mass is spread out matters.'],
      ['How else could you find the total mass without a balance?', 'Hang a known mass at one end and find the new balance point. The moments of the known mass and of the tube are then equal.'],
      ['Why is it better to time 50 swings than 10?', 'The error of the stopwatch stays about 0.1 s, so sharing it over more swings makes the error in T smaller.'],
    ],
    problems: [
      r => {
        const S = r(0.05, 0.12, 0.01), D = r(1, 2, 0.1), t = round(Math.sqrt((2 * D * (1 + r(0.4, 0.9, 0.05))) / (G * S)), 2), acc = (2 * D) / t ** 2, a = (G * S) / acc - 1;
        return { q: `A sealed can has something fixed evenly around its axis. It rolls from rest without slipping down a slope with sin θ = ${S}, and covers ${D} m in ${t} s. Find I/(MR²) for the can, where I is its moment of inertia about its axis. Take g = 9.8 m/s².`, a, unit: '', tol: 0.02,
          how: `From D = ½at², a = 2 × ${D}/${t}² = ${acc.toFixed(4)} m/s². For rolling without slipping a = g sin θ/(1 + I/MR²), so I/MR² = g sin θ/a − 1 = ${(G * S).toFixed(3)}/${acc.toFixed(4)} − 1 = ${a.toFixed(3)}. A solid cylinder would give 0.5 and a thin shell 1.` };
      },
      r => {
        const M = r(40, 100, 10), m = r(20, 100, 10), L = r(30, 60, 5), root = Math.sqrt(M * M + (4 * M * m) / 3), a = (L * (root - M)) / (2 * m);
        return { q: `A uniform tube of mass ${M} g and length ${L} cm swings from a pin at its top end. A slug of mass ${m} g can be fixed anywhere inside. How far from the pin should it be so that the period is as short as possible?`, a, unit: 'cm', tol: 0.01,
          how: `The equivalent length is ℓ = (ML²/3 + mx²)/(ML/2 + mx). It is least when dℓ/dx = 0, which gives mx² + MLx − ML²/3 = 0. So x = L(√(M² + 4Mm/3) − M)/(2m) = ${L} × (${root.toFixed(2)} − ${M})/${2 * m} = ${a.toFixed(2)} cm.` };
      },
    ],
  },
  {
    id: 'op-2',
    aim: 'A sealed box has three terminals and three resistors joined as a star or as a delta. Find the values that fit both circuits, and decide which one is really inside.',
    needs: ['Black box with terminals A, B and C', 'Digital multimeter with 200 Ω, 2 kΩ and 20 kΩ ranges', 'Short thick jumper wire', 'Note on the box: the three resistors are standard E12 values, correct to 1%'],
    idea: 'In a star each resistor goes from one terminal to a common hidden point. In a delta each resistor joins two terminals directly. Three open readings fix three unknowns, but every star has a delta that behaves in exactly the same way from outside. The E12 series is 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 and the same digits times 10 or 100.',
    steps: ['Choose two terminals for the meter and leave the third one open.', 'Pick the range that shows the most digits without going over range, and write the reading in ohms.', 'Do this for all three pairs.', 'Repeat with the third terminal joined to the first by the jumper. Use these readings to test your model.', 'Work out the star values and the delta values, and compare both sets with the E12 series.'],
    care: ['OL on the meter means the resistance is over the range. Choose a higher range.', 'Change kΩ to Ω before you write the reading.', 'Do not touch the metal tips while reading. Your body is then in parallel with the box.'],
    setup: r => { const [kind, ...v] = r(boxes), real = v.map(q => q * (1 + r(-0.8, 0.8, 0.1) / 100)); return { kind, arms: kind === 'star' ? real : starOf(real), pair: 'A and B', third: 'Left open', range: '20 kΩ' }; },
    controls: [
      { key: 'pair', label: 'Meter between', options: Object.keys(ends) },
      { key: 'third', label: 'Third terminal', options: ['Left open', 'Joined to the first'] },
      { key: 'range', label: 'Meter range', options: Object.keys(ranges) },
    ],
    draw: (k, s) => {
      const at = [[480, 130], [700, 130], [590, 320]], [p, q, o] = ends[s.pair], v = shown(s);
      k.bench(425); k.rect(430, 80, 320, 290, { fill: '#3a3f47', r: 12 });
      k.text('Sealed box', 590, 100, { align: 'center', color: k.C.white });
      k.text('Three resistors inside', 590, 352, { align: 'center', color: k.C.white, size: 15 });
      if (s.third !== 'Left open') k.line(...at[p], ...at[o], { color: k.C.green, w: 5 });
      k.rect(50, 70, 220, 270, { fill: k.C.yellow, r: 14 }); k.digital(160, 125, v ? v.text : 'OL', v ? v.unit : '', { width: 170 });
      k.circle(160, 225, 44, { fill: k.C.white }); const turn = k.rad(-90 + (Object.keys(ranges).indexOf(s.range) - 1) * 50); k.line(160, 225, 160 + 34 * Math.cos(turn), 225 + 34 * Math.sin(turn), { color: k.C.red, w: 4 });
      Object.keys(ranges).forEach((name, i) => k.text(name, [96, 160, 224][i], [186, 169, 186][i], { size: 14, align: 'center' }));
      k.text('Multimeter', 160, 290, { align: 'center' });
      k.wire([[120, 340], [120, 400], [340, 400], [340, 50], [at[p][0], 50], at[p]].slice(0, p === 2 ? 3 : 6).concat(p === 2 ? [[590, 400], at[2]] : []), { color: k.C.red, w: 3 });
      k.wire(q === 2 ? [[200, 340], [200, 385], [590, 385], at[2]] : [[200, 340], [200, 385], [370, 385], [370, 64], [at[q][0], 64], at[q]], { color: k.C.black, w: 3 });
      at.forEach(([x, y], i) => { k.circle(x, y, 11, { fill: k.C.brass }); k.text('ABC'[i], x + [-24, 24, 26][i], y + 2, { bold: true, align: 'center', color: k.C.white, size: 20 }); });
      if (s.third !== 'Left open') k.text('Green: jumper', 590, 165, { align: 'center', color: k.C.white, size: 15 });
    },
    columns: [
      { key: 'pair', label: 'Meter between', from: s => s.pair },
      { key: 'third', label: 'Third terminal', from: s => s.third },
      { key: 'R', label: 'Resistance', unit: 'Ω', read: s => shown(s)?.ohm ?? NaN, tol: 0.5, when: s => !!shown(s) || 'The meter is over range. Choose a higher range.' },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'If the box is a star, the resistor joined to terminal A', unit: 'Ω', from: rows => armsFrom(rows)[0], true: s => s.arms[0], tol: 0.03 },
      { ask: 'If the box is a delta, the resistor between A and B', unit: 'Ω', from: rows => deltaOf(armsFrom(rows))[0], true: s => deltaOf(s.arms)[0], tol: 0.03 },
      { ask: 'Which circuit has three E12 values, and so is really inside?', pick: ['Star', 'Delta'], answer: s => (s.kind === 'star' ? 'Star' : 'Delta') },
    ],
    why: 'With the third terminal open, a star gives R(AB) = a + b, and so on. So a = (R(AB) + R(CA) − R(BC))/2. The matching delta side is a + b + ab/c. No test with meters at the terminals can tell the two apart, and the jumper readings agree with both. Only the extra fact about standard values settles it. The open pair readings are sums in a star. With the jumper in place, conductances add in a delta.',
    trials: ['Left open', 'Joined to the first'].flatMap(third => Object.keys(ends).map(pair => ({ set: { pair, third, range: '2 kΩ' } }))),
    viva: [
      ['Why can no measurement at the terminals separate a star from its matching delta?', 'For any voltages on the three terminals both circuits draw exactly the same three currents.'],
      ['Why choose the lowest range that is not over range?', 'It shows more digits, so the rounding error is a smaller part of the reading.'],
      ['Three equal resistors r form a delta. What star matches it?', 'Three resistors of r/3.'],
      ['What do the jumper readings add?', 'Nothing new in theory. They check the arithmetic and show whether the box really holds only resistors.'],
    ],
    problems: [
      r => {
        const a = r(20, 120, 10), b = r(20, 120, 10), c = r(20, 120, 10), side = a + b + (a * b) / c;
        return { q: `The resistances of a three-terminal box are ${a + b} Ω between A and B, ${b + c} Ω between B and C, and ${c + a} Ω between C and A, each with the third terminal open. The box holds a delta. Find the resistor joined directly between A and B.`, a: side, unit: 'Ω', tol: 0.01,
          how: `First find the matching star: a = (${a + b} + ${c + a} − ${b + c})/2 = ${a} Ω, b = (${a + b} + ${b + c} − ${c + a})/2 = ${b} Ω, c = ${c} Ω. Then R(AB) = a + b + ab/c = ${a} + ${b} + ${a} × ${b}/${c} = ${side.toFixed(1)} Ω. Check: ${side.toFixed(1)} Ω in parallel with the other two sides in series gives ${a + b} Ω again.` };
      },
      r => {
        const R = r(30, 120, 10), n = r(4, 8, 1), a = (2 * R) / n;
        return { q: `A box has ${n} terminals. Every terminal is joined to every other one by its own ${R} Ω resistor. What does an ohmmeter read between any two terminals?`, a, unit: 'Ω', tol: 0.01,
          how: `By symmetry the other ${n - 2} terminals are all at the same potential, so no current flows between them. The two chosen terminals are joined by ${R} Ω directly and by ${n - 2} paths of 2 × ${R} Ω. So 1/R′ = 1/${R} + ${n - 2}/${2 * R} = ${n}/${2 * R}, and R′ = ${2 * R}/${n} = ${a.toFixed(2)} Ω.` };
      },
    ],
  },
  {
    id: 'op-3',
    aim: 'Hang a loaded bar from different holes, plot period against distance from the centre, and find g and the radius of gyration of the bar.',
    needs: ['Steel bar, 1 m long, with a hole every 5 cm', 'Two equal collars fixed at equal distances from the centre', 'Knife edge on a firm stand', 'Stopwatch reading 0.1 s'],
    idea: 'A bar that swings from a point at distance h from its centre of mass has T = 2π√((k² + h²)/(gh)), where k is its radius of gyration. The period is very long near the centre, falls to a least value, and then rises again. So one value of T is reached at two different distances h₁ and h₂ on the same side.',
    steps: ['Choose a hole and hang the bar on the knife edge.', 'Release it, then read the time for 20 swings.', 'Repeat for holes from near the centre to the end of the bar, and take extra care where the curve bends.', 'Draw a level line across your graph so that it cuts the curve twice.', 'Think about what h₁ + h₂ and h₁h₂ tell you, and use several level lines.'],
    care: ['Keep the swing small and in one plane.', 'The collars are part of the bar. Do not move them between readings.', 'Very close to the centre the period is long and the swing dies quickly, so those readings are less reliable.'],
    setup: r => ({ d: r([7.5, 12.5, 17.5, 22.5, 27.5]), h: 25, ...idle }),
    controls: [
      { key: 'h', label: 'Hole, distance from the centre', min: 5, max: 45, step: 5, unit: 'cm' },
      { label: 'Release the bar', act: s => go(s, 20 * barPeriod(s) + s.r(-0.1, 0.1, 0.1)) },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    // The clock runs 6 times faster than real life.
    tick: clock(6),
    draw: (k, s) => {
      const px = 2.6, x = 270, y = 150, a = k.rad(s.on || s.done ? 7 * Math.cos((2 * PI * s.t) / barPeriod(s)) : 0);
      // q is the distance below the centre of the bar, w is sideways.
      const P = (q, w) => [x + (s.h + q) * px * Math.sin(a) + w * Math.cos(a), y + (s.h + q) * px * Math.cos(a) - w * Math.sin(a)], block = (q, h, w, fill) => k.poly([P(q - h, -w), P(q + h, -w), P(q + h, w), P(q - h, w)], { close: true, fill });
      k.bench(); k.stand(110, 120, 410, 256, 158);
      block(0, 50, 11, k.C.metal); block(-s.d, 2, 19, k.C.brass); block(s.d, 2, 19, k.C.brass);
      for (let q = -45; q <= 45; q += 5) if (q) k.circle(...P(q, 0), 3, { fill: k.C.white, w: 1 });
      k.line(...P(0, -11), ...P(0, 11), { color: k.C.red }); k.poly([[x - 9, y + 8], [x + 9, y + 8], [x, y - 3]], { close: true, fill: k.C.lead });
      const [gx, gy] = P(0, 12), [cx, cy] = P(s.d, 20);
      k.label('Centre of mass (red line)', 360, gy, gx, gy); k.label('Collar', 360, cy + 26, cx, cy); k.label('Knife edge', 215, 96, x - 6, y);
      k.clock(660, 110, s.t); k.text(s.done ? '20 swings done' : s.on ? `Swing ${Math.min(20, Math.floor(s.t / barPeriod(s)) + 1)}` : 'Ready', 660, 215, { align: 'center' });
    },
    columns: [
      { key: 'h', label: 'Distance h from the centre', unit: 'cm', from: s => s.h },
      { key: 't', label: 'Time for 20 swings', unit: 's', read: s => round(s.t, 1), tol: 0.1, when: s => s.done || 'Release the bar and wait for 20 swings.' },
      { key: 'T', label: 'Period T', unit: 's', calc: r => r.t / 20, dp: 3 },
      { key: 'x', label: 'h²', unit: 'cm²', calc: r => r.h ** 2, dp: 0 },
      { key: 'y', label: 'hT²', unit: 'cm s²', calc: r => r.h * r.T ** 2, dp: 1 },
    ],
    rows: 8,
    graph: { x: 'h', y: 'T', fit: 'smooth' },
    results: [
      { ask: 'Acceleration due to gravity', unit: 'm/s²', from: rows => { const l = fit(rows.map(r => [r.x, r.y])); return l ? (4 * PI ** 2) / l.m / 100 : NaN; }, true: () => G, tol: 0.03 },
      { ask: 'Radius of gyration k of the bar with its collars', unit: 'cm', from: rows => { const l = fit(rows.map(r => [r.x, r.y])); return l ? Math.sqrt(l.c / l.m) : NaN; }, true: s => Math.sqrt(barK2(s.d)), tol: 0.03 },
    ],
    why: 'For one level line, h₁ and h₂ are the two roots of h² − (gT²/4π²)h + k² = 0. So h₁ + h₂ = gT²/4π² and h₁h₂ = k². The sum is the length of the simple pendulum with the same period, which gives g = 4π²(h₁ + h₂)/T². The shortest period is at h = k. The last two columns do the same job with a straight line: hT² = (4π²/g)(h² + k²), so the slope gives g and the intercept divided by the slope gives k².',
    trials: [5, 10, 15, 20, 25, 30, 35, 40, 45].map(h => ({ set: { h }, do: ['Release the bar'], wait: 10 })),
    viva: [
      ['What happens if you hang the bar exactly at its centre of mass?', 'Gravity gives no turning force, so it stays at any angle and does not swing.'],
      ['Why is this method better than a simple pendulum for g?', 'You do not have to find the exact centre of a bob or assume a weightless string. You only need a period and distances between holes.'],
      ['Which hole is best for a clock pendulum?', 'The one at h = k. Near the least period a small change in h hardly changes T.'],
      ['The bar is turned upside down and hung at the same distance from the centre. What is its period?', 'The same, because T depends only on k and h.'],
    ],
    problems: [
      r => {
        const L = r(0.6, 1.5, 0.1), k = L / Math.sqrt(12), a = 2 * PI * Math.sqrt((2 * k) / G);
        return { q: `A uniform thin rod of length ${L} m is hung from a hole. What is the shortest period it can have for any position of the hole? Take g = 9.8 m/s².`, a, unit: 's', tol: 0.01,
          how: `T² = (4π²/g)(h + k²/h). By calculus, or because h × k²/h is fixed, h + k²/h is least when h = k, and its value is then 2k. For a thin rod k = L/√12 = ${k.toFixed(4)} m. So T = 2π√(2k/g) = 2π√(${(2 * k).toFixed(4)}/9.8) = ${a.toFixed(3)} s.` };
      },
      r => {
        const g = r(2, 12, 0.1), k2 = r(0.12, 0.16, 0.01), h1 = r(0.5, 0.65, 0.01), h2 = r(0.2, 0.3, 0.01), T = h => round(2 * PI * Math.sqrt((k2 + h * h) / (g * h)), 4), T1 = T(h1), T2 = T(h2), top = 4 * PI ** 2 * (h1 ** 2 - h2 ** 2), low = h1 * T1 ** 2 - h2 * T2 ** 2, a = top / low;
        return { q: `On another planet a bar has a period of ${T1} s when it hangs ${h1} m from its centre of mass and ${T2} s when it hangs ${h2} m from it. The two periods are not equal, and k is not known. Find g there.`, a, unit: 'm/s²', tol: 0.01,
          how: `For each hole ghT² = 4π²(k² + h²). Subtract the two equations and k² goes away: g(h₁T₁² − h₂T₂²) = 4π²(h₁² − h₂²). So g = ${top.toFixed(4)}/${low.toFixed(4)} = ${a.toFixed(2)} m/s².` };
      },
    ],
  },
  {
    id: 'op-4',
    aim: 'Join two equal pendulums with a weak spring, measure the two steady ways of swinging and the beats between them, and find the force constant of the spring.',
    needs: ['Two light stiff rods, 1.00 m long, each with a 0.500 kg bob', 'Weak spring that hooks to both rods at the same height', 'Stopwatch with three memories'],
    idea: 'Two joined pendulums have two normal modes, in which both keep a steady swing with one frequency. When they start in any other way, the motion is a mixture of both modes and the swing passes from one pendulum to the other and back. For small angles the turning effect of a spring fixed a below the pivots is ka²(θ₁ − θ₂).',
    steps: ['Fix the spring at a distance a below the pivots.', 'Start the pendulums in the three ways and let the watch store each time. The third time runs until pendulum 2 is still again.', 'Write the three times in one row, then change a.', 'Compare the three times within a row. Which one never changes, and why?', 'Use the graph to find the force constant k. Work out first what its slope stands for.'],
    care: ['Use small swings, and hold both rods in the same plane.', 'In the third start keep pendulum 2 exactly at rest until you let go.', 'The bobs are treated as points and the rods and spring as having no mass.'],
    setup: r => clear4({ k: r(2, 4, 0.1), a: 40 }),
    controls: [
      { key: 'a', label: 'Spring below the pivots, a', min: 30, max: 70, step: 5, unit: 'cm' },
      { label: 'Start both the same way', act: s => { s.mode = 'm1'; go(s, (20 * 2 * PI) / w1 + s.r(-0.1, 0.1, 0.1)); } },
      { label: 'Start them opposite ways', act: s => { s.mode = 'm2'; go(s, (20 * 2 * PI) / w2(s) + s.r(-0.1, 0.1, 0.1)); } },
      { label: 'Start only pendulum 1', act: s => { s.mode = 'm3'; go(s, (2 * PI) / (w2(s) - w1) + s.r(-0.2, 0.2, 0.1)); } },
    ],
    change: clear4,
    // The clock runs 8 times faster than real life.
    tick: (s, dt) => { clock(8)(s, dt); if (s.done) s[s.mode] = s.t; },
    draw: (k, s) => {
      const c1 = Math.cos(w1 * s.t), c2 = Math.cos(w2(s) * s.t), A = 7, still = !s.on && !s.done;
      const both = still ? [0, 0] : s.mode === 'm1' ? [A * c1, A * c1] : s.mode === 'm2' ? [-A * c2, A * c2] : [(A * (c1 + c2)) / 2, (A * (c1 - c2)) / 2];
      const P = (i, d) => [[190, 420][i] + d * 2.7 * Math.sin(k.rad(both[i])), 64 + d * 2.7 * Math.cos(k.rad(both[i]))];
      k.bench(); k.rect(110, 44, 390, 14, { fill: k.C.wood }); k.line(120, 58, 120, 410, { w: 5, color: k.C.soft }); k.line(490, 58, 490, 410, { w: 5, color: k.C.soft });
      k.spring(...P(0, s.a), ...P(1, s.a), 16, 7, { color: k.C.soft });
      for (const i of [0, 1]) { k.line(...P(i, 0), ...P(i, 100), { w: 4, color: k.C.metal }); k.circle(...P(i, 0), 5, { fill: k.C.lead }); k.circle(...P(i, 100), 18, { fill: k.C.brass }); k.text(i + 1, ...P(i, 100), { align: 'center', bold: true, color: k.C.black }); }
      k.arrow(305, 64, 305, 64 + s.a * 2.7 - 9, { color: k.C.ink, w: 1.5 }); k.text('a', 318, 64 + s.a * 1.35, { color: k.C.ink, bold: true });
      k.text('Weak spring', 305, 64 + s.a * 2.7 + 24, { align: 'center', size: 15 });
      k.clock(660, 66, s.t, { r: 34 });
      [['m1', 'Same way, 20 swings'], ['m2', 'Opposite ways, 20 swings'], ['m3', 'Pendulum 2 still again after']].forEach(([key, name], i) => { k.text(name, 660, 186 + i * 76, { align: 'center', size: 15 }); k.digital(660, 217 + i * 76, s[key] === null ? '--' : s[key].toFixed(1), 's'); });
    },
    columns: [
      { key: 'a', label: 'Spring at a', unit: 'cm', from: s => s.a },
      { key: 't1', label: 'Same way, 20 swings', unit: 's', read: s => round(s.m1 ?? NaN, 1), tol: 0.1, when: s => s.m1 !== null || 'Time both pendulums swinging the same way.' },
      { key: 't2', label: 'Opposite ways, 20 swings', unit: 's', read: s => round(s.m2 ?? NaN, 1), tol: 0.1, when: s => s.m2 !== null || 'Time the pendulums swinging opposite ways.' },
      { key: 'tb', label: 'Beat period', unit: 's', read: s => round(s.m3 ?? NaN, 1), tol: 0.1, when: s => s.m3 !== null || 'Start only pendulum 1 and wait until pendulum 2 is still again.' },
      { key: 'x', label: 'a²', unit: 'm²', calc: r => (r.a / 100) ** 2, dp: 3 },
      { key: 'y', label: 'ω₂² − ω₁²', unit: 's⁻²', calc: r => { const beat = (2 * PI) / r.tb, slow = (40 * PI) / r.t1; return beat * (2 * slow + beat); }, dp: 3 },
    ],
    rows: 4,
    graph: { x: 'x', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Force constant k of the spring', unit: 'N/m', from: (rows, line) => (line ? (line.m * 0.5) / 2 : NaN), true: s => s.k, tol: 0.04 },
      { ask: 'T₁ and T₂ are the periods of the two modes. Which rule gives the beat period?', pick: ['T₁ − T₂', '(T₁ + T₂)/2', 'T₁T₂/(T₁ − T₂)', '√(T₁T₂)'], answer: () => 'T₁T₂/(T₁ − T₂)' },
    ],
    why: 'In the first mode the spring is never stretched, so ω₁² = g/L whatever a is. In the second mode it is stretched from both sides, and ω₂² = g/L + 2ka²/(mL²). So the graph has slope 2k/(mL²). A start with one pendulum is an equal mixture of the modes, and pendulum 2 is still whenever they are back in step, after 2π/(ω₂ − ω₁). The table uses this beat period to get ω₂, because it measures the small difference directly. Taking the difference of two nearly equal periods would give a much larger error.',
    trials: [30, 40, 50, 60, 70].map(a => ({ set: { a }, do: ['Start both the same way', 'Start them opposite ways', 'Start only pendulum 1'], wait: 8 })),
    viva: [
      ['Why does the first mode not depend on the spring?', 'Both rods move together, so the spring keeps its length and gives no force.'],
      ['Where is the energy when pendulum 1 stops for a moment?', 'Almost all of it is in pendulum 2, and it then comes back through the spring.'],
      ['What happens to the beats if the spring is moved down?', 'The coupling is stronger, the two frequencies are further apart, and the beats become faster.'],
      ['How do you get no beats at all?', 'Start the system in one normal mode, with equal swings the same way or opposite ways.'],
    ],
    problems: [
      r => {
        const T1 = r(1.8, 2.2, 0.05), T2 = round(T1 - r(0.05, 0.2, 0.01), 2), a = (T1 * T2) / (2 * (T1 - T2));
        return { q: `The two normal modes of a pair of coupled pendulums have periods ${T1} s and ${T2} s. Pendulum 1 is pulled aside and let go while pendulum 2 is at rest. After how long does pendulum 1 first come to rest?`, a, unit: 's', tol: 0.01,
          how: `The two modes start in step for pendulum 1. It comes to rest when they are half a cycle apart, so t(1/T₂ − 1/T₁) = ½. Then t = T₁T₂/(2(T₁ − T₂)) = ${T1} × ${T2}/(2 × ${round(T1 - T2, 2)}) = ${a.toFixed(2)} s. This is half of the beat period.` };
      },
      r => {
        const k = r(2, 8, 1), m = r(0.2, 0.6, 0.1), L = r(0.5, 1.2, 0.1), w = G / L + (3 * k) / m, a = (2 * PI) / Math.sqrt(w);
        return { q: `Three equal pendulums of length ${L} m and mass ${m} kg hang in a row. Springs of force constant ${k} N/m join each bob to the next one. In the fastest mode the two outer bobs move one way with equal swings x and the middle bob moves the other way with swing 2x. Find the period of this mode. Take g = 9.8 m/s².`, a, unit: 's', tol: 0.01,
          how: `Each spring is changed in length by x + 2x = 3x. For an outer bob the force is −(mg/L)x − 3kx, so ω² = g/L + 3k/m. The middle bob feels both springs, 6kx for a swing of 2x, which gives the same ω². So ω² = 9.8/${L} + 3 × ${k}/${m} = ${w.toFixed(2)} s⁻² and T = 2π/ω = ${a.toFixed(3)} s.` };
      },
    ],
  },
  {
    id: 'op-5',
    aim: 'Measure the wavelength of six LEDs with a grating and the voltage at which each one just conducts, and use a graph to find the Planck constant.',
    needs: ['Violet, blue, green, yellow, orange and red LEDs', 'Supply with a rheostat', 'Digital microammeter and voltmeter', 'Grating with 600 lines per mm, collimator and a telescope on an angle scale'],
    idea: 'An electron that crosses the junction gives its energy to one photon, so eV is close to hc/λ. The voltage at a small fixed current is lower than hc/(eλ) by an offset, which is nearly the same for all the LEDs. The grating gives the wavelength from d sin θ = λ in the first order. Use e = 1.602 × 10⁻¹⁹ C and c = 2.998 × 10⁸ m/s.',
    steps: ['Choose an LED. Decide on one small current and keep it for every LED.', 'Read the telescope angle for the first-order line from the close-up.', 'Read the voltmeter.', 'Repeat for all six colours.', 'Decide how a graph of V against 1/λ can give h even though the offset is not known.'],
    care: ['Keep the current the same for all LEDs, or the offset changes from point to point.', 'Do not look straight into a bright LED. The violet one also gives out a little ultraviolet light.', 'Never join an LED to a cell without a resistor in series.'],
    setup: r => ({ led: 'Red', I: 20, off: r(0.2, 0.4, 0.01), nm: { Red: r(622, 640, 1), Orange: r(602, 612, 1), Yellow: r(586, 594, 1), Green: r(518, 530, 1), Blue: r(462, 474, 1), Violet: r(400, 410, 1) } }),
    controls: [
      { key: 'led', label: 'LED', options: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet'] },
      { key: 'I', label: 'Current', min: 5, max: 50, step: 5, unit: 'µA' },
    ],
    draw: (k, s) => {
      const color = k.C[s.led.toLowerCase()], a = -k.rad(ledAngle(s)), gx = 410, gy = 180, P = (d, w = 0) => [gx + d * Math.cos(a) - w * Math.sin(a), gy + d * Math.sin(a) + w * Math.cos(a)];
      k.wire([[82, 190], [82, 395], [330, 395], [330, 236], [100, 236], [100, 190]]); k.wire([[82, 262], [205, 262], [205, 280]]); k.wire([[265, 280], [265, 236]]);
      k.circle(91, gy, 30, { fill: color, color: null, alpha: 0.15 + s.I / 120 }); k.circle(91, gy, 15, { fill: color });
      k.text(`${s.led} LED`, 40, 130); k.rect(126, gy - 13, 262, 26, { fill: k.C.metal }); k.text('Collimator', 257, gy - 28, { align: 'center' });
      k.digital(92, 300, s.I.toFixed(1), 'µA', { width: 110 }); k.digital(235, 300, ledVolt(s).toFixed(2), 'V', { width: 110 });
      k.cell(150, 395); k.resistor(240, 395); k.text('Rheostat', 240, 420, { align: 'center' });
      k.rect(gx - 5, gy - 40, 10, 80, { fill: k.C.glass }); k.text('Grating', gx, gy + 56, { align: 'center' });
      k.line(gx + 6, gy, 636, gy, { color, w: 1.5, dash: [6, 6] }); k.line(...P(6), ...P(232), { color, w: 3 });
      k.arc(gx, gy, 230, -36, 6, {});
      for (let i = -5; i <= 35; i++) { const t = -k.rad(i), n = i % 10 ? (i % 5 ? 7 : 10) : 15, at = d => [gx + d * Math.cos(t), gy + d * Math.sin(t)]; k.line(...at(230), ...at(230 - n), { w: 1 }); if (i % 10 === 0) k.text(i, ...at(200), { size: 14, align: 'center' }); }
      k.poly([P(238, -11), P(300, -11), P(300, 11), P(238, 11)], { close: true, fill: k.C.metal }); k.label('Telescope', 560, 34, ...P(268, -12));
      k.text('Zero order', 645, gy + 22, { size: 15 });
      closeUp(k, 450, 300, 300, ledAngle(s), 'Close-up of the angle scale (degrees)');
    },
    columns: [
      { key: 'led', label: 'LED', from: s => s.led },
      { key: 'I', label: 'Current', unit: 'µA', from: s => s.I },
      { key: 'a', label: 'First-order angle θ', unit: '°', read: s => round(ledAngle(s), 1), tol: 0.1 },
      { key: 'V', label: 'Voltage V', unit: 'V', read: s => round(ledVolt(s), 2), tol: 0.01 },
      { key: 'nm', label: 'Wavelength λ', unit: 'nm', calc: r => (1e6 / 600) * Math.sin(r.a * PI / 180), dp: 0 },
      { key: 'x', label: '1/λ', unit: '10⁶ m⁻¹', calc: r => 1000 / r.nm, dp: 3 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'x', y: 'V', fit: 'line' },
    results: [
      { ask: 'Planck constant h', unit: '× 10⁻³⁴ J s', from: (rows, line) => (line ? line.m * 1.602 / 2.998 * 10 : NaN), true: () => 6.626, tol: 0.04 },
      { ask: 'Voltage at the same current for an LED of wavelength 500 nm', unit: 'V', from: (rows, line) => (line ? 2 * line.m + line.c : NaN), true: s => ledVolt({ ...s, led: 'x', nm: { x: 500 } }), tol: 0.02 },
      { ask: 'A student uses only the red LED and writes h = eVλ/c. The value of h is', pick: ['Too small', 'Exact', 'Too large'], answer: () => 'Too small' },
    ],
    why: 'The slope of V against 1/λ is hc/e, so h = slope × e/c. The offset only moves the whole line down, and the slope does not change. One LED alone gives a value that is too small, since its voltage is below hc/(eλ). In real LEDs the offset differs a little between materials, which is the main limit of this method. Here it is the same for all six.',
    trials: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet'].map(led => ({ set: { led, I: 20 } })),
    viva: [
      ['Why must the current be the same for every LED?', 'The voltage rises slowly with current. With a fixed current this part is the same for all, so it goes into the intercept and not into the slope.'],
      ['Why is a violet LED run at a higher voltage than a red one?', 'Its photons carry more energy, so its semiconductor has a wider band gap and needs more energy per electron.'],
      ['Why not decide by eye when the LED starts to glow?', 'The eye is much less sensitive to violet and deep red than to green, so the judgement would differ from colour to colour.'],
      ['What does the intercept tell you?', 'It is the offset. Thermal energy helps electrons cross, so a small current flows before eV reaches hc/λ.'],
    ],
    problems: [
      r => {
        const P = r(1, 9, 1), nm = r([405, 470, 525, 590, 630]), D = r(2, 10, 1), all = (P * 1e-3 * nm * 1e-9) / (6.626e-34 * 2.998e8), part = 9e-6 / (4 * D * D), a = (all * part) / 1e9;
        return { q: `An LED gives out ${P} mW of light of wavelength ${nm} nm equally in all directions. How many of its photons enter an eye ${D} m away each second, if the pupil is 6 mm wide? Give the answer in units of 10⁹ per second.`, a, unit: '× 10⁹ per second', tol: 0.02,
          how: `Photons per second = Pλ/(hc) = ${(all / 1e15).toFixed(2)} × 10¹⁵. The pupil takes the part πr²/(4πD²) = (3 × 10⁻³)²/(4 × ${D}²) = ${(part * 1e8).toFixed(3)} × 10⁻⁸. The product is ${a.toPrecision(3)} × 10⁹ per second.` };
      },
      r => {
        const f = r(0.15, 0.4, 0.01), nm = r(410, 650, 10), E = (6.626 * 2.998) / 1.602 * 100 / nm, a = (100 * f) / E;
        return { q: `At the chosen small current every LED needs ${f} V less than hc/(eλ). A student measures V for one LED of wavelength ${nm} nm and uses h = eVλ/c. By what percentage is the result too small?`, a, unit: '%', tol: 0.02,
          how: `hc/(eλ) = 1240/${nm} = ${E.toFixed(3)} V, but the meter shows ${f} V less. The result is in proportion to V, so the error is ${f}/${E.toFixed(3)} = ${a.toFixed(1)}%. The error is larger for longer wavelengths.` };
      },
    ],
  },
  {
    id: 'op-6',
    aim: 'Time a magnet falling at steady speed inside copper pipes with different walls, and use the times to find the magnetic moment of the magnet.',
    needs: ['Copper pipes with inner diameter 14.0 mm and walls from 1 mm to 5 mm', 'Small strong magnet, mass 6.00 g', 'Two thin coils around the pipe that start and stop an electronic timer', 'Metre scale'],
    idea: 'The falling magnet drives eddy currents in the pipe, and these push back with a force in proportion to its speed. For a small magnet of moment μ in a pipe with inner radius b and outer radius c, adding up thin shells gives F = (15/1024) μ₀²μ²σv(1/b³ − 1/c³). Take σ = 5.8 × 10⁷ S/m for copper and μ₀ = 4π × 10⁻⁷ T m/A.',
    steps: ['Choose a pipe and the distance between the coils, then drop the magnet.', 'Read the timer.', 'Use one pipe with two or more distances to test whether the speed is steady.', 'Now change the wall and keep the distance long.', 'Use the graph to find the moment μ. Work out first what its slope stands for.'],
    care: ['Hold the pipe upright, so the magnet does not rub on the wall.', 'Keep strong magnets away from phones, cards and heart pacemakers, and do not let two of them snap together on a finger.', 'The formula treats the magnet as a very small dipole. A real magnet nearly fills the pipe, so its measured moment is only an estimate.'],
    setup: r => ({ mu: r(0.6, 0.9, 0.01), w: 1, D: 60, ...idle }),
    controls: [
      { key: 'w', label: 'Pipe wall', min: 1, max: 5, step: 0.5, unit: 'mm' },
      { key: 'D', label: 'Distance between coils', min: 20, max: 80, step: 10, unit: 'cm' },
      { label: 'Drop the magnet', act: s => go(s, s.D / 100 / fall(s) + s.r(-0.03, 0.03, 0.01)) },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    // The timer runs 4 times faster than real life.
    tick: clock(4),
    draw: (k, s) => {
      const x = 250, y = q => 50 + q * 3.3, t = s.w * 5, gone = s.on || s.done ? s.D * Math.min(1, s.t / (s.end || 1)) : -8;
      k.bench(); k.stand(110, 24, 410, x - 35 - t, 200);
      k.rect(x - 35 - t, y(0), t, 330, { fill: k.C.copper }); k.rect(x + 35, y(0), t, 330, { fill: k.C.copper });
      k.text('Pipe, cut open to show the magnet', 250, 22, { align: 'center' });
      for (const q of [10, 10 + s.D]) { k.rect(x - 41 - t, y(q) - 5, 6, 10, { fill: k.C.green }); k.rect(x + 35 + t, y(q) - 5, 6, 10, { fill: k.C.green }); }
      k.label('Start coil', 390, y(10), x + 43 + t, y(10)); k.label('Stop coil', 390, y(10 + s.D), x + 43 + t, y(10 + s.D));
      const my = y(10 + gone); k.rect(x - 22, my - 14, 44, 14, { fill: k.C.red }); k.rect(x - 22, my, 44, 14, { fill: k.C.blue });
      k.text('N', x, my - 7, { size: 14, bold: true, align: 'center', color: k.C.white }); k.text('S', x, my + 7, { size: 14, bold: true, align: 'center', color: k.C.white });
      k.text('Timer', 640, 50, { align: 'center' }); k.digital(640, 84, s.t.toFixed(2), 's', { width: 140 }); k.text(s.done ? 'Stopped' : s.on ? 'Running' : 'Ready', 640, 122, { align: 'center' });
      k.circle(640, 270, 56 + s.w * 8, { fill: k.C.copper }); k.circle(640, 270, 56, { fill: k.C.paper }); k.circle(640, 270, 38, { fill: k.C.metal });
      k.text('Magnet', 640, 270, { size: 15, align: 'center' }); k.text('Pipe seen from above, enlarged', 640, 388, { align: 'center' });
    },
    columns: [
      { key: 'w', label: 'Wall', unit: 'mm', from: s => s.w },
      { key: 'D', label: 'Distance', unit: 'cm', from: s => s.D },
      { key: 't', label: 'Time', unit: 's', read: s => round(s.t, 2), tol: 0.02, when: s => s.done || 'Drop the magnet and wait for the timer to stop.' },
      { key: 'v', label: 'Speed v', unit: 'cm/s', calc: r => r.D / r.t, dp: 2 },
      { key: 'x', label: '1/b³ − 1/c³', unit: 'cm⁻³', calc: r => shell(r.w), dp: 3 },
      { key: 'y', label: '1/v', unit: 's/m', calc: r => 100 / r.v, dp: 2 },
    ],
    rows: 6,
    graph: { x: 'x', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Magnetic moment μ of the magnet', unit: 'A m²', from: (rows, line) => (line ? Math.sqrt((line.m * 1e-6 * 0.006 * G) / DRAG) : NaN), true: s => s.mu, tol: 0.03 },
      { ask: 'The wall is changed from 2 mm to 4 mm, with the same inner diameter. The steady speed becomes', pick: ['Exactly half', 'More than half of its first value', 'Less than half of its first value', 'The same as before'], answer: () => 'More than half of its first value' },
    ],
    why: 'At the steady speed mg = F, so 1/v = [15μ₀²μ²σ/(1024mg)] × (1/b³ − 1/c³) and the graph is a straight line through zero. For a thin wall this is nearly in step with the thickness, so doubling a thin wall halves the speed. A thick wall helps less than that, because the outer copper is further from the magnet and feels a weaker field. The steady speed is reached within a few millimetres, so the time is in proportion to the distance.',
    trials: [[1, 40], [1, 80], [1.5, 80], [2, 80], [3, 80], [4, 80], [5, 80]].map(([w, D]) => ({ set: { w, D }, do: ['Drop the magnet'], wait: 11 })),
    viva: [
      ['Copper is not magnetic. Why does it slow the magnet?', 'The moving magnet changes the flux through the copper and drives eddy currents. Their field opposes the motion, as Lenz\'s law says.'],
      ['Where does the lost potential energy go?', 'It becomes heat in the pipe through the resistance of the copper.'],
      ['What would happen if the pipe had a slit along its whole length?', 'The currents could not flow right round the pipe, so the drag would be much smaller and the magnet would fall faster.'],
      ['What would happen in a pipe cooled with liquid nitrogen?', 'Cold copper conducts better, the currents are larger, and the magnet falls more slowly.'],
    ],
    problems: [
      r => {
        const t = r(5, 12, 0.5), n = r(2, 4, 1), p = r(0.5, 1, 0.1), q = r(1.2, 2, 0.1), a = (t * n * q) / p;
        return { q: `A small magnet takes ${t} s to fall through a copper pipe with a thin wall of ${p} mm. Now ${n} such magnets are stuck together end to end, and fall through a pipe of the same length and mean radius with a ${q} mm wall. Treat the stack as one small dipole and the walls as thin. How long does the fall take?`, a, unit: 's', tol: 0.01,
          how: `The drag is in proportion to (moment)² × wall × speed, so v is in proportion to mg/(μ²w). The stack has ${n} times the mass and ${n} times the moment, so its speed is ${n}/${n}² = 1/${n} of the first for the same wall. The wall is ${q}/${p} times thicker. The time is ${t} × ${n} × ${q}/${p} = ${a.toFixed(1)} s.` };
      },
      r => {
        const v = r(0.05, 0.3, 0.01), p = r([90, 95, 99]), l = Math.log(100 / (100 - p)), a = ((v * v) / G) * (l - p / 100) * 1000;
        return { q: `A magnet has a terminal speed of ${v} m/s in a copper pipe. It is let go from rest inside the pipe. How far has it fallen when it reaches ${p}% of this speed? Take g = 9.8 m/s² and drag in proportion to speed.`, a, unit: 'mm', tol: 0.02,
          how: `dv/dt = g(1 − v/u) with u = ${v} m/s, so v = u(1 − e^(−gt/u)) and the time is t = (u/g) ln(${round(100 / (100 - p), 1)}) = ${l.toFixed(3)} u/g. The distance is ut − (u²/g)(1 − e^(−gt/u)) = (u²/g)(${l.toFixed(3)} − ${p / 100}) = ${a.toFixed(2)} mm. So the start of the fall hardly matters.` };
      },
    ],
  },
  {
    id: 'op-7',
    aim: 'Use a CD as a reflection grating for lasers of known wavelength, and find the distance between its tracks and the length of its spiral.',
    needs: ['CD fixed upright, facing the screen', 'Red (650 nm), green (532 nm) and violet (405 nm) lasers, under 1 mW', 'Screen with a small hole and a 100 cm scale', 'Metre scale for the distance from disc to screen'],
    idea: 'The tracks of a CD lie side by side at equal distances d, so the disc acts as a reflection grating. When light falls straight on it, bright spots appear at angles given by d sin θ = mλ. The laser beam passes through a hole in the screen, and the spots fall on the same screen on both sides of the hole.',
    steps: ['Choose a laser, an order m and a distance D from disc to screen.', 'Read the positions of the two spots of this order, one on each side.', 'If a spot misses the screen, change D.', 'Use at least two lasers and both orders, and take six rows.', 'Think about why you should use both spots and not the hole. Then find d from the graph.'],
    care: ['Never look into a laser beam or its reflection. Block the reflected beams that leave the bench.', 'Turn the disc until the straight reflection goes back into the hole. Only then does the light fall straight on it.', 'These angles are large, so do not replace sin θ by x/D.'],
    setup: r => ({ d: r(1500, 1700, 10), off: r(-0.8, 0.8, 0.1), laser: 'Red 650 nm', m: 1, D: 30 }),
    controls: [
      { key: 'laser', label: 'Laser', options: ['Red 650 nm', 'Green 532 nm', 'Violet 405 nm'] },
      { key: 'm', label: 'Order m', options: [1, 2] },
      { key: 'D', label: 'Disc to screen, D', min: 10, max: 60, step: 5, unit: 'cm' },
    ],
    draw: (k, s) => {
      const y = q => 410 - q * 3.8, hole = 50 + s.off, hy = y(hole), xs = 150, xd = xs + s.D * 3.8, color = k.C[s.laser.split(' ')[0].toLowerCase()];
      k.scale(xs, 30, 380, 0, 100, { vertical: true, step: 2, big: 20, side: -1 });
      k.rect(16, hy - 11, 76, 22, { fill: k.C.lead, r: 3 }); k.text('Laser', 54, hy - 26, { align: 'center' });
      k.line(92, hy, xd, hy, { color, w: 3 });
      for (let m = 1; m * nm(s) < s.d; m++) { const x = spot({ ...s, m }), far = Math.min(1, 49 / x); for (const up of [1, -1]) { k.line(xd, hy, xd - s.D * 3.8 * far, hy - up * x * 3.8 * far, { color, w: m === s.m ? 2.5 : 1, dash: m === s.m ? [] : [5, 6] }); if (x < 49) k.circle(xs, hy - up * x * 3.8, m === s.m ? 5 : 3, { fill: color, color: null }); } }
      k.rect(xd, hy - 75, 7, 150, { fill: '#cfd6e6' }); k.text('CD, seen from its edge', xd + 16, hy + 88);
      k.text('Screen with scale (cm)', 160, 16);
      const seen = spot(s) < 49;
      [['Upper spot, close-up (cm)', 1, 70], ['Lower spot, close-up (cm)', -1, 330]].forEach(([name, up, at]) => { if (seen) closeUp(k, 480, at, 290, hole + up * spot(s), name); else k.text('This spot misses the screen', 625, at + 28, { align: 'center' }); });
    },
    columns: [
      { key: 'laser', label: 'Laser', from: s => s.laser },
      { key: 'm', label: 'Order m', from: s => s.m },
      { key: 'D', label: 'D', unit: 'cm', from: s => s.D },
      { key: 'up', label: 'Upper spot', unit: 'cm', read: s => round(50 + s.off + spot(s), 1), tol: 0.1, when: s => spot(s) < 49 || 'The spot misses the screen. Move the disc nearer.' },
      { key: 'low', label: 'Lower spot', unit: 'cm', read: s => round(50 + s.off - spot(s), 1), tol: 0.1 },
      { key: 'x', label: 'mλ', unit: 'nm', calc: r => r.m * +r.laser.split(' ')[1], dp: 0 },
      { key: 'y', label: 'sin θ', calc: r => { const x = Math.abs(r.up - r.low) / 2; return x / Math.hypot(x, r.D); }, dp: 4 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'x', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Distance between tracks, d', unit: 'µm', from: (rows, line) => (line ? 0.001 / line.m : NaN), true: s => s.d / 1000, tol: 0.02 },
      { ask: 'Length of the spiral track, if it fills the ring between radii 25 mm and 58 mm', unit: 'km', from: (rows, line) => (line ? spiral(1 / line.m) : NaN), true: s => spiral(s.d), tol: 0.02 },
    ],
    why: 'From d sin θ = mλ, a graph of sin θ against mλ is a straight line through zero with slope 1/d. CDs are made with a track distance of 1.6 µm, within 0.1 µm. A narrow strip of length ℓ and width d covers an area ℓd, so ℓ = π(R₂² − R₁²)/d, which is more than 5 km. Half of the distance between the two spots is used, because the hole is not exactly at the middle of the scale.',
    trials: [['Red 650 nm', 1, 50], ['Red 650 nm', 2, 20], ['Green 532 nm', 1, 60], ['Green 532 nm', 2, 30], ['Violet 405 nm', 1, 60], ['Violet 405 nm', 2, 50]].map(([laser, m, D]) => ({ set: { laser, m, D } })),
    viva: [
      ['Why does a CD show colours in white light?', 'Each wavelength is sent to a different angle, so the disc spreads white light into a spectrum.'],
      ['The tracks of a DVD are 0.74 µm apart. What changes?', 'The angles are larger, and with red light only the first order is left.'],
      ['Why is there no third order with the red laser?', 'It would need sin θ = 3 × 650/1600, which is more than 1.'],
      ['Why use both spots of one order?', 'The difference of the two readings does not depend on the exact position of the hole.'],
    ],
    problems: [
      r => {
        const l = r([405, 532, 650]), d = r(1.5, 1.7, 0.02), m = r([1, 2]), S = (m * l) / (2000 * d), a = (Math.asin(S) * 180) / PI;
        return { q: `A CD with tracks ${d} µm apart is turned slowly in a laser beam of wavelength ${l} nm. At one angle between the beam and the normal, the beam of order ${m} goes straight back along the incoming beam. Find this angle.`, a, unit: '°', tol: 0.01,
          how: `For light coming in at angle i and leaving at the same angle on the same side of the normal, the path difference between neighbouring tracks is 2d sin i. So 2d sin i = mλ and sin i = ${m} × ${l}/(2 × ${round(d * 1000, 0)}) = ${S.toFixed(4)}, which gives i = ${a.toFixed(1)}°.` };
      },
      r => {
        const R1 = r(23, 27, 1), R2 = r(50, 58, 1), v = r(1.2, 1.4, 0.05), len = (PI * (R2 ** 2 - R1 ** 2)) / 1.6 / 1000, a = (len * 1000) / v / 60;
        return { q: `The spiral track of a CD fills the ring between radii ${R1} mm and ${R2} mm, and its turns are 1.6 µm apart. The player reads it at a constant track speed of ${v} m/s. For how many minutes does the disc play?`, a, unit: 'min', tol: 0.01,
          how: `Length = area/spacing = π(${R2}² − ${R1}²) × 10⁻⁶/(1.6 × 10⁻⁶) = ${(len * 1000).toFixed(0)} m. Time = ${(len * 1000).toFixed(0)}/${v} s = ${a.toFixed(1)} min.` };
      },
      r => {
        const l = r([405, 532, 650]), H = r(5, 20, 1), S = l / (1.33 * 1600), a = H * Math.tan(Math.asin(S));
        return { q: `A CD with tracks 1.6 µm apart lies flat under ${H} cm of water of refractive index 1.33. Light of ${l} nm (measured in air) falls on it straight from above. How far from the incoming beam does the first-order beam leave the water?`, a, unit: 'cm', tol: 0.01,
          how: `In water the wavelength is ${l}/1.33 = ${(l / 1.33).toFixed(1)} nm, so sin θ = ${(l / 1.33).toFixed(1)}/1600 = ${S.toFixed(4)} and θ = ${((Math.asin(S) * 180) / PI).toFixed(2)}°. The distance is ${H} tan θ = ${a.toFixed(2)} cm. After refraction at the surface the beam has the same angle in air as it would have without the water.` };
      },
    ],
  },
  {
    id: 'op-8',
    aim: 'Use the resistance of a tungsten filament as its thermometer, find the power law that joins the power it gives out to its temperature, and estimate its surface area.',
    needs: ['Small vacuum lamp, 12 V', 'Supply from 1 V to 12 V', 'Digital ammeter and voltmeter', 'Low-current ohmmeter for the cold filament'],
    idea: 'The resistance of tungsten follows R = R₀(T/300)^1.2, where R₀ is the resistance at 300 K, so V/I tells you T. If the power given out is P = CTⁿ, then log P = n log T + log C. A surface with a fixed emissivity ε gives P = εσAT⁴ with σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴. The emissivity of tungsten is 0.25 at 2000 K, but it need not stay the same.',
    steps: ['Set the supply and let the lamp settle. Read the voltmeter and the ammeter.', 'Repeat for at least six settings. Think about which ones make the filament glow brightly enough for radiation to be the main loss.', 'Find the power n from the graph.', 'Read P at 2000 K from the best line and work out the area of the filament.'],
    care: ['Do not go above 12 V, since the filament would soon break.', 'The bulb gets hot. Do not touch it after a run.', 'Below about 3 V a good part of the heat leaves through the support wires, so those points do not follow the law of radiation.'],
    setup: r => ({ A: r(24, 34, 0.5), R0: r(0.5, 0.65, 0.01), Vs: 6 }),
    controls: [{ key: 'Vs', label: 'Supply', min: 1, max: 12, step: 0.5, unit: 'V' }],
    draw: (k, s) => {
      const q = lamp(s), heat = Math.max(0, Math.min(1, (q.T - 800) / 1700)), glow = heat < 0.35 ? '#c8412b' : heat < 0.7 ? '#f09a3a' : '#ffe08a';
      k.bench(430);
      k.wire([[80, 300], [80, 220], [140, 220]]); k.wire([[260, 220], [350, 220], [350, 160]]); k.wire([[450, 160], [450, 220], [540, 220], [540, 360], [190, 360]]);
      k.wire([[350, 220], [350, 290], [340, 290]]); k.wire([[450, 220], [450, 290], [460, 290]]);
      if (heat > 0) k.circle(400, 105, 60 + 25 * heat, { fill: glow, color: null, alpha: 0.12 + 0.35 * heat });
      k.circle(400, 105, 58, { fill: k.C.white, alpha: 0.5 }); k.rect(345, 156, 110, 16, { fill: k.C.metal });
      k.line(376, 156, 376, 105); k.line(424, 156, 424, 105); k.spring(376, 105, 424, 105, 9, 7, { color: heat > 0 ? glow : k.C.lead, w: 3 });
      k.digital(200, 220, q.I.toFixed(3), 'A', { width: 120 }); k.text('Ammeter', 200, 186, { align: 'center' });
      k.digital(400, 290, q.V.toFixed(2), 'V', { width: 118 }); k.text('Voltmeter', 400, 324, { align: 'center' });
      k.rect(40, 300, 150, 100, { fill: k.C.metal, r: 8 }); k.text('Supply', 115, 350, { align: 'center' }); k.text('+', 80, 314, { align: 'center', bold: true });
      k.rect(585, 60, 190, 130, { fill: k.C.white, r: 8 }); k.text('Cold filament', 680, 84, { align: 'center' }); k.text('at 300 K', 680, 106, { align: 'center' }); k.digital(680, 150, s.R0.toFixed(2), 'Ω');
      k.label('Tungsten filament', 500, 30, 412, 98);
    },
    columns: [
      { key: 'Vs', label: 'Supply', unit: 'V', from: s => s.Vs },
      { key: 'V', label: 'Lamp voltage', unit: 'V', read: s => round(lamp(s).V, 2), tol: 0.01 },
      { key: 'I', label: 'Current', unit: 'A', read: s => round(lamp(s).I, 3), tol: 0.002 },
      { key: 'P', label: 'Power P', unit: 'W', calc: r => r.V * r.I, dp: 2 },
      { key: 'T', label: 'Temperature T', unit: 'K', calc: (r, s) => 300 * (r.V / r.I / s.R0) ** (1 / 1.2), dp: 0 },
      { key: 'x', label: 'log T', calc: r => Math.log10(r.T), dp: 3 },
      { key: 'y', label: 'log P', calc: r => Math.log10(r.P), dp: 3 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'x', y: 'y', fit: 'line' },
    results: [
      { ask: 'The power n in P = CTⁿ', unit: '', from: (rows, line) => (line ? line.m : NaN), true: () => 5, tol: 0.03 },
      { ask: 'Surface area of the filament', unit: 'mm²', from: (rows, line) => (line ? (10 ** (line.m * Math.log10(2000) + line.c) / (5.67e-8 * 0.25 * 2000 ** 4)) * 1e6 : NaN), true: s => s.A, tol: 0.04 },
      { ask: 'The power n is more than 4. What does this say about tungsten?', pick: ['Its emissivity rises with temperature', 'Its emissivity falls with temperature', 'It is a perfect black body', 'Most heat leaves by conduction'], answer: () => 'Its emissivity rises with temperature' },
    ],
    why: 'Stefan\'s law gives T⁴ for a fixed emissivity. The emissivity of hot tungsten grows nearly in step with T, which adds about one more power, so n is close to 5. This page uses ε = 0.25 × (T/2000 K), which agrees with measured values within about 10% from 1000 K to 2500 K. Heat lost through the support wires grows only in step with T, so it matters at low voltage and makes the slope there smaller.',
    trials: [4, 5, 6, 7, 8, 9, 10, 11, 12].map(Vs => ({ set: { Vs } })),
    viva: [
      ['Why does the current not double when the voltage doubles?', 'The filament gets hotter and its resistance rises, so the current grows more slowly.'],
      ['Why must the cold resistance be measured with a very small current?', 'A larger current would warm the filament, and the reading would be too high.'],
      ['Why is the heat taken in from the room left out?', 'It goes as the same law at 300 K, which is far less than one hundredth of the power given out at 2000 K.'],
      ['Why does a lamp often break at the moment it is switched on?', 'The cold filament has a small resistance, so the first current is many times larger than the normal one.'],
    ],
    problems: [
      r => {
        const I = r(1, 2, 0.1), V = r(4, 10, 1), n = r([4, 5]), x = (n - 1.2) / (n + 1.2), a = I * (V / 12) ** x;
        return { q: `A lamp takes ${I} A at 12 V. Its filament has P in proportion to T^${n} and R in proportion to T^1.2. What current does it take at ${V} V?`, a, unit: 'A', tol: 0.01,
          how: `V² = PR goes as T^${round(n + 1.2, 1)}, and I² = P/R goes as T^${round(n - 1.2, 1)}. So I goes as V^(${round(n - 1.2, 1)}/${round(n + 1.2, 1)}) = V^${x.toFixed(3)}. Then I = ${I} × (${V}/12)^${x.toFixed(3)} = ${a.toFixed(3)} A.` };
      },
      r => {
        const m = r(10, 20, 1), A = r(20, 35, 1), T1 = r(2200, 2800, 100), T2 = r(900, 1200, 100), b = 1 / T2 ** 3 - 1 / T1 ** 3, a = ((m * 1e-6 * 140) / (3 * 0.3 * 5.67e-8 * A * 1e-6)) * b;
        return { q: `A filament of mass ${m} mg and surface ${A} mm² is at ${T1} K when the lamp is switched off. How long does it take to cool to ${T2} K by radiation? Take a specific heat of 140 J kg⁻¹ K⁻¹ and a constant emissivity of 0.30, and leave out the heat it takes in from the room.`, a, unit: 's', tol: 0.02,
          how: `mc dT/dt = −εσAT⁴. Integrating, t = (mc/(3εσA)) × (1/T₂³ − 1/T₁³). Here 1/T₂³ − 1/T₁³ = ${(b * 1e10).toFixed(3)} × 10⁻¹⁰ K⁻³ and mc = ${(m * 0.14).toFixed(2)} × 10⁻³ J/K. So t = ${a.toFixed(3)} s.` };
      },
    ],
  },
];
