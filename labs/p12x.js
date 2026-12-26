const near = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const mean = (rows, f) => rows.reduce((t, r) => t + f(r), 0) / rows.length;

// shortcut: check.mjs can't give trials the student's hidden values, so setup leaves the newest state here. Only trials use it.
let now;
const begin = s => (now = s);
const rheo = { key: 'pos', label: 'Rheostat slider', min: 0, max: 100, step: 1 };

// Rheostat from x1 to x2: coil below, metal rod above, slider at fraction p joining them.
const rheostat = (k, x1, x2, y, p) => {
  const q = x1 + (x2 - x1) * p; k.rect(x1, y - 9, x2 - x1, 18, { fill: k.C.metal }); for (let x = x1 + 10; x < x2; x += 10) k.line(x, y - 9, x - 5, y + 9, { w: 1 });
  k.line(x1, y - 34, x2, y - 34, { w: 4, color: k.C.soft }); k.arrow(q, y - 34, q, y - 10, { color: k.C.lead });
};
const cell = (k, x, y, plusLeft) => {
  const d = plusLeft ? -6 : 6; k.rect(x - 13, y - 14, 26, 28, { fill: k.C.paper, color: null });
  k.line(x + d, y - 18, x + d, y + 18); k.line(x - d, y - 8, x - d, y + 8, { w: 5 }); k.wire([[x - 14, y], [x - 6, y]]); k.wire([[x + 6, y], [x + 14, y]]); k.text('+', x + d, y - 28, { align: 'center', color: k.C.red, bold: true });
};

// --- Inductor ---
const zOf = s => (s.supply === 'DC' ? s.R : Math.hypot(s.R, 100 * Math.PI * s.L * (s.core === 'Iron core' ? s.gain : 1)));
const inductor = s => { const Z = zOf(s), V = (1.27 * s.knob * Z) / (Z + 2); return { V, I: (1000 * V) / Z }; };
const ratio = (rows, test) => mean(rows.filter(test), r => r.Z);
const dc = r => r.supply === 'DC', air = r => !dc(r) && r.core === 'Air core', iron = r => !dc(r) && r.core === 'Iron core';

// --- Multimeter: what each setting measures, its limit, decimals and unit ---
const dials = {
  '200 Ω': ['ohm', 200, 1, 'Ω'], '2 kΩ': ['ohm', 2, 3, 'kΩ'], '20 kΩ': ['ohm', 20, 2, 'kΩ'], Continuity: ['ohm', 200, 1, 'Ω'],
  'DC 2 V': ['dc', 2, 3, 'V'], 'DC 20 V': ['dc', 20, 2, 'V'], 'AC 20 V': ['ac', 20, 2, 'V'], 'DC 200 mA': ['ma', 200, 1, 'mA'],
};
const main = { 'Resistor P': 'ohm', 'Resistor Q': 'ohm', 'Dry cell': 'dc', 'Transformer output': 'ac', 'Lamp circuit': 'ma', 'Fuse A': 'ohm', 'Fuse B': 'ohm' };
const items = Object.keys(main), isFuse = s => s.item.startsWith('Fuse');
const inItem = s => ({ 'Resistor P': { ohm: s.P }, 'Resistor Q': { ohm: s.Q }, 'Dry cell': { ohm: Infinity, dc: s.emf }, 'Transformer output': { ohm: Infinity, ac: s.ac }, 'Lamp circuit': { ohm: Infinity, dc: 3.05, ma: s.fuse ? 0 : s.ma } })[s.item] ?? { ohm: s.item === s.bad ? Infinity : 0.3 };
const display = s => { const [what, max, dp, unit] = dials[s.dial], v = (inItem(s)[what] ?? 0) / (unit === 'kΩ' ? 1000 : 1); return v > max ? '1' : v.toFixed(dp); };
const found = (rows, item) => { const r = rows.findLast(q => q.item === item); return r ? r.v * (r.unit === 'kΩ' ? 1000 : 1) : NaN; };
const bands = ['#20242a', '#7a4a2b', '#c8324b', '#e07b2a', '#f2c53d', '#2f8f5b', '#2f6fd0', '#7a4fb5', '#8d949c', '#ffffff'];

// --- Household circuit ---
const bulbsOn = s => [0, 1, 2].filter(i => s[`S${i + 1}`] === 'On');
const load = s => bulbsOn(s).reduce((t, i) => t + s.watt[i], 0) / 230;
const melt = s => { if (load(s) > parseFloat(s.fuse)) s.blown = true; };
const named = s => bulbsOn(s).map(i => `B${'₁₂₃'[i]}`).join(' + ') || 'None';
const power = (rows, i) => mean(rows.filter(r => r.on === `B${'₁₂₃'[i]}` && r.state === 'Not blown'), r => 230 * r.I);

// --- The V-I circuit that is assembled (p12x-4) or repaired (p12x-6) ---
const SERIES = 'In series', ACROSS = 'Across R', TABLE = 'On the table', LEFT = 'Left', RIGHT = 'Right';
// Current leaves battery +, so the correct side for a meter's + terminal follows from its place and the battery.
const plusSide = (place, flip) => ((place === SERIES) !== flip ? RIGHT : LEFT);
const solve = s => {
  const E = s.turned ? 0 : 3, coil = s.rheo === 'A and B' ? 22 : 2 + 0.2 * (100 - s.pos), Rp = 1 / (1 / s.R + (s.am === ACROSS ? 10 : 0) + (s.vm === ACROSS ? 1 / 5000 : 0));
  const I = s.key === 'Closed' && !s.loose ? E / (1 + coil + Rp + (s.am === SERIES ? 0.1 : 0) + (s.vm === SERIES ? 5000 : 0)) : 0;
  const sign = (m, p) => (s[p] === plusSide(s[m], s.flip) ? 1 : -1), inA = s.am === SERIES ? I : s.am === ACROSS ? I * Rp * 10 : 0, inV = s.vm === ACROSS ? I * Rp : s.vm === SERIES ? I * 5000 : 0;
  return { I: sign('am', 'ap') * inA * 1000, V: sign('vm', 'vp') * inV };
};
const correct = s => s.am === SERIES && s.vm === ACROSS && s.ap === plusSide(SERIES, s.flip) && s.vp === plusSide(ACROSS, s.flip) && s.rheo === 'B and C' && !s.loose && !s.turned;
const circuit = (k, s) => {
  const { I, V } = solve(s), top = 72, low = 205;
  k.wire([[40, top], [760, top], [760, low], [660, low]]); k.wire([[40, top], [40, low], [440, low]]); k.wire(s.rheo === 'A and B' ? [[440, low], [500, low]] : [[440, low], [440, low - 34], [500, low - 34]]);
  cell(k, 95, top, !s.flip); cell(k, 139, top, s.turned ? s.flip : !s.flip); k.text('Battery', 117, 106, { align: 'center' }); k.key(222, top, s.key === 'Closed');
  if (s.loose) { k.rect(256, top - 6, 26, 12, { fill: k.C.paper, color: null }); k.line(282, top, 262, top - 20); }
  k.resistor(270, low, 'R'); rheostat(k, 500, 660, low, s.pos / 100); k.text('A', 500, low + 22, { align: 'center' }); k.text('B', 660, low + 22, { align: 'center' }); k.text('C', 484, low - 48, { align: 'center' }); k.text('Rheostat', 580, low + 22, { align: 'center' });
  const place = (at, plus, value, max, unit, div, sub, series, y, tableX) => {
    const [x, yy] = at === SERIES ? [series, top] : at === ACROSS ? [270, y] : [tableX, 345];
    if (at === ACROSS) { k.wire([[160, low], [160, yy], [200, yy]]); k.wire([[340, yy], [380, yy], [380, low]]); k.circle(160, low, 4, { fill: k.C.lead }); k.circle(380, low, 4, { fill: k.C.lead }); }
    k.meter(x, yy, value, max, unit, { div, sub, r: 56 });
    for (const side of [LEFT, RIGHT]) k.text(side === plus ? '+' : '−', x + (side === LEFT ? -78 : 78), yy - 12, { align: 'center', bold: true, size: 20, color: side === plus ? k.C.red : k.C.black });
  };
  place(s.am, s.ap, I, 400, 'mA', 2, 10, 430, 391, 525); place(s.vm, s.vp, V, 3, 'V', 3, 10, 640, 290, 710);
  if (s.am === TABLE || s.vm === TABLE) k.text('Still on the table', 618, 420, { align: 'center' });
};
const readings = when => [
  { key: 'I', label: 'Ammeter I', unit: 'mA', read: s => near(solve(s).I, 10), tol: 10, when },
  { key: 'V', label: 'Voltmeter V', unit: 'V', read: s => near(solve(s).V, 0.05), tol: 0.05 },
];
const fixed = { am: SERIES, vm: ACROSS, rheo: 'B and C', turned: false, loose: false };
const other = side => (side === LEFT ? RIGHT : LEFT);
// Each fault, the button that repairs it, and what that button does. The same change makes the fault.
const faults = {
  'Ammeter across R': ['Move the ammeter', s => { const ok = s.ap === plusSide(s.am, s.flip); s.am = s.am === SERIES ? ACROSS : SERIES; s.ap = plusSide(s.am, ok ? s.flip : !s.flip); }],
  'Voltmeter in series': ['Move the voltmeter', s => { const ok = s.vp === plusSide(s.vm, s.flip); s.vm = s.vm === SERIES ? ACROSS : SERIES; s.vp = plusSide(s.vm, ok ? s.flip : !s.flip); }],
  'Ammeter reversed': ['Swap the ammeter wires', s => { s.ap = other(s.ap); }],
  'Voltmeter reversed': ['Swap the voltmeter wires', s => { s.vp = other(s.vp); }],
  'One cell reversed': ['Turn a cell round', s => { s.turned = !s.turned; }],
  'Loose wire at the key': ['Tighten the wire at the key', s => { s.loose = false; }],
  'Rheostat joined at both ends': ['Change a rheostat wire', s => { s.rheo = s.rheo === 'A and B' ? 'B and C' : 'A and B'; }],
};
const kinds = Object.keys(faults);
const breakIt = s => { Object.assign(s, fixed, { flip: s.flips[s.n], tries: 0 }); s.ap = plusSide(SERIES, s.flip); s.vp = plusSide(ACROSS, s.flip); const f = s.order[s.n]; if (f === 'Loose wire at the key') s.loose = true; else faults[f][1](s); return s; };

// --- Potential drop ---
const spot = s => 5 + s.J * 0.09; // cm. The slider number is not in cm
const steady = s => 4 / (s.Rw + 0.5 + 4 + 0.1 * (100 - s.pos));

export default [
  {
    id: 'p12x-1',
    aim: 'Find the resistance of a coil with DC and its impedance with AC, first without and then with an iron core.',
    needs: ['Coil with many turns', 'Soft iron rod that fits inside', 'Low voltage supply, DC and AC 50 Hz', 'Voltmeters and ammeters for DC and for AC'],
    idea: 'With steady DC only the resistance of the wire limits the current, so V/I = R. With AC the changing current also makes a voltage in the coil that opposes it. Then V/I is the impedance Z = √(R² + X²), where X = 2πfL. An iron core makes L larger.',
    steps: ['Choose DC, set the supply and read both meters. Take two readings without the core.', 'Put the iron core in and take two more with DC.', 'Change to AC, 50 Hz, and take two readings without the core and two with it.', 'Work out V/I for each row.', 'Compare the four cases. Use X = √(Z² − R²) to find L with the core.'],
    care: ['Use meters made for AC with AC. A DC meter shows zero on AC. On this page the right pair is connected for you.', 'Do not leave a large current on, because the coil gets hot and R rises.', 'An iron core also wastes some energy as heat in AC. This page leaves out that small effect.'],
    setup: r => ({ R: r(20, 30, 1), L: r(0.05, 0.08, 0.005), gain: r(2.5, 3, 0.1), supply: 'DC', core: 'Air core', knob: 1 }),
    controls: [{ key: 'supply', label: 'Supply', options: ['DC', 'AC'] }, { key: 'core', label: 'Inside the coil', options: ['Air core', 'Iron core'] }, { key: 'knob', label: 'Supply knob', min: 1, max: 8, step: 0.5 }],
    draw: (k, s) => {
      const { V, I } = inductor(s), inside = s.core === 'Iron core', a = k.rad(150 + 30 * s.knob);
      k.wire([[306, 120], [262, 120], [262, 290], [200, 290]]); k.wire([[262, 290], [290, 290]]); k.wire([[510, 290], [555, 290], [555, 150], [568, 150]]); k.wire([[494, 120], [530, 120], [530, 290]]); k.wire([[772, 150], [782, 150], [782, 415], [230, 415], [230, 350], [200, 350]]);
      k.rect(296, inside ? 279 : 364, 208, 22, { fill: k.C.soft, r: 3 }); k.spring(290, 290, 510, 290, 14, 30, { color: k.C.copper, w: 3 });
      k.label('Soft iron rod', 640, inside ? 330 : 375, 505, inside ? 295 : 375); k.text('Coil', 400, 240, { align: 'center' });
      k.meter(400, 120, V, 10, s.supply === 'DC' ? 'V DC' : 'V AC', { div: 5, sub: 10, r: 80 }); k.meter(670, 150, I, 500, s.supply === 'DC' ? 'mA DC' : 'mA AC', { div: 5, sub: 10, r: 88 });
      k.rect(30, 230, 170, 150, { fill: k.C.metal, r: 6 }); k.circle(110, 325, 30, { fill: k.C.white }); k.line(110, 325, 110 + 26 * Math.cos(a), 325 + 26 * Math.sin(a), { w: 4, color: k.C.red }); k.text(s.supply === 'DC' ? 'DC supply' : 'AC supply, 50 Hz', 115, 262, { align: 'center' });
    },
    columns: [
      { key: 'supply', label: 'Supply', from: s => s.supply }, { key: 'core', label: 'Core', from: s => s.core },
      { key: 'V', label: 'Voltage V', unit: 'V', read: s => near(inductor(s).V, 0.1), tol: 0.1 }, { key: 'I', label: 'Current I', unit: 'mA', read: s => near(inductor(s).I, 5), tol: 5 },
      { key: 'Z', label: 'V/I', unit: 'Ω', calc: r => (1000 * r.V) / r.I, dp: 1 },
    ],
    rows: 8,
    results: [
      { ask: 'Resistance R of the coil', unit: 'Ω', from: rows => ratio(rows, dc), true: s => s.R, tol: 0.04 },
      { ask: 'Impedance at 50 Hz without the core', unit: 'Ω', from: rows => ratio(rows, air), true: s => zOf({ ...s, supply: 'AC', core: 'Air core' }), tol: 0.04 },
      { ask: 'Impedance at 50 Hz with the iron core', unit: 'Ω', from: rows => ratio(rows, iron), true: s => zOf({ ...s, supply: 'AC', core: 'Iron core' }), tol: 0.04 },
      { ask: 'Inductance L with the iron core', unit: 'H', from: rows => Math.sqrt(ratio(rows, iron) ** 2 - ratio(rows, dc) ** 2) / (100 * Math.PI), true: s => s.L * s.gain, tol: 0.06 },
      { ask: 'What does the iron core change?', pick: ['V/I on DC only', 'V/I on AC only', 'V/I on both DC and AC', 'Neither of them'], answer: () => 'V/I on AC only' },
    ],
    why: 'Iron strengthens the magnetic field of the coil, so its inductance grows and it opposes AC more. Steady DC makes a field that does not change, so the core makes no difference there. This is how a choke limits AC without wasting much heat.',
    trials: [['DC', 'Air core'], ['DC', 'Iron core'], ['AC', 'Air core'], ['AC', 'Iron core']].flatMap(([supply, core]) => [6, 8].map(knob => ({ set: { supply, core, knob } }))),
    viva: [
      ['What is the impedance of an ideal inductor on DC?', 'Zero after the current becomes steady, because the current no longer changes.'],
      ['What happens to X if the frequency doubles?', 'It doubles, because X = 2πfL.'],
      ['Why is the core made of soft iron?', 'It is easy to magnetise and loses its magnetism quickly, so less energy is wasted in each cycle.'],
      ['Why are the cores of transformers made of thin sheets?', 'Thin insulated sheets reduce eddy currents and the heat they make.'],
    ],
  },
  {
    id: 'p12x-2',
    aim: 'Use a multimeter to measure resistance, voltage and current, and to test two fuses for continuity.',
    needs: ['Digital multimeter with test leads', 'Two carbon resistors', 'Dry cell', 'Step-down transformer', 'Lamp circuit with a gap for the meter', 'Two fuses'],
    idea: 'One dial turns the meter into an ohmmeter, a voltmeter or an ammeter. Pick the quantity first, then the smallest range that can hold the value. A 1 alone on the left of the display means the value is too large for the range. In the continuity test the meter beeps if the path is complete.',
    steps: ['Choose an item. The leads are connected to it for you.', 'Turn the dial to the right quantity.', 'If the display shows only 1, go to a higher range. If you can use a lower range, do so: it gives more digits.', 'Copy the display and choose the unit that belongs to the range.', 'Measure both resistors, the dry cell, the transformer and the lamp current.', 'Test both fuses with the continuity setting, then answer the questions.'],
    care: ['Never put a meter that is set to mA across a cell or a supply. Its small resistance makes a short circuit and blows the fuse inside.', 'Measure resistance only with the power off and the part taken out of its circuit.', 'Use only the low voltage side of the transformer here. Do not measure the mains.', 'Do not touch the metal tips. Your body is a resistance too.'],
    setup: r => { const p = r([22, 33, 47, 68]), q = r([33, 47, 68, 82]); return { p, q, P: p * 10 * (1 + r(-0.045, 0.045, 0.005)), Q: q * 100 * (1 + r(-0.045, 0.045, 0.005)), emf: r(1.42, 1.59, 0.001), ac: r(6.1, 6.9, 0.01), ma: r(55, 95, 0.1), bad: r(['Fuse A', 'Fuse B']), item: 'Resistor P', dial: '200 Ω', fuse: false }; },
    controls: [
      { key: 'item', label: 'Item', options: items }, { key: 'dial', label: 'Dial', options: Object.keys(dials) },
      { label: 'Replace the fuse in the meter', act: s => { s.fuse = false; s.dial = 'DC 20 V'; }, when: s => s.fuse },
    ],
    change: s => { if (s.dial === 'DC 200 mA' && ['Dry cell', 'Transformer output'].includes(s.item)) s.fuse = true; },
    draw: (k, s) => {
      const y = 200, beep = s.dial === 'Continuity' && isFuse(s) && s.item !== s.bad, list = Object.keys(dials);
      k.wire([[225, 390], [225, 422], [410, 422], [410, y], [470, y]], { color: k.C.black, w: 3 }); k.wire([[145, 390], [145, 438], [760, 438], [760, y], [690, y]], { color: k.C.red, w: 3 });
      k.rect(40, 20, 290, 385, { fill: '#f2d479', r: 16 }); k.digital(185, 62, display(s), '', { width: 220 });
      k.circle(185, 245, 48, { fill: k.C.lead });
      list.forEach((t, i) => { const a = k.rad(i * 45 - 90), c = Math.round(Math.cos(a) * 10); k.text(t, 185 + 66 * Math.cos(a), 245 + 74 * Math.sin(a), { size: 15, align: c > 0 ? 'left' : c < 0 ? 'right' : 'center', bold: t === s.dial }); if (t === s.dial) k.line(185, 245, 185 + 44 * Math.cos(a), 245 + 44 * Math.sin(a), { color: k.C.white, w: 6 }); });
      k.circle(145, 380, 9, { fill: k.C.red }); k.circle(225, 380, 9, { fill: k.C.black }); k.text('COM', 262, 380, { size: 15 }); k.text('V Ω mA', 126, 380, { size: 15, align: 'right' });
      if (beep) { k.text('Beep', 292, 100, { align: 'right', bold: true, color: k.C.green }); }
      k.text(s.item, 580, 70, { align: 'center', bold: true });
      if (s.item.startsWith('Resistor')) { const v = s.item === 'Resistor P' ? s.p : s.q; k.line(470, y, 690, y); k.rect(510, y - 24, 140, 48, { fill: '#e9d3a6', r: 10 }); [bands[Math.floor(v / 10)], bands[v % 10], bands[s.item === 'Resistor P' ? 1 : 2], k.C.brass].forEach((c, i) => k.rect(526 + i * 26 + (i === 3 ? 12 : 0), y - 24, 13, 48, { fill: c, color: null })); k.text('Colour bands, ±5%', 580, 252, { align: 'center' }); }
      else if (s.item === 'Dry cell') { k.rect(500, y - 28, 150, 56, { fill: k.C.orange, r: 5 }); k.rect(650, y - 9, 12, 18, { fill: k.C.metal }); k.line(662, y, 690, y); k.line(470, y, 500, y); k.text('−', 515, y, { bold: true }); k.text('+', 630, y, { bold: true }); }
      else if (s.item === 'Transformer output') { k.rect(500, y - 60, 160, 120, { fill: k.C.metal, r: 6 }); k.text('Step-down', 580, y - 14, { align: 'center' }); k.text('transformer, AC', 580, y + 12, { align: 'center' }); k.line(470, y, 500, y); k.line(660, y, 690, y); }
      else if (s.item === 'Lamp circuit') { k.wire([[470, y], [470, 330], [690, 330], [690, y]]); cell(k, 530, 330, false); cell(k, 566, 330, false); k.bulb(640, 330, s.dial === 'DC 200 mA' && !s.fuse ? 0.7 : 0); k.text('The meter closes the gap here', 580, y - 24, { align: 'center' }); k.circle(470, y, 4, { fill: k.C.lead }); k.circle(690, y, 4, { fill: k.C.lead }); }
      else { k.line(470, y, 690, y); k.rect(500, y - 20, 160, 40, { fill: k.C.white }); k.rect(500, y - 20, 30, 40, { fill: k.C.metal }); k.rect(630, y - 20, 30, 40, { fill: k.C.metal }); k.text('Sand-filled', 580, y, { align: 'center' }); }
      if (s.fuse) k.text('The fuse inside the meter has blown', 580, 380, { align: 'center', color: k.C.red });
    },
    columns: [
      { key: 'item', label: 'Item', from: s => s.item }, { key: 'dial', label: 'Dial setting', from: s => s.dial },
      { key: 'v', label: 'Display', read: s => +display(s), tol: 0.001, when: s => (isFuse(s) ? 'A fuse is only tested, not measured. Answer about it at the end.' : s.fuse ? 'The meter has blown its own fuse. Replace it and think about the dial.' : dials[s.dial][0] !== main[s.item] || s.dial === 'Continuity' ? 'This dial setting does not measure what you want to know here.' : display(s) !== '1' || 'The display shows 1. The value is too large for this range.') },
      { key: 'unit', label: 'Unit', pick: ['Ω', 'kΩ', 'V', 'mA'], read: s => dials[s.dial][3] },
    ],
    rows: 5, unique: true,
    results: [
      { ask: 'Resistance of P', unit: 'Ω', from: rows => found(rows, 'Resistor P'), true: s => s.P, tol: 0.01 },
      { ask: 'Resistance of Q', unit: 'Ω', from: rows => found(rows, 'Resistor Q'), true: s => s.Q, tol: 0.01 },
      { ask: 'Which fuse is broken inside?', pick: ['Fuse A', 'Fuse B'], answer: s => s.bad },
      { ask: 'To measure the current in a lamp, the meter is connected', pick: ['Across the lamp', 'In series with the lamp', 'Across the cell'], answer: () => 'In series with the lamp' },
    ],
    why: 'Both resistors lie within 5% of the value given by their colour bands. A good fuse has almost no resistance, so the meter beeps. A broken one has no path and the meter stays silent, even though both fuses look the same from outside.',
    trials: [['Resistor P', '2 kΩ'], ['Resistor Q', '20 kΩ'], ['Dry cell', 'DC 2 V'], ['Transformer output', 'AC 20 V'], ['Lamp circuit', 'DC 200 mA']].map(([item, dial]) => ({ set: { item, dial } })),
    viva: [
      ['Why should you start with the highest range for an unknown value?', 'A value far above the range can harm the meter. You can go down once you know it is safe.'],
      ['Why does the meter need its own battery to measure resistance?', 'It sends a small known current through the part and measures the voltage across it.'],
      ['Which reading does the AC setting show, peak or rms?', 'The rms value.'],
      ['What does a multimeter on a voltage setting do if you put it in series with a lamp?', 'Its high resistance stops the current, so the lamp goes out and the meter shows nearly the full battery voltage.'],
    ],
  },
  {
    id: 'p12x-3',
    aim: 'Set up a household circuit with three bulbs, three switches and a fuse, and find when the fuse blows.',
    needs: ['Three filament bulbs in holders', 'Three switches', 'Fuse holder with 0.5 A, 1 A and 2 A fuse wire', 'AC ammeter 0 to 1 A', 'Insulated wire', '230 V AC supply, only with a teacher'],
    idea: 'At home every bulb is joined between live and neutral, so each gets the full 230 V and has its own switch. The currents add in the live wire: I = I₁ + I₂ + I₃. Each bulb takes I = P/V. A fuse is a thin wire in the live line that melts when the total current is too large.',
    steps: ['Fit the 1 A fuse. Switch on one bulb at a time and read the current for each.', 'Switch on two bulbs, then all three, and check that the currents add.', 'Change to the 0.5 A fuse and try the same combinations.', 'If the fuse blows, write the current now shown and fit a new fuse wire.', 'Short the wires at bulb 3 once and see what the fuse does.'],
    care: ['Mains voltage can kill. Do this practical only on the page, or with a teacher and the main switch off while you connect.', 'Put the fuse and every switch in the live wire.', 'Never replace a fuse with thicker wire or a pin.', 'The fuse here melts as soon as the current passes its rating. A real one can carry a little more for some time.'],
    setup: r => ({ watt: r([[40, 60, 100], [60, 25, 100], [100, 40, 60], [25, 40, 25], [40, 25, 40], [60, 40, 25]]), S1: 'Off', S2: 'Off', S3: 'Off', fuse: '1 A', blown: false }),
    controls: [
      { key: 'fuse', label: 'Fuse', options: ['0.5 A', '1 A', '2 A'] }, ...[1, 2, 3].map(i => ({ key: `S${i}`, label: `Switch S${'₁₂₃'[i - 1]}`, options: ['Off', 'On'] })),
      { label: 'Fit a new fuse wire', act: s => { s.blown = false; melt(s); }, when: s => s.blown },
      { label: 'Short the wires at bulb 3', act: s => { s.blown = true; }, when: s => s.S3 === 'On' && !s.blown },
    ],
    change: (s, key) => { if (key === 'fuse') s.blown = false; melt(s); },
    draw: (k, s) => {
      const on = bulbsOn(s), live = { color: k.C.red }, neutral = { color: k.C.black };
      k.rect(24, 60, 84, 330, { fill: k.C.metal, r: 6 }); k.text('Mains', 66, 210, { align: 'center' }); k.text('230 V', 66, 234, { align: 'center', bold: true }); k.text('AC', 66, 258, { align: 'center' });
      k.wire([[108, 95], [140, 95]], live); k.wire([[200, 95], [235, 95]], live); k.wire([[415, 95], [735, 95]], live); k.wire([[108, 360], [735, 360]], neutral);
      k.rect(140, 81, 60, 28, { fill: k.C.white, r: 4 }); if (s.blown) { k.line(142, 95, 160, 95); k.line(182, 95, 198, 95); k.circle(171, 95, 7, { fill: k.C.soft, color: null, alpha: 0.6 }); } else k.line(142, 95, 198, 95, { w: 1.5 });
      k.text(`Fuse ${s.fuse}`, 170, 62, { align: 'center' }); if (s.blown) k.text('Melted', 170, 126, { align: 'center', color: k.C.red });
      k.meter(325, 95, s.blown ? 0 : load(s), 1, 'A', { div: 5, sub: 10, r: 76 });
      [495, 615, 735].forEach((x, i) => {
        const closed = on.includes(i), lit = closed && !s.blown;
        k.wire([[x, 95], [x, 160]], live); k.circle(x, 160, 4, { fill: k.C.lead }); k.circle(x, 200, 4, { fill: k.C.lead }); k.line(x, 200, closed ? x : x - 20, 164, { w: 3 }); k.wire([[x, 200], [x, 255]], live); k.wire([[x, 285], [x, 360]], neutral);
        k.bulb(x, 270, lit ? 0.3 + (0.7 * s.watt[i]) / 100 : 0); k.text(`S${'₁₂₃'[i]}`, x + 14, 180); k.text(`B${'₁₂₃'[i]}`, x + 30, 270); k.circle(x, 95, 4, { fill: k.C.red }); k.circle(x, 360, 4, { fill: k.C.black });
      });
      k.text('Live wire', 555, 72, { align: 'center', color: k.C.red }); k.text('Neutral wire', 420, 382, { align: 'center' });
    },
    columns: [
      { key: 'fuse', label: 'Fuse', from: s => s.fuse }, { key: 'on', label: 'Bulbs switched on', from: named },
      { key: 'I', label: 'Current in the live wire', unit: 'A', read: s => (s.blown ? 0 : near(load(s), 0.01)), tol: 0.01, when: s => bulbsOn(s).length > 0 || 'Switch on at least one bulb.' },
      { key: 'state', label: 'Fuse after switching on', pick: ['Not blown', 'Blown'], read: s => (s.blown ? 'Blown' : 'Not blown') },
    ],
    rows: 6,
    results: [
      ...[0, 1, 2].map(i => ({ ask: `Power of bulb B${'₁₂₃'[i]}`, unit: 'W', from: rows => power(rows, i), true: s => s.watt[i], tol: 0.05 })),
      { ask: 'Smallest fuse that can carry all three bulbs', pick: ['0.5 A', '1 A', '2 A'], answer: s => { const I = s.watt.reduce((a, b) => a + b, 0) / 230; return I <= 0.5 ? '0.5 A' : I <= 1 ? '1 A' : '2 A'; } },
      { ask: 'Why is the fuse in the live wire?', pick: ['It uses less current there', 'A blown fuse then cuts the bulbs off from the high voltage', 'The neutral wire has no current'], answer: () => 'A blown fuse then cuts the bulbs off from the high voltage' },
    ],
    why: 'In parallel each bulb works on its own and the currents add, so more bulbs mean more current in the live wire. A short circuit has almost no resistance, so the current jumps and even the largest fuse melts at once. If the fuse were in the neutral wire, the holders would stay live after it blew.',
    trials: [
      ...[1, 2, 3].map(n => ({ set: { fuse: '1 A', S1: n === 1 ? 'On' : 'Off', S2: n === 2 ? 'On' : 'Off', S3: n === 3 ? 'On' : 'Off' } })),
      { set: { S1: 'On', S2: 'On', S3: 'Off' } }, { set: { S3: 'On' } }, { set: { fuse: '0.5 A' } }, { set: { fuse: '2 A' }, do: ['Short the wires at bulb 3'] },
    ],
    viva: [
      ['Why are bulbs at home not joined in series?', 'They would share the voltage and glow dimly, and one broken bulb would switch off all of them.'],
      ['What does the earth wire do?', 'It joins the metal body of an appliance to the ground, so a fault sends a large current to earth and blows the fuse.'],
      ['What is a miniature circuit breaker?', 'A switch that opens by itself when the current is too large. It can be reset, while a fuse must be replaced.'],
      ['Which glows brighter in this circuit, a 25 W or a 100 W bulb?', 'The 100 W bulb. Both get 230 V, but it has less resistance and takes more current.'],
    ],
  },
  {
    id: 'p12x-4',
    aim: 'Assemble a circuit that measures the current through a resistor and the voltage across it.',
    needs: ['Battery of two cells', 'Key', 'Rheostat', 'Resistor R', 'Ammeter 0 to 400 mA', 'Voltmeter 0 to 3 V', 'Connecting wires'],
    idea: 'An ammeter has a very low resistance and goes in series, so all the current passes through it. A voltmeter has a very high resistance and goes across the part. In both, current must enter at the + terminal. A rheostat works as a variable resistance only when one end of the coil and the slider are used.',
    steps: ['Look at the battery and work out which way the current flows round the circuit.', 'Put the ammeter and the voltmeter in their places.', 'Turn each meter so that its + terminal faces the + side of the battery.', 'Choose two rheostat terminals so that the slider changes the current.', 'Close the key and watch the needles. If one moves left or not at all, open the key and correct the circuit.', 'Take four readings with different slider positions and use the slope of V against I to find R.'],
    care: ['Keep the key open while you connect or change a wire.', 'An ammeter across a resistor carries far too much current and can burn out.', 'Clean the ends of the wires and make tight joints.'],
    setup: r => begin({ R: r(5, 12, 0.5), flip: r([true, false]), am: TABLE, ap: LEFT, vm: TABLE, vp: LEFT, rheo: 'A and B', key: 'Open', pos: 0 }),
    controls: [
      { key: 'am', label: 'Ammeter', options: [TABLE, SERIES, ACROSS] }, { key: 'ap', label: 'Ammeter + terminal', options: [LEFT, RIGHT] },
      { key: 'vm', label: 'Voltmeter', options: [TABLE, SERIES, ACROSS] }, { key: 'vp', label: 'Voltmeter + terminal', options: [LEFT, RIGHT] },
      { key: 'rheo', label: 'Rheostat terminals', options: ['A and B', 'B and C'] }, { key: 'key', label: 'Key K', options: ['Open', 'Closed'] }, rheo,
    ],
    draw: circuit,
    columns: [
      ...readings(s => (s.key === 'Open' ? 'Close the key.' : correct(s) || 'The circuit is not right yet. Look at both needles, the + marks and what the slider does.')),
      { key: 'ohm', label: 'V/I', unit: 'Ω', calc: r => (1000 * r.V) / r.I, dp: 1 },
    ],
    rows: 4,
    graph: { x: 'I', y: 'V', fit: 'origin' },
    results: [
      { ask: 'Resistance R', unit: 'Ω', from: (rows, line) => 1000 * line.m, true: s => s.R, tol: 0.05 },
      { ask: 'With the voltmeter in series, the current becomes', pick: ['Very large', 'A little larger', 'Almost zero'], answer: () => 'Almost zero' },
    ],
    why: 'Only one arrangement lets both meters read correctly. The voltmeter takes a tiny current of its own, less than 1 mA here, so the ammeter reads almost exactly the current in R.',
    trials: [20, 50, 80, 100].map(pos => ({ get set() { return { am: SERIES, ap: plusSide(SERIES, now.flip), vm: ACROSS, vp: plusSide(ACROSS, now.flip), rheo: 'B and C', key: 'Closed', pos }; } })),
    viva: [
      ['What happens if the ammeter is connected across the resistor?', 'It has almost no resistance, so it nearly short circuits R. A large current passes through the ammeter and can damage it.'],
      ['Why does the needle move to the left?', 'The current enters at the − terminal. Swap the two wires of that meter.'],
      ['How can a rheostat be used as a potential divider?', 'Join both ends of the coil to the battery and take the output from one end and the slider.'],
    ],
  },
  {
    id: 'p12x-5',
    aim: 'Study how the potential drop along a uniform wire changes with length when the current is steady.',
    needs: ['Uniform wire, 100 cm, on a metre scale', 'Voltmeter 0 to 3 V', 'Ammeter 0 to 500 mA', 'Rheostat, battery and key', 'Jockey'],
    idea: 'For a steady current I the drop across a length L is V = I × (resistance of that length). A uniform wire has the same resistance in every centimetre, so V grows in step with L. The slope V/L is the potential gradient. A potentiometer works on this idea.',
    steps: ['Set the current with the rheostat and then leave the slider alone.', 'Touch the wire with the jockey and read its position in the lens. The length L is counted from end A.', 'Read the voltmeter and the ammeter.', 'Repeat for six lengths spread over the whole wire.', 'Draw V against L and find the slope.'],
    care: ['Do not move the rheostat once you start, or the points will not lie on one line.', 'Tap the jockey gently. Scraping makes the wire thinner in places.', 'Keep the current small so that the wire stays cool.'],
    setup: r => ({ Rw: r(5, 10, 0.1), J: 0, pos: 40 }),
    controls: [rheo, { key: 'J', label: 'Slide the jockey', min: 0, max: 1000, step: 1 }],
    draw: (k, s) => {
      const L = spot(s), x = 60 + 5 * L, I = steady(s);
      k.wire([[116, 130], [60, 130], [60, 282]]); k.wire([[284, 130], [304, 130], [304, 226], [x, 226], [x, 250]], { color: k.C.green });
      k.wire([[560, 282], [574, 282], [574, 90], [584, 90]]); k.wire([[780, 90], [788, 90], [788, 405], [540, 405]]); k.wire([[60, 282], [30, 282], [30, 405], [118, 405]]); k.wire([[142, 405], [234, 405]]); k.wire([[266, 405], [310, 405], [310, 371], [340, 371]]);
      rheostat(k, 340, 540, 405, s.pos / 100); k.cell(130, 405); k.text('4 V battery', 130, 436, { align: 'center' }); k.key(250, 405, true); k.text('Rheostat', 440, 430, { align: 'center' });
      k.line(60, 282, 560, 282, { w: 3, color: k.C.lead }); k.scale(60, 288, 500, 0, 100, { step: 1, big: 10 }); k.text('A', 46, 264, { align: 'center', bold: true }); k.text('B', 588, 264, { align: 'center', bold: true });
      k.poly([[x, 281], [x - 7, 264], [x - 7, 244], [x + 7, 244], [x + 7, 264]], { close: true, fill: k.C.red });
      k.meter(200, 130, (I * s.Rw * L) / 100, 3, 'V', { div: 6, sub: 5, r: 70 }); k.meter(682, 90, I * 1000, 500, 'mA', { div: 5, sub: 10, r: 84 });
      k.zoom(690, 268, 72, 1, 0, 0, () => {
        k.rect(-72, 4, 144, 72, { fill: '#f5e7c8', color: null }); k.line(-72, 4, 72, 4, { w: 1 });
        for (let i = Math.ceil((L - 2) * 10); i <= (L + 2) * 10; i++) { const p = (i / 10 - L) * 44; k.line(p, 4, p, 4 + (i % 10 ? (i % 5 ? 12 : 18) : 26), { w: 1 }); if (i % 10 === 0) k.text(i / 10, p, 44, { bold: true, align: 'center' }); }
        k.line(0, -72, 0, 26, { color: k.C.red, w: 1.5 });
      });
      k.text('Scale at the jockey', 690, 358, { align: 'center' });
    },
    columns: [
      { key: 'L', label: 'Length L', unit: 'cm', read: s => near(spot(s), 0.1), tol: 0.1 },
      { key: 'V', label: 'Potential drop V', unit: 'V', read: s => near((steady(s) * s.Rw * spot(s)) / 100, 0.05), tol: 0.05 },
      { key: 'I', label: 'Current I', unit: 'mA', read: s => near(steady(s) * 1000, 5), tol: 5 },
      { key: 'g', label: 'V/L', unit: 'mV/cm', calc: r => (1000 * r.V) / r.L, dp: 1 },
    ],
    rows: 6,
    graph: { x: 'L', y: 'V', fit: 'origin' },
    results: [
      { ask: 'Potential gradient along the wire', unit: 'mV/cm', from: (rows, line) => 1000 * line.m, true: s => steady(s) * s.Rw * 10, tol: 0.05 },
      { ask: 'Resistance of the whole wire, 100 cm', unit: 'Ω', from: (rows, line) => (1e5 * line.m) / mean(rows, r => r.I), true: s => s.Rw, tol: 0.05 },
      { ask: 'If the current is made smaller, the potential gradient', pick: ['Becomes smaller', 'Stays the same', 'Becomes larger'], answer: () => 'Becomes smaller' },
    ],
    why: 'The points lie on a straight line through zero, so the drop is the same for each centimetre of the wire. If the wire had a thin part, the line would be steeper there. The voltmeter takes a very small current, which this page leaves out.',
    trials: [100, 260, 420, 580, 740, 900].map(J => ({ set: { pos: 60, J } })),
    viva: [
      ['What is a potential gradient?', 'The fall in potential for each unit length of the wire, in V/m or V/cm.'],
      ['How can you make the gradient smaller?', 'Reduce the current, or use a longer wire with the same voltage across it.'],
      ['Why must the wire be uniform?', 'Only then does each centimetre have the same resistance and the same drop.'],
      ['Why is a smaller gradient better in a potentiometer?', 'The same voltage then covers a longer length, so the length can be read with a smaller percentage error.'],
    ],
  },
  {
    id: 'p12x-6',
    aim: 'Find the fault in each circuit, repair it, and check the repair with the meters.',
    needs: ['Seven ready-made circuits, each with one fault', 'Battery of two cells', 'Key and rheostat', 'Resistor R', 'Ammeter and voltmeter'],
    idea: 'In a correct circuit the ammeter is in series, the voltmeter is across the resistor, current enters both meters at +, the cells face the same way, every joint is tight, and the rheostat uses one end of the coil and the slider. Each fault leaves its own sign on the needles.',
    steps: ['Follow the wires from the + side of the battery and look at both needles.', 'Move the rheostat slider. The current should change.', 'Decide what is wrong and press the button that repairs it. Each press counts as one change.', 'When the circuit works, write down the fault and read both meters.', 'Go to the next circuit. Repair at least five.'],
    care: ['Find the fault by looking and thinking, not by trying every button.', 'In a real lab open the key before you change a wire.', 'Each circuit here has only one fault. Real circuits can have more.'],
    setup: r => {
      const left = [...kinds], order = []; while (left.length) order.push(...left.splice(left.indexOf(r(left)), 1));
      return begin(breakIt({ R: r(5, 12, 0.5), order, flips: order.map(() => r([true, false])), n: 0, key: 'Closed', pos: 70 }));
    },
    controls: [
      rheo, ...kinds.map(f => ({ label: faults[f][0], act: s => { faults[f][1](s); s.tries++; } })),
      { label: 'Next circuit', act: s => { s.n++; breakIt(s); }, when: s => correct(s) && s.n < kinds.length - 1 },
    ],
    draw: (k, s) => { circuit(k, s); k.text(`Circuit ${s.n + 1} of ${kinds.length}`, 610, 300, { align: 'center', bold: true }); k.text(s.tries ? `Changes made: ${s.tries}` : 'No changes made yet', 610, 330, { align: 'center' }); },
    columns: [
      { key: 'n', label: 'Circuit', from: s => s.n + 1 }, { key: 'tries', label: 'Changes made', from: s => s.tries },
      { key: 'fault', label: 'Fault you found', pick: kinds, read: s => s.order[s.n], when: s => correct(s) || 'The circuit still has a fault. Repair it first.' },
      ...readings(),
    ],
    rows: 5, unique: true,
    results: [
      { ask: 'Resistance R, the same in every circuit', unit: 'Ω', from: rows => (1000 * mean(rows, r => r.V)) / mean(rows, r => r.I), true: s => s.R, tol: 0.05 },
      { ask: 'The voltmeter shows about 3 V and the ammeter shows zero. The most likely fault is', pick: ['Ammeter across R', 'Voltmeter in series', 'One cell reversed', 'Voltmeter reversed'], answer: () => 'Voltmeter in series' },
    ],
    why: 'A needle that moves left means reversed terminals. Both needles at zero mean a broken path or cells that cancel each other. A full voltmeter with no current means the voltmeter is in series. An ammeter across R makes the voltmeter fall almost to zero. If the slider does nothing, both ends of the rheostat coil are in use.',
    trials: [70, 80, 90, 100, 60].map((pos, i) => ({ set: { pos }, get do() { const fix = faults[now.order[i]][0]; return i ? ['Next circuit', fix] : [fix]; } })),
    viva: [
      ['Why do two equal cells facing opposite ways give no current?', 'Their voltages act against each other and cancel.'],
      ['How do you find a broken wire with a voltmeter?', 'Connect it across one part after another. It shows the full battery voltage across the break.'],
      ['Why does an ammeter across R make the voltmeter fall almost to zero?', 'The ammeter has almost no resistance, so nearly all the voltage drops across the rheostat instead.'],
      ['Which fault can harm a meter most?', 'An ammeter in parallel, because a very large current can pass through it.'],
    ],
  },
];
