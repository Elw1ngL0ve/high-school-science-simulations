import { clear, mix, tube, bottles, saltLab } from './salts.js';

// In several labs the trials look at `page`, the state on the page, and click like a careful student. Hidden values differ, so fixed clicks would not do.

// ---- Titration, also used by c12b ----
const FAST = 1.5, DROP = 0.05, tenth = v => Math.round(v * 10) / 10;
const best = rows => { const v = rows.map(q => q.V).sort((a, b) => a - b); let i = 0; for (let j = 1; j + 2 < v.length; j++) if (v[j + 2] - v[j] < v[i + 2] - v[i]) i = j; return v.slice(i, i + 3); };
export const titre = rows => best(rows).reduce((a, b) => a + b, 0) / best(rows).length;
export const agreeing = { ask: 'Do three of your titres agree within 0.1 mL?', pick: ['Yes', 'No, so I must do another'], answer: (s, rows) => { const v = best(rows); return v.length === 3 && v[2] - v[0] < 0.1 + 1e-6 ? 'Yes' : 'No, so I must do another'; } };

// sets are the settings of the careful runs, more are columns worked out from the volume. volume(s) is the true end point in mL. colours(s) gives the flask before (from), at (to) and well past (deep) the end point.
export const titration = ({ hidden, extra = [], info, liquid = clear, volume, colours, good = {}, sets = [good, good, good], more = [], ...lab }) => {
  let page;
  const added = s => s.used - s.start, past = s => added(s) - volume(s) + 1e-9;
  const fresh = (s, r) => { s.start = s.used = r(0, 2, 0.1); s.flow = 'shut'; s.drip = 0; };
  const drop = s => { s.used = Math.min(50, s.used + DROP); };
  function* careful() { yield 'Fresh flask'; while (past(page) < -1.2) yield 'Fast flow'; while (past(page) < 0) yield 'One drop'; }
  return {
    setup: r => { page = { ...hidden(r) }; for (const c of extra) page[c.key] = c.first; fresh(page, r); return page; },
    controls: [
      ...extra,
      { label: 'Fast flow', act: s => { s.flow = 'fast'; } }, { label: 'Drop by drop', act: s => { s.flow = 'drops'; s.drip = 0; } }, { label: 'One drop', act: s => { s.flow = 'shut'; drop(s); } },
      { label: 'Close the tap', act: s => { s.flow = 'shut'; }, when: s => s.flow !== 'shut' }, { label: 'Fresh flask', act: s => fresh(s, s.r) },
    ],
    change: s => fresh(s, s.r),
    tick: (s, dt) => {
      if (s.flow === 'fast') s.used = Math.min(50, s.used + FAST * dt);
      if (s.flow === 'drops') { s.drip += dt; if (s.drip >= 0.5) { s.drip -= 0.5; drop(s); } }
      if (s.used >= 50) s.flow = 'shut';
    },
    draw: (k, s) => {
      const c = colours(s), over = past(s), fill = over < 0 ? c.from : mix(c.to, c.deep, Math.min(1, over / 1.2)), near = Math.min(1, Math.max(0, added(s) / volume(s))) ** 8;
      k.bench(); k.stand(70, 14, 410, 178, 34); k.burette(190, 14, 280, s.used, { liquid });
      k.rect(135, 404, 110, 6, { fill: k.C.white }); k.flask(190, 404, 108, { level: 0.42, liquid: fill });
      if (s.flow === 'fast') k.line(190, 294, 190, 372, { color: liquid === clear ? k.C.water : liquid, w: 3 });
      if (s.flow === 'drops') k.circle(190, 298 + s.drip * 140, 3, { fill: liquid === clear ? k.C.water : liquid, color: k.C.soft, w: 1 });
      if (s.flow !== 'shut' && over < 0) k.ellipse(190, 376, 5 + 22 * near, 3 + 7 * near, { fill: c.to, color: null });
      k.text('Start of this run', 460, 36, { align: 'center' }); k.eyepiece(460, 144, 90, s.start, { down: true, liquid, min: 0 });
      k.text('Now', 680, 36, { align: 'center' }); k.eyepiece(680, 144, 90, s.used, { down: true, liquid, min: 0 });
      info(s).forEach((line, i) => k.text(line, 340, 278 + i * 27, { size: 16 }));
      k.text({ shut: 'Tap closed', fast: 'Fast flow', drops: 'Drop by drop' }[s.flow], 340, 278 + info(s).length * 27, { size: 16, color: k.C.ink });
      k.label('Burette', 262, 290, 199, 254); k.label('White tile', 330, 424, 246, 408, { size: 15 });
    },
    columns: [
      ...extra.map(c => ({ key: c.key, label: c.label, unit: c.unit, from: s => s[c.key] })),
      { key: 'V1', label: 'Burette at the start', unit: 'mL', read: s => tenth(s.start), tol: 0.1, when: s => (s.flow !== 'shut' ? 'Close the tap before you read the burette.' : past(s) >= 0 || 'The colour of the whole flask has not changed for good yet.') },
      { key: 'V2', label: 'Burette at the end', unit: 'mL', read: s => tenth(s.used), tol: 0.1 },
      { key: 'V', label: 'Volume used', unit: 'mL', calc: q => +(q.V2 - q.V1).toFixed(2), dp: 1 }, ...more,
    ],
    rows: sets.length,
    trials: sets.map(set => ({ set, get do() { return careful(); }, wait: 0.4 })),
    ...lab,
  };
};

// ---- Standard solutions ----
const standard = ({ name, M, solids, check, dryness, ...lab }) => {
  let page;
  const vol = s => (s.flask === '250 mL' ? 250 : 100), empty = s => { s.mass = 0; s.stage = 'weigh'; s.gap = 0.4 * vol(s); s.real = 0; };
  const add = (a, b, sign = 1) => s => { s.mass = Math.max(0, +(s.mass + sign * s.r(a, b, 0.001)).toFixed(3)); };
  const weighing = s => s.stage === 'weigh', filling = s => s.stage === 'fill';
  function* careful() {
    const need = page.target * M * vol(page) / 1000;
    for (const [gap, name] of [[0.45, 'Add a spatula'], [0.06, 'Add a pinch'], [0.004, 'Add a few grains']]) while (page.mass < need - gap) yield name;
    yield 'Dissolve and pour into the flask'; while (page.gap > 0.11 * vol(page)) yield 'Pour water'; while (page.gap > 0.2) yield 'Add a little water by dropper'; yield 'Stopper and shake';
  }
  const neck = (k, s) => {
    const y = 170 + Math.max(-18, Math.min(52, s.gap)) * 2;
    if (s.stage !== 'weigh') k.poly([[321, y - 2.5], [325, y - 0.7], [330, y], [335, y - 0.7], [339, y - 2.5], [339, 276], [321, 276]], { close: true, fill: k.C.water, color: null });
    k.line(320, 110, 320, 276); k.line(340, 110, 340, 276); k.line(316, 170, 344, 170, { color: k.C.red, w: 0.8 });
  };
  return {
    setup: r => { page = { flask: '100 mL', solid: solids[0], rinse: 0, target: r([0.08, 0.1, 0.12]) }; empty(page); return page; },
    controls: [
      { key: 'flask', label: 'Measuring flask', options: ['100 mL', '250 mL'] }, ...(solids.length > 1 ? [{ key: 'solid', label: 'Solid from', options: solids }] : []),
      { key: 'rinse', label: 'Rinses of beaker and funnel', min: 0, max: 4, step: 1 },
      { label: 'Add a spatula', act: add(0.3, 0.42), when: weighing }, { label: 'Add a pinch', act: add(0.03, 0.06), when: weighing }, { label: 'Add a few grains', act: add(0.004, 0.008), when: weighing }, { label: 'Take a little back', act: add(0.02, 0.05, -1), when: s => weighing(s) && s.mass > 0 },
      { label: 'Dissolve and pour into the flask', act: s => { s.stage = 'fill'; s.gap = 0.4 * vol(s) + s.r(2, 6, 0.5); s.real = s.mass * dryness(s) * (1 - 0.07 * 0.25 ** s.rinse); }, when: s => weighing(s) && s.mass > 0 },
      { label: 'Pour water', act: s => { s.gap = +(s.gap - 0.1 * vol(s)).toFixed(1); }, when: filling }, { label: 'Add a little water by dropper', act: s => { s.gap = +(s.gap - 0.5).toFixed(1); }, when: filling },
      { label: 'Stopper and shake', act: s => { s.stage = 'done'; s.strength = s.real / M / ((vol(s) - s.gap) / 1000); }, when: filling },
    ],
    change: (s, key) => { if (key !== 'rinse' || !weighing(s)) empty(s); },
    draw: (k, s) => {
      k.bench(); k.rect(40, 364, 150, 46, { fill: k.C.metal, r: 6 }); k.digital(115, 387, s.mass.toFixed(3), 'g', { width: 116 }); k.text('Mass weighed', 115, 428, { align: 'center', size: 15 }); k.arc(115, 306, 52, 25, 155);
      if (weighing(s) && s.mass > 0) { const n = 9 + 12 * Math.sqrt(s.mass); k.poly([[115 - n, 355], [115, 355 - n * 0.6], [115 + n, 355]], { close: true, fill: k.C.white }); }
      const full = s.stage === 'weigh' ? 0 : Math.min(1, 1 - (s.gap - 52) / 150);
      k.circle(330, 340, 66, { fill: k.C.white, color: null }); if (full) k.inside(260, 406 - 132 * full, 140, 140, () => k.circle(330, 340, 65, { fill: k.C.water, color: null })); k.circle(330, 340, 66, {});
      k.rect(321, 262, 18, 16, { fill: full > 0.95 ? k.C.water : k.C.paper, color: null }); neck(k, s); k.text(s.flask, 330, 345, { align: 'center', bold: true });
      k.label('Mark', 260, 150, 316, 170); k.label('Watch glass', 60, 300, 80, 334, { align: 'left' });
      k.text('Neck of the flask', 490, 30, { align: 'center' }); k.zoom(490, 134, 88, 5, 330, 170, () => neck(k, s));
      k.text(`Make ${s.flask} of ${s.target.toFixed(2)} M ${name}.`, 430, 262, { size: 16, bold: true });
      if (s.stage === 'done') { k.text('Check by the teacher', 690, 30, { align: 'center' }); k.eyepiece(690, 134, 88, s.strength * 200, { down: true, liquid: clear, min: 0 }); check.forEach((t, i) => k.text(t, 430, 294 + i * 24, { size: 16 })); }
    },
    columns: [
      { key: 'flask', label: 'Flask', from: s => s.flask }, ...(solids.length > 1 ? [{ key: 'solid', label: 'Solid', from: s => s.solid }] : []),
      { key: 'mass', label: 'Mass taken', unit: 'g', read: s => s.mass, tol: 0.001, when: s => s.stage === 'done' || 'Finish the solution first: dissolve, fill to the mark and shake.' },
      { key: 'level', label: 'Bottom of the meniscus', pick: ['Below the mark', 'On the mark', 'Above the mark'], read: s => (Math.abs(s.gap) < 0.25 ? 'On the mark' : s.gap > 0 ? 'Below the mark' : 'Above the mark') },
      { key: 'c', label: 'Molarity from the mass', unit: 'M', calc: q => q.mass / M / (parseInt(q.flask, 10) / 1000), dp: 4 },
      { key: 'V', label: 'Check: burette reading', unit: 'mL', read: s => tenth(s.strength * 200), tol: 0.1 },
      { key: 'c2', label: 'Molarity from the check', unit: 'M', calc: q => (q.V * 0.1) / 2 / 10, dp: 4 },
    ],
    unique: true, rows: 2,
    results: [
      { ask: `Mass of ${name} for 250 mL of the strength you were asked for`, unit: 'g', from: (rows, line, s) => s.target * M * 0.25, true: s => s.target * M * 0.25, tol: 0.005 },
      { ask: 'Molarity of your 250 mL solution, from the check', unit: 'M', from: rows => (rows.findLast(q => q.flask === '250 mL') ?? rows.at(-1)).c2, true: s => s.target, tol: 0.02 },
    ],
    trials: ['100 mL', '250 mL'].map(flask => ({ set: { flask, rinse: 3, ...(solids.length > 1 ? { solid: solids[1] } : {}) }, get do() { return careful(); } })),
    ...lab,
  };
};

// ---- Equilibria ----
const reagents = ['Iron(III) chloride', 'Potassium thiocyanate', 'Oxalic acid', 'Bottle X'], hiddenX = { thiocyanate: reagents[1], oxalic: reagents[2], water: 'Water' };
// Every tube has 1.25 mL of each solution, v mL of the extra one and water up to 17 mL. K is 138 for Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺.
const absorbed = (s, v = s.v) => {
  const what = s.reagent === 'Bottle X' ? hiddenX[s.x] : s.reagent, iron = Math.max(0, (1.25 + (what === reagents[0] ? v : 0)) * 0.0062 * s.strong - (what === reagents[2] ? v * 0.0015 : 0)) / 17, thio = ((1.25 + (what === reagents[1] ? v : 0)) * 0.0103) / 17, b = iron + thio + 1 / 138;
  return 4700 * ((b - Math.sqrt(b * b - 4 * iron * thio)) / 2);
};
const fiftieth = v => +(Math.round(v / 0.02) * 0.02).toFixed(2), red = a => mix('#f8ecc9', '#8a1020', Math.min(1, a * 1.15) ** 0.7);

const baths = ['Ice bath', 'Room temperature', 'Hot water bath'];
// Share of cobalt in the blue form. The steep power stands for four chloride ions and the strong activity of concentrated acid. ΔH is about +50 kJ/mol.
const blue = s => { const q = (Math.max(0.01, s.acid) / 7.5) ** 6 * Math.exp(6014 * (1 / 298 - 1 / (273 + s.temps[baths.indexOf(s.bath)]))); return q / (1 + q); };
const cobalt = f => (f < 0.2 ? 'Pink' : f <= 0.8 ? 'Violet' : 'Blue');
// shortcut: each colour name covers a narrow band of shades, so a tube never looks half-way between two names.
const shade = f => { const g = f < 0.2 ? f * 0.5 : f <= 0.8 ? 0.4 + (f - 0.2) / 3 : 0.9 + (f - 0.8) / 2; return g < 0.5 ? mix('#f08aa6', '#9a5cc0', g * 2) : mix('#9a5cc0', '#1f5fd6', g * 2 - 1); };

// ---- Chemical balance ----
const loads = ['Empty pans', 'Watch glass', 'Watch glass and crystals'];
const onLeft = s => [0, s.glass, s.glass + s.crystal][loads.indexOf(s.load)], onRight = s => s.g + (s.mg + s.rider) / 1000;
const rest = s => Math.max(-11, Math.min(11, s.zero - (onRight(s) - onLeft(s)) * 2000));
const pointer = s => (s.free ? Math.max(-11, Math.min(11, rest(s) + 4 * Math.exp(-s.t / 1.5) * Math.cos((2 * Math.PI * s.t) / 1.6))) : 0);
let bench; // The balance on the page, for its trials.
const weigh = load => ({ get set() { const u = Math.round(onLeft({ ...bench, load }) * 10000); return { load, g: Math.floor(u / 10000), mg: Math.floor((u % 10000) / 100) * 10, rider: (u % 100) / 10 }; }, do: ['Release the beam'], wait: 8 });
const massOf = (rows, load) => { const zero = rows.findLast(q => q.load === loads[0])?.rest ?? 0, q = rows.filter(a => a.load === load).sort((a, b) => Math.abs(a.rest - zero) - Math.abs(b.rest - zero))[0]; return q ? q.mass + (q.rest - zero) / 2000 : NaN; };

// ---- Lassaigne's test ----
const HOT = 'Red hot', PEA = 'Pea-sized piece', BOILED = 'Yes';
const has = (kind, name) => kind.toLowerCase().includes(name);
const ions = (kind, s) => {
  if (s.heat !== HOT) return {};
  const N = has(kind, 'nitrogen'), S = has(kind, 'sulphur'), Cl = has(kind, 'chlorine');
  return N && S && s.sodium !== PEA ? { SCN: true, Cl } : { CN: N, S, Cl };
};

export default [
  {
    id: 'c11b-1',
    aim: 'See how adding or removing iron(III) or thiocyanate ions shifts their equilibrium with the red complex.',
    needs: ['Very dilute solutions of iron(III) chloride, potassium thiocyanate and oxalic acid', 'Bottle X from the teacher', 'Boiling tubes of equal width', 'Burettes for each solution', 'Colorimeter'],
    idea: 'Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺. The ions are almost colourless when dilute and the complex is blood red, so the depth of red tells how much complex is present. At a fixed temperature K = [Fe(SCN)²⁺]/([Fe³⁺][SCN⁻]) stays the same, so a change in one concentration moves the others. A colorimeter measures the depth: the more light is absorbed, the deeper the colour.',
    steps: ['Read the colorimeter with no extra solution. This is the plain tube.', 'Choose a solution and the volume to add. The page adds water so that every tube holds 17 mL.', 'Wait for the colour to settle, read the dial and compare the tube with the plain one.', 'Test 2 mL and 4 mL of each solution, then test bottle X.', 'Decide which way the equilibrium moved each time.'],
    care: ['Keep the total volume the same in every tube. Otherwise dilution alone changes the colour.', 'Use very dilute solutions, or the red is too dark to compare.', 'Oxalic acid is poisonous and thiocyanate is harmful. Never use your mouth to fill a pipette, and do not add strong acid to thiocyanate.', 'The page counts one oxalic acid for each iron ion and leaves out complexes with more than one thiocyanate.'],
    setup: r => ({ reagent: reagents[0], v: 0, x: r(Object.keys(hiddenX)), strong: r(0.9, 1.1, 0.05), t: 0 }),
    controls: [{ key: 'reagent', label: 'Extra solution', options: reagents }, { key: 'v', label: 'Volume added', min: 0, max: 4, step: 1, unit: 'mL' }],
    change: s => { s.t = 0; },
    tick: (s, dt) => { s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      const plain = absorbed(s, 0), a = plain + (absorbed(s) - plain) * s.t;
      k.bench(); tube(k, 90, { was: red(plain) }, 1, 'Plain tube'); tube(k, 220, { was: red(a) }, 1, 'Your tube');
      k.rect(330, 330, 70, 60, { fill: k.C.metal, r: 6 }); k.text('Lamp', 365, 360, { align: 'center' }); k.ray([[400, 360], [470, 360]], { color: k.C.yellow, w: 4 });
      k.rect(470, 300, 60, 90, { fill: k.C.white }); k.rect(484, 310, 32, 70, { fill: red(a) }); k.text('Cell from your tube', 500, 283, { align: 'center', size: 15 }); k.ray([[530, 360], [620, 360]], { color: k.C.yellow, w: 1 + 3 * (1 - a) });
      const m = k.meter(560, 130, a, 1, 'Light absorbed', { r: 124, sub: 10 }); k.rect(620, 330, 90, 60, { fill: k.C.metal, r: 6 }); k.text('Detector', 665, 360, { align: 'center' }); k.wire([[710, 360], [740, 360], [740, m.right[1]], m.right]);
    },
    columns: [
      { key: 'reagent', label: 'Extra solution', from: s => s.reagent }, { key: 'v', label: 'Volume added', unit: 'mL', from: s => s.v },
      { key: 'a', label: 'Light absorbed', read: s => fiftieth(absorbed(s)), tol: 0.02, when: s => s.t >= 1 || 'Wait for the colour to settle.' },
      { key: 'seen', label: 'Red colour against the plain tube', pick: ['Deeper', 'The same', 'Lighter'], read: s => { const d = absorbed(s) - absorbed(s, 0); return Math.abs(d) < 0.01 ? 'The same' : d > 0 ? 'Deeper' : 'Lighter'; } },
    ],
    unique: true, rows: 8,
    results: [
      { ask: 'Adding more iron(III) or thiocyanate moves the equilibrium', pick: ['Forward, to the red complex', 'Backward, to the separate ions', 'Neither way'], answer: () => 'Forward, to the red complex' },
      { ask: 'Oxalic acid changes the colour because it', pick: ['Takes away iron(III) ions, so the complex breaks up', 'Takes away thiocyanate ions, so more complex forms', 'Speeds up both reactions', 'Warms the solution'], answer: () => 'Takes away iron(III) ions, so the complex breaks up' },
      { ask: 'What is in bottle X?', pick: [reagents[1], reagents[2], 'Water'], answer: s => hiddenX[s.x] },
    ],
    why: 'Adding either ion makes more red complex, and removing iron(III) with oxalic acid makes the red fade. The equilibrium always moves so as to undo part of the change, but K does not change because the temperature is the same.',
    trials: [[0, 0], [0, 2], [0, 4], [1, 2], [1, 4], [2, 2], [2, 4], [3, 2], [3, 4]].map(([i, v]) => ({ set: { reagent: reagents[i], v }, wait: 2 })),
    viva: [
      ['Why is water added to the tubes?', 'To keep the total volume the same, so that only the added ion changes the colour and not dilution.'],
      ['Does K change when you add more thiocyanate?', 'No. K depends only on temperature. The concentrations change until their ratio is K again.'],
      ['Has all the iron been used when the colour stops changing?', 'No. Both reactions still go on at equal rates, and free iron ions remain. That is why more thiocyanate makes it redder.'],
      ['Why does oxalic acid make the red colour lighter?', 'Oxalate ions hold iron(III) in a more stable complex, so the free iron falls and the red complex breaks up.'],
    ],
  },
  {
    id: 'c11b-2',
    aim: 'Study how chloride ions and temperature shift the equilibrium between pink and blue cobalt ions.',
    needs: ['Cobalt(II) chloride solution', 'Concentrated hydrochloric acid and water in burettes', 'Boiling tubes', 'Ice bath and hot water bath', 'Thermometer'],
    idea: '[Co(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CoCl₄]²⁻ + 6H₂O. The ion on the left is pink and the one on the right is blue. A mixture of the two looks violet. If heating makes a tube more blue, the change from pink to blue takes in heat.',
    steps: ['Choose how much concentrated hydrochloric acid to add. Water makes up the rest, so each tube holds 12 mL.', 'Choose a bath and wait until the tube reaches its temperature.', 'Read the thermometer and match the tube with the three colours at the side.', 'Try different volumes of acid at room temperature.', 'Then keep the acid the same and change only the bath.'],
    care: ['Concentrated hydrochloric acid burns skin and gives choking fumes. Wear goggles and gloves and work in a fume cupboard.', 'Cobalt salts are poisonous. Wash your hands and don\'t pour the solution into the sink.', 'Change one thing at a time.', 'The page shows clear pink, violet and blue. Real tubes also show shades in between.'],
    setup: r => ({ acid: 0, bath: baths[1], temps: [r(2, 6, 2), r(24, 28, 2), r(72, 80, 2)], t: 0 }),
    controls: [{ key: 'acid', label: 'Concentrated HCl', min: 0, max: 10, step: 2, unit: 'mL' }, { key: 'bath', label: 'Bath', options: baths }],
    change: s => { s.t = 0; },
    tick: (s, dt) => { s.t = Math.min(1, s.t + dt / 2.5); },
    draw: (k, s) => {
      const T = s.temps[baths.indexOf(s.bath)], now = s.temps[1] + (T - s.temps[1]) * s.t, at = blue({ ...s, bath: baths[1] });
      k.bench(); k.beaker(210, 400, 230, 190, { level: 0.85, liquid: s.bath === baths[0] ? '#cfe3ee' : k.C.water });
      if (s.bath === baths[0]) for (const [x, y] of [[112, 250], [142, 262], [118, 290], [262, 252], [292, 268], [270, 296]]) k.rect(x, y, 24, 22, { fill: k.C.white, w: 1, r: 3 });
      if (s.bath === baths[2]) for (const x of [120, 150, 270, 300]) k.poly([[x, 200], [x + 6, 186], [x - 4, 172], [x + 4, 156]], { color: k.C.soft, w: 1.5 });
      k.tube(210, 385, 290, { r: 34, level: 0.55, liquid: mix(shade(at), shade(blue(s)), s.t) }); k.thermometer(420, 24, 376, now, 0, 100, { step: 2, big: 20 });
      k.label('Cobalt solution', 330, 60, 246, 240, { align: 'left', size: 15 }); k.text(s.bath, 210, 430, { align: 'center' });
      k.text('Match the colour', 650, 70, { align: 'center' }); [['Pink', 0.05], ['Violet', 0.5], ['Blue', 0.95]].forEach(([n, f], i) => k.tube(570 + i * 80, 270, 160, { r: 24, level: 0.7, liquid: shade(f), label: n }));
    },
    columns: [
      { key: 'acid', label: 'Concentrated HCl', unit: 'mL', from: s => s.acid }, { key: 'bath', label: 'Bath', from: s => s.bath },
      { key: 'T', label: 'Temperature', unit: '°C', read: s => s.temps[baths.indexOf(s.bath)], tol: 2, when: s => s.t >= 1 || 'Wait until the thermometer stops moving.' },
      { key: 'seen', label: 'Colour', pick: ['Pink', 'Violet', 'Blue'], read: s => cobalt(blue(s)) },
    ],
    unique: true, rows: 7,
    results: [
      { ask: 'More chloride ions move the equilibrium towards the', pick: ['Blue ion', 'Pink ion', 'Neither'], answer: () => 'Blue ion' },
      { ask: 'The change from pink to blue is', pick: ['Endothermic', 'Exothermic', 'Neither'], answer: () => 'Endothermic' },
      { ask: 'Adding water to a blue tube turns it', pick: ['Pink', 'Deeper blue', 'Green'], answer: () => 'Pink' },
    ],
    why: 'More chloride pushes the reaction to the blue ion, and more water pushes it back to pink. Heating also favours blue, so the forward reaction takes in heat. Heating changes K itself, but adding chloride does not.',
    trials: [[0, 1], [4, 1], [6, 1], [8, 1], [10, 1], [8, 0], [6, 2], [8, 2], [4, 0]].map(([acid, i]) => ({ set: { acid, bath: baths[i] }, wait: 3 })),
    viva: [
      ['Which change alters K, more acid or more heat?', 'Heat. K depends on temperature only.'],
      ['Why does a tube in ice turn pink?', 'Cooling favours the reaction that gives out heat, which here is the one from blue to pink.'],
      ['How does cobalt chloride paper show the presence of water?', 'The dry paper is blue. Water forms the pink ion with six water molecules.'],
    ],
  },
  {
    id: 'c11b-3',
    aim: 'Weigh a sample of crystals to a fraction of a milligram with a chemical balance, using weighing by difference.',
    needs: ['Chemical balance in a glass case', 'Box of weights with forceps', 'Fractional weights from 10 mg to 500 mg', 'Rider', 'Watch glass and crystals'],
    idea: 'The balance compares masses on two equal arms. The pointer of an empty balance rests at its own zero point, which is often not the middle of the scale. The masses are equal when the pointer comes back to this zero point. Here 1 mg moves the pointer by 2 divisions, and the pointer swings away from the heavier pan. Mass of crystals = (glass and crystals) − (glass).',
    steps: ['Leave the pans empty with the weights and rider at zero. Release the beam and read the zero point.', 'Put the watch glass on the left pan. Add gram weights until one more gram would be too much.', 'Do the same with the milligram weights, then move the rider until the pointer rests at the zero point.', 'Read the rest point and write it down.', 'Repeat with the crystals on the watch glass, and subtract.'],
    care: ['Change weights only when the beam is arrested. This page arrests the beam by itself whenever you change something.', 'Hold weights with forceps. Sweat and dust change their mass.', 'Never weigh hot, wet or corrosive things straight on the pan.', 'Close the glass case while the pointer swings, because moving air disturbs it.'],
    setup: r => (bench = { load: loads[0], g: 0, mg: 0, rider: 0, free: false, t: 0, zero: r(-2, 2, 0.5), glass: r(12, 22, 0.0002), crystal: r(3, 8, 0.0002) }),
    controls: [
      { key: 'load', label: 'Left pan', options: loads }, { key: 'g', label: 'Gram weights', min: 0, max: 40, step: 1, unit: 'g' }, { key: 'mg', label: 'Milligram weights', min: 0, max: 990, step: 10, unit: 'mg' }, { key: 'rider', label: 'Rider', min: 0, max: 10, step: 0.2, unit: 'mg' },
      { label: 'Release the beam', act: s => { s.free = true; s.t = 0; }, when: s => !s.free },
    ],
    change: s => { s.free = false; s.t = 0; },
    tick: (s, dt) => { if (s.free) s.t = Math.min(9, s.t + dt); },
    draw: (k, s) => {
      const v = pointer(s), a = k.rad(-v * 0.4), cx = 220, y = 80, arm = 145, end = d => [cx + d * arm * Math.cos(a), y + d * arm * Math.sin(a)];
      k.bench(); k.rect(cx - 6, y, 12, 320, { fill: k.C.metal }); k.rect(cx - 80, 398, 160, 12, { fill: k.C.wood }); k.line(...end(-1), ...end(1), { w: 7, color: k.C.brass });
      for (const d of [-1, 1]) { const [x, top] = end(d); k.line(x, top, x - 52, 290, { w: 1 }); k.line(x, top, x + 52, 290, { w: 1 }); k.rect(x - 60, 290 + top - y, 120, 7, { fill: k.C.metal }); }
      const [lx, ly] = end(-1), [rx, ry] = end(1), pan = 290 - y;
      if (s.load !== loads[0]) k.arc(lx, ly + pan - 42, 44, 25, 155, { w: 3 });
      if (s.load === loads[2]) for (const d of [-18, -6, 7, 19]) k.poly([[lx + d - 7, ly + pan - 5], [lx + d - 2, ly + pan - 15], [lx + d + 6, ly + pan - 5]], { close: true, fill: '#6db9e8', w: 1 });
      let left = s.g, x = rx - 55; for (const w of [20, 10, 5, 2, 2, 1]) if (left >= w) { left -= w; const h = 18 + w * 1.6; k.weight(x + 9, ry + pan - h, 18, h, w, { }); x += 19; }
      left = s.mg; x = rx - 52; for (const w of [500, 200, 200, 100, 50, 20, 20, 10]) if (left >= w) { left -= w; k.rect(x, ry + pan + 9, 10, 5, { fill: k.C.white, w: 1 }); x += 13; }
      const px = cx + (d => d * arm)(s.rider / 10); k.poly([[px - 4, y + (px - cx) * Math.tan(a) + 6], [px, y + (px - cx) * Math.tan(a) - 9], [px + 4, y + (px - cx) * Math.tan(a) + 6]], { color: k.C.red });
      k.line(cx, y, cx - 270 * Math.sin(a), y + 270 * Math.cos(a), { color: k.C.red, w: 3 }); k.rect(cx - 36, 352, 72, 14, { fill: '#f5e7c8' });
      k.text('Pointer scale, magnified', 610, 60, { align: 'center' }); const at = k.scale(440, 150, 340, -10, 10, { step: 1, big: 5 }); k.poly([[at(v) - 5, 90], [at(v), 148], [at(v) + 5, 90]], { close: true, fill: k.C.red, color: null });
      k.text(s.free ? 'Beam free' : 'Beam arrested', 610, 220, { align: 'center', color: k.C.ink }); k.label('Rider', 430, 36, px + 6, y - 8); k.label('Fractional weights', 470, 330, rx + 48, ry + pan + 12, { size: 16 });
      k.text('1 mg moves the pointer 2 divisions.', 610, 260, { align: 'center', size: 16 });
    },
    columns: [
      { key: 'load', label: 'On the left pan', from: s => s.load }, { key: 'g', label: 'Weights', unit: 'g', from: s => s.g }, { key: 'mg', label: 'Small weights', unit: 'mg', from: s => s.mg }, { key: 'rider', label: 'Rider', unit: 'mg', from: s => s.rider },
      { key: 'rest', label: 'Rest point', unit: 'div', read: s => Math.round(rest(s) * 2) / 2, tol: 0.5, when: s => (!s.free ? 'Release the beam first.' : Math.abs(rest(s)) > 10 ? 'The pointer is off the scale. Change the weights.' : s.t >= 7 || 'Wait until the pointer stops swinging.') },
      { key: 'mass', label: 'Total of the weights', unit: 'g', calc: q => q.g + (q.mg + q.rider) / 1000, dp: 4 },
    ],
    rows: 3,
    results: [
      { ask: 'Mass of the crystals', unit: 'g', from: rows => massOf(rows, loads[2]) - massOf(rows, loads[1]), true: s => s.crystal, tol: 0.001 },
      { ask: 'If the pointer rests to the left of the zero point, the heavier pan is the', pick: ['Right pan', 'Left pan', 'Neither'], answer: () => 'Right pan' },
    ],
    why: 'Subtracting two weighings removes the mass of the watch glass and most of the fixed errors. The rider lets you weigh to 0.2 mg, which small weights could not do.',
    trials: loads.map(weigh),
    viva: [
      ['Why is the zero point found first?', 'The pointer of an empty balance may not rest at the middle, so equal masses bring it back to its own zero point and not to 0.'],
      ['What is the rider?', 'A small loop of wire on the marked beam. Moving it along the arm acts like adding up to 10 mg.'],
      ['Why must the beam be arrested while you change weights?', 'The beam rests on a sharp agate edge. A jerk can chip it and spoil the balance.'],
      ['Why is a hot dish never weighed?', 'Warm air rises around it and pushes the pan up, so it seems too light.'],
    ],
  },
  standard({
    id: 'c11b-4', name: 'oxalic acid', M: 126, solids: ['Bottle'], dryness: () => 1, check: ['10.0 mL of your solution was titrated with', '0.100 M sodium hydroxide. Read the burette.'],
    aim: 'Prepare a standard solution of oxalic acid of a given molarity by weighing.',
    needs: ['Pure oxalic acid crystals', 'Balance reading 0.001 g', 'Watch glass and spatula', 'Beaker, funnel and glass rod', 'Measuring flasks of 100 mL and 250 mL', 'Distilled water and dropper'],
    idea: 'A standard solution has an exactly known strength. The crystals are H₂C₂O₄·2H₂O, so 1 mol weighs 126 g, water of crystallisation included. Mass needed = molarity × volume in litres × 126. To check the solution, 10.0 mL of it is titrated with 0.100 M sodium hydroxide: one mole of the acid takes two moles of the base.',
    steps: ['Read the strength you must prepare, and work out the mass for the 100 mL flask.', 'Choose how many times to rinse the beaker and funnel into the flask.', 'Add crystals until the balance shows the mass you need. Note the reading.', 'Dissolve and pour into the flask. Pour water until just below the mark, then use the dropper.', 'Stop when the bottom of the meniscus touches the mark, then stopper and shake.', 'Read the check burette, and repeat with the 250 mL flask.'],
    care: ['Oxalic acid is poisonous. Do not touch your mouth, never use your mouth to fill a pipette, and wash your hands.', 'Rinse the beaker and funnel at least three times. Acid left behind makes the solution weaker.', 'If water goes above the mark you must start again. Taking some out also takes out acid.', 'Read the mark with your eye level with it.'],
    why: 'Oxalic acid can be a primary standard because it is pure, does not change in air and has a known formula. If the check gives less than the mass does, some acid was lost while pouring or too much water went in.',
    viva: [
      ['Why is the molar mass 126 and not 90?', 'The crystals contain two water molecules for each molecule of acid, and that water is weighed too.'],
      ['Why can\'t sodium hydroxide be used to make a standard solution by weighing?', 'Its pellets take up water and carbon dioxide from the air, so the mass is not pure sodium hydroxide.'],
      ['What happens to the molarity if you go above the mark?', 'It falls, because the same amount of acid is in a larger volume.'],
      ['Why is the funnel rinsed into the flask?', 'Drops on the glass hold some acid, and all the weighed acid must reach the flask.'],
    ],
  }),
  titration({
    id: 'c11b-5',
    aim: 'Find the strength of a sodium hydroxide solution by titrating it against a standard solution of oxalic acid.',
    needs: ['0.100 M oxalic acid', 'Sodium hydroxide solution of unknown strength', 'Burette with stand', '10 mL pipette with bulb', 'Conical flask and white tile', 'Phenolphthalein and methyl orange'],
    idea: 'H₂C₂O₄ + 2NaOH → Na₂C₂O₄ + 2H₂O. At the end point the moles of base are twice the moles of acid, so M(base) = 2 × 0.100 × 10.0 / V. A weak acid and a strong base give a basic solution at the end, so the indicator must change colour in the basic range.',
    steps: ['Choose the indicator and take a fresh flask with 10.0 mL of the acid.', 'Read the burette at the start.', 'Run the base in fast at first. Close the tap when the colour takes longer to go away.', 'Finish drop by drop, until the first faint colour of the whole flask stays.', 'Read the burette again and write down both readings.', 'Repeat until three volumes agree within 0.1 mL.'],
    care: ['Sodium hydroxide burns skin and eyes. Wear goggles and wash off spills at once. Oxalic acid is poisonous.', 'Fill pipettes with a bulb, never with your mouth.', 'Read the bottom of the meniscus with your eye at its level.', 'One fast second adds more than 1 mL, so slow down in good time.'],
    hidden: r => ({ M: r(0.15, 0.19, 0.002) }), extra: [{ key: 'indicator', label: 'Indicator', options: ['Methyl orange', 'Phenolphthalein'], first: 'Methyl orange' }], good: { indicator: 'Phenolphthalein' },
    info: s => ['Flask: 10.0 mL of 0.100 M oxalic acid', 'Burette: sodium hydroxide', `Indicator: ${s.indicator.toLowerCase()}`],
    // Methyl orange turns yellow near pH 4.4, when only about half of the second hydrogen has reacted.
    volume: s => ((2 * 0.1 * 10) / s.M) * (s.indicator === 'Phenolphthalein' ? 1 : 0.78),
    colours: s => (s.indicator === 'Phenolphthalein' ? { from: clear, to: '#f3b9d6', deep: '#d6338f' } : { from: '#e8694a', to: '#f0b23a', deep: '#f5cf3d' }),
    results: [
      agreeing,
      { ask: 'Molarity of the sodium hydroxide', unit: 'M', from: rows => 2 / titre(rows), true: s => s.M, tol: 0.02 },
      { ask: 'Strength of the sodium hydroxide (molar mass 40)', unit: 'g/L', from: rows => 80 / titre(rows), true: s => s.M * 40, tol: 0.02 },
    ],
    why: 'The volume of base is measured against an acid of known strength, so its own strength follows from the equation. Methyl orange changes before all the acid has reacted, so it gives too small a volume and a strength that is too high.',
    viva: [
      ['Why is phenolphthalein right for this titration?', 'It changes between about pH 8 and 10, and the solution of sodium oxalate at the end point is slightly basic.'],
      ['Why does the pink colour fade after a minute or two?', 'Carbon dioxide from the air dissolves and removes the small excess of base.'],
      ['Why is the flask not rinsed with oxalic acid?', 'Extra acid would stay in it, and the volume of base would come out too large.'],
      ['Why is the burette rinsed with the base first?', 'Drops of water left inside would dilute the base.'],
    ],
  }),
  standard({
    id: 'c11b-6', name: 'sodium carbonate', M: 106, solids: ['An open jar', 'The oven, cooled in a desiccator'], dryness: s => (s.solid === 'An open jar' ? 0.9 : 1), check: ['10.0 mL of your solution was titrated with', '0.100 M hydrochloric acid. Read the burette.'],
    aim: 'Prepare a standard solution of sodium carbonate of a given molarity by weighing.',
    needs: ['Anhydrous sodium carbonate', 'Oven and desiccator', 'Balance reading 0.001 g', 'Watch glass and spatula', 'Beaker, funnel and glass rod', 'Measuring flasks of 100 mL and 250 mL', 'Distilled water and dropper'],
    idea: 'Anhydrous sodium carbonate, Na₂CO₃, has a molar mass of 106 g/mol. Mass needed = molarity × volume in litres × 106. It must be dry, because water taken up from the air adds mass but no carbonate. To check the solution, 10.0 mL is titrated with 0.100 M hydrochloric acid: one mole of carbonate takes two moles of acid.',
    steps: ['Choose where to take the solid from, and work out the mass you need.', 'Choose how many times to rinse the beaker and funnel.', 'Weigh the solid on the watch glass and note the reading.', 'Dissolve and pour into the flask, then fill until just below the mark.', 'Bring the meniscus to the mark with the dropper, stopper and shake.', 'Read the check burette and repeat with the 250 mL flask. You can also try the other solid.'],
    care: ['Heat the solid at about 270 °C, cool it in a desiccator and weigh it quickly.', 'Add the solid to warm water while stirring. It can set into hard lumps.', 'Sodium carbonate irritates the eyes, so wear goggles.', 'Here the open jar holds a solid with 10% water. A real jar can hold more or less.'],
    why: 'The two molarities agree when the solid is dry, everything is rinsed in and the flask is filled to the mark. Damp solid gives a check value about 10% lower, because part of the mass was water.',
    viva: [
      ['Why is the solid cooled in a desiccator?', 'A hot solid takes up moisture as it cools in open air, and a warm dish gives a wrong mass.'],
      ['What mass of Na₂CO₃ makes 250 mL of 0.1 M solution?', '0.1 × 0.25 × 106 = 2.65 g.'],
      ['Is the solution acidic, neutral or basic?', 'Basic. Carbonate ions take hydrogen ions from water and leave hydroxide ions.'],
      ['Why should the solution be used fresh?', 'It slowly takes up carbon dioxide and attacks glass, so its strength drifts.'],
    ],
  }),
  titration({
    id: 'c11b-7',
    aim: 'Find the strength of dilute hydrochloric acid by titrating it against a standard solution of sodium carbonate.',
    needs: ['0.100 M sodium carbonate', 'Hydrochloric acid of unknown strength', 'Burette with stand', '10 mL pipette with bulb', 'Conical flask and white tile', 'Methyl orange and phenolphthalein'],
    idea: 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂. The acid reacts in two steps: carbonate first becomes hydrogencarbonate, then carbon dioxide. Methyl orange changes after both steps, so M(acid) = 2 × 0.100 × 10.0 / V.',
    steps: ['Choose the indicator and take a fresh flask with 10.0 mL of sodium carbonate.', 'Read the burette at the start.', 'Run the acid in fast at first and swirl. Slow down when the new colour takes longer to go away.', 'Finish drop by drop, and stop when the whole flask first keeps the new colour.', 'Read the burette again and write down both readings.', 'Repeat until three volumes agree within 0.1 mL.'],
    care: ['Hydrochloric acid burns skin and eyes. Wear goggles and wash off spills with plenty of water.', 'Fill pipettes with a bulb, never with your mouth.', 'Swirl well near the end so that carbon dioxide leaves the solution.', 'Look at the flask against a white tile. The change from yellow to orange is small.'],
    hidden: r => ({ M: r(0.14, 0.18, 0.002) }), extra: [{ key: 'indicator', label: 'Indicator', options: ['Phenolphthalein', 'Methyl orange'], first: 'Phenolphthalein' }], good: { indicator: 'Methyl orange' },
    info: s => ['Flask: 10.0 mL of 0.100 M sodium carbonate', 'Burette: hydrochloric acid', `Indicator: ${s.indicator.toLowerCase()}`],
    volume: s => ((2 * 0.1 * 10) / s.M) * (s.indicator === 'Methyl orange' ? 1 : 0.5),
    colours: s => (s.indicator === 'Methyl orange' ? { from: '#f7d64a', to: '#f0923c', deep: '#e2503f' } : { from: '#e2559f', to: '#e6eff3', deep: clear }),
    results: [
      agreeing,
      { ask: 'Molarity of the hydrochloric acid', unit: 'M', from: rows => 2 / titre(rows), true: s => s.M, tol: 0.02 },
      { ask: 'Strength of the hydrochloric acid (molar mass 36.5)', unit: 'g/L', from: rows => 73 / titre(rows), true: s => s.M * 36.5, tol: 0.02 },
    ],
    why: 'Two moles of acid react with each mole of carbonate. Phenolphthalein loses its colour after the first step only, so it gives half the volume and makes the acid seem twice as strong.',
    viva: [
      ['Why is methyl orange used here?', 'At the end the solution holds dissolved carbon dioxide, which is slightly acidic, and methyl orange changes between about pH 3.1 and 4.4.'],
      ['What would phenolphthalein show?', 'It becomes colourless when carbonate has turned into hydrogencarbonate, at half the full volume.'],
      ['Why is hydrochloric acid not a primary standard?', 'It is a solution of a gas, and its strength changes as the gas escapes.'],
      ['Why is only a drop or two of indicator used?', 'Indicators are weak acids or bases themselves, so a lot of it would use up some of the acid or base.'],
    ],
  }),
  saltLab('c11b-8', false),
  bottles({
    id: 'c11b-9',
    aim: 'Detect nitrogen, sulphur and chlorine in organic compounds with a sodium fusion extract.',
    needs: ['Organic samples A, B and C', 'Clean sodium metal under oil', 'Fusion tubes, tongs and burner', 'China dish and distilled water', 'Iron(II) sulphate and dilute sulphuric acid', 'Sodium nitroprusside, lead acetate, nitric acid and silver nitrate'],
    idea: 'In organic compounds these elements are held by covalent bonds, so they do not give ion tests. Fusion with hot sodium turns nitrogen (with carbon) into cyanide, sulphur into sulphide and chlorine into chloride. If there is too little sodium, nitrogen and sulphur come out together as thiocyanate, SCN⁻.',
    steps: ['Choose the size of the sodium piece and how strongly to heat the fusion tube.', 'Choose whether to boil the extract with nitric acid before the silver nitrate test.', 'Do all four tests on sample A and write down what you see.', 'Do the same for samples B and C.', 'If a result looks odd, change the sodium, the heating or the boiling and test again.', 'Decide which elements each sample has.'],
    care: ['Sodium catches fire with water. Hold it with dry tongs, dry it with filter paper and keep the rest under oil.', 'Wear goggles and a face shield. The red-hot tube breaks when it is dropped into water in a china dish covered with wire gauze.', 'The extract contains cyanide. Never add acid to it outside a fume cupboard, because hydrogen cyanide gas can kill.', 'Boil with nitric acid before silver nitrate. Cyanide and sulphide also form solids with silver.', 'The samples here have no bromine or iodine. These would give yellow solids with silver nitrate.'],
    kinds: ['None of the three', 'Nitrogen only', 'Sulphur only', 'Chlorine only', 'Nitrogen and sulphur', 'Nitrogen and chlorine'], ask: 'Elements found in sample',
    extra: [{ key: 'sodium', label: 'Sodium', options: ['Tiny chip', PEA] }, { key: 'heat', label: 'Fusion tube', options: ['Warm only', HOT] }, { key: 'boil', label: 'Boiled with nitric acid', options: ['No', BOILED] }], begin: { sodium: 'Tiny chip', heat: 'Warm only', boil: 'No' },
    side: (k, s) => { k.burner(310, 410, true); k.tube(310, 330, 92, { r: 13, level: 0.35, liquid: s.heat === HOT ? '#e8562a' : '#cfc8bb' }); k.text('Fusion tube', 310, 218, { align: 'center', size: 15 }); },
    looks: { 'No change': {}, 'Deep blue solid': { solid: '#17338f', liquid: '#5d7fc4' }, 'Blood red solution': { liquid: '#a3142a' }, 'Violet solution': { liquid: '#8a4bb5' }, 'Black solid': { solid: '#25211f' }, 'White solid': { solid: '#ffffff' } },
    tests: {
      'Iron(II) sulphate, then acid': { how: 'Boil the extract with iron(II) sulphate, cool, and make it acidic with sulphuric acid.', was: '#d3e6d0', see: (c, s) => (ions(c, s).CN ? 'Deep blue solid' : ions(c, s).SCN ? 'Blood red solution' : 'No change') },
      'Sodium nitroprusside': { how: 'Add a few drops of sodium nitroprusside to the extract.', see: (c, s) => (ions(c, s).S ? 'Violet solution' : 'No change') },
      'Lead acetate': { how: 'Make the extract acidic with acetic acid and add lead acetate.', see: (c, s) => (ions(c, s).S ? 'Black solid' : 'No change') },
      'Silver nitrate': { how: 'Add dilute nitric acid and silver nitrate to the extract.', see: (c, s) => { const q = ions(c, s); return s.boil !== BOILED && q.S ? 'Black solid' : q.Cl || (s.boil !== BOILED && (q.CN || q.SCN)) ? 'White solid' : 'No change'; } },
    },
    rows: 9,
    why: 'A deep blue solid shows nitrogen, violet with nitroprusside shows sulphur, and a white solid with silver nitrate after boiling with nitric acid shows chlorine. A blood red colour in the first test means that nitrogen and sulphur are both present and more sodium was needed.',
    trials: ['A', 'B', 'C'].flatMap(sample => ['Iron(II) sulphate, then acid', 'Sodium nitroprusside', 'Lead acetate', 'Silver nitrate'].map(test => ({ set: { sample, test, sodium: PEA, heat: HOT, boil: BOILED }, do: ['Do the test'], wait: 2 }))),
    viva: [
      ['Why is sodium used for the fusion?', 'It is very reactive and its salts dissolve in water, so the ions pass into the extract.'],
      ['What is the blue solid in the nitrogen test?', 'Prussian blue, iron(III) hexacyanoferrate(II). Some iron(II) is oxidised by air while boiling, and gives the iron(III) needed.'],
      ['Why does hydrazine fail the nitrogen test?', 'It has no carbon, so cyanide cannot form.'],
      ['Why is the extract boiled with nitric acid before silver nitrate?', 'It drives off cyanide and sulphide, which would give a white or black solid with silver ions.'],
      ['How do you know that the white solid is silver chloride?', 'It dissolves in ammonia solution.'],
    ],
  }),
];
