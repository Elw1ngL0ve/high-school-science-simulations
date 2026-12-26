const near = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const mean = (rows, f) => rows.reduce((t, r) => t + f(r), 0) / rows.length;

// shortcut: check.mjs can't give trials the student's hidden values, so setup leaves the newest state here. Only trials use it.
let now;
const begin = s => (now = s);

// Metre scale seen through a lens, with the pointer standing at q cm. One small division is 1 mm.
const closeUp = (k, x, y, q, r = 76) => k.zoom(x, y, r, 1, 0, 0, () => {
  k.rect(-r, 4, 2 * r, r, { fill: '#f5e7c8', color: null }); k.line(-r, 4, r, 4, { w: 1 });
  for (let i = Math.ceil((q - 2) * 10); i <= (q + 2) * 10; i++) { const p = (i / 10 - q) * 44; k.line(p, 4, p, 4 + (i % 10 ? (i % 5 ? 12 : 18) : 26), { w: 1 }); if (i % 10 === 0) k.text(i / 10, p, 44, { bold: true, align: 'center' }); }
  k.line(0, -r, 0, 26, { color: k.C.red, w: 1.5 });
});
// Coil from x1 to x2 with a slider at fraction p. Returns where the slider stands.
const rheostat = (k, x1, x2, y, p) => {
  const q = x1 + (x2 - x1) * p; k.rect(x1, y - 9, x2 - x1, 18, { fill: k.C.metal });
  for (let x = x1 + 10; x < x2; x += 10) k.line(x, y - 9, x - 5, y + 9, { w: 1 });
  k.arrow(q, y - 32, q, y - 10, { color: k.C.lead }); return q;
};
const box = (k, x, y, w, label) => { k.rect(x - w / 2, y - 16, w, 32, { fill: k.C.wood, r: 4 }); k.text(label, x, y, { align: 'center', size: 16 }); };
const dot = (k, x, y) => k.circle(x, y, 4, { fill: k.C.lead });
const galvo = (k, x, y, r, value) => k.meter(x, y, value, 30, 'G', { min: -30, div: 6, sub: 10, r });

// --- Wires: V against I ---
const rho = { Copper: 0.17, Manganin: 4.4, Constantan: 4.9, Nichrome: 10 }; // in 10⁻⁷ Ω m
const wireNow = s => { const w = s.wire === 'Wire A' ? s.A : s.B, R = (rho[w.of] * s.L) / (1000 * Math.PI * w.d ** 2 / 4), I = 3 / (R + 4 + 0.21 * (100 - s.pos)); return { d: w.d, I: I * 1000, V: I * R }; };
const only = (rows, wire) => rows.filter(r => r.wire === wire);

// --- Metre bridge ---
const along = J => 8 + J * 0.084; // the slider number is not in cm, so the student has to read the scale
const inGap = s => ({ 'R₁ alone': s.R1, 'R₂ alone': s.R2, 'Both in series': s.R1 + s.R2, 'Both in parallel': (s.R1 * s.R2) / (s.R1 + s.R2) })[s.part] ?? s.S;
const zero = (R, S) => (100 * R) / (R + S);
const needle = s => 8 * (along(s.J) - zero(s.R, inGap(s)));
const slideTo = (R, S) => Math.round((zero(R, S) - 8) / 0.084);
const R = { key: 'R', label: 'Resistance box R', min: 1, max: 10, step: 1, unit: 'Ω' }, jockey = { key: 'J', label: 'Slide the jockey', min: 0, max: 1000, step: 1 };
const bridgeColumns = [
  { key: 'R', label: 'Known R (left gap)', unit: 'Ω', from: s => s.R },
  { key: 'l', label: 'Balance length l', unit: 'cm', read: s => near(along(s.J), 0.1), tol: 0.1, when: s => Math.abs(needle(s)) <= 0.6 || 'Slide the jockey until the needle stands at zero.' },
  { key: 'S', label: 'S = R(100 − l)/l', unit: 'Ω', calc: r => (r.R * (100 - r.l)) / r.l, dp: 2 },
];
const bridge = (k, s) => {
  const l = along(s.J), x = 60 + 6.8 * l, strip = { fill: k.C.brass, w: 1 }, name = (t, a, b) => { k.resistor(a, b, '', { width: 46 }); k.text(t, a, b, { size: 15, align: 'center' }); };
  k.wire([[306, 90], [290, 90], [290, 178], [400, 178], [400, 214]]); k.wire([[494, 90], [506, 90], [506, 262], [x, 262]], { color: k.C.green });
  k.wire([[60, 300], [30, 300], [30, 400], [318, 400]]); k.wire([[342, 400], [438, 400]]); k.wire([[470, 400], [770, 400], [770, 300], [740, 300]]);
  k.rect(52, 213, 88, 14, strip); k.rect(280, 213, 240, 14, strip); k.rect(660, 213, 88, 14, strip); k.rect(52, 213, 14, 92, strip); k.rect(734, 213, 14, 92, strip);
  k.wire([[140, 220], [280, 220]]); box(k, 210, 220, 96, `R = ${s.R} Ω`); k.text('Resistance box', 210, 190, { align: 'center' });
  if (s.part === 'Both in parallel') { k.wire([[520, 220], [540, 220], [540, 205], [640, 205], [640, 220], [660, 220]]); k.wire([[540, 220], [540, 238], [640, 238], [640, 220]]); name('R₁', 590, 205); name('R₂', 590, 238); }
  else { k.wire([[520, 220], [660, 220]]); if (s.part === 'Both in series') { name('R₁', 560, 220); name('R₂', 620, 220); } else name(s.part ? s.part.slice(0, 2) : 'S', 590, 220); }
  k.line(60, 300, 740, 300, { w: 2.5, color: k.C.lead }); k.scale(60, 306, 680, 0, 100, { step: 1, big: 10 }); k.text('Uniform wire, 100 cm', 400, 358, { align: 'center' });
  k.poly([[x, 299], [x - 7, 280], [x - 7, 256], [x + 7, 256], [x + 7, 280]], { close: true, fill: k.C.red });
  k.cell(330, 400); k.text('Battery', 330, 432, { align: 'center' }); k.key(454, 400, true); galvo(k, 400, 90, 80, needle(s));
  k.label('Galvanometer', 200, 50, 306, 60); closeUp(k, 690, 100, l, 74); k.text('Scale at the jockey', 690, 190, { align: 'center' });
};
const bridgeCare = ['Tap the jockey on the wire. Dragging it scrapes the wire and makes it uneven.', 'Choose R so that the balance point falls between about 30 cm and 70 cm.', 'Close the key only while you take a reading, so the wire stays cool.'];
const bridgeNeeds = ['Metre bridge', 'Galvanometer with its zero in the middle', 'Resistance box', 'Jockey', 'Cell and key'];
const part = (rows, name) => mean(rows.filter(r => r.part === name), r => r.S);
const law = (both, range1, range2) => ({
  setup: r => begin({ R1: r(...range1, 0.1), R2: r(...range2, 0.1), part: 'R₁ alone', R: 4, J: 300 }),
  controls: [{ key: 'part', label: 'In the right gap', options: ['R₁ alone', 'R₂ alone', both] }, R, jockey],
  draw: bridge, rows: 6, unique: true,
  columns: [{ key: 'part', label: 'Right gap', from: s => s.part }, ...bridgeColumns],
  trials: ['R₁ alone', 'R₂ alone', both].flatMap(p => [3, 5].map(q => ({ get set() { return { part: p, R: q, J: slideTo(q, inGap({ ...now, part: p })) }; } }))),
});

// --- Galvanometer: half deflection. E = 2 V, k in µA per division ---
const full = s => 2e6 / ((s.R + s.G) * s.k);
const shown = s => { if (s.K1 === 'Open') return 0; if (s.K2 === 'Open') return full(s); const p = (s.G * s.S) / (s.G + s.S); return ((2e6 / (s.R + p)) * s.S) / (s.G + s.S) / s.k; };

// --- Galvanometer turned into a voltmeter or an ammeter ---
const OHM = 0.8; // shunt wire, ohm per metre
const supply = s => (s.range * 1.2 * s.pos) / 100;
const turnV = s => (supply(s) * 1e6) / (s.R + s.G) / s.k;
const turnA = s => { const S = s.shunt === 'Connected' ? (s.L / 100) * OHM : Infinity; return (supply(s) * 1e6 * (S === Infinity ? 1 : S / (S + s.G))) / s.k; };
const needR = s => (s.range * 1e6) / (30 * s.k) - s.G, needS = s => { const Ig = 30e-6 * s.k; return (Ig * s.G) / (s.range - Ig); };
const guard = turn => ({
  change: s => { if (turn(s) > 300) s.burnt = true; }, // ten times full scale burns the coil
  button: { label: 'Fit a new galvanometer', act: s => { s.burnt = false; s.pos = 0; }, when: s => s.burnt },
  read: { key: 'n', label: 'Galvanometer deflection θ', unit: 'div', read: s => near(turn(s), 0.5), tol: 0.5, when: s => (s.burnt ? 'The coil has burnt out. Fit a new galvanometer and check your resistance.' : s.pos === 0 ? 'Move the rheostat slider so that both meters show something.' : turn(s) <= 30.5 || 'The needle is off the scale. Lower the supply or check your resistance.') },
});
const volt = guard(turnV), amp = guard(turnA);
const rheo = { key: 'pos', label: 'Rheostat slider', min: 0, max: 100, step: 1 };

// --- Sonometer: an electromagnet pulls a steel wire twice in every cycle ---
const MAINS = 50, LEFT = 10;
const edge = s => 28 + s.J * 0.05; // right bridge, cm. The slider number is not in cm
const best = (M, mu) => (100 * Math.sqrt((M * 9.8) / (mu / 1000))) / (2 * 2 * MAINS);
const swing = s => 1 / Math.sqrt(1 + ((edge(s) - LEFT - best(s.M, s.mu)) / 0.6) ** 2);

export default [
  {
    id: 'p12a-1',
    aim: 'Measure V and I for two unknown wires and find the resistivity of the metal in each.',
    needs: ['Two unknown wires on a metre scale', 'Ammeter 0 to 500 mA', 'Voltmeter 0 to 3 V', 'Rheostat, battery and key', 'Screw gauge, least count 0.01 mm'],
    idea: 'At a steady temperature V = IR, so V against I is a straight line through zero and its slope is R. A wire of length L and area A = πd²/4 has R = ρL/A, so ρ = RA/L. Accepted values in 10⁻⁷ Ω m: copper 0.17, manganin 4.4, constantan 4.9, nichrome 10.',
    steps: ['Choose a wire and set the length between the clips.', 'Read its diameter on the screw gauge.', 'Move the rheostat slider and read the ammeter and the voltmeter.', 'Take four readings for wire A and four for wire B.', 'Look at the graph: each wire gives its own straight line. The steeper one has more resistance.', 'Average the resistivity for each wire and name the metals.'],
    care: ['Use a small current, because a hot wire has a different resistance.', 'In a real lab measure the diameter at several places. Here the wire is even and the screw gauge has no zero error.', 'Connect the ammeter in series and the voltmeter across the wire.'],
    setup: r => { const [a, b] = r([['Manganin', 'Nichrome'], ['Nichrome', 'Constantan'], ['Constantan', 'Nichrome'], ['Nichrome', 'Manganin']]); return { A: { of: a, d: r(0.3, 0.38, 0.01) }, B: { of: b, d: r(0.3, 0.38, 0.01) }, wire: 'Wire A', L: 100, pos: 0 }; },
    controls: [{ key: 'wire', label: 'Wire', options: ['Wire A', 'Wire B'] }, { key: 'L', label: 'Length between clips', min: 50, max: 100, step: 5, unit: 'cm' }, rheo],
    draw: (k, s) => {
      const { d, I, V } = wireNow(s), q = 60 + 5 * s.L;
      k.wire([[116, 170], [60, 170], [60, 282]]); k.wire([[284, 170], [q, 170], [q, 282]]);
      k.wire([[584, 100], [574, 100], [574, 268], [q, 268]]); k.wire([[780, 100], [790, 100], [790, 400], [540, 400]]);
      k.wire([[60, 282], [30, 282], [30, 400], [118, 400]]); k.wire([[142, 400], [234, 400]]);
      const p = rheostat(k, 340, 540, 400, s.pos / 100); k.wire([[266, 400], [310, 400], [310, 368], [p, 368]]);
      k.line(60, 282, 560, 282, { w: 3, color: s.wire === 'Wire A' ? k.C.copper : k.C.soft }); k.scale(60, 288, 500, 0, 100, { step: 1, big: 10 });
      for (const x of [60, q]) k.rect(x - 5, 272, 10, 18, { fill: k.C.brass });
      k.meter(200, 170, V, 3, 'V', { div: 6, sub: 5, r: 70 }); k.meter(682, 100, I, 500, 'mA', { div: 5, sub: 10, r: 84 });
      k.cell(130, 400); k.text('3 V battery', 130, 432, { align: 'center' }); k.key(250, 400, true); k.text('Rheostat', 440, 425, { align: 'center' });
      k.text(s.wire, 200, 342, { align: 'center', bold: true }); k.screw(612, 290, d); k.text('Diameter of the wire', 690, 208, { align: 'center' });
    },
    columns: [
      { key: 'wire', label: 'Wire', from: s => s.wire }, { key: 'L', label: 'Length L', unit: 'cm', from: s => s.L },
      { key: 'd', label: 'Diameter d', unit: 'mm', read: s => near(wireNow(s).d, 0.01), tol: 0.01 },
      { key: 'I', label: 'Current I', unit: 'mA', read: s => near(wireNow(s).I, 5), tol: 5 },
      { key: 'V', label: 'Voltage V', unit: 'V', read: s => near(wireNow(s).V, 0.05), tol: 0.05 },
      { key: 'ohm', label: 'R = V/I', unit: 'Ω', calc: r => (1000 * r.V) / r.I, dp: 2 },
      { key: 'rho', label: 'ρ = RA/L', unit: '10⁻⁷ Ω m', calc: r => (((1000 * r.V) / r.I) * Math.PI * r.d ** 2 * 250) / r.L, dp: 2 },
    ],
    rows: 8,
    graph: { x: 'I', y: 'V', fit: 'none' },
    results: [
      { ask: 'Resistivity of wire A', unit: '10⁻⁷ Ω m', from: rows => mean(only(rows, 'Wire A'), r => r.rho), true: s => rho[s.A.of], tol: 0.05 },
      { ask: 'Resistivity of wire B', unit: '10⁻⁷ Ω m', from: rows => mean(only(rows, 'Wire B'), r => r.rho), true: s => rho[s.B.of], tol: 0.05 },
      { ask: 'Wire A is most likely made of', pick: Object.keys(rho), answer: s => s.A.of },
      { ask: 'Wire B is most likely made of', pick: Object.keys(rho), answer: s => s.B.of },
    ],
    why: 'Resistance changes with length and thickness, but resistivity belongs to the metal. That is why it can name an unknown wire. The diameter is squared, so a small error in d matters most.',
    trials: ['Wire A', 'Wire B'].flatMap(wire => [20, 50, 80, 100].map(pos => ({ set: { wire, L: 100, pos } }))),
    viva: [
      ['Does resistivity change if the wire is cut in half?', 'No. The resistance halves, but resistivity depends only on the metal and its temperature.'],
      ['Why is the diameter measured so carefully?', 'The area depends on d², so a 2% error in d gives a 4% error in the resistivity.'],
      ['Why are heaters made of nichrome?', 'It has a high resistivity, a high melting point and does not burn easily in air.'],
      ['What would a curved V against I graph tell you?', 'The resistance is changing, usually because the wire is getting hot.'],
    ],
  },
  {
    id: 'p12a-2',
    aim: 'Find the resistance of an unknown wire S by balancing it against a known resistance on a metre bridge.',
    needs: [...bridgeNeeds, 'Unknown wire S'],
    idea: 'The metre bridge is a Wheatstone bridge. When the galvanometer shows zero, the two lengths of wire are in the same ratio as the two resistances: R/S = l/(100 − l). So S = R(100 − l)/l, where l is measured from the end next to R.',
    steps: ['Choose R on the resistance box.', 'Slide the jockey. The needle swings to one side, then to the other. The balance point is in between.', 'Move the jockey in small steps until the needle stands at zero.', 'Read the balance length l on the scale, to 0.1 cm.', 'Repeat with five values of R and find the average S.'],
    care: bridgeCare,
    setup: r => begin({ S: r(2.5, 7.5, 0.1), R: 4, J: 200 }),
    controls: [R, jockey], draw: bridge, columns: bridgeColumns, rows: 5, unique: true,
    results: [
      { ask: 'Resistance of S', unit: 'Ω', from: rows => mean(rows, r => r.S), true: s => s.S, tol: 0.02 },
      { ask: 'Where does a 1 mm mistake in l matter least?', pick: ['Near the 0 cm end', 'Near the middle', 'Near the 100 cm end'], answer: () => 'Near the middle' },
    ],
    why: 'At balance no current flows through the galvanometer, so its own resistance does not matter and the battery voltage does not matter either. This page leaves out the small resistance of the copper strips and joints. In a real lab you swap R and S and take the average to cancel it.',
    trials: [3, 4, 5, 6, 7].map(q => ({ get set() { return { R: q, J: slideTo(q, now.S) }; } })),
    viva: [
      ['What is a null method?', 'A method where you adjust until a meter reads zero. The meter does not need to be accurate, only sensitive.'],
      ['Why are the end strips made of thick copper?', 'Their resistance is then very small and hardly changes the balance point.'],
      ['Does the balance point move if you use a stronger battery?', 'No, but the needle becomes more sensitive to a small shift of the jockey.'],
      ['Why is this bridge not used for very small resistances?', 'The resistance of the joints is then as large as the resistance you want to measure.'],
    ],
  },
  {
    id: 'p12a-3', ...law('Both in series', [2, 4], [3, 6]),
    aim: 'Check the law for resistances in series with a metre bridge.',
    needs: [...bridgeNeeds, 'Two unknown resistances R₁ and R₂'],
    idea: 'The same current passes through resistances in series and their voltages add, so Rₛ = R₁ + R₂. The bridge measures R₁, R₂ and the pair one after the other with S = R(100 − l)/l.',
    steps: ['Put R₁ alone in the right gap and choose R.', 'Slide the jockey until the needle stands at zero and read l.', 'Repeat with another R.', 'Do the same for R₂ alone, then for both in series.', 'Add your values of R₁ and R₂ and compare the sum with the measured pair.'],
    care: [...bridgeCare, 'Make every joint tight. A loose joint adds its own resistance in series.'],
    results: [
      { ask: 'Resistance R₁', unit: 'Ω', from: rows => part(rows, 'R₁ alone'), true: s => s.R1, tol: 0.03 },
      { ask: 'Resistance R₂', unit: 'Ω', from: rows => part(rows, 'R₂ alone'), true: s => s.R2, tol: 0.03 },
      { ask: 'Measured resistance of both in series', unit: 'Ω', from: rows => part(rows, 'Both in series'), true: s => s.R1 + s.R2, tol: 0.03 },
      { ask: 'The pair in series has a resistance that is', pick: ['Smaller than each one', 'Between the two', 'Equal to their sum', 'Equal to their product'], answer: () => 'Equal to their sum' },
    ],
    why: 'The measured pair agrees with R₁ + R₂ within the error of reading l. A series pair always has more resistance than either part. The small resistance of the strips and joints is left out here.',
    viva: [
      ['Why does resistance grow in series?', 'The current has to pass through one resistance after the other, like through a longer wire.'],
      ['Which quantity is the same for both resistances in series?', 'The current. The voltage is shared in the ratio of the resistances.'],
      ['Why do you measure with two values of R?', 'If both give the same answer, a mistake in reading or connecting is unlikely.'],
    ],
  },
  {
    id: 'p12a-4', ...law('Both in parallel', [3, 6], [5, 9]),
    aim: 'Check the law for resistances in parallel with a metre bridge.',
    needs: [...bridgeNeeds, 'Two unknown resistances R₁ and R₂'],
    idea: 'Resistances in parallel have the same voltage and their currents add, so 1/Rₚ = 1/R₁ + 1/R₂, or Rₚ = R₁R₂/(R₁ + R₂). The bridge measures R₁, R₂ and the pair with S = R(100 − l)/l.',
    steps: ['Put R₁ alone in the right gap and choose R.', 'Slide the jockey until the needle stands at zero and read l.', 'Repeat with another R.', 'Do the same for R₂ alone, then for both in parallel.', 'Work out R₁R₂/(R₁ + R₂) and compare it with the measured pair.'],
    care: [...bridgeCare, 'The pair in parallel is small, so choose a small R for it to keep the balance point near the middle.'],
    results: [
      { ask: 'Resistance R₁', unit: 'Ω', from: rows => part(rows, 'R₁ alone'), true: s => s.R1, tol: 0.03 },
      { ask: 'Resistance R₂', unit: 'Ω', from: rows => part(rows, 'R₂ alone'), true: s => s.R2, tol: 0.03 },
      { ask: 'Measured resistance of both in parallel', unit: 'Ω', from: rows => part(rows, 'Both in parallel'), true: s => (s.R1 * s.R2) / (s.R1 + s.R2), tol: 0.03 },
      { ask: 'The pair in parallel has a resistance that is', pick: ['Smaller than each one', 'Between the two', 'Equal to their average', 'Equal to their sum'], answer: () => 'Smaller than each one' },
    ],
    why: 'The measured pair agrees with R₁R₂/(R₁ + R₂). Adding a second path makes it easier for charge to flow, so the total is less than the smaller resistance. The small resistance of the strips and joints is left out here.',
    viva: [
      ['Why are lamps at home connected in parallel?', 'Each gets the full mains voltage and can be switched on its own.'],
      ['What is the total of two equal resistances R in parallel?', 'R/2.'],
      ['Which of two parallel resistances carries more current?', 'The smaller one, because both have the same voltage and I = V/R.'],
    ],
  },
  {
    id: 'p12a-5',
    aim: 'Find the resistance of a galvanometer by half deflection, and its figure of merit.',
    needs: ['Galvanometer, 30 divisions on each side of zero', '2 V battery', 'High resistance box R', 'Low resistance box S', 'Two keys'],
    idea: 'With only R in the circuit the needle shows θ. A shunt S beside the galvanometer takes part of the current. When the deflection falls to θ/2, G = RS/(R − S). The figure of merit k is the current for one division: k = E/((R + G)θ).',
    steps: ['Close K₁ with K₂ open. Choose R so that the needle stays on the scale, and read θ.', 'Write θ in your table now, because the needle moves in the next step.', 'Close K₂ and change S until the needle shows exactly half of θ. Use the lens.', 'Read the halved deflection.', 'Open K₂, change R and repeat five times.', 'Average G and k.'],
    care: ['Start with a high R. A small one sends too much current through the coil.', 'Do not change R between θ and θ/2.', 'Take E as the voltage of a fresh 2 V accumulator with almost no internal resistance.'],
    setup: r => begin({ G: r(60, 140, 1), k: r(22, 30, 0.5), R: 8000, S: 10, K1: 'Open', K2: 'Open' }),
    controls: [
      { key: 'K1', label: 'Battery key K₁', options: ['Open', 'Closed'] }, { key: 'R', label: 'High resistance R', min: 2000, max: 9000, step: 50, unit: 'Ω' },
      { key: 'K2', label: 'Shunt key K₂', options: ['Open', 'Closed'] }, { key: 'S', label: 'Shunt S', min: 10, max: 200, step: 1, unit: 'Ω' },
    ],
    draw: (k, s) => {
      const v = Math.min(30.8, shown(s)), a = k.rad(210 + 2 * (v + 30)), tip = 95;
      k.wire([[131, 130], [50, 130], [50, 390], [148, 390]]); k.wire([[172, 390], [274, 390]]); k.wire([[306, 390], [590, 390], [590, 130], [369, 130]]);
      k.wire([[90, 130], [90, 290], [314, 290]]); k.wire([[346, 290], [420, 290], [420, 130]]); dot(k, 90, 130); dot(k, 420, 130);
      k.cell(160, 390); k.text('E = 2 V', 160, 424, { align: 'center' }); k.key(290, 390, s.K1 === 'Closed', 'K₁'); box(k, 450, 390, 116, `R = ${s.R} Ω`);
      box(k, 200, 290, 100, `S = ${s.S} Ω`); k.key(330, 290, s.K2 === 'Closed', 'K₂'); galvo(k, 250, 130, 105, v);
      k.zoom(696, 130, 84, 4, 250 + tip * Math.cos(a), 182.5 + tip * Math.sin(a), () => galvo(k, 250, 130, 105, v));
      k.text('Needle through a lens', 696, 236, { align: 'center' }); k.text('Galvanometer', 250, 24, { align: 'center' });
    },
    columns: [
      { key: 'R', label: 'R', unit: 'Ω', from: s => s.R },
      { key: 'n', label: 'θ with K₂ open', unit: 'div', read: s => near(full(s), 0.5), tol: 0.5, when: s => (s.K1 === 'Open' ? 'Close the battery key K₁.' : full(s) <= 30 || 'The needle is off the scale. Use a larger R.') },
      { key: 'S', label: 'Shunt S', unit: 'Ω', from: s => s.S },
      { key: 'h', label: 'Deflection with K₂ closed', unit: 'div', read: s => near(shown(s), 0.5), tol: 0.5, when: s => (s.K2 === 'Open' ? 'Note θ, then close the shunt key K₂.' : Math.abs(shown(s) - full(s) / 2) <= 0.2 || 'Change S until the needle shows exactly half of θ.') },
      { key: 'G', label: 'G = RS/(R − S)', unit: 'Ω', calc: r => (r.R * r.S) / (r.R - r.S), dp: 1 },
      { key: 'k', label: 'k = E/((R + G)θ)', unit: 'µA/div', calc: r => 2e6 / ((r.R + (r.R * r.S) / (r.R - r.S)) * r.n), dp: 1 },
    ],
    rows: 5,
    results: [
      { ask: 'Resistance G of the galvanometer', unit: 'Ω', from: rows => mean(rows, r => r.G), true: s => s.G, tol: 0.05 },
      { ask: 'Figure of merit k', unit: 'µA/div', from: rows => mean(rows, r => r.k), true: s => s.k, tol: 0.04 },
    ],
    why: 'R is much larger than G, so the total current hardly changes when the shunt is added. Half of it then goes through S, which means S is nearly equal to G. The formula RS/(R − S) corrects the small difference. With G and k you can turn this galvanometer into a voltmeter or an ammeter.',
    trials: [3200, 3800, 4400, 5000, 5600].map(q => ({ get set() { return { K1: 'Closed', R: q, K2: 'Closed', S: Math.round((q * now.G) / (q + now.G)) }; } })),
    viva: [
      ['What does a small figure of merit mean?', 'A tiny current moves the needle by one division, so the galvanometer is sensitive.'],
      ['Why must R be high?', 'To keep the needle on the scale and to keep the total current almost constant when the shunt is added.'],
      ['What is a shunt?', 'A small resistance connected in parallel with a meter so that part of the current goes around it.'],
      ['How do you find the current for full scale?', 'Multiply k by the number of divisions: Ig = 30k here.'],
    ],
  },
  {
    id: 'p12a-6',
    aim: 'Turn a galvanometer of known resistance and figure of merit into a voltmeter of the range asked for, and check it against a standard voltmeter.',
    needs: ['Galvanometer with G and k given', 'High resistance box', 'Standard voltmeter', 'Battery, key and rheostat'],
    idea: 'The needle reaches 30 divisions with the current Ig = 30k. To make this happen at the voltage V, put a high resistance in series: R = V/Ig − G. Each division then stands for V/30.',
    steps: ['Read G, k and the range you need on the page.', 'Work out Ig = 30k and R = V/Ig − G on paper. Remember that k is in µA.', 'Set R on the resistance box before you move the rheostat.', 'Move the slider and read the standard voltmeter and the galvanometer.', 'Take five readings over the whole range and compare V′ with V.', 'If they do not agree, correct R and start again.'],
    care: ['Never connect the bare galvanometer across a battery. Its coil can burn out, and on this page it will.', 'Start with the slider at zero.', 'This page leaves out the tiny current that the meters take from the rheostat.'],
    setup: r => begin({ G: r(60, 120, 1), k: r(20, 30, 1), range: r([3, 5, 6]), R: 0, pos: 0, burnt: false }),
    controls: [{ key: 'R', label: 'Series resistance R', min: 0, max: 12000, step: 10, unit: 'Ω' }, rheo, volt.button],
    change: volt.change,
    draw: (k, s) => {
      k.wire([[91, 130], [60, 130], [60, 330], [250, 330]]); k.wire([[60, 250], [470, 250], [470, 130], [491, 130]]); k.wire([[309, 130], [446, 130], [446, 16], [745, 16], [745, 130], [709, 130]]);
      const q = rheostat(k, 250, 500, 330, s.pos / 100); k.wire([[q, 298], [745, 298], [745, 130]]);
      k.wire([[250, 330], [226, 330], [226, 400], [363, 400]]); k.wire([[387, 400], [524, 400], [524, 330], [500, 330]]); k.cell(375, 400, 'Battery');
      galvo(k, 200, 130, 95, s.burnt ? 0 : turnV(s)); box(k, 378, 130, 114, `R = ${s.R} Ω`); k.meter(600, 130, supply(s), s.range, 'V', { div: s.range === 5 ? 5 : 6, sub: s.range === 3 ? 5 : 10, r: 95 });
      dot(k, 60, 250); dot(k, 745, 130); k.text(s.burnt ? 'Coil burnt out' : 'Galvanometer', 200, 30, { align: 'center', color: s.burnt ? k.C.red : k.C.lead }); k.text('Standard voltmeter', 600, 34, { align: 'center' });
      [`Given: G = ${s.G} Ω`, `k = ${s.k} µA per division`, '30 divisions to full scale', `Wanted range: 0 to ${s.range} V`].forEach((t, i) => k.text(t, 560, 336 + 26 * i, { bold: i === 3 }));
    },
    columns: [
      { key: 'range', label: 'Range', unit: 'V', from: s => s.range }, { key: 'R', label: 'Series R', unit: 'Ω', from: s => s.R }, volt.read,
      { key: 'V', label: 'Standard voltmeter V', unit: 'V', read: s => near(supply(s), 0.1), tol: 0.1 },
      { key: 'V2', label: 'New voltmeter V′ = θ × range/30', unit: 'V', calc: r => (r.n * r.range) / 30, dp: 2 },
      { key: 'gap', label: 'V′ − V', unit: 'V', calc: r => (r.n * r.range) / 30 - r.V, dp: 2 },
    ],
    rows: 5,
    results: [
      { ask: 'Series resistance that gives the range', unit: 'Ω', from: rows => rows.at(-1).R, true: needR, tol: 0.02 },
      { ask: 'For twice the range, the total resistance R + G must be', pick: ['Half as large', 'The same', 'Twice as large', 'Four times as large'], answer: () => 'Twice as large' },
    ],
    why: 'The converted meter follows the standard one to within about one small division. The high resistance does two jobs: it keeps the current below Ig, and it makes sure the voltmeter takes very little current from the circuit.',
    trials: [20, 35, 50, 65, 80].map(pos => ({ get set() { return { R: near(needR(now), 10), pos }; } })),
    viva: [
      ['Why must a voltmeter have a high resistance?', 'It is connected in parallel. A low resistance would take current and change the voltage it is meant to measure.'],
      ['What is the resistance of an ideal voltmeter?', 'Infinite, so that it takes no current.'],
      ['Your meter reads too low everywhere. Is R too large or too small?', 'Too large. Less current flows, so the needle moves less than it should.'],
    ],
  },
  {
    id: 'p12a-7',
    aim: 'Turn a galvanometer of known resistance and figure of merit into an ammeter of the range asked for, and check it against a standard ammeter.',
    needs: ['Galvanometer with G and k given', 'Shunt wire of known resistance per metre', 'Standard ammeter', 'Battery, key and rheostat'],
    idea: 'The coil can carry only Ig = 30k. The rest of the current I must go around it through a small shunt S in parallel. Both have the same voltage, so S = Ig G/(I − Ig). Cut a length of wire that has this resistance.',
    steps: ['Read G, k, the range and the resistance of the wire on the page.', 'Work out Ig = 30k and S = Ig G/(I − Ig), then the length of wire: length = S ÷ (resistance per metre).', 'Set the length and connect the shunt before you move the rheostat.', 'Move the slider and read the standard ammeter and the galvanometer.', 'Take five readings over the whole range and compare I′ with I.', 'If they do not agree, correct the length and start again.'],
    care: ['Connect the shunt first. Without it the whole current goes through the coil and burns it.', 'In a real lab cut the wire about 2 cm longer, because the ends go under the terminals. The length here is the part that carries current.', 'Tighten the shunt well. A loose joint adds resistance as large as the shunt.'],
    setup: r => begin({ G: r(60, 120, 1), k: r(20, 30, 1), range: r([0.3, 0.5, 0.6]), L: 60, shunt: 'Not connected', pos: 0, burnt: false }),
    controls: [{ key: 'L', label: 'Length of shunt wire', min: 1, max: 60, step: 0.1, unit: 'cm' }, { key: 'shunt', label: 'Shunt', options: ['Not connected', 'Connected'] }, rheo, amp.button],
    change: amp.change,
    draw: (k, s) => {
      const on = s.shunt === 'Connected', w = 40 + 2 * s.L;
      k.wire([[91, 130], [30, 130], [30, 350], [128, 350]]); k.wire([[309, 130], [481, 130]]); k.wire([[699, 130], [770, 130], [770, 350], [600, 350]]);
      const q = rheostat(k, 400, 600, 350, s.pos / 100); k.wire([[152, 350], [244, 350]]); k.wire([[276, 350], [370, 350], [370, 318], [q, 318]]); k.cell(140, 350, 'Battery'); k.key(260, 350, true);
      if (on) { k.wire([[62, 130], [62, 250], [200 - w / 2, 250]]); k.wire([[200 + w / 2, 250], [338, 250], [338, 130]]); dot(k, 62, 130); dot(k, 338, 130); }
      k.spring(200 - w / 2, 250, 200 + w / 2, 250, 3 + Math.round(s.L / 5), 6, { color: k.C.copper }); k.text(`Shunt wire, ${s.L} cm${on ? '' : ', not connected'}`, 200, 278, { align: 'center' });
      galvo(k, 200, 130, 95, s.burnt ? 0 : turnA(s)); k.meter(590, 130, supply(s), s.range, 'A', { div: Math.round(s.range * 10), sub: 10, r: 95 });
      k.text(s.burnt ? 'Coil burnt out' : 'Galvanometer', 200, 30, { align: 'center', color: s.burnt ? k.C.red : k.C.lead }); k.text('Standard ammeter', 590, 30, { align: 'center' }); k.text('Rheostat', 500, 374, { align: 'center' });
      k.text(`Given: G = ${s.G} Ω, k = ${s.k} µA per division, 30 divisions to full scale`, 30, 406); k.text(`Shunt wire: ${OHM.toFixed(2)} Ω per metre. Wanted range: 0 to ${s.range} A`, 30, 432, { bold: true });
    },
    columns: [
      { key: 'range', label: 'Range', unit: 'A', from: s => s.range }, { key: 'L', label: 'Shunt length', unit: 'cm', from: s => s.L },
      { key: 'S', label: `S = length × ${OHM.toFixed(2)} Ω/m`, unit: 'Ω', calc: r => (r.L / 100) * OHM, dp: 3 }, amp.read,
      { key: 'I', label: 'Standard ammeter I', unit: 'A', read: s => near(supply(s), 0.01), tol: 0.01 },
      { key: 'I2', label: 'New ammeter I′ = θ × range/30', unit: 'A', calc: r => (r.n * r.range) / 30, dp: 3 },
      { key: 'gap', label: 'I′ − I', unit: 'A', calc: r => (r.n * r.range) / 30 - r.I, dp: 3 },
    ],
    rows: 5,
    results: [
      { ask: 'Shunt resistance that gives the range', unit: 'Ω', from: rows => rows.at(-1).S, true: needS, tol: 0.02 },
      { ask: 'For a larger range, the shunt wire must be', pick: ['Longer', 'The same length', 'Shorter'], answer: () => 'Shorter' },
    ],
    why: 'Almost all the current goes through the shunt and only a fixed small share goes through the coil, so the deflection still grows in step with the current. The converted meter has a resistance a little below S, which is why an ammeter hardly disturbs the circuit.',
    trials: [20, 35, 50, 65, 80].map(pos => ({ get set() { return { L: near((100 * needS(now)) / OHM, 0.1), shunt: 'Connected', pos }; } })),
    viva: [
      ['Why must an ammeter have a low resistance?', 'It is connected in series, so a high resistance would reduce the current it is meant to measure.'],
      ['Your ammeter reads too high everywhere. What is wrong with the shunt?', 'It is too long. Its resistance is too large, so too much current goes through the coil.'],
      ['Can the same galvanometer become both a voltmeter and an ammeter?', 'Yes. Use a high resistance in series for a voltmeter and a low one in parallel for an ammeter.'],
    ],
  },
  {
    id: 'p12a-8',
    aim: 'Find the frequency of the AC mains with a sonometer and an electromagnet.',
    needs: ['Sonometer with a steel wire', 'Electromagnet fed by a step-down transformer', 'Slotted weights', 'Two knife-edge bridges', 'Light paper rider'],
    idea: 'An electromagnet on AC pulls the steel wire each time the current peaks, in either direction. That is twice in every cycle, so the wire is driven at 2f. A length L in its lowest mode vibrates at (1/2L)√(T/μ). At resonance 2f = (1/2L)√(Mg/μ), so f = (1/4L)√(Mg/μ) and L² grows in step with M.',
    steps: ['Choose the load M. The left bridge stays at 10.0 cm.', 'Put the paper rider on the wire.', 'Move the right bridge slowly. Near resonance the wire swings widely and throws the rider off.', 'Read the position of the right bridge in the lens.', 'Repeat for five loads.', 'Use the slope of L² against M: f = √(g/(16μ × slope)), with μ in kg/m. Divide the slope by 10 000 first, to change cm² into m².'],
    care: ['Use only the low voltage side of the transformer. Never bring mains wires near the sonometer.', 'Keep the electromagnet above the middle of the vibrating length and close to the wire, without touching it.', 'Stand clear of the weights in case the wire snaps.', 'The pulley has no friction here. A real one makes the tension a little smaller than Mg.'],
    setup: r => begin({ mu: r(3, 4.4, 0.1), M: 2, J: 0, rider: false, off: false, t: 0 }),
    controls: [{ key: 'M', label: 'Load M', min: 1.5, max: 5, step: 0.5, unit: 'kg' }, { key: 'J', label: 'Move the right bridge', min: 0, max: 1000, step: 1 }, { label: 'Put the rider on the wire', act: s => { s.rider = true; s.off = false; } }],
    change: s => { s.off = false; },
    tick: (s, dt) => { s.t += dt; if (s.rider && swing(s) > 0.9) { s.rider = false; s.off = true; } },
    draw: (k, s) => {
      const X = q => 70 + 6.6 * q, a = X(LEFT), b = X(edge(s)), A = 17 * swing(s), mid = (a + b) / 2, curve = f => { const p = []; for (let i = 0; i <= 40; i++) p.push([a + ((b - a) * i) / 40, 250 + f * A * Math.sin((Math.PI * i) / 40)]); return p; };
      k.rect(52, 300, 688, 84, { fill: k.C.wood }); k.scale(70, 300, 660, 0, 100, { step: 1, big: 10 }); k.circle(210, 360, 10, { fill: k.C.lead }); k.circle(590, 360, 10, { fill: k.C.lead });
      k.line(60, 250, a, 250); k.rect(54, 242, 12, 58, { fill: k.C.metal }); k.wire([[b, 250], [748, 250], [762, 262], [762, 338]]); k.rect(738, 262, 8, 38, { fill: k.C.metal }); k.circle(749, 263, 13, { fill: k.C.metal });
      for (const x of [a, b]) k.poly([[x, 250], [x - 10, 300], [x + 10, 300]], { close: true, fill: k.C.brass });
      for (const f of [-1, 1]) k.poly(curve(f), { color: k.C.soft, w: 1, dash: [4, 4] }); k.poly(curve(Math.sin(s.t * 25)), { w: 2.5 });
      k.weight(762, 338, 58, 40, `${s.M} kg`);
      k.rect(mid - 7, 156, 14, 72, { fill: k.C.soft }); k.rect(mid - 20, 162, 40, 48, { fill: k.C.copper }); for (let i = 1; i < 6; i++) k.line(mid - 20, 162 + 8 * i, mid + 20, 162 + 8 * i, { w: 1 });
      k.wire([[185, 78], [mid - 30, 78], [mid - 30, 170], [mid - 20, 170]]); k.wire([[185, 104], [mid - 46, 104], [mid - 46, 202], [mid - 20, 202]]);
      k.rect(35, 60, 150, 62, { fill: k.C.metal, r: 5 }); k.text('Transformer', 110, 80, { align: 'center' }); k.text('mains to 6 V', 110, 102, { align: 'center' });
      const rx = a + (b - a) * 0.3, ry = 250 + A * Math.sin(0.3 * Math.PI) * Math.sin(s.t * 25);
      if (s.rider) k.poly([[rx - 7, ry + 14], [rx, ry], [rx + 7, ry + 14]], { color: k.C.red, w: 3 }); if (s.off) k.poly([[rx - 14, 297], [rx, 292], [rx + 10, 298]], { color: k.C.red, w: 3 });
      k.label('Electromagnet', 420, 40, mid + 6, 156); closeUp(k, 700, 100, edge(s), 78); k.text('Scale at the right bridge', 696, 194, { align: 'center' });
      k.text(s.off ? 'The rider has been thrown off' : s.rider ? 'The rider sits on the wire' : 'The rider is not on the wire', 60, 412); k.text(`1 m of this wire has a mass of ${s.mu} g`, 740, 412, { align: 'right' });
    },
    columns: [
      { key: 'M', label: 'Load M', unit: 'kg', from: s => s.M }, { key: 'mu', label: 'Mass per metre μ', unit: 'g/m', from: s => s.mu },
      { key: 'b', label: 'Right bridge at', unit: 'cm', read: s => near(edge(s), 0.1), tol: 0.1, when: s => s.off || 'Put the rider on and move the bridge until the wire throws it off.' },
      { key: 'L', label: 'L = position − 10.0', unit: 'cm', calc: r => r.b - LEFT, dp: 1 }, { key: 'L2', label: 'L²', unit: 'cm²', calc: r => (r.b - LEFT) ** 2, dp: 0 },
      { key: 'f', label: 'f = (1/4L)√(Mg/μ)', unit: 'Hz', calc: r => Math.sqrt((r.M * 9.8) / (r.mu / 1000)) / (4 * ((r.b - LEFT) / 100)), dp: 1 },
    ],
    rows: 5, unique: true,
    graph: { x: 'M', y: 'L2', fit: 'origin' },
    results: [
      { ask: 'Frequency of the AC mains', unit: 'Hz', from: (rows, line) => Math.sqrt(9.8 / (16 * (rows[0].mu / 1000) * (line.m / 1e4))), true: () => MAINS, tol: 0.03 },
      { ask: 'At resonance this steel wire vibrates at', pick: ['Half the mains frequency', 'The mains frequency', 'Twice the mains frequency'], answer: () => 'Twice the mains frequency' },
    ],
    why: 'The mains in India run at 50 Hz, so the wire vibrates at 100 Hz. The other form of this experiment sends the AC through the wire itself, between the poles of a permanent magnet. The force then changes direction with the current, the wire vibrates at 50 Hz, and the formula becomes f = (1/2L)√(Mg/μ).',
    trials: [1.5, 2, 3, 4, 5].map(M => ({ get set() { return { M, J: Math.round((best(M, now.mu) + LEFT - 28) / 0.05) }; }, do: ['Put the rider on the wire'], wait: 1 })),
    viva: [
      ['Why does the electromagnet pull the wire twice in one cycle?', 'It attracts steel whether its pole is north or south, and the current has two peaks in each cycle.'],
      ['Would a brass wire work with this electromagnet?', 'No. Brass is not magnetic. A brass wire works only when the AC flows through it in the field of a permanent magnet.'],
      ['Why does the rider fall off at resonance?', 'The driving frequency matches the natural frequency of the wire, so the swing becomes large.'],
      ['What happens to the length at resonance if the load becomes four times larger?', 'It doubles, because L grows with the square root of the tension.'],
    ],
  },
];
