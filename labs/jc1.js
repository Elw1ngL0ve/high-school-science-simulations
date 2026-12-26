import { fit } from '../src/engine.js';

const f = (x, n = 4) => String(+x.toPrecision(n)).replace('-', '−');
const sci = (x, n = 3) => { const [m, e] = x.toExponential(n - 1).split('e'); return `${m} × 10${String(+e).replace(/[-\d]/g, d => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(d)])}`; };
const signed = x => (x < 0 ? `− ${f(-x)}` : `+ ${f(x)}`);
const say = (...steps) => steps.join('\n');
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const near = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r(0, i, 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// jc1-1: molar mass and the number of H⁺ ions one atom uses up.
const metals = { Magnesium: [24.3, 2], Aluminium: [27, 3], Iron: [55.8, 2], Zinc: [65.4, 2] };
const molar = 24.63; // mL of dry gas per mmol at 27 °C and 1 atm
const enough = s => (s.c * 20 / metals[s.metal][1]) * metals[s.metal][0]; // mg of metal that uses up 20 mL of acid
const gas = s => (Math.min(s.mass, enough(s)) / metals[s.metal][0]) * (metals[s.metal][1] / 2) * molar;

// jc1-2: one-electron atoms, lines that end on level 2, in nm.
const RH = 1.09678e7, wave = (n, Z = 1) => 1e9 / (RH * Z * Z * (1 / 4 - 1 / (n * n)));
const lineColor = { 3: '#e8322e', 4: '#38c6e8', 5: '#5a63f2', 6: '#8a4fe0', 7: '#7b43c4', 8: '#6c3aac' };
// A level scale through a small window, with the cross-wire on value.
const window = (k, x, y, w, value, step, big, px, color) => {
  k.rect(x, y, w, 72, { fill: k.C.white });
  k.inside(x, y, w, 72, () => {
    const mid = x + w / 2, n = Math.ceil(w / 2 / px) + 1, from = Math.round(value / step), per = Math.round(big / step);
    k.rect(mid - 3, y, 6, 15, { fill: color, color: null });
    for (let i = from - n; i <= from + n; i++) {
      const p = mid + ((i * step - value) / step) * px, main = i % per === 0;
      k.line(p, y + 72, p, y + (main ? 42 : i % (per / 2) === 0 ? 50 : 57), { w: 1.3 }); if (main) k.text(f(i * step), p, y + 28, { size: 15, align: 'center' });
    }
    k.line(mid, y + 38, mid, y + 72, { color: k.C.red, w: 1.5 });
  });
};

// jc1-3: outer electrons of the centre atom, shape, and the direction of every bond.
const ring = (n, z = 0) => Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n, R = Math.sqrt(1 - z * z); return [R * Math.cos(a), R * Math.sin(a), z]; });
const lean = (axial, open) => { const a = Math.cos((axial * Math.PI) / 180) / Math.cos((open * Math.PI) / 360), c = Math.sqrt(1 - a * a); return [[a, 0, c], [a, 0, -c]]; };
const pair = angle => { const h = (angle * Math.PI) / 360; return [[Math.cos(h), Math.sin(h), 0], [Math.cos(h), -Math.sin(h), 0]]; };
const up = [0, 0, 1], down = [0, 0, -1];
const models = {
  'BeF₂': [2, 'Linear', [up, down]], 'BF₃': [3, 'Trigonal planar', ring(3)], 'CF₄': [4, 'Tetrahedral', [up, ...ring(3, -1 / 3)]], 'NF₃': [5, 'Trigonal pyramidal', ring(3, -0.437)],
  'OF₂': [6, 'Bent', pair(103)], 'PF₅': [5, 'Trigonal bipyramidal', [up, down, ...ring(3)]], 'SF₄': [6, 'See-saw', [...lean(87.8, 101.6), ...pair(101.6)]], 'ClF₃': [7, 'T-shaped', [...lean(87.5, 0), [1, 0, 0]]],
  'XeF₂': [8, 'Linear', [up, down]], 'SF₆': [6, 'Octahedral', [up, down, ...ring(4)]], 'BrF₅': [7, 'Square pyramidal', [up, ...ring(4, 0.0906)]], 'XeF₄': [8, 'Square planar', ring(4)],
};
const shapes = ['Linear', 'Trigonal planar', 'Bent', 'Tetrahedral', 'Trigonal pyramidal', 'Trigonal bipyramidal', 'See-saw', 'T-shaped', 'Octahedral', 'Square pyramidal', 'Square planar'];
const unknowns = ['BF₃', 'NF₃', 'ClF₃', 'CF₄', 'SF₄', 'XeF₄', 'PF₅', 'BrF₅'];
const smallest = bonds => { let c = -1; bonds.forEach((a, i) => bonds.slice(0, i).forEach(b => { c = Math.max(c, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]); })); return (Math.acos(Math.max(-1, c)) * 180) / Math.PI; };
const lonePairs = name => (models[name][0] - models[name][2].length) / 2;
const shown = s => s.deck[s.model];

// jc1-4: enthalpy of formation of the aqueous ion and of the oxide, in kJ/mol.
const burns = { Magnesium: [-466.9, -601.6], Calcium: [-542.8, -635.1], Zinc: [-153.9, -350.5] }, water = -285.8;
const warm = s => (s.add === 'Heater, 8000 J' ? 8000 : -s.n * (s.add === 'Metal M' ? burns[s.metal][0] : burns[s.metal][0] + water - burns[s.metal][1])) / (418 + s.cup);

// jc1-5: molar masses. Kb of benzene is 2.53 K kg/mol, with 50.0 g of benzene in the flask.
const solids = { Naphthalene: 128.2, Biphenyl: 154.2, Anthracene: 178.2, Benzil: 210.2, Triphenylmethane: 244.3 }, kb = 2.53;
const rise = s => (s.bulb === 'In the liquid' ? (kb * s.mass * 1000) / (solids[s.solid] * 50) : 0);

// jc1-6: 4.00 mmol of N₂O₄ in a gas syringe. Pressure in atm, volume in mL.
const kpAt = T => 0.148 * Math.exp((57200 / 8.314) * (1 / 298 - 1 / T)), split = s => Math.sqrt(kpAt(s.T) / (kpAt(s.T) + 4 * s.P)), room = (s, a) => (4 * 0.08206 * s.T * (1 + a)) / s.P;

// jc1-7: standard potential in volts and n for M^n+ + ne⁻ → M.
const electrodes = { Silver: [0.8, 1], Copper: [0.34, 2], Nickel: [-0.25, 2], Chromium: [-0.74, 3], Zinc: [-0.76, 2], Aluminium: [-1.66, 3] };
const emf = s => electrodes[s.metal][0] + (0.0591 / electrodes[s.metal][1]) * Math.log10(parseFloat(s.conc));

// jc1-8: half-life in seconds at 0.20 mol/L and 27 °C is s.h. The rest follows from the order and Ea (kJ/mol).
const halfLife = (s, c = s.c, T = s.T) => s.h * (c / 0.2) ** (1 - s.order) * Math.exp(((s.Ea * 1000) / 8.314) * (1 / (T + 273.15) - 1 / 300.15));
const strength = s => { const q = s.t / halfLife(s); return s.order === 0 ? 1 - q / 2 : s.order === 1 ? 0.5 ** q : 1 / (1 + q); };
const biggest = (rows, key) => rows.map(r => rows.filter(q => q[key] === r[key])).sort((a, b) => b.length - a.length)[0] ?? [];

// jc1-9: successive ionisation energies in kJ/mol, and the number of outer electrons.
const atoms = {
  Sodium: [1, 496, 4562, 6910, 9543, 13354, 16613, 20117, 25496], Magnesium: [2, 738, 1451, 7733, 10543, 13630, 18020, 21711, 25661], Aluminium: [3, 578, 1817, 2745, 11577, 14842, 18379, 23326, 27465],
  Silicon: [4, 787, 1577, 3232, 4356, 16091, 19805, 23780, 29287], Phosphorus: [5, 1012, 1907, 2914, 4964, 6274, 21267, 25431, 29872], Sulphur: [6, 1000, 2252, 3357, 4556, 7004, 8496, 27107, 31719],
  Chlorine: [7, 1251, 2298, 3822, 5159, 6542, 9362, 11018, 33604], Potassium: [1, 419, 3052, 4420, 5877, 7975, 9590, 11343, 14944], Calcium: [2, 590, 1145, 4912, 6491, 8153, 10496, 12270, 14206],
};
const level = s => Math.log10(atoms[s.atom][s.n]);

// jc1-10: K = Ksp × Kf for AgX + 2NH₃ ⇌ [Ag(NH₃)₂]⁺ + X⁻.
const halides = { Chloride: [35.45, 143.3, 'White solid', '#f6f6f2', 1.8e-10 * 1.6e7], Bromide: [79.9, 187.8, 'Cream solid', '#efe2ae', 5e-13 * 1.6e7], Iodide: [126.9, 234.8, 'Yellow solid', '#ead23c', 8.5e-17 * 1.6e7] };
const salts = { 'Sodium chloride': [22.99, 'Chloride'], 'Potassium chloride': [39.1, 'Chloride'], 'Sodium bromide': [22.99, 'Bromide'], 'Potassium bromide': [39.1, 'Bromide'], 'Sodium iodide': [22.99, 'Iodide'], 'Potassium iodide': [39.1, 'Iodide'] };
const stages = ['Silver nitrate', 'Then dilute ammonia', 'Then concentrated ammonia'];
// Solid left in mmol: 20 mL of 2 mol/L ammonia, then 30 mL of 15 mol/L ammonia, can each hold only so much silver salt.
const solidLeft = s => { const [M, X] = salts[s.bottles[s.bottle]], root = Math.sqrt(halides[X][4]), holds = (c, mL) => (mL * c * root) / (1 + 2 * root); let n = 100 / (M + halides[X][0]); if (s.stage > 1) n = Math.max(0, n - holds(2, 20)); if (s.stage > 2) n = Math.max(0, n - holds(15, 30)); return n; };
const kind = s => halides[salts[s.bottles[s.bottle]][1]], grams = s => (solidLeft(s) * kind(s)[1]) / 1000;

export default [
  {
    id: 'jc1-1',
    aim: 'Find which reactant runs out first when a metal meets an acid, and use this to name the metal and find the strength of the acid.',
    needs: ['Clean powder of metal M', '20.0 mL of hydrochloric acid of unknown strength', 'Flask with a side tube', 'Drying tube', 'Gas syringe', 'Balance'],
    idea: 'The metal reacts as M + xHCl → MClₓ + (x/2)H₂. While the metal is the limiting reagent, the gas grows in step with its mass. Once the acid is the limiting reagent, more metal gives no more gas. At 27 °C and 1 atm, 1 mmol of any gas fills 24.63 mL.',
    steps: ['Choose a mass of metal and tip it into 20.0 mL of the acid.', 'Wait until the fizzing stops, then read the gas syringe at the front edge of the plunger.', 'Look in the flask and write down whether any metal is left.', 'Repeat with small and large masses, at least seven in all.', 'Use the level part of the graph for the acid and the sloping part for the metal.'],
    care: ['Hydrogen burns, so keep flames away.', 'Wear goggles, because the acid sprays as it fizzes.', 'The clock is speeded up here. Iron and zinc really take many minutes in dilute acid, and aluminium must lose its oxide layer first.'],
    setup: r => ({ mass: 20, metal: r(Object.keys(metals)), c: r(0.25, 0.36, 0.01), done: 0, on: false }),
    controls: [
      { key: 'mass', label: 'Mass of metal', min: 20, max: 280, step: 20, unit: 'mg' },
      { label: 'Tip in the metal', act: s => { s.done = 0; s.on = true; } },
    ],
    change: s => { s.done = 0; s.on = false; },
    tick: (s, dt) => { if (s.on) s.done = Math.min(1, s.done + dt / 4); },
    draw: (k, s) => {
      const left = s.mass - Math.min(s.mass, enough(s)) * s.done, fizz = s.on && s.done < 1;
      k.bench();
      k.poly([[130, 250], [130, 170], [270, 170]], { w: 9, color: k.C.lead }); k.poly([[130, 250], [130, 170], [270, 170]], { w: 5, color: k.C.glass });
      k.flask(130, 408, 170, { level: 0.36 }); k.rect(110, 230, 40, 18, { fill: k.C.wood });
      k.rect(172, 156, 60, 28, { fill: '#f1f1ea' }); for (let i = 0; i < 9; i++) k.circle(180 + (i % 5) * 11, 164 + (i % 2) * 12, 4, { fill: k.C.white, w: 1 });
      for (let i = 0; i < Math.ceil(left / 20 - 1e-6); i++) k.rect(82 + (i % 8) * 12, 398 - Math.floor(i / 8) * 10, 9, 8, { fill: k.C.metal, w: 1 });
      if (fizz) for (let i = 0; i < 12; i++) k.circle(90 + ((i * 37) % 80), 392 - ((i * 23 + s.done * 260) % 56), 3, { w: 1, fill: k.C.white });
      const at = k.scale(270, 206, 470, 0, 100, { step: 1, big: 10 }), p = at(gas(s) * s.done);
      k.rect(270, 138, 470, 64, { fill: k.C.white }); k.rect(271, 140, p - 271, 60, { fill: '#eef7fb', color: null });
      k.rect(p + 12, 164, 800 - p, 12, { fill: k.C.metal }); k.rect(p, 140, 12, 60, { fill: k.C.lead });
      k.text('mL', 505, 258, { align: 'center' }); k.text('Gas syringe', 505, 112, { align: 'center', color: k.C.soft });
      k.label('Drying tube', 250, 100, 205, 154); k.label('Acid and metal', 270, 350, 184, 380);
      k.text(fizz ? 'Fizzing' : s.done >= 1 ? 'The fizzing has stopped' : 'Ready', 505, 330, { align: 'center' });
    },
    columns: [
      { key: 'mass', label: 'Mass of metal', unit: 'mg', from: s => s.mass },
      { key: 'V', label: 'Volume of hydrogen', unit: 'mL', read: s => Math.round(gas(s)), tol: 1, when: s => s.done >= 1 || 'Tip in the metal and wait until the fizzing stops.' },
      { key: 'left', label: 'In the flask', pick: ['No metal left', 'Metal left over'], read: s => (s.mass > enough(s) + 1e-6 ? 'Metal left over' : 'No metal left') },
      { key: 'n', label: 'Moles of hydrogen', unit: 'mmol', calc: r => r.V / molar, dp: 2 },
    ],
    rows: 7, unique: true,
    graph: { x: 'mass', y: 'V', fit: 'none' },
    results: [
      { ask: 'Concentration of the acid', unit: 'mol/L', from: rows => (Math.max(...rows.map(r => r.V)) / molar) * 2 / 20, true: s => s.c, tol: 0.04 },
      { ask: 'Mass of metal that just uses up the acid', unit: 'mg', from: rows => Math.max(...rows.map(r => r.V)) / (fit([[0, 0], ...rows.filter(r => r.left === 'No metal left').map(r => [r.mass, r.V])], 'origin')?.m ?? NaN), true: enough, tol: 0.05 },
      { ask: 'Metal M', pick: Object.keys(metals), answer: s => s.metal },
    ],
    why: 'The sloping line belongs to the metal and the level line to the acid, and they cross where the two are in the exact ratio of the equation. The slope is 24.63 × (x/2) ÷ M, about 1.01 mL per mg for magnesium, 1.37 for aluminium, 0.44 for iron and 0.38 for zinc.',
    trials: [20, 40, 80, 120, 160, 200, 240, 280].map(mass => ({ set: { mass }, do: ['Tip in the metal'], wait: 5 })),
    viva: [
      ['Is the limiting reagent always the one with the smaller mass?', 'No. Divide the moles of each reactant by its number in the equation. The smallest answer belongs to the limiting reagent.'],
      ['Why does the graph become level?', 'All the acid has been used, so extra metal has nothing to react with.'],
      ['Why is the gas dried before it is measured?', 'Wet gas contains water vapour, which adds to the volume and makes the hydrogen look like more than it is.'],
      ['Which metal gives the most gas per gram here?', 'Aluminium. Each 27 g gives 1.5 mol of hydrogen, but 24.3 g of magnesium gives only 1 mol.'],
    ],
    problems: [
      r => {
        const a = r(5, 14, 1), b = r(16, 48, 8), al = a / 27, ox = b / 160, fe = Math.min(al, 2 * ox);
        return { q: `${a} g of aluminium powder is mixed with ${b} g of iron(III) oxide and lit: 2Al + Fe₂O₃ → Al₂O₃ + 2Fe. What mass of iron can form? (Al = 27, Fe = 56, O = 16)`, a: fe * 56, unit: 'g', tol: 0.02,
          how: say(`Moles of Al = ${a}/27 = ${f(al)}. Moles of Fe₂O₃ = ${b}/160 = ${f(ox)}.`, `The oxide needs 2 × ${f(ox)} = ${f(2 * ox)} mol of Al, so ${al < 2 * ox ? 'aluminium' : 'iron(III) oxide'} runs out first.`, al < 2 * ox ? `1 mol of Al gives 1 mol of Fe, so Fe = ${f(fe)} mol.` : `1 mol of Fe₂O₃ gives 2 mol of Fe, so Fe = ${f(fe)} mol.`, `Mass = ${f(fe)} × 56 = ${f(fe * 56)} g.`) };
      },
      r => {
        const c = r(2, 6, 0.5), d = +(1 + 0.058 * c).toFixed(2), water = 1000 * d - 98 * c;
        return { q: `A ${f(c)} mol/L solution of sulphuric acid has a density of ${d.toFixed(2)} g/mL. What is its molality? (H₂SO₄ = 98)`, a: (1000 * c) / water, unit: 'mol/kg', tol: 0.01,
          how: say(`Take 1 L of solution. Its mass is 1000 × ${d.toFixed(2)} = ${f(1000 * d)} g.`, `Mass of acid in it = ${f(c)} × 98 = ${f(98 * c)} g.`, `Mass of water = ${f(1000 * d)} − ${f(98 * c)} = ${f(water)} g.`, `Molality = ${f(c)} ÷ ${f(water / 1000)} = ${f((1000 * c) / water)} mol/kg.`) };
      },
      r => {
        const x = r(0.05, 0.15, 0.01), y = r(0.05, 0.15, 0.01), [p, q] = r([[1, 1], [1, 3], [3, 1]]), n = x + y, m = 100 * x + 84 * y, base = (n * (2 * p + q)) / (p + q);
        return { q: `${m.toFixed(2)} g of a mixture of CaCO₃ and MgCO₃ is heated strongly until no more gas comes off. All the CO₂ is taken up by ${f(base * 1000)} mL of 1.00 mol/L NaOH, and the solution then holds Na₂CO₃ and NaHCO₃ in the mole ratio ${p} : ${q}. What is the percentage by mass of CaCO₃ in the mixture? (CaCO₃ = 100, MgCO₃ = 84)`, a: (100 * x * 100) / m, unit: '%', tol: 0.03,
          how: say(`Na₂CO₃ holds 2 Na for 1 CO₂ and NaHCO₃ holds 1 Na for 1 CO₂.`, `So NaOH : CO₂ = (2 × ${p} + ${q}) : (${p} + ${q}) = ${2 * p + q} : ${p + q}.`, `CO₂ = ${f(base)} × ${p + q}/${2 * p + q} = ${f(n)} mol, and this is also the total moles of the two carbonates.`, `Let CaCO₃ be x mol: 100x + 84(${f(n)} − x) = ${m.toFixed(2)}, so 16x = ${f(m - 84 * n)} and x = ${f(x)} mol.`, `CaCO₃ = ${f(100 * x)} g, which is ${f((100 * x * 100) / m)}% of ${m.toFixed(2)} g.`) };
      },
    ],
  },
  {
    id: 'jc1-2',
    aim: 'Read the lines of hydrogen on a wavelength scale, find the Rydberg constant from a graph, and name a hidden one-electron ion.',
    needs: ['Hydrogen discharge tube', 'Lamp X, which holds a hidden one-electron ion', 'Grating spectrometer with a wavelength scale', 'Vacuum spectrometer for short waves'],
    idea: 'When an electron falls from level n to level 2, 1/λ = RZ²(1/4 − 1/n²). For hydrogen Z = 1, so the graph of 1/λ against 1/n² is a straight line that slopes down, with slope −R. The visible lines all end on level 2, and the red line starts from the nearest level above it. The same jump in an ion of charge Z gives a wavelength Z² times shorter.',
    steps: ['Choose a line. Lines are counted from the red end.', 'Work out which level the electron starts from.', 'Read the wavelength of the hydrogen line under the cross-wire to 0.5 nm.', 'Read the same line of lamp X on the lower scale to 0.1 nm.', 'Repeat for at least five lines, then use the slope of the graph.'],
    care: ['Let the tube cool between readings, because it runs at a high voltage.', 'Lamp X gives ultraviolet light and soft X-rays, so it must stay behind its shield.', 'The small change of R with the mass of the nucleus is left out. It is less than 0.1%.'],
    setup: r => ({ line: 1, Z: r(2, 4, 1) }),
    controls: [{ key: 'line', label: 'Line, counted from the red end', min: 1, max: 6, step: 1 }],
    draw: (k, s) => {
      const n = s.line + 2, X = q => 60 + ((q - 380) / 300) * 680;
      k.text('Hydrogen tube seen through the grating', 60, 28); k.rect(60, 46, 680, 54, { fill: '#14161c' });
      for (let i = 3; i <= 8; i++) k.line(X(wave(i)), 48, X(wave(i)), 98, { color: lineColor[i], w: 3 });
      k.arrow(X(wave(n)), 130, X(wave(n)), 104, { color: k.C.lead });
      k.text('violet end', 60, 118, { size: 15, color: k.C.soft }); k.text('red end', 740, 118, { size: 15, color: k.C.soft, align: 'right' });
      k.text('Hydrogen: scale under the cross-wire, in nm', 400, 156, { align: 'center' }); window(k, 130, 172, 540, wave(n), 0.5, 5, 11, lineColor[n]);
      k.text('Lamp X: the same line in the vacuum spectrometer, in nm', 400, 296, { align: 'center' }); window(k, 130, 312, 540, wave(n, s.Z), 0.1, 1, 11, k.C.lead);
      k.text('1 small division = 0.5 nm on the upper scale and 0.1 nm on the lower scale', 400, 412, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'line', label: 'Line', from: s => s.line },
      { key: 'n', label: 'Starting level n', read: s => s.line + 2, tol: 0.1 },
      { key: 'H', label: 'λ for hydrogen', unit: 'nm', read: s => near(wave(s.line + 2), 0.5), tol: 0.5 },
      { key: 'X', label: 'λ for lamp X', unit: 'nm', read: s => near(wave(s.line + 2, s.Z), 0.1), tol: 0.1 },
      { key: 'x', label: '1/n²', calc: r => 1 / r.n ** 2, dp: 4 },
      { key: 'y', label: '1/λ for hydrogen', unit: '10⁶ m⁻¹', calc: r => 1000 / r.H, dp: 4 },
      { key: 'q', label: 'λ hydrogen ÷ λ X', calc: r => r.H / r.X, dp: 2 },
    ],
    rows: 5, unique: true,
    graph: { x: 'x', y: 'y', fit: 'line' },
    results: [
      { ask: 'Rydberg constant', unit: '10⁷ m⁻¹', from: (rows, line) => -line.m / 10, true: () => RH / 1e7, tol: 0.02 },
      { ask: 'Shortest wavelength this hydrogen series can reach', unit: 'nm', from: (rows, line) => 1000 / line.c, true: () => 4e9 / RH, tol: 0.02 },
      { ask: 'Ion in lamp X', pick: ['He⁺', 'Li²⁺', 'Be³⁺', 'B⁴⁺'], answer: s => ['He⁺', 'Li²⁺', 'Be³⁺'][s.Z - 2] },
    ],
    why: 'All the lines fit one straight line, so the energy levels go as 1/n². The slope gives R, and the crossing point R/4 is the series limit, where n is infinite. Every line of lamp X is shorter by the same factor Z², because the nucleus pulls its one electron Z times as strongly and Z times closer.',
    trials: [1, 2, 3, 4, 5, 6].map(line => ({ set: { line } })),
    viva: [
      ['Why does hydrogen give lines and not a rainbow?', 'The electron can have only certain energies, so only certain differences of energy can come out as light.'],
      ['Why do the lines crowd together at the violet end?', 'High levels lie very close together, so jumps from them to level 2 have almost the same energy.'],
      ['Why does the red line have the lowest frequency?', 'It is the smallest jump of the series, from level 3 to level 2, so its photon has the least energy.'],
      ['Does this formula work for helium atoms?', 'No. Two electrons repel each other. It works only for one-electron species such as He⁺.'],
    ],
    problems: [
      r => {
        const N = r(3, 5, 1), m = r([-2, -1, 1, 2]), n = N - Math.abs(m);
        return { q: `Suppose every orbital up to and including the shell n = ${N} is full. How many of these electrons have the magnetic quantum number m = ${f(m)}?`, a: n * (n + 1), unit: 'electrons', tol: 0.001,
          how: say(`m = ${f(m)} needs l of at least ${Math.abs(m)}. In shell n, l goes from 0 to n − 1, so there are n − ${Math.abs(m)} such orbitals.`, `Orbitals: ${Array.from({ length: n }, (_, i) => i + 1).join(' + ')} = ${(n * (n + 1)) / 2} from the shells n = ${Math.abs(m) + 1} to ${N}.`, `Each orbital holds 2 electrons, so there are ${n * (n + 1)}.`) };
      },
      r => {
        const Z = r(1, 4, 1), n = r(2, 5, 1), a = (2 * Math.PI * 52.9 * n) / Z;
        return { q: `What is the de Broglie wavelength of the electron in level n = ${n} of a one-electron atom with nuclear charge Z = ${Z}? Use the Bohr radius 52.9 pm.`, a, unit: 'pm', tol: 0.01,
          how: say(`Bohr's rule mvr = nh/2π means that a whole number of waves fits the orbit: 2πr = nλ.`, `r = 52.9 × n²/Z = 52.9 × ${n * n}/${Z} = ${f((52.9 * n * n) / Z)} pm.`, `λ = 2πr/n = 2π × ${f((52.9 * n * n) / Z)}/${n} = ${f(a)} pm.`) };
      },
      r => {
        const Z = r(2, 4, 1), n = r(2, 4, 1), E = 13.6 * Z * Z * (1 - 1 / (n * n)), K = E - 13.6, a = 1227 / Math.sqrt(K), ion = ['He⁺', 'Li²⁺', 'Be³⁺'][Z - 2];
        return { q: `The electron of ${ion} falls from n = ${n} to n = 1. The photon then hits a hydrogen atom in its ground state and knocks out the electron. What is the de Broglie wavelength of this free electron? Use 13.6 eV, and λ = 1227 pm/√K with K in eV.`, a, unit: 'pm', tol: 0.02,
          how: say(`Photon energy = 13.6 × ${Z}² × (1 − 1/${n}²) = ${f(E)} eV.`, `13.6 eV is needed to free the electron of hydrogen, so K = ${f(E)} − 13.6 = ${f(K)} eV.`, `λ = 1227/√${f(K)} = ${f(a)} pm.`) };
      },
    ],
  },
  {
    id: 'jc1-3',
    aim: 'Count bond pairs and lone pairs, measure bond angles, and find the shape of seven fluorides and the formula of a hidden one.',
    needs: ['Six ball-and-stick models of fluorides XFₙ', 'Model X with its label missing', 'Turntable', 'Protractor'],
    idea: 'Electron pairs around the centre atom stay as far apart as they can. Each X–F bond uses one outer electron of X, so lone pairs = (outer electrons of X − number of bonds) ÷ 2. The total number of pairs fixes the arrangement: 2 linear, 3 trigonal planar, 4 tetrahedral, 5 trigonal bipyramidal, 6 octahedral. A lone pair takes more room than a bond pair, so it squeezes the bond angles.',
    steps: ['Choose a model and turn it until you have seen every fluorine atom.', 'Count the atoms joined to the centre.', 'Read the smallest F–X–F angle on the protractor to 1°.', 'Work out the lone pairs from the label, then choose the shape made by the atoms.', 'For model X there is no label. Use its angle and shape to work out the lone pairs.', 'Do all seven models.'],
    care: ['Turn the model fully, because one atom can hide behind another.', 'The shape is named from the atoms only. Lone pairs do not show in a model.', 'Models are drawn with equal bond lengths, but real axial and equatorial bonds differ a little.'],
    setup: r => {
      const x = r(unknowns), cards = shuffle(r, Object.keys(models).filter(m => m !== x)).slice(0, 6), deck = { 'Model X': x };
      cards.forEach((m, i) => { deck[`Model ${i + 1}`] = m; });
      return { model: 'Model 1', turn: 20, deck };
    },
    controls: [
      { key: 'model', label: 'Model', options: ['Model 1', 'Model 2', 'Model 3', 'Model 4', 'Model 5', 'Model 6', 'Model X'] },
      { key: 'turn', label: 'Turn the table', min: 0, max: 350, step: 10, unit: '°' },
    ],
    draw: (k, s) => {
      const [outer, , bonds] = models[shown(s)], t = k.rad(s.turn), u = k.rad(24), size = 112;
      const see = ([a, b, z]) => { const p = a * Math.cos(t) - b * Math.sin(t), q = a * Math.sin(t) + b * Math.cos(t); return { x: 210 + size * p, y: 210 - size * (z * Math.cos(u) + q * Math.sin(u)), far: q * Math.cos(u) - z * Math.sin(u) }; };
      k.ellipse(210, 366, 120, 22, { fill: k.C.wood }); k.line(210, 344, 210, 366, { w: 4 });
      const parts = [...bonds.map(see), { x: 210, y: 210, far: 0, mid: true }].sort((a, b) => b.far - a.far);
      for (const p of parts) {
        if (p.mid) { k.circle(p.x, p.y, 27, { fill: k.C.violet }); continue; }
        k.line(210, 210, p.x, p.y, { w: 9, color: k.C.soft }); k.circle(p.x, p.y, 21 - 4 * p.far, { fill: '#b9dc7c' });
      }
      k.text(s.model, 210, 28, { align: 'center', bold: true, size: 19 });
      k.text(s.model === 'Model X' ? 'Label missing' : `Centre atom X has ${outer} outer electrons`, 210, 420, { align: 'center' });
      const q = k.rad(smallest(bonds)), P = (a, d) => [600 + d * Math.cos(a), 300 - d * Math.sin(a)];
      k.arc(600, 300, 160, 180, 360, { fill: '#f7f0dc' }); k.line(440, 300, 760, 300, { w: 1 });
      for (let i = 0; i <= 180; i += 2) { const a = k.rad(i); k.line(...P(a, 160), ...P(a, 160 - (i % 20 === 0 ? 20 : i % 10 === 0 ? 15 : 8)), { w: 1 }); if (i % 20 === 0) k.text(i, ...P(a, 124), { size: 14, align: 'center' }); }
      k.line(600, 300, ...P(0, 178), { w: 2.5, color: k.C.ink }); k.line(600, 300, ...P(q, 178), { w: 2.5, color: k.C.ink });
      k.circle(...P(0, 180), 9, { fill: '#b9dc7c' }); k.circle(...P(q, 180), 9, { fill: '#b9dc7c' }); k.circle(600, 300, 12, { fill: k.C.violet });
      k.text('Smallest F–X–F angle, in degrees', 600, 350, { align: 'center' });
    },
    columns: [
      { key: 'model', label: 'Model', from: s => s.model },
      { key: 'n', label: 'Bonded atoms', read: s => models[shown(s)][2].length, tol: 0.1 },
      { key: 'angle', label: 'Smallest angle', unit: '°', read: s => Math.round(smallest(models[shown(s)][2])), tol: 2 },
      { key: 'lone', label: 'Lone pairs on the centre', read: s => lonePairs(shown(s)), tol: 0.1 },
      { key: 'shape', label: 'Shape', pick: shapes, read: s => models[shown(s)][1] },
      { key: 'pairs', label: 'Total pairs', calc: r => r.n + r.lone, dp: 0 },
    ],
    rows: 7, unique: true,
    results: [
      { ask: 'Electron pairs around the centre of model X', unit: 'pairs', from: rows => mean(rows.filter(r => r.model === 'Model X').map(r => r.pairs)), true: s => models[s.deck['Model X']][2].length + lonePairs(s.deck['Model X']), tol: 0.02 },
      { ask: 'Formula of model X', pick: unknowns, answer: s => s.deck['Model X'] },
    ],
    why: 'Molecules with the same number of atoms can have different shapes, as in BF₃, NF₃ and ClF₃. The number of lone pairs decides which one you get. In five-pair molecules lone pairs take the equatorial places, and in six-pair molecules two lone pairs sit opposite each other.',
    trials: ['Model 1', 'Model 2', 'Model 3', 'Model 4', 'Model 5', 'Model 6', 'Model X'].map((model, i) => ({ set: { model, turn: i * 40 } })),
    viva: [
      ['Why is the angle in NF₃ less than 109.5°?', 'The lone pair on nitrogen pushes the three bond pairs closer together.'],
      ['BF₃ has polar bonds. Why is the molecule not polar?', 'Its three bonds point to the corners of a flat triangle, so their dipoles cancel.'],
      ['Why is XeF₂ linear when xenon has lone pairs?', 'Its three lone pairs take the three equatorial places, which leaves the two fluorine atoms opposite each other.'],
      ['Which has the larger dipole moment, NH₃ or NF₃?', 'NH₃. In NH₃ the bond dipoles and the lone pair point the same way, while in NF₃ they work against each other.'],
    ],
    problems: [
      r => {
        const [name, e, nb, na] = r([['B₂', 10, 6, 4], ['N₂⁺', 13, 9, 4], ['O₂', 16, 10, 6], ['O₂⁺', 15, 10, 5], ['O₂⁻', 17, 10, 7], ['O₂²⁻', 18, 10, 8], ['C₂', 12, 8, 4], ['NO', 15, 10, 5], ['CN⁻', 14, 10, 4]]);
        return { q: `Fill the molecular orbitals of ${name}. What is its bond order?`, a: (nb - na) / 2, unit: '', tol: 0.001,
          how: say(`${name} has ${e} electrons.`, `${nb} of them go into bonding orbitals and ${na} into antibonding orbitals.`, `Bond order = (${nb} − ${na})/2 = ${(nb - na) / 2}.`) };
      },
      r => {
        const [name, lig, centre, bonds] = r([['XeF₂', 6, 3, 2], ['XeF₄', 12, 2, 4], ['ClF₃', 9, 2, 3], ['SF₄', 12, 1, 4], ['BrF₅', 15, 1, 5], ['I₃⁻', 6, 3, 2], ['XeOF₄', 14, 1, 5], ['ICl₄⁻', 12, 2, 4]]);
        return { q: `How many lone pairs are there in the whole of ${name}, counting every atom?`, a: lig + centre, unit: 'lone pairs', tol: 0.001,
          how: say(`The centre atom has ${bonds} atoms around it and ${centre} lone ${centre === 1 ? 'pair' : 'pairs'}.`, name === 'XeOF₄' ? 'Each of the 4 F atoms has 3 lone pairs and the doubly bonded O has 2, which makes 14.' : `Each of the ${bonds} outer atoms has 3 lone pairs, which makes ${lig}.`, `Total = ${lig} + ${centre} = ${lig + centre}.`) };
      },
      r => {
        const d = r(95, 165, 5), mu = +((4.8 * d / 100) * r(0.1, 0.45, 0.01)).toFixed(2), full = 4.8 * d / 100;
        return { q: `A molecule AB has a bond length of ${d} pm and a dipole moment of ${mu.toFixed(2)} D. What is the percentage ionic character of the bond? (One electron charge moved through 100 pm gives 4.80 D.)`, a: (100 * mu) / full, unit: '%', tol: 0.02,
          how: say(`If one whole electron moved across, the dipole moment would be 4.80 × ${d}/100 = ${f(full)} D.`, `Ionic character = ${mu.toFixed(2)}/${f(full)} × 100 = ${f((100 * mu) / full)}%.`) };
      },
      r => {
        const t = r(92, 108, 1), c = Math.cos((t * Math.PI) / 180), s = c / (c - 1), a = 100 * (1 - 3 * s);
        return { q: `In a molecule AX₃ with one lone pair on A, every X–A–X angle is ${t}°. The s fraction of each bonding hybrid follows cos θ = s/(s − 1). What is the percentage s character of the lone pair?`, a, unit: '%', tol: 0.02,
          how: say(`cos ${t}° = ${f(c)}, so s = cos θ/(cos θ − 1) = ${f(c)}/${f(c - 1)} = ${f(s)}.`, `The one s orbital is shared by four hybrids, so the four s fractions add up to 1.`, `Lone pair: 1 − 3 × ${f(s)} = ${f(1 - 3 * s)}, which is ${f(a)}%.`, `Smaller angles mean more p in the bonds and more s in the lone pair.`) };
      },
    ],
  },
  {
    id: 'jc1-4',
    aim: "Use Hess's law with a simple calorimeter to find the enthalpy of formation of a metal oxide, and name the metal.",
    needs: ['Insulated calorimeter of unknown heat capacity', '100 mL of 1 mol/L hydrochloric acid for each run', 'Capsules of metal M and of its oxide MO', 'Heater that gives 8000 J', 'Thermometer reading 0.1 °C'],
    idea: "Metal and oxide both end up as the same solution, so two easy reactions can replace one that is hard to measure. M + 2H⁺ → M²⁺ + H₂ gives ΔH₁, and MO + 2H⁺ → M²⁺ + H₂O gives ΔH₂. With H₂ + ½O₂ → H₂O, ΔH₃ = −285.8 kJ/mol, Hess's law gives ΔHf(MO) = ΔH₁ − ΔH₂ + ΔH₃. Each heat is C × rise in temperature, where C is found with the heater.",
    steps: ['Run the heater first and read the thermometer before and after.', 'Work out C, the heat needed to warm the whole calorimeter by 1 K.', 'Drop in a capsule of metal M, wait, and read both temperatures.', 'Do the same with the oxide MO.', 'Take at least five runs, then join the results with Hess\'s law.'],
    care: ['Metal M gives off hydrogen, so keep flames away.', 'Stir all the time, and wait until the temperature stops changing.', 'The cup is taken as perfectly insulated and the reactions as quick. In a real cup you would draw a cooling curve and correct for the lost heat.'],
    setup: r => ({ add: 'Heater, 8000 J', n: 20, metal: r(Object.keys(burns)), cup: r(50, 100, 2), T0: r(26, 28, 0.1), done: 0, on: false }),
    controls: [
      { key: 'add', label: 'Put in', options: ['Heater, 8000 J', 'Metal M', 'Oxide MO'] },
      { key: 'n', label: 'Amount in the capsule', min: 10, max: 20, step: 5, unit: 'mmol' },
      { label: 'Start and stir', act: s => { s.done = 0; s.on = true; } },
    ],
    change: s => { s.done = 0; s.on = false; },
    tick: (s, dt) => { if (s.on) s.done = Math.min(1, s.done + dt / 4); },
    draw: (k, s) => {
      const T = s.T0 + warm(s) * s.done, heater = s.add.startsWith('Heater');
      k.bench(); k.rect(70, 180, 220, 228, { fill: '#efe3cc', r: 12 }); k.beaker(180, 396, 160, 200, { level: 0.68 }); k.rect(84, 180, 192, 16, { fill: k.C.wood });
      k.thermometer(140, 60, 290, T, 20, 60, { step: 2, big: 10 });
      const stir = s.on && s.done < 1 ? 8 * Math.sin(s.done * 60) : 0; k.line(214, 110 + stir, 214, 372 + stir, { w: 4 }); k.ellipse(214, 372 + stir, 20, 5);
      if (heater) k.spring(236, 330, 236, 384, 4, 10, { color: k.C.red }); else if (s.on) { for (let i = 0; i < 6 * (1 - s.done); i++) k.rect(160 + i * 8, 382, 6, 6, { fill: s.add === 'Metal M' ? k.C.metal : k.C.white, w: 1 }); if (s.add === 'Metal M' && s.done < 1) for (let i = 0; i < 9; i++) k.circle(112 + ((i * 41) % 130), 380 - ((i * 31 + s.done * 300) % 100), 3, { w: 1, fill: k.C.white }); }
      k.label('Stirrer', 300, 120, 218, 130); k.label('Insulated cup', 310, 250, 290, 250); k.label('Dilute acid', 310, 330, 255, 330);
      k.text('Before the start', 480, 70, { align: 'center' }); k.eyepiece(480, 180, 88, s.T0, { step: 0.1, big: 1, liquid: '#f0a9b3' });
      k.text('Now', 685, 70, { align: 'center' }); k.eyepiece(685, 180, 88, T, { step: 0.1, big: 1, liquid: '#f0a9b3' });
      k.text('Thermometer close up, in °C', 582, 292, { align: 'center', color: k.C.soft });
      k.text(s.on ? (s.done < 1 ? 'Stirring' : 'The temperature is steady') : 'Ready', 582, 345, { align: 'center' });
    },
    columns: [
      { key: 'add', label: 'Put in', from: s => s.add },
      { key: 'n', label: 'Amount', unit: 'mmol', from: s => (s.add === 'Heater, 8000 J' ? '–' : s.n) },
      { key: 'T0', label: 'Temperature before', unit: '°C', read: s => near(s.T0, 0.1), tol: 0.1 },
      { key: 'T', label: 'Temperature after', unit: '°C', read: s => near(s.T0 + warm(s), 0.1), tol: 0.1, when: s => s.done >= 1 || 'Start the run and wait for a steady temperature.' },
      { key: 'dT', label: 'Rise', unit: 'K', calc: r => r.T - r.T0, dp: 1 },
    ],
    rows: 5,
    results: [
      { ask: 'Heat capacity C of the cup with its acid', unit: 'J/K', from: rows => 8000 / mean(rows.filter(r => r.add.startsWith('Heater')).map(r => r.dT)), true: s => 418 + s.cup, tol: 0.02 },
      { ask: 'ΔHf of the oxide MO', unit: 'kJ/mol', from: rows => { const C = 8000 / mean(rows.filter(r => r.add.startsWith('Heater')).map(r => r.dT)), H = add => -mean(rows.filter(r => r.add === add).map(r => (C * r.dT) / r.n)); return H('Metal M') - H('Oxide MO') + water; }, true: s => burns[s.metal][1], tol: 0.03 },
      { ask: 'Metal M, from the known ΔHf of its oxide in kJ/mol', pick: ['Magnesium (−602)', 'Calcium (−635)', 'Zinc (−350)', 'Copper (−157)'], answer: s => ({ Magnesium: 'Magnesium (−602)', Calcium: 'Calcium (−635)', Zinc: 'Zinc (−350)' })[s.metal] },
    ],
    why: 'Enthalpy depends only on the start and the end, not on the path. The metal and its oxide reach the same solution of M²⁺, so the difference between their heats, joined with the heat of forming water, is the heat of burning the metal. You never had to burn it.',
    trials: [['Heater, 8000 J', 20], ['Metal M', 20], ['Oxide MO', 20], ['Metal M', 15], ['Oxide MO', 20], ['Heater, 8000 J', 20]].map(([add, n]) => ({ set: { add, n }, do: ['Start and stir'], wait: 5 })),
    viva: [
      ['Why must the acid be in excess?', 'All the solid in the capsule must react, because the heat is divided by the moles of solid.'],
      ['Why is the heater run needed?', 'The cup, the stirrer and the thermometer also take in heat. The heater run gives the heat capacity of everything together.'],
      ['Is ΔH the same as the heat measured here?', 'Yes, because the cup is open to the air, so the pressure is constant.'],
      ['Which run gives the largest percentage error?', 'The oxide run. Its rise is the smallest, so an error of 0.1 °C matters most there.'],
    ],
    problems: [
      r => {
        const H = r(60, 180, 5), S = r(120, 200, 5), K = r([1, 10, 100, 1000]), g = 8.314 * Math.log(K), a = (H * 1000) / (S - g);
        return { q: `A reaction has ΔH° = +${H} kJ/mol and ΔS° = +${S} J/K/mol, and both stay constant. At what temperature is its equilibrium constant equal to ${K}?`, a, unit: 'K', tol: 0.01,
          how: say(`ΔG° = ΔH° − TΔS° and ΔG° = −RT ln K, so ΔH° = T(ΔS° − R ln K).`, `R ln K = 8.314 × ln ${K} = ${f(g)} J/K/mol.`, `T = ${H * 1000}/(${S} − ${f(g)}) = ${f(a)} K.`) };
      },
      r => {
        const [name, hf, sub, ie, half, ea] = r([['NaCl', -411, 108, 496, 121, -349], ['KCl', -437, 89, 419, 121, -349], ['LiF', -617, 161, 520, 79, -328], ['KF', -569, 89, 419, 79, -328], ['LiCl', -409, 161, 520, 121, -349]]), a = hf - sub - ie - half - ea;
        return { q: `Find the enthalpy change when gaseous ions join to make 1 mol of solid ${name}. Data in kJ/mol: formation of ${name} ${f(hf)}, sublimation of the metal ${sub}, ionisation of the metal ${ie}, making 1 mol of halogen atoms from the halogen gas ${half}, electron gain by the halogen atom ${f(ea)}.`, a, unit: 'kJ/mol', tol: 0.005,
          how: say(`Go round the cycle: ΔHf = sublimation + ionisation + atoms of halogen + electron gain + U.`, `${f(hf)} = ${sub} + ${ie} + ${half} ${signed(ea)} + U.`, `U = ${f(hf)} − ${sub} − ${ie} − ${half} + ${-ea} = ${f(a)} kJ/mol. The minus sign means that heat is given out.`) };
      },
      r => {
        const n = r(1, 3, 1), T1 = r(300, 600, 50), P = r(4, 10, 1), T2 = (T1 * (1.5 + 1 / P)) / 2.5, a = n * 8.314 * (2.5 * Math.log(T2 / T1) + Math.log(P));
        return { q: `${n} mol of a monatomic ideal gas at ${T1} K and ${P} atm is in an insulated cylinder. The outside pressure suddenly drops to 1 atm and stays there while the gas expands until it is at rest at 1 atm. What is the entropy change of the gas?`, a, unit: 'J/K', tol: 0.02,
          how: say(`No heat flows, so nCv(T₂ − T₁) = −P₂(V₂ − V₁), where P₂ = 1 atm.`, `With PV = nRT this is 1.5(T₂ − T₁) = −(T₂ − T₁ × 1/${P}).`, `T₂ = T₁(1.5 + 1/${P})/2.5 = ${f(T2)} K.`, `Entropy depends only on the two states: ΔS = nCp ln(T₂/T₁) − nR ln(P₂/P₁).`, `ΔS = ${n} × 8.314 × [2.5 ln(${f(T2)}/${T1}) + ln ${P}] = ${f(a)} J/K.`, `It is positive although q = 0, because the expansion is not reversible.`) };
      },
    ],
  },
  {
    id: 'jc1-5',
    aim: 'Find the molar mass of a hidden solid from the rise in the boiling point of benzene, and name it.',
    needs: ['Boiling tube with 50.0 g of benzene', 'Condenser', 'Beckmann thermometer reading 0.01 K', 'Unknown solid X, which does not boil away', 'Balance'],
    idea: 'A dissolved solid that does not boil away lowers the vapour pressure, so the solution boils at a higher temperature. The rise is ΔTb = Kb × m, where m is the moles of solid in 1 kg of solvent. For benzene Kb = 2.53 K kg/mol. With w g of solid in 50.0 g of benzene, ΔTb = 2.53 × 1000 × w ÷ (50.0 × M).',
    steps: ['Choose a mass of X and where to place the thermometer bulb.', 'Heat to a steady boil.', 'Read both thermometer pictures to 0.01 K: pure benzene and your solution.', 'Repeat for at least five masses.', 'Use the slope of ΔTb against mass to find M.'],
    care: ['Benzene burns easily and causes cancer. A real laboratory uses a fume cupboard or a safer solvent.', 'Add boiling chips, or the liquid becomes too hot and then boils in bursts.', 'A Beckmann thermometer shows only differences. Its zero is set by hand and is not 0 °C.', 'The solution is taken as ideal, though the strongest one here is not very dilute.'],
    setup: r => ({ mass: 1, bulb: 'In the liquid', solid: r(Object.keys(solids)), zero: r(0.5, 1.5, 0.01), done: 0, on: false }),
    controls: [
      { key: 'mass', label: 'Mass of X', min: 0.5, max: 4, step: 0.5, unit: 'g' },
      { key: 'bulb', label: 'Thermometer bulb', options: ['In the liquid', 'In the vapour'] },
      { label: 'Heat to a steady boil', act: s => { s.done = 0; s.on = true; } },
    ],
    change: s => { s.done = 0; s.on = false; },
    tick: (s, dt) => { if (s.on) s.done = Math.min(1, s.done + dt / 4); },
    draw: (k, s) => {
      const T = s.zero + rise(s) - 1.2 * (1 - s.done) ** 2, low = s.bulb === 'In the liquid';
      k.bench(); k.burner(170, 408, s.on, s.done * 4); k.rect(110, 316, 120, 7, { fill: k.C.metal }); k.line(116, 323, 100, 408, { w: 4 }); k.line(224, 323, 240, 408, { w: 4 });
      k.tube(170, 314, 200, { r: 42, level: 0.45, liquid: '#e9eef0' }); k.rect(126, 104, 88, 18, { fill: k.C.wood });
      k.rect(192, 40, 14, 80, { fill: k.C.glass }); k.rect(182, 50, 34, 44, { fill: k.C.water, alpha: 0.6 });
      const bulb = low ? 282 : 196; k.rect(150, 24, 10, bulb - 32, { fill: k.C.white, r: 5 }); k.ellipse(155, bulb, 8, 12, { fill: k.C.metal });
      if (s.on) for (let i = 0; i < 10; i++) k.circle(140 + ((i * 29) % 62), 300 - ((i * 19 + s.done * 400) % 72), 3.5, { w: 1, fill: k.C.white });
      for (let i = 0; i < 4; i++) k.rect(150 + i * 11, 303, 6, 5, { fill: k.C.soft, color: null });
      k.label('Condenser', 270, 60, 217, 66); k.label('Bulb', 270, 180, 164, bulb); k.label('Benzene with X', 250, 250, 212, 262);
      k.text('Pure benzene', 480, 70, { align: 'center' }); k.eyepiece(480, 180, 88, s.zero, { step: 0.01, big: 0.1, liquid: '#c5ccd4' });
      k.text('Your solution', 685, 70, { align: 'center' }); k.eyepiece(685, 180, 88, T, { step: 0.01, big: 0.1, liquid: '#c5ccd4' });
      k.text('Beckmann scale close up, in K', 582, 292, { align: 'center', color: k.C.soft });
      k.text(s.on ? (s.done < 1 ? 'Warming up' : 'Boiling steadily') : 'Ready', 582, 345, { align: 'center' });
    },
    columns: [
      { key: 'mass', label: 'Mass of X', unit: 'g', from: s => s.mass },
      { key: 'bulb', label: 'Bulb', from: s => s.bulb },
      { key: 'T0', label: 'Pure benzene', unit: 'K', read: s => near(s.zero, 0.01), tol: 0.01 },
      { key: 'T', label: 'Solution', unit: 'K', read: s => near(s.zero + rise(s), 0.01), tol: 0.01, when: s => s.done >= 1 || 'Heat to a steady boil first.' },
      { key: 'dT', label: 'ΔTb', unit: 'K', calc: r => r.T - r.T0, dp: 2 },
    ],
    rows: 5, unique: true,
    graph: { x: 'mass', y: 'dT', fit: 'origin' },
    results: [
      { ask: 'Molar mass of X', unit: 'g/mol', from: (rows, line) => (kb * 1000) / (50 * line.m), true: s => solids[s.solid], tol: 0.03 },
      { ask: 'Solid X, by its molar mass in g/mol', pick: Object.entries(solids).map(([name, M]) => `${name} (${M})`), answer: s => `${s.solid} (${solids[s.solid]})` },
    ],
    why: 'The rise depends on how many particles are dissolved, not on what they are. So a known mass and a measured rise count the moles, and mass divided by moles is the molar mass. In the vapour the bulb gives no rise at all, because pure benzene condenses on it.',
    trials: [1, 1.5, 2, 2.5, 3, 4].map(mass => ({ set: { mass }, do: ['Heat to a steady boil'], wait: 5 })),
    viva: [
      ['Why use molality and not molarity here?', 'Molality uses masses, which do not change with temperature. A volume grows as the liquid is heated.'],
      ['Benzoic acid seems to have a molar mass near 244 in benzene. Why?', 'Two molecules join by hydrogen bonds. The solution has about half as many particles, so the rise is halved and the molar mass seems doubled.'],
      ['Why does the bulb go into the liquid for a solution?', 'The vapour is pure solvent. When it condenses on the bulb it is at the boiling point of the pure solvent.'],
      ['Would 1 g of common salt in water raise the boiling point more than 1 g of sugar?', 'Yes. Salt has a smaller formula mass and splits into two ions, so it gives many more particles.'],
    ],
    problems: [
      r => {
        const pa = r(300, 600, 20), pb = r(80, 240, 20), x = r(0.2, 0.8, 0.1), P = x * pa + (1 - x) * pb;
        return { q: `Liquids A and B form an ideal solution. Their vapour pressures when pure are ${pa} mm Hg and ${pb} mm Hg. The mole fraction of A in the liquid is ${f(x)}. What is the mole fraction of A in the vapour above it?`, a: (x * pa) / P, unit: '', tol: 0.01,
          how: say(`Partial pressure of A = ${f(x)} × ${pa} = ${f(x * pa)} mm Hg.`, `Partial pressure of B = ${f(1 - x)} × ${pb} = ${f((1 - x) * pb)} mm Hg.`, `Total = ${f(P)} mm Hg.`, `Mole fraction in the vapour = ${f(x * pa)}/${f(P)} = ${f((x * pa) / P)}. The vapour is richer in A, the liquid that boils more easily.`) };
      },
      r => {
        const c = r(0.05, 0.2, 0.01), d = r(0.7, 0.95, 0.05), u = c * (1 + 2 * d) * 60;
        return { q: `A ${f(c)} mol/L solution of K₂SO₄ is ${f(d * 100)}% split into ions. How many grams of urea in 1 L of solution give the same osmotic pressure at the same temperature? (urea = 60)`, a: u, unit: 'g', tol: 0.01,
          how: say(`K₂SO₄ → 2K⁺ + SO₄²⁻ turns 1 particle into 3, so i = 1 + 2α = 1 + 2 × ${f(d)} = ${f(1 + 2 * d)}.`, `Particles = ${f(1 + 2 * d)} × ${f(c)} = ${f(c * (1 + 2 * d))} mol/L.`, `Urea does not split, so it needs the same ${f(c * (1 + 2 * d))} mol/L.`, `Mass = ${f(c * (1 + 2 * d))} × 60 = ${f(u)} g.`) };
      },
      r => {
        const rb = r(0.2, 0.6, 0.02), t = r(3, 6, 0.5), m = rb / 0.52, left = (500 * m * 1.86) / t;
        return { q: `A salt solution made with 500 g of water boils ${f(rb)} K above the boiling point of water. It is then cooled to −${f(t)} °C. What mass of ice separates? (For water Kb = 0.52 and Kf = 1.86 K kg/mol. Only pure ice forms, and the salt splits to the same extent throughout.)`, a: 500 - left, unit: 'g', tol: 0.01,
          how: say(`From the boiling point, particles per kg of water = ${f(rb)}/0.52 = ${f(m)} mol/kg.`, `In 500 g of water that is ${f(m / 2)} mol of particles, and they all stay in the liquid.`, `At −${f(t)} °C the liquid that is left must hold ${f(t)}/1.86 = ${f(t / 1.86)} mol/kg.`, `Water left = ${f(m / 2)}/${f(t / 1.86)} = ${f(left / 1000)} kg = ${f(left)} g.`, `Ice = 500 − ${f(left)} = ${f(500 - left)} g.`) };
      },
    ],
  },
  {
    id: 'jc1-6',
    aim: 'Measure the volume of a mixture of N₂O₄ and NO₂ at several pressures and find Kp at the temperature of your water bath.',
    needs: ['Gas syringe holding 4.00 mmol of N₂O₄', 'Weights to change the pressure', 'Water bath', 'Telescope to read the plunger'],
    idea: 'Colourless N₂O₄ splits into brown NO₂: N₂O₄ ⇌ 2NO₂. If a fraction α has split, there are 4.00(1 + α) mmol of gas, and PV = nRT gives α. Then Kp = 4α²P/(1 − α²), so α²/(1 − α²) against 1/P is a straight line through zero with slope Kp/4. Use R = 0.08206 L atm/K/mol.',
    steps: ['Read the bath temperature on the card.', 'Set the pressure and wait until the plunger stops moving.', 'Read the volume through the telescope to 0.2 mL.', 'Repeat for at least five pressures.', 'Find Kp from the slope of the graph.'],
    care: ['NO₂ is very poisonous. Use a sealed syringe and a fume cupboard.', 'Wait after every change. The gas needs time to reach equilibrium.', 'The gases are treated as ideal, and Kp is given in atm.'],
    setup: r => { const s = { P: 1, T: r(298, 328, 5) }; s.a = split(s); return s; },
    controls: [{ key: 'P', label: 'Pressure on the gas', min: 0.5, max: 2, step: 0.25, unit: 'atm' }],
    tick: (s, dt) => { s.a += (split(s) - s.a) * Math.min(1, dt * 1.6); },
    draw: (k, s) => {
      const V = room(s, s.a), brown = Math.min(0.95, (8 * s.a) / V / 0.03), top = 380 - V * 0.78;
      k.bench(); k.rect(90, 130, 300, 276, { fill: k.C.water, alpha: 0.45, r: 6 });
      k.rect(180, 60, 80, 320, { fill: k.C.white }); k.rect(181, top, 78, 380 - top, { fill: '#a8501c', color: null, alpha: brown });
      const at = k.scale(260, 68, 312, 0, 400, { vertical: true, step: 10, big: 50 });
      k.rect(181, top - 14, 78, 14, { fill: k.C.lead }); k.line(220, top - 14, 220, 40, { w: 6 }); k.weight(220, 40 - s.P * 14, 60 + s.P * 20, s.P * 14, '');
      k.line(306, at(V), 470, 190, { color: k.C.soft, w: 1, dash: [4, 5] });
      k.text(`Water bath at ${s.T} K`, 110, 430, {}); k.text('mL', 318, 60, { size: 15 });
      k.label('Plunger', 90, 90, 180, top - 7); k.label('N₂O₄ and NO₂', 170, 345, 200, 345);
      k.eyepiece(570, 190, 104, V, { step: 0.2, big: 2, liquid: '#c98a5c' }); k.text('Plunger edge in the telescope, in mL', 570, 320, { align: 'center' });
      k.text(Math.abs(split(s) - s.a) > 1e-4 ? 'The plunger is still moving' : 'The plunger is steady', 570, 360, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'P', label: 'Pressure P', unit: 'atm', from: s => s.P },
      { key: 'T', label: 'Temperature', unit: 'K', from: s => s.T },
      { key: 'V', label: 'Volume V', unit: 'mL', read: s => near(room(s, s.a), 0.2), tol: 0.2, when: s => Math.abs(split(s) - s.a) <= 1e-4 || 'Wait until the plunger stops moving.' },
      { key: 'a', label: 'α', calc: r => (r.P * r.V) / (4 * 0.08206 * r.T) - 1, dp: 3 },
      { key: 'x', label: '1/P', unit: 'atm⁻¹', calc: r => 1 / r.P, dp: 3 },
      { key: 'y', label: 'α²/(1 − α²)', calc: r => r.a ** 2 / (1 - r.a ** 2), dp: 4 },
    ],
    rows: 5, unique: true,
    graph: { x: 'x', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Kp', unit: 'atm', from: (rows, line) => 4 * line.m, true: s => kpAt(s.T), tol: 0.05 },
      { ask: 'Kc', unit: 'mol/L', from: (rows, line) => (4 * line.m) / (0.08206 * rows[0].T), true: s => kpAt(s.T) / (0.08206 * s.T), tol: 0.05 },
      { ask: 'When the gas is squeezed at this temperature', pick: ['α falls and Kp stays the same', 'α and Kp both fall', 'α rises and Kp stays the same', 'α and Kp both rise'], answer: () => 'α falls and Kp stays the same' },
    ],
    why: 'Pressure pushes the equilibrium towards the side with fewer molecules, so α falls, but Kp does not change. The points lie on one line through zero, and that is the proof that Kp is constant. A hotter bath gives a larger Kp, because splitting N₂O₄ takes in heat.',
    trials: [0.5, 0.75, 1, 1.25, 1.5, 2].map(P => ({ set: { P }, wait: 9 })),
    viva: [
      ['When you squeeze the gas it first becomes darker and then a little paler. Why?', 'Squeezing crowds the NO₂ at once. Then some NO₂ joins to form colourless N₂O₄.'],
      ['Would adding argon at constant volume change α?', 'No. The partial pressures of N₂O₄ and NO₂ stay the same, so nothing shifts.'],
      ['Would adding argon at constant total pressure change α?', 'Yes. The mixture expands and the partial pressures fall, so more N₂O₄ splits.'],
      ['How are Kp and Kc joined?', 'Kp = Kc(RT)^Δn. Here Δn = 2 − 1 = 1.'],
    ],
    problems: [
      r => {
        const ca = r(0.1, 0.3, 0.02), va = r(40, 80, 10), acid = ca * va, share = r(0.2, 0.7, 0.05), vb = Math.round((acid * share) / 0.1), base = 0.1 * vb, a = 4.76 + Math.log10(base / (acid - base));
        return { q: `${va} mL of ${f(ca)} mol/L ethanoic acid (pKa = 4.76) is mixed with ${vb} mL of 0.10 mol/L NaOH. What is the pH?`, a, unit: '', tol: 0.005,
          how: say(`Acid at the start = ${va} × ${f(ca)} = ${f(acid)} mmol. NaOH = ${vb} × 0.10 = ${f(base)} mmol.`, `The base turns ${f(base)} mmol of acid into ethanoate, and ${f(acid - base)} mmol of acid is left. This is a buffer.`, `pH = pKa + log(salt/acid) = 4.76 + log(${f(base)}/${f(acid - base)}) = ${f(a)}.`) };
      },
      r => {
        const P = r(0.4, 1, 0.1), p = r(0.3, 1.2, 0.1), a = Math.sqrt(p * p + P * P);
        return { q: `Solid NH₄HS in an empty flask gives NH₃ and H₂S with a total pressure of ${f(P)} atm at equilibrium. At the same temperature, excess NH₄HS is put into a flask that already holds NH₃ at ${f(p)} atm. What is the total pressure at the new equilibrium?`, a, unit: 'atm', tol: 0.01,
          how: say(`In the empty flask each gas has half the pressure, so Kp = (${f(P)}/2)² = ${f((P * P) / 4)} atm².`, `In the second flask H₂S = x and NH₃ = ${f(p)} + x, so x(x + ${f(p)}) = ${f((P * P) / 4)}.`, `x = [−${f(p)} + √(${f(p)}² + 4 × ${f((P * P) / 4)})]/2 = ${f((a - p) / 2)} atm.`, `Total = ${f(p)} + 2x = ${f(a)} atm.`) };
      },
      r => {
        const c = r(0.5, 3, 0.5), V = r(100, 500, 50), K = 1.8e-10 * 1.6e7, q = Math.sqrt(K), s = (c * q) / (1 + 2 * q), a = (s * V * 143.5) / 1000;
        return { q: `What mass of AgCl can dissolve in ${V} mL of ${f(c)} mol/L ammonia? Ksp(AgCl) = 1.8 × 10⁻¹⁰, Kf of [Ag(NH₃)₂]⁺ = 1.6 × 10⁷, AgCl = 143.5.`, a, unit: 'g', tol: 0.02,
          how: say(`Add the two steps: AgCl + 2NH₃ ⇌ [Ag(NH₃)₂]⁺ + Cl⁻, with K = Ksp × Kf = ${sci(K)}.`, `If s mol/L dissolves, the complex and Cl⁻ are both s, and NH₃ falls to ${f(c)} − 2s.`, `s²/(${f(c)} − 2s)² = ${sci(K)}. Take the square root: s/(${f(c)} − 2s) = ${f(q)}.`, `s = ${f(c)} × ${f(q)}/(1 + 2 × ${f(q)}) = ${f(s)} mol/L.`, `Mass = ${f(s)} × ${V / 1000} × 143.5 = ${f(a)} g.`) };
      },
    ],
  },
  {
    id: 'jc1-7',
    aim: 'Measure the potential of a hidden metal electrode at different ion concentrations, and find n, E° and the metal.',
    needs: ['Strip of metal M', 'Solutions of its ion from 1 to 0.0001 mol/L in brown glass', 'Standard hydrogen electrode', 'Salt bridge', 'High-resistance voltmeter', 'Water bath at 298 K'],
    idea: 'For Mⁿ⁺ + ne⁻ → M at 298 K, the Nernst equation is E = E° + (0.0591/n) log[Mⁿ⁺]. So E against log[Mⁿ⁺] is a straight line. Its slope is 0.0591/n and it crosses log[Mⁿ⁺] = 0 at E°. The hydrogen electrode is taken as zero, so the voltmeter shows E directly.',
    steps: ['Choose the most dilute solution and read the voltmeter, with its sign.', 'Work through all five solutions, from dilute to strong.', 'Plot E against log[Mⁿ⁺].', 'Find n from the slope and E° from the crossing point.', 'Name the metal. Two metals have nearly the same E°, so look at n as well.'],
    care: ['Rinse the strip and go from dilute to strong solutions, so that none is spoiled.', 'Hydrogen burns, so keep flames away from the hydrogen electrode.', 'Concentrations are used in place of activities, and metals such as aluminium, which really hide under an oxide layer, are treated as ideal electrodes.'],
    setup: r => ({ conc: '1 mol/L', metal: r(Object.keys(electrodes)) }),
    controls: [{ key: 'conc', label: 'Concentration of the ion Mⁿ⁺', options: ['0.0001 mol/L', '0.001 mol/L', '0.01 mol/L', '0.1 mol/L', '1 mol/L'] }],
    draw: (k, s) => {
      k.bench(); k.beaker(230, 400, 170, 170, { level: 0.7, liquid: '#a8743f' }); k.beaker(560, 400, 170, 170, { level: 0.7 });
      k.poly([[290, 350], [290, 200], [500, 200], [500, 350]], { w: 20, color: k.C.lead }); k.poly([[290, 350], [290, 200], [500, 200], [500, 350]], { w: 16, color: '#f3efe2' });
      k.rect(190, 170, 24, 190, { fill: k.C.metal });
      k.rect(566, 190, 26, 150, { fill: k.C.glass, alpha: 0.7 }); k.line(579, 180, 579, 344, { w: 2 }); k.rect(568, 344, 22, 30, { fill: k.C.lead });
      k.line(592, 215, 640, 215, { w: 7, color: k.C.lead }); k.line(590, 215, 640, 215, { w: 4, color: k.C.glass }); for (let i = 0; i < 5; i++) k.circle(560 + i * 9, 334 - i * 13, 3, { w: 1, fill: k.C.white });
      k.wire([[202, 170], [202, 80], [325, 80]], { color: k.C.red }); k.wire([[455, 80], [579, 80], [579, 180]]);
      k.digital(390, 80, emf(s).toFixed(3).replace('-', '−'), 'V', { width: 136 }); k.text('+', 312, 62, { align: 'center', bold: true }); k.text('−', 468, 62, { align: 'center', bold: true });
      k.text('Voltmeter', 390, 38, { align: 'center', color: k.C.soft }); k.text('Salt bridge', 395, 170, { align: 'center', color: k.C.soft });
      k.label('Metal M', 100, 200, 190, 220); k.text('H₂ at 1 atm', 648, 215, {}); k.label('Platinum', 690, 340, 591, 358);
      k.text(`Mⁿ⁺, ${s.conc}`, 230, 430, { align: 'center' }); k.text('H⁺, 1 mol/L', 560, 430, { align: 'center' });
    },
    columns: [
      { key: 'conc', label: '[Mⁿ⁺]', unit: 'mol/L', from: s => parseFloat(s.conc) },
      { key: 'E', label: 'E', unit: 'V', read: s => +emf(s).toFixed(3), tol: 0.001 },
      { key: 'x', label: 'log[Mⁿ⁺]', calc: r => Math.log10(r.conc), dp: 0 },
    ],
    rows: 5, unique: true,
    graph: { x: 'x', y: 'E', fit: 'line' },
    results: [
      { ask: 'Electrons n in the electrode reaction', unit: 'electrons', from: (rows, line) => 0.0591 / line.m, true: s => electrodes[s.metal][1], tol: 0.05 },
      { ask: 'Standard electrode potential E°', unit: 'V', from: (rows, line) => line.c, true: s => electrodes[s.metal][0], tol: 0.02 },
      { ask: 'Metal M', pick: Object.entries(electrodes).map(([name, [E]]) => `${name}, E° = ${f(E)} V`), answer: s => `${s.metal}, E° = ${f(electrodes[s.metal][0])} V` },
    ],
    why: 'A tenfold dilution always lowers E by 0.0591/n volt, so the slope counts electrons. That is why chromium and zinc can be told apart although their E° values are only 0.02 V apart: zinc falls 30 mV for each tenfold dilution and chromium only 20 mV.',
    trials: ['0.0001 mol/L', '0.001 mol/L', '0.01 mol/L', '0.1 mol/L', '1 mol/L'].map(conc => ({ set: { conc } })),
    viva: [
      ['Why must the voltmeter have a high resistance?', 'If a current flows, the concentrations change and some voltage is lost inside the cell, so the reading is too low.'],
      ['What does the salt bridge do?', 'It lets ions move between the beakers, so that neither solution builds up charge.'],
      ['What happens to E if the metal strip is made twice as large?', 'Nothing. The potential does not depend on the amount of solid metal.'],
      ['What does a negative E mean here?', 'The metal gives up electrons more easily than hydrogen does, so M is the negative terminal and dissolves when the cell works.'],
    ],
    problems: [
      r => {
        const [name, M, n] = r([['silver from AgNO₃', 108, 1], ['copper from CuSO₄', 63.5, 2], ['chromium from Cr₂(SO₄)₃', 52, 3], ['nickel from NiSO₄', 58.7, 2]]), I = r(1, 5, 0.5), t = r(20, 90, 10), e = r(70, 100, 5), a = (I * t * 60 * e / 100 * M) / (n * 96500);
        return { q: `A current of ${f(I)} A flows for ${t} minutes to plate ${name}. Only ${e}% of the charge deposits metal. What mass is deposited? (molar mass ${M} g/mol, F = 96500 C/mol)`, a, unit: 'g', tol: 0.01,
          how: say(`Charge = ${f(I)} × ${t} × 60 = ${f(I * t * 60, 6)} C, and the useful part is ${f((I * t * 60 * e) / 100, 6)} C.`, `Moles of electrons = ${f((I * t * 60 * e) / 100 / 96500)}.`, `Each metal ion takes ${n}, so moles of metal = ${f((I * t * 60 * e) / 100 / 96500 / n)}.`, `Mass = ${f((I * t * 60 * e) / 100 / 96500 / n)} × ${M} = ${f(a)} g.`) };
      },
      r => {
        const c = r([0.01, 0.02, 0.05]), K0 = r(1, 9, 0.5) * 1e-5, al = (-K0 + Math.sqrt(K0 * K0 + 4 * K0 * c)) / (2 * c), kap = +(al * 390.5 * c / 1000).toPrecision(3), L = (kap * 1000) / c, d = L / 390.5, Ka = (c * d * d) / (1 - d);
        return { q: `A ${c} mol/L solution of a weak acid HA has a conductivity of ${sci(kap)} S/cm. The limiting molar conductivities of H⁺ and A⁻ are 349.6 and 40.9 S cm²/mol. Find Ka and give your answer as a multiple of 10⁻⁵.`, a: Ka * 1e5, unit: '× 10⁻⁵', tol: 0.03,
          how: say(`Molar conductivity = 1000κ/c = 1000 × ${sci(kap)}/${c} = ${f(L)} S cm²/mol.`, `If all the acid were split it would be 349.6 + 40.9 = 390.5 S cm²/mol.`, `α = ${f(L)}/390.5 = ${f(d)}.`, `Ka = cα²/(1 − α) = ${c} × ${f(d)}²/(1 − ${f(d)}) = ${sci(Ka)}.`) };
      },
      r => {
        const c1 = r([0.01, 0.05, 0.1]), c2 = r([0.01, 0.05, 0.1]), pK = r(9, 16, 0.1), E = +(0.0591 * (Math.log10(c2) + pK + Math.log10(c1))).toFixed(3), a = E / 0.0591 - Math.log10(c1) - Math.log10(c2), ag = c2 / 10 ** (E / 0.0591);
        return { q: `A cell has two silver electrodes at 298 K. One dips in ${c2} mol/L AgNO₃. The other dips in ${c1} mol/L KX that is saturated with the slightly soluble salt AgX. The cell gives ${E.toFixed(3)} V. What is −log Ksp for AgX?`, a, unit: '', tol: 0.01,
          how: say(`Both electrodes are silver, so E° cancels: E = 0.0591 log([Ag⁺] in AgNO₃ ÷ [Ag⁺] in KX).`, `log of the ratio = ${E.toFixed(3)}/0.0591 = ${f(E / 0.0591)}.`, `[Ag⁺] in KX = ${c2}/10^${f(E / 0.0591)} = ${sci(ag)} mol/L.`, `Ksp = [Ag⁺][X⁻] = ${sci(ag)} × ${c1} = ${sci(ag * c1)}.`, `−log Ksp = ${f(a)}.`) };
      },
    ],
  },
  {
    id: 'jc1-8',
    aim: 'Time how long a dye takes to lose half its colour, and find the order of the reaction and its activation energy.',
    needs: ['Solutions of dye D from 0.10 to 0.40 mol/L', 'Water bath', 'Comparison tube at half the starting strength', 'Light sensor joined to a stopwatch'],
    idea: 'The way the half-life depends on the starting concentration gives the order. It grows in step with c₀ for order 0, stays the same for order 1, and is proportional to 1/c₀ for order 2. If c₀ is kept the same, the half-life goes as 1/k, so ln t½ against 1/T is a straight line with slope Ea/R.',
    steps: ['Keep the bath at 27 °C and time the half-life for three or four starting concentrations.', 'Compare the half-lives and decide the order.', 'Now keep one concentration and change the temperature at least three times.', 'Find the slope of ln t½ against 1/T using only the points with the same concentration.', 'Multiply the slope by R = 8.314 J/K/mol to get Ea.'],
    care: ['Change only one thing at a time.', 'Let the solution reach the bath temperature before you start.', 'The clock is speeded up. The order and Ea are taken as the same at every temperature here.'],
    setup: r => ({ c: 0.2, T: 27, order: r(0, 2, 1), h: r(200, 400, 10), Ea: r(45, 80, 1), t: 0, on: false, end: false }),
    controls: [
      { key: 'c', label: 'Starting concentration c₀', min: 0.1, max: 0.4, step: 0.1, unit: 'mol/L' },
      { key: 'T', label: 'Bath temperature', min: 27, max: 67, step: 10, unit: '°C' },
      { label: 'Start the reaction', act: s => { s.t = 0; s.on = true; s.end = false; } },
    ],
    change: s => { s.t = 0; s.on = s.end = false; },
    tick: (s, dt) => { if (!s.on) return; const h = halfLife(s); s.t += (dt * h) / 5; if (s.t >= h) { s.t = h; s.on = false; s.end = true; } },
    draw: (k, s) => {
      const tint = c => 0.12 + 2 * c;
      k.bench(); k.rect(90, 180, 380, 226, { fill: k.C.water, alpha: 0.4, r: 6 }); k.thermometer(130, 80, 300, s.T, 20, 80, { step: 1, big: 10 });
      k.tube(270, 380, 260, { r: 34 }); k.rect(238, 200, 64, 146, { fill: k.C.violet, color: null, alpha: tint(s.c * strength(s)) });
      k.tube(400, 380, 260, { r: 34 }); k.rect(368, 200, 64, 146, { fill: k.C.violet, color: null, alpha: tint(s.c / 2) });
      k.text('Dye D', 270, 98, { align: 'center' }); k.text('Half strength', 400, 98, { align: 'center' }); k.text('Water bath', 290, 428, { align: 'center', color: k.C.soft });
      k.clock(630, 160, s.t, { r: 60 }); k.text(s.end ? 'The colours match' : s.on ? 'The colour is fading' : 'Ready', 630, 300, { align: 'center' });
      k.text('The sensor stops the watch when', 630, 345, { align: 'center', size: 15, color: k.C.soft }); k.text('the two tubes have the same colour', 630, 367, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'c', label: 'c₀', unit: 'mol/L', from: s => s.c },
      { key: 'T', label: 'Temperature', unit: '°C', from: s => s.T },
      { key: 't', label: 'Half-life', unit: 's', read: s => +halfLife(s).toFixed(1), tol: 0.1, when: s => s.end || 'Start the reaction and wait until the colours match.' },
      { key: 'x', label: '1000/T', unit: 'K⁻¹', calc: r => 1000 / (r.T + 273.15), dp: 3 },
      { key: 'y', label: 'ln t½', calc: r => Math.log(r.t), dp: 3 },
    ],
    rows: 6, unique: true,
    graph: { x: 'x', y: 'y', fit: 'none' },
    results: [
      { ask: 'Order of the reaction', pick: ['Zero', 'First', 'Second'], answer: s => ['Zero', 'First', 'Second'][s.order] },
      { ask: 'Activation energy', unit: 'kJ/mol', from: rows => 8.314 * (fit(biggest(rows, 'c').map(r => [r.x, r.y]))?.m ?? NaN), true: s => s.Ea, tol: 0.03 },
      { ask: 'Half-life you expect at 27 °C if c₀ is 0.80 mol/L', unit: 's', from: rows => { const l = fit(rows.filter(r => r.T === 27).map(r => [Math.log(r.c), r.y])); return l ? Math.exp(l.m * Math.log(0.8) + l.c) : NaN; }, true: s => halfLife(s, 0.8, 27), tol: 0.03 },
    ],
    why: 'The half-life goes as c₀ to the power (1 − order), so three timings at one temperature are enough to find the order. The points for each concentration make lines of the same slope in the ln t½ graph, because the activation energy does not depend on concentration.',
    trials: [[0.1, 27], [0.2, 27], [0.4, 27], [0.2, 37], [0.2, 47], [0.2, 57]].map(([c, T]) => ({ set: { c, T }, do: ['Start the reaction'], wait: 6 })),
    viva: [
      ['How can a reaction have order zero?', 'The rate is set by something else, such as the surface of a catalyst that is already full, so more reactant makes no difference.'],
      ['Can you read the order from the balanced equation?', 'No, unless the reaction happens in one step. The order must be found by experiment.'],
      ['Why does a small rise in temperature speed up a reaction so much?', 'The fraction of molecules with more than the activation energy grows very quickly with temperature.'],
      ['Does a catalyst change ΔH or the equilibrium constant?', 'No. It lowers the activation energy of the forward and the backward reaction by the same amount.'],
    ],
    problems: [
      r => {
        const E1 = r(80, 120, 5), E2 = r(50, 75, 5), T = r(400, 600, 20), a = (T * E2) / E1;
        return { q: `A reaction has an activation energy of ${E1} kJ/mol. A catalyst lowers it to ${E2} kJ/mol and leaves the factor A unchanged. At what temperature does the catalysed reaction go as fast as the uncatalysed one at ${T} K?`, a, unit: 'K', tol: 0.005,
          how: say(`k = A e^(−Ea/RT), and A is the same, so the two values of Ea/T must be equal.`, `${E1}/${T} = ${E2}/T₂.`, `T₂ = ${E2} × ${T}/${E1} = ${f(a)} K.`) };
      },
      r => {
        const P0 = r(80, 200, 10), t = r(10, 40, 5), x = Math.round(P0 * r(0.2, 0.7, 0.05)), Pt = P0 + 2 * x, a = Math.log(P0 / (P0 - x)) / t;
        return { q: `A(g) → 2B(g) + C(g) is first order. In a closed flask pure A starts at ${P0} mm Hg, and after ${t} minutes the total pressure is ${Pt} mm Hg. What is the half-life of A, in minutes?`, a: Math.LN2 / a, unit: 'min', tol: 0.01,
          how: say(`If the pressure of A falls by x, B gains 2x and C gains x, so the total rises by 2x.`, `2x = ${Pt} − ${P0} = ${2 * x}, so x = ${x} and A is now ${P0 - x} mm Hg.`, `k = ln(${P0}/${P0 - x})/${t} = ${f(a)} min⁻¹.`, `Half-life = 0.693/${f(a)} = ${f(Math.LN2 / a)} min.`) };
      },
      r => {
        const p = r(20, 60, 5), E1 = r(50, 70, 5), E2 = E1 + r(15, 40, 5), T = r(320, 360, 10), g = Math.exp(((E2 - E1) * 1000 / 8.314) * (1 / 300 - 1 / T)), q0 = (100 - p) / p, a = 100 / (1 + q0 / g);
        return { q: `A changes into B (Ea = ${E1} kJ/mol) and into C (Ea = ${E2} kJ/mol) by two first-order reactions side by side. At 300 K the product is ${p}% C. What percentage of the product is C at ${T} K?`, a, unit: '%', tol: 0.02,
          how: say(`Side by side, the products form in the ratio of the rate constants: kC/kB = ${p}/${100 - p} = ${f(1 / q0)} at 300 K.`, `By the Arrhenius equation, this ratio grows by exp[(ΔEa/R)(1/T₁ − 1/T₂)].`, `Factor = exp[(${(E2 - E1) * 1000}/8.314)(1/300 − 1/${T})] = ${f(g)}.`, `At ${T} K, kC/kB = ${f(1 / q0)} × ${f(g)} = ${f(g / q0)}.`, `Percentage of C = 100 × ${f(g / q0)}/(1 + ${f(g / q0)}) = ${f(a)}%. Heating favours the path with the higher barrier.`) };
      },
    ],
  },
  {
    id: 'jc1-9',
    aim: 'Read the first eight ionisation energies of a hidden element, find its group from the biggest jump, and name it.',
    needs: ['Ionisation chamber', 'Vapour of the hidden element X', 'Energy meter with a logarithmic scale', 'Periodic table'],
    idea: 'Each electron is harder to remove than the one before, because the ion left behind holds a larger charge. The increase is steady inside a shell. When the next electron must come from a full inner shell, the energy jumps. So the number of electrons before the biggest jump is the number of outer electrons. The scale shows log₁₀ of the energy in kJ/mol.',
    steps: ['Choose which electron to remove, starting with the first.', 'Read log₁₀ E under the pointer to 0.01. The close-up helps.', 'Do this for all eight electrons.', 'Find the biggest jump between neighbours in the table.', 'Use the first ionisation energy to choose between elements of the same group.'],
    care: ['The chamber works in a vacuum at a high voltage. Do not open it while it is on.', 'Compare steps on the log scale, where equal steps mean equal ratios.', 'All eight energies are shown on one instrument here. In real work they come from several kinds of spectra.'],
    setup: r => ({ n: 1, atom: r(Object.keys(atoms)) }),
    controls: [{ key: 'n', label: 'Electron to remove', min: 1, max: 8, step: 1 }],
    draw: (k, s) => {
      const ion = q => (q === 0 ? 'X' : `X${q === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸'[q]}⁺`);
      k.rect(60, 40, 120, 70, { fill: k.C.metal, r: 6 }); k.text('Electron gun', 120, 128, { align: 'center' });
      k.rect(230, 30, 330, 90, { fill: '#eef1fb', r: 14 }); k.arrow(182, 75, 318, 75, { color: k.C.blue }); k.circle(345, 75, 20 - s.n, { fill: k.C.violet }); k.arrow(368, 66, 440, 48, { color: k.C.red });
      k.text(`${ion(s.n - 1)} → ${ion(s.n)} + e⁻`, 465, 88, { align: 'center' }); k.text('Ionisation chamber', 395, 138, { align: 'center', color: k.C.soft });
      const at = k.scale(60, 212, 680, 2.4, 4.8, { step: 0.02, big: 0.2 }), v = level(s);
      k.arrow(at(v), 172, at(v), 210, { color: k.C.red }); k.text('log₁₀ of the energy in kJ/mol', 400, 268, { align: 'center' });
      window(k, 130, 306, 540, v, 0.02, 0.2, 14, k.C.red); k.text('Close-up under the pointer. 1 small division = 0.02', 400, 402, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'n', label: 'Electron removed', from: s => s.n },
      { key: 'y', label: 'log₁₀ E', read: s => near(level(s), 0.01), tol: 0.015 },
      { key: 'E', label: 'Energy E', unit: 'kJ/mol', calc: r => 10 ** r.y, dp: 0 },
    ],
    rows: 8, unique: true,
    graph: { x: 'n', y: 'y', fit: 'none' },
    results: [
      { ask: 'Outer electrons in an atom of X', unit: 'electrons', from: rows => { const E = Object.fromEntries(rows.map(r => [r.n, r.y])); return [1, 2, 3, 4, 5, 6, 7].filter(n => E[n] && E[n + 1]).sort((a, b) => E[b + 1] - E[b] - (E[a + 1] - E[a]))[0]; }, true: s => atoms[s.atom][0], tol: 0.02 },
      { ask: 'First ionisation energy in electronvolts (1 eV per atom = 96.5 kJ/mol)', unit: 'eV', from: rows => mean(rows.filter(r => r.n === 1).map(r => r.E)) / 96.5, true: s => atoms[s.atom][1] / 96.5, tol: 0.04 },
      { ask: 'Element X', pick: Object.keys(atoms), answer: s => s.atom },
    ],
    why: 'The biggest jump marks the change from the outer shell to a full inner shell, and this gives the group. Potassium and sodium both jump after one electron, but the outer electron of potassium is farther from the nucleus and better screened, so it comes off more easily.',
    trials: [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ set: { n } })),
    viva: [
      ['Why is the first ionisation energy of aluminium less than that of magnesium?', 'Aluminium loses a 3p electron, which has more energy and is better screened than the 3s electron of magnesium.'],
      ['Why is the first ionisation energy of sulphur a little less than that of phosphorus?', 'In sulphur two electrons share one 3p orbital and repel each other. Phosphorus has a half-filled 3p set, which is more stable.'],
      ['Why is the second ionisation energy always larger than the first?', 'The second electron is pulled away from an ion that already has a positive charge.'],
      ['Which ion is larger, Na⁺ or F⁻?', 'F⁻. Both have 10 electrons, but the nucleus of fluorine has only 9 protons to hold them.'],
    ],
    problems: [
      r => {
        const p = r(3, 5, 1), g = r(1, 7, 1), core = { 3: [10, 10], 4: [18, 28], 5: [36, 46] }[p][g > 2 ? 1 : 0];
        return { q: `A main-group element has its outer electrons in the shell n = ${p}. Its ionisation energies make their biggest jump after electron number ${g}. What is its atomic number?`, a: core + g, unit: '', tol: 0.001,
          how: say(`The jump shows ${g} outer ${g === 1 ? 'electron' : 'electrons'}, in the shell n = ${p}.`, g > 2 && p > 3 ? `The electrons below them are the noble gas core of ${core - 10} and a full d subshell of 10, which makes ${core}.` : `The electrons below them are the noble gas core of ${core}.`, `Atomic number = ${core} + ${g} = ${core + g}.`) };
      },
      r => {
        const bb = r(150, 250, 10), ab = r(350, 570, 10), root = Math.sqrt(436 * bb), d = ab - root, a = 2.2 + 0.102 * Math.sqrt(d);
        return { q: `Bond energies in kJ/mol are H–H 436, X–X ${bb} and H–X ${ab}. On the Pauling scale hydrogen is 2.20 and X is more electronegative. Find the electronegativity of X, using the geometric mean and the factor 0.102.`, a, unit: '', tol: 0.01,
          how: say(`A purely covalent H–X bond would have √(436 × ${bb}) = ${f(root)} kJ/mol.`, `Extra energy Δ = ${ab} − ${f(root)} = ${f(d)} kJ/mol.`, `Difference in electronegativity = 0.102 × √${f(d)} = ${f(a - 2.2)}.`, `X = 2.20 + ${f(a - 2.2)} = ${f(a)}.`) };
      },
      r => {
        const [name, sym, M, i1, i2] = r([['magnesium', 'Mg', 24, 738, 1451], ['calcium', 'Ca', 40, 590, 1145]]), n = r(0.05, 0.25, 0.05), E = +(n * (i1 + r(0.2, 0.8, 0.05) * i2)).toFixed(1), y = (E - n * i1) / i2, a = (100 * y) / n;
        return { q: `${f(n * M)} g of ${name} vapour takes in ${E.toFixed(1)} kJ and turns completely into a mixture of ${sym}⁺ and ${sym}²⁺. The first two ionisation energies are ${i1} and ${i2} kJ/mol. What percentage of the ions are ${sym}²⁺? (${sym} = ${M})`, a, unit: '%', tol: 0.02,
          how: say(`Moles of atoms = ${f(n * M)}/${M} = ${f(n)}.`, `Every atom loses one electron: ${f(n)} × ${i1} = ${f(n * i1)} kJ.`, `Energy left for the second electron = ${E.toFixed(1)} − ${f(n * i1)} = ${f(E - n * i1)} kJ.`, `${sym}²⁺ = ${f(E - n * i1)}/${i2} = ${f(y)} mol.`, `Percentage = ${f(y)}/${f(n)} × 100 = ${f(a)}%.`) };
      },
    ],
  },
  {
    id: 'jc1-10',
    aim: 'Use silver nitrate and ammonia to identify the halide in two unknown salts, and use the mass of the solid to find the metal.',
    needs: ['Bottles X and Y, each a sodium or potassium halide', 'Dilute nitric acid', 'Silver nitrate solution', 'Dilute (2 mol/L) and concentrated (15 mol/L) ammonia', 'Weighed filter papers and an oven', 'Analytical balance'],
    idea: 'Ag⁺ and X⁻ form a solid AgX: white AgCl, cream AgBr or yellow AgI. Ammonia pulls Ag⁺ away as the ion [Ag(NH₃)₂]⁺, so the more soluble the solid, the less ammonia it needs. The dry mass of AgX from 0.1000 g of salt gives the moles of salt. Use AgCl = 143.3, AgBr = 187.8 and AgI = 234.8.',
    steps: ['Choose a bottle. 0.1000 g of the salt is already dissolved with a little dilute nitric acid.', 'Add excess silver nitrate, look at the solid and read its dry mass.', 'Shake the solid with 20 mL of dilute ammonia, look again and weigh what is left.', 'Shake the rest with 30 mL of concentrated ammonia, look and weigh.', 'Repeat with the other bottle, then work out both salts.'],
    care: ['Use concentrated ammonia only in a fume cupboard.', 'Never store silver nitrate mixed with ammonia. It can form an explosive solid. Add acid and throw it away at once.', 'The nitric acid is needed first, because carbonate ions would also give a white solid with silver.', 'Silver salts turn grey in bright light, so dry and weigh them quickly.'],
    setup: r => { const X = r(Object.keys(salts)), Y = r(Object.keys(salts).filter(q => salts[q][1] !== salts[X][1])); return { bottle: 'Bottle X', stage: 0, bottles: { 'Bottle X': X, 'Bottle Y': Y } }; },
    controls: [
      { key: 'bottle', label: 'Sample', options: ['Bottle X', 'Bottle Y'] },
      { label: 'Add silver nitrate', act: s => { s.stage = 1; }, when: s => s.stage === 0 },
      { label: 'Add dilute ammonia', act: s => { s.stage = 2; }, when: s => s.stage === 1 },
      { label: 'Add concentrated ammonia', act: s => { s.stage = 3; }, when: s => s.stage === 2 },
      { label: 'Take a fresh sample', act: s => { s.stage = 0; }, when: s => s.stage > 0 },
    ],
    change: s => { s.stage = 0; },
    draw: (k, s) => {
      const g = s.stage ? grams(s) : 0, solid = g > 0, color = kind(s)[3];
      k.bench(); k.tube(200, 400, 300, { r: 46, level: s.stage > 1 ? 0.72 : 0.5, liquid: '#edf3f6' });
      if (solid) { k.circle(200, 354, 44, { fill: color, color: null }); k.rect(156, 330, 88, 24, { fill: color, color: null }); for (let i = 0; i < 14; i++) k.circle(166 + ((i * 37) % 70), 318 - ((i * 23) % 60), 4, { fill: color, color: k.C.soft, w: 0.5 }); }
      k.text(s.bottle, 200, 40, { align: 'center', bold: true, size: 19 }); k.text(['Salt solution with dilute nitric acid', 'Silver nitrate added', 'Dilute ammonia added', 'Concentrated ammonia added'][s.stage], 200, 72, { align: 'center' });
      if (s.stage) k.label(solid ? 'Solid' : 'No solid', 320, 350, 236, 352);
      k.rect(470, 300, 250, 100, { fill: k.C.metal, r: 8 }); k.rect(520, 284, 150, 10, { fill: k.C.white }); k.line(595, 294, 595, 300, { w: 6 }); k.digital(595, 350, g.toFixed(4), 'g', { width: 150 });
      k.ellipse(595, 276, 62, 10, { fill: k.C.white }); if (solid) k.ellipse(595, 270, 16 + 80 * g, 5 + 12 * g, { fill: color, w: 1 });
      k.text('Dry solid from the filter', 595, 220, { align: 'center' }); k.text('The paper is already set to zero', 595, 244, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'bottle', label: 'Sample', from: s => s.bottle },
      { key: 'step', label: 'Added', from: s => stages[s.stage - 1] ?? 'Nothing yet' },
      { key: 'seen', label: 'What is left', pick: ['White solid', 'Cream solid', 'Yellow solid', 'Clear, no solid'], read: s => (solidLeft(s) > 0 ? kind(s)[2] : 'Clear, no solid'), when: s => s.stage > 0 || 'Add silver nitrate first.' },
      { key: 'm', label: 'Dry mass of solid', unit: 'g', read: s => +grams(s).toFixed(4), tol: 0.0002 },
    ],
    rows: 6, unique: true,
    results: [
      { ask: 'Halide in bottle X', pick: Object.keys(halides), answer: s => salts[s.bottles['Bottle X']][1] },
      { ask: 'Molar mass of the salt in bottle X', unit: 'g/mol', from: rows => { const r = rows.find(q => q.bottle === 'Bottle X' && q.step === stages[0]); return r ? (0.1 * { White: 143.3, Cream: 187.8, Yellow: 234.8 }[r.seen.split(' ')[0]]) / r.m : NaN; }, true: s => { const [M, X] = salts[s.bottles['Bottle X']]; return M + halides[X][0]; }, tol: 0.02 },
      { ask: 'Salt in bottle X', pick: Object.keys(salts), answer: s => s.bottles['Bottle X'] },
      { ask: 'Salt in bottle Y', pick: Object.keys(salts), answer: s => s.bottles['Bottle Y'] },
    ],
    why: 'From AgCl to AgI the bond becomes more covalent and the solid much less soluble, so ammonia has to work harder. Dilute ammonia dissolves all the AgCl but only a little AgBr, concentrated ammonia dissolves the AgBr, and AgI hardly changes. Potassium salts give less solid than sodium salts, because 0.1000 g of them holds fewer moles.',
    trials: ['Bottle X', 'Bottle Y'].flatMap(bottle => [['Add silver nitrate'], ['Add dilute ammonia'], ['Add concentrated ammonia']].map((acts, i) => ({ set: i ? {} : { bottle }, do: acts }))),
    viva: [
      ['What would sodium fluoride do in this test?', 'Nothing would be seen, because silver fluoride dissolves in water.'],
      ['How else can you tell bromide from iodide?', 'Add chlorine water and shake with an organic solvent. Bromine makes the solvent orange-brown and iodine makes it violet.'],
      ['Why does chlorine push bromine out of bromides?', 'Chlorine is the stronger oxidising agent, so it takes electrons from bromide ions.'],
      ['Why is HF a weaker acid in water than HCl?', 'The H–F bond is very strong, so it does not break easily to give H⁺.'],
    ],
    problems: [
      r => {
        const n = r(0.15, 0.6, 0.05), hot = r([true, false]), a = hot ? (n / 3) * 106.5 : n * 74.5;
        return { q: `${f(22.4 * n)} L of chlorine at STP (22.4 L/mol) is passed into excess ${hot ? 'hot concentrated' : 'cold dilute'} NaOH. What mass of the sodium salt in which chlorine has a positive oxidation number is formed? (NaClO = 74.5, NaClO₃ = 106.5)`, a, unit: 'g', tol: 0.01,
          how: say(`Moles of Cl₂ = ${f(22.4 * n)}/22.4 = ${f(n)}.`, hot ? `Hot concentrated alkali: 3Cl₂ + 6NaOH → 5NaCl + NaClO₃ + 3H₂O, where Cl is +5 in the chlorate.` : `Cold dilute alkali: Cl₂ + 2NaOH → NaCl + NaClO + H₂O, where Cl is +1 in the hypochlorite.`, hot ? `NaClO₃ = ${f(n)}/3 = ${f(n / 3)} mol, or ${f(a)} g.` : `NaClO = ${f(n)} mol, or ${f(a)} g.`) };
      },
      r => {
        const [name, M, b, why] = r([['H₃PO₂', 66, 1, 'two H atoms are joined to P and only one to O'], ['H₃PO₃', 82, 2, 'one H atom is joined to P and two to O'], ['H₃PO₄', 98, 3, 'all three H atoms are joined to O']]), m = r(0.5, 3, 0.1), c = r([0.1, 0.2, 0.25, 0.5]), a = (m / M * b * 1000) / c;
        return { q: `What volume of ${c} mol/L NaOH is needed to neutralise ${f(m)} g of ${name} completely? (molar mass ${M} g/mol)`, a, unit: 'mL', tol: 0.01,
          how: say(`Only H atoms joined to oxygen are acidic. In ${name} ${why}, so it gives ${b} H⁺.`, `Moles of acid = ${f(m)}/${M} = ${f(m / M)}.`, `NaOH needed = ${b} × ${f(m / M)} = ${f((b * m) / M)} mol.`, `Volume = ${f((b * m) / M)}/${c} × 1000 = ${f(a)} mL.`) };
      },
      r => {
        const V = r(300, 600, 50), v = r(20, 45, 1), n = (0.1 * v) / 2, o = n * 22.4, a = V + o / 2;
        return { q: `${V} mL of a mixture of oxygen and ozone, measured at STP, is passed through excess KI solution. The iodine set free needs ${v} mL of 0.10 mol/L Na₂S₂O₃. If the same mixture is heated instead until all its ozone has turned into oxygen, what volume does it fill at STP (22.4 L/mol)? Give at least four figures.`, a, unit: 'mL', tol: 0.003,
          how: say(`O₃ + 2KI + H₂O → I₂ + 2KOH + O₂, and I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻.`, `So 1 mol of O₃ needs 2 mol of thiosulphate: O₃ = 0.10 × ${v}/2 = ${f(n)} mmol.`, `Volume of ozone = ${f(n)} × 22.4 = ${f(o)} mL.`, `On heating, 2O₃ → 3O₂, so the volume grows by half the volume of ozone, ${f(o / 2)} mL.`, `New volume = ${V} + ${f(o / 2)} = ${f(a, 5)} mL.`) };
      },
    ],
  },
];
