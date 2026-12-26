import { clear, mix, bottles } from './salts.js';
import { titration } from './c11b.js';
import { probe } from './c11a.js';

const to = (v, step) => +(Math.round(v / step) * step).toFixed(4), mean = list => list.reduce((a, b) => a + b, 0) / list.length, dp = (v, n = 2) => v.toFixed(n);
const yes = (list, good, bad = 'No change') => c => (list.includes(c) ? good : bad);
const every = (tests, set = {}) => ['A', 'B', 'C'].flatMap(sample => tests.map(test => ({ set: { sample, test, ...set }, do: ['Do the test'], wait: 2 })));
// pH at which excess(h) = 0. excess is the positive minus the negative charge in mol/L, and it grows with h.
const solvePH = excess => { let a = 0, b = 14; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; excess(10 ** -m) > 0 ? (a = m) : (b = m); } return (a + b) / 2; };

// 1
const media = { 'Dilute sulphuric acid': [5, '#eef2f2', 'Mn²⁺'], Water: [3, '#8a5a35', 'MnO₂'], 'Strong sodium hydroxide': [1, '#2f8f5b', 'MnO₄²⁻'] };
// 2: free chloride ions, molar conductance and colour
const complexes = { 'CoCl₃·6NH₃': [3, 432, '#e8a33a'], 'CoCl₃·5NH₃': [2, 261, '#b04a7c'], 'CoCl₃·4NH₃': [1, 102, '#4b9a63'], 'IrCl₃·3NH₃': [0, 0, '#e6dc8a'] };
const formulas = ['[M(NH₃)₆]Cl₃', '[M(NH₃)₅Cl]Cl₂', '[M(NH₃)₄Cl₂]Cl', '[M(NH₃)₃Cl₃]'];
const inside = s => complexes[s.salt === 'Salt X' ? s.x : s.salt];
// 3: percentage of nitrogen. Gas in mL at 27 °C over potash, with 27 mm of water vapour.
const nitrogen = { Acetanilide: 10.4, Nitrobenzene: 11.4, Aniline: 15.1, '2-Nitroaniline': 20.3, Acetamide: 23.7 };
const gas = s => (((s.m * nitrogen[s.x]) / 2800) * 62360 * 300) / (s.P - 27) + (s.sweep === 'Yes' ? 0 : 8), percent = q => ((q.V * (q.P - 27)) / (62360 * 300)) * (2800 / q.m);
// 4
const pKa = { 'Chloroacetic acid': 2.86, '4-Nitrobenzoic acid': 3.44, 'Benzoic acid': 4.2, '4-Methoxybenzoic acid': 4.47, 'Acetic acid': 4.76, Phenol: 9.98 };
const acidPH = s => { const K = 10 ** -pKa[s.acid === 'Acid X' ? s.x : s.acid], V = 20 + s.v, A = 2 / V, Na = (0.1 * s.v) / V; return solvePH(h => h + Na - 1e-14 / h - (A * K) / (K + h)); };
// 6
const halides = ['Halide P', 'Halide Q'];
const timeFor = s => { const one = s.halide === s.sn1; return 1e-3 / (one ? s.k1 * s.R : s.k2 * s.R * s.O); };
// 9: 20 mL of 1.0 M amino acid hydrochloride with 1.0 M NaOH
const amino = { Glycine: [2.35, 9.78], Proline: [1.95, 10.64], Phenylalanine: [2.2, 9.31], Threonine: [2.09, 9.1] };
const aminoPH = s => { const [p1, p2] = amino[s.x], K1 = 10 ** -p1, K2 = 10 ** -p2, V = 20 + s.v, C = 20 / V, Na = s.v / V; return solvePH(h => { const d = h * h + K1 * h + K1 * K2; return h + Na - 1e-14 / h + (C * (h * h - K1 * K2)) / d - C; }); };
const between = (rows, v) => { const list = [...rows].sort((a, b) => a.v - b.v), i = list.findIndex(q => q.v >= v); if (i < 0) return NaN; if (list[i].v === v) return list[i].q; const [a, b] = [list[i - 1], list[i]]; return a ? a.q + ((b.q - a.q) * (v - a.v)) / (b.v - a.v) : NaN; };
// 10: 20 mL of 0.100 M in the flask, 0.100 M in the burette. An indicator changes at the pH given here.
const pairsOf = { 'HCl with NaOH': [null, null], 'Acetic acid with NaOH': [4.76, null], 'HCl with ammonia': [null, 9.25] };
const dyes = { 'Methyl orange': [4.2, '#e8694a', '#f0b23a'], 'Bromothymol blue': [7, '#f0cf4a', '#5a9a78'], Phenolphthalein: [8.8, clear, '#f3b9d6'] };
const changeAt = s => {
  const [Ka, Kb] = pairsOf[s.pair], goal = dyes[s.indicator][0];
  const pH = v => { const V = 20 + v, A = 2 / V, B = (0.1 * v) / V; return solvePH(h => h + (Kb ? (B * h) / (h + 10 ** -Kb) : B) - 1e-14 / h - (Ka ? A / (1 + h / 10 ** -Ka) : A)); };
  let a = 0, b = 48; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; pH(m) < goal ? (a = m) : (b = m); } return b;
};

export default [
  titration({
    id: 'jc2-1',
    aim: 'Find how many electrons each permanganate ion takes in acid, neutral and strongly alkaline solution.',
    needs: ['Potassium permanganate of known strength', '0.0500 M sodium sulphite', 'Dilute sulphuric acid and concentrated sodium hydroxide', 'Burette, 25 mL pipette, conical flask', 'White tile'],
    idea: 'Sulphite gives two electrons: SO₃²⁻ + H₂O → SO₄²⁻ + 2H⁺ + 2e⁻. The electrons lost and gained are equal, so n × (moles of MnO₄⁻) = 2 × (moles of SO₃²⁻). The colour at the end tells you what manganese has become.',
    steps: ['Choose the medium and take a fresh flask with 25.0 mL of permanganate.', 'Read the burette, then run in sulphite until the purple has just gone.', 'Note the colour that is left, and read the burette again.', 'Take two readings in each medium.', 'Work out n for each medium and the oxidation state of manganese.'],
    care: ['Neutral sulphite in acid gives poisonous sulphur dioxide. Work in a fume cupboard, and in practice add the acid only to the permanganate.', 'Strong sodium hydroxide burns the skin.', 'In the green solution manganate is stable only while it stays strongly alkaline.'],
    hidden: r => ({ M: r(0.018, 0.022, 0.001) }), extra: [{ key: 'medium', label: 'Medium', options: Object.keys(media), first: 'Dilute sulphuric acid' }], sets: Object.keys(media).flatMap(medium => [{ medium }, { medium }]),
    info: s => [`Flask: 25.0 mL of ${s.M.toFixed(4)} M KMnO₄`, 'Burette: 0.0500 M sodium sulphite', `Medium: ${s.medium.toLowerCase()}`], volume: s => (media[s.medium][0] * s.M * 25) / 0.1, colours: s => ({ from: '#7b2a78', to: media[s.medium][1], deep: media[s.medium][1] }),
    more: [{ key: 'n', label: 'Electrons for each MnO₄⁻', calc: (q, s) => (q.V * 0.1) / (25 * s.M), dp: 2 }],
    results: [
      ...Object.entries(media).slice(0, 2).map(([medium, [n]]) => ({ ask: `Electrons taken by each MnO₄⁻ in ${medium === 'Water' ? 'neutral solution' : 'acid'}`, from: rows => mean(rows.filter(q => q.medium === medium).map(q => q.n)), true: () => n, tol: 0.05 })),
      { ask: 'What is the green substance in strong alkali?', pick: Object.values(media).map(q => q[2]), answer: () => 'MnO₄²⁻' },
    ],
    why: 'In acid manganese goes from +7 to +2 (5 electrons), in neutral solution to +4 as brown MnO₂ (3 electrons), and in strong alkali only to +6 as green manganate (1 electron). H⁺ ions take away the oxygen of MnO₄⁻, so acid makes it the strongest oxidiser.',
    viva: [
      ['What is the equivalent mass of KMnO₄ in acid?', '158/5 = 31.6.'],
      ['What happens to manganate when acid is added?', 'It disproportionates: 3MnO₄²⁻ + 4H⁺ → 2MnO₄⁻ + MnO₂ + 2H₂O.'],
      ['Why is permanganate purple although Mn⁷⁺ has no d electrons?', 'Light moves an electron from oxygen to manganese. This is charge transfer.'],
    ],
    problems: [
      r => { const v = r(10, 30, 1), m = r([0.01, 0.02, 0.04]); return { q: `What volume of ${m} M KMnO₄ in acid reacts with ${v} mL of 0.10 M FeSO₄?`, a: (v * 0.1) / (5 * m), unit: 'mL', how: `Fe²⁺ gives 1 electron and MnO₄⁻ takes 5. V = ${v} × 0.10 / (5 × ${m}) = ${dp((v * 0.1) / (5 * m))} mL.` }; },
      r => { const v = r(20, 60, 5); return { q: `How many moles of KI are oxidised to I₂ by ${v} mL of 0.10 M K₂Cr₂O₇ in acid? Give the answer in mmol.`, a: v * 0.6, unit: 'mmol', how: `Cr₂O₇²⁻ takes 6 electrons and I⁻ gives 1. Moles of KI = 6 × ${v} × 0.10 = ${dp(v * 0.6)} mmol.` }; },
      r => { const d = r(1, 5, 1); return { q: `Find the spin-only magnetic moment of an ion with ${d} unpaired d electrons.`, a: Math.sqrt(d * (d + 2)), unit: 'BM', how: `μ = √(n(n + 2)) = √(${d} × ${d + 2}) = ${dp(Math.sqrt(d * (d + 2)))} BM.` }; },
    ],
  }),
  {
    id: 'jc2-2',
    aim: "Find the formulas of ammine complexes as Werner did, from the silver chloride they give and from their conductance.",
    needs: ['Four ammine chlorides of cobalt and iridium', 'Salt X', 'Silver nitrate solution', 'Sintered crucible, oven and balance', 'Conductivity meter'],
    idea: 'Only chloride outside the coordination sphere is free to form AgCl (143.3 g/mol) with cold silver nitrate. Chloride bound to the metal is not precipitated. The molar conductance tells how many ions one formula unit gives: about 100 S cm²/mol for two, 260 for three and 430 for four.',
    steps: ['Choose a salt and the amount to dissolve.', 'Add excess silver nitrate, then filter, dry and weigh the solid.', 'Read the balance and the conductivity meter.', 'Work out the moles of AgCl for each mole of salt.', 'Do this for all four salts and for salt X.'],
    care: ['Keep the solution cold and work fast. Bound chloride slowly comes off in warm water.', 'Keep silver chloride away from strong light. It turns grey.', 'Dry the solid to constant mass.'],
    setup: r => ({ salt: 'CoCl₃·6NH₃', m: 2, x: r(Object.keys(complexes)), on: false, t: 0 }),
    controls: [{ key: 'salt', label: 'Salt', options: [...Object.keys(complexes), 'Salt X'] }, { key: 'm', label: 'Amount of salt', min: 1, max: 5, step: 0.5, unit: 'mmol' }, { label: 'Add silver nitrate, filter, dry and weigh', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(3, s.t + dt); },
    draw: (k, s) => {
      const [n, L, color] = inside(s), p = s.on ? Math.min(1, s.t / 2) : 0, tint = s.salt === 'Salt X' ? '#cfd6d2' : color, dry = s.t >= 3;
      k.bench(); k.beaker(170, 406, 190, 180, { level: 0.7, liquid: mix('#eef4f6', tint, 0.55), alpha: 1 }); if (n) for (let i = 0; i < 12 * n * p; i++) k.circle(86 + (i * 47) % 170, 396 - ((i * 17) % 20) - (1 - p) * 70, 4, { fill: k.C.white, w: 0.7 });
      k.text(s.salt === 'Salt X' ? 'Salt X, colour hidden' : s.salt, 170, 430, { align: 'center' }); if (s.on && !n && p === 1) k.text('No solid forms', 170, 200, { align: 'center' });
      k.rect(340, 364, 180, 46, { fill: k.C.metal, r: 6 }); k.digital(430, 387, (dry ? n * s.m * 0.1433 : 0).toFixed(3), 'g'); k.arc(430, 306, 52, 25, 155); if (dry && n) k.poly([[396, 354], [430, 344 - 6 * n], [464, 354]], { close: true, fill: k.C.white }); k.text('Dry silver chloride', 430, 280, { align: 'center' });
      k.rect(570, 90, 200, 120, { fill: '#e7ebef', r: 8 }); k.digital(670, 134, L, 'S cm²/mol', { width: 180 }); k.text('Molar conductance', 670, 184, { align: 'center', size: 15 }); k.text('of the salt before silver is added', 670, 232, { align: 'center', size: 14, color: k.C.soft });
    },
    columns: [
      { key: 'salt', label: 'Salt', from: s => s.salt }, { key: 'm', label: 'Amount', unit: 'mmol', from: s => s.m },
      { key: 'w', label: 'Mass of AgCl', unit: 'g', read: s => +(inside(s)[0] * s.m * 0.1433).toFixed(3), tol: 0.001, when: s => (s.on && s.t >= 3) || 'Add silver nitrate and wait for the dry solid.' }, { key: 'L', label: 'Molar conductance', unit: 'S cm²/mol', read: s => inside(s)[1], tol: 1 },
      { key: 'n', label: 'AgCl for each salt', calc: q => (1000 * q.w) / 143.3 / q.m, dp: 2 },
    ],
    unique: true, rows: 5,
    results: [
      { ask: 'Formula of salt X', pick: formulas, answer: s => formulas[Object.keys(complexes).indexOf(s.x)] },
      { ask: 'Ions given by one unit of CoCl₃·5NH₃', from: rows => rows.find(q => q.salt === 'CoCl₃·5NH₃')?.n + 1, true: () => 3, tol: 0.02 },
      { ask: 'Coordination number of the metal in all these salts', pick: ['3', '4', '6'], answer: () => '6' },
    ],
    why: 'Each time one ammonia is missing, one chloride takes its place next to the metal and is no longer free. The number of groups around the metal stays 6. Werner used an iridium salt for the last one, because the cobalt compound with three ammonia molecules is hard to make pure.',
    trials: [...Object.keys(complexes), 'Salt X'].map(salt => ({ set: { salt, m: 2 }, do: ['Add silver nitrate, filter, dry and weigh'], wait: 4 })),
    viva: [
      ['What are primary and secondary valency?', "Werner's names for the oxidation state (ionisable) and the coordination number (directed in space)."],
      ['How many isomers has [Co(NH₃)₄Cl₂]⁺?', 'Two: cis, which is violet, and trans, which is green.'],
      ['Name [Co(NH₃)₅Cl]Cl₂.', 'Pentaamminechloridocobalt(III) chloride.'],
    ],
    problems: [
      r => { const n = r(1, 3, 1), m = r(2, 8, 1); return { q: `${m} mmol of a complex CrCl₃·6H₂O gives ${dp(n * m * 0.1433, 3)} g of AgCl with excess AgNO₃. How many chloride ions are outside the coordination sphere?`, a: n, how: `Moles of AgCl = ${dp(n * m * 0.1433, 3)}/143.3 = ${n * m} mmol. ${n * m}/${m} = ${n}.` }; },
      r => { const d = r(4, 7, 1), high = { 4: 4, 5: 5, 6: 4, 7: 3 }[d], low = { 4: 2, 5: 1, 6: 0, 7: 1 }[d], t = 0.4 * Math.min(6, d) - 0.6 * (d - Math.min(6, d)); return { q: `A d${'⁰¹²³⁴⁵⁶⁷'[d]} ion is in a strong octahedral field (low spin). Find its crystal field stabilisation energy in units of Δₒ, leaving out the pairing energy. Give the size without sign.`, a: t, unit: 'Δₒ', how: `${Math.min(6, d)} electrons in t₂g and ${d - Math.min(6, d)} in e_g: ${Math.min(6, d)} × 0.4 − ${d - Math.min(6, d)} × 0.6 = ${dp(t, 1)}. It has ${low} unpaired electrons, against ${high} in a weak field.` }; },
      r => { const l = r(450, 650, 10); return { q: `A complex absorbs light most strongly at ${l} nm. Find Δₒ in kJ/mol.`, a: 119627 / l, unit: 'kJ/mol', how: `Δₒ = N_A hc/λ = 1.196 × 10⁵ / ${l} = ${dp(119627 / l, 1)} kJ/mol.` }; },
    ],
  },
  {
    id: 'jc2-3',
    aim: "Find the percentage of nitrogen in an organic compound by Dumas' method, and identify the compound.",
    needs: ['Pure compound X', 'Combustion tube with copper oxide and a copper gauze', 'Carbon dioxide supply', 'Nitrometer with potassium hydroxide', 'Barometer and thermometer', 'Balance'],
    idea: 'Heated with copper oxide, all the nitrogen of the compound becomes N₂. Potash absorbs CO₂, so only N₂ and water vapour collect over it. n(N₂) = (P − f)V/(RT), where f is the pressure of water vapour (27 mm at 27 °C), and %N = 28n × 100/m.',
    steps: ['Choose whether to sweep the tube with carbon dioxide first, and the mass of X.', 'Burn the sample and wait until no more gas collects.', 'Read the volume of gas in the nitrometer and the barometer.', 'Take at least four readings with a swept tube, and one without.', 'Find %N and compare it with the list.'],
    care: ['The copper gauze must be red hot. It turns oxides of nitrogen into N₂.', 'Bring the potash levels inside and outside to the same height before you read.', 'Potash burns the skin.'],
    setup: r => ({ x: r(Object.keys(nitrogen)), P: r(740, 760, 1), sweep: 'No', m: 0.2, on: false, t: 0 }),
    controls: [{ key: 'sweep', label: 'Swept with CO₂ first', options: ['No', 'Yes'] }, { key: 'm', label: 'Mass of X', min: 0.1, max: 0.3, step: 0.05, unit: 'g' }, { label: 'Burn the sample', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(3, s.t + dt); },
    draw: (k, s) => {
      const V = s.on ? (gas(s) * s.t) / 3 : 0, y = 50 + V * 3.1;
      k.bench(); k.rect(60, 200, 260, 34, { fill: k.C.glass, r: 6 }); for (let i = 0; i < 22; i++) k.circle(130 + (i * 23) % 110, 210 + (i * 7) % 18, 4, { fill: k.C.black, color: null }); k.rect(250, 206, 40, 22, { fill: k.C.copper, r: 4 }); k.ellipse(98, 220, 18, 6, { fill: '#f3e9c6' });
      if (s.on && s.t < 3) for (const x of [100, 160, 220, 270]) k.flame(x, 290, 46, s.t); k.arrow(14, 217, 56, 217); k.text('CO₂', 14, 192); k.text('Copper oxide', 180, 182, { align: 'center', size: 15 }); k.text('Copper gauze', 290, 252, { align: 'center', size: 15 }); k.text('Sample', 92, 252, { align: 'center', size: 15 });
      k.poly([[320, 217], [360, 217], [360, 380], [420, 380]], { w: 5 }); k.rect(404, 50, 36, 340, { fill: '#e9e2f0' }); k.rect(405, 51, 34, y - 51, { fill: k.C.white, color: null }); k.line(404, y, 440, y, { w: 1.5 }); k.scale(446, 50, 310, 100, 0, { vertical: true, step: 2, big: 20 }); k.text('mL', 469, 376, { align: 'center', size: 14 }); k.label('Potash', 350, 340, 404, 340, {});
      k.text('Gas in the nitrometer (mL)', 660, 26, { align: 'center' }); k.eyepiece(660, 126, 84, V, { step: 0.5, big: 5, down: true, min: 0 }); k.text('Barometer', 660, 246, { align: 'center' }); k.digital(660, 280, s.P, 'mm', { width: 130 }); k.text('Room and potash: 27 °C', 660, 326, { align: 'center' });
    },
    columns: [
      { key: 'sweep', label: 'Swept', from: s => s.sweep }, { key: 'm', label: 'Mass of X', unit: 'g', from: s => s.m },
      { key: 'V', label: 'Volume of gas', unit: 'mL', read: s => to(gas(s), 0.5), tol: 0.5, when: s => (s.on && s.t >= 3) || 'Burn the sample and wait until the gas stops.' }, { key: 'P', label: 'Barometer', unit: 'mm', read: s => s.P, tol: 0.5 },
      { key: 'N', label: 'Nitrogen', unit: '%', calc: percent, dp: 1 },
    ],
    unique: true, rows: 5,
    results: [
      { ask: 'Percentage of nitrogen in X (swept tube)', unit: '%', from: rows => mean(rows.filter(q => q.sweep === 'Yes').map(q => q.N)), true: s => nitrogen[s.x], tol: 0.03 },
      { ask: 'Compound X is', pick: Object.keys(nitrogen), answer: s => s.x },
      { ask: 'If the tube is not swept with CO₂, the percentage comes out', pick: ['Too low', 'Too high', 'Right'], answer: () => 'Too high' },
    ],
    why: 'The gas is wet nitrogen, so the water vapour must be taken off the pressure. If air is left in the tube, its nitrogen is counted too. The error matters more for a small sample, because the volume of trapped air is always the same.',
    trials: [['Yes', 0.15], ['Yes', 0.2], ['Yes', 0.25], ['Yes', 0.3], ['No', 0.2]].map(([sweep, m]) => ({ set: { sweep, m }, do: ['Burn the sample'], wait: 4 })),
    viva: [
      ["When does Kjeldahl's method fail?", 'For nitro and azo compounds and for nitrogen in a ring, such as pyridine. Their nitrogen does not become ammonium sulphate.'],
      ['Why is the gas collected over potash and not over water?', 'Potash absorbs the carbon dioxide, so that only nitrogen is measured.'],
      ['Which method finds halogens?', 'The Carius method, with fuming nitric acid and silver nitrate.'],
    ],
    problems: [
      r => { const m = r(0.2, 0.5, 0.05), v = r(10, 40, 2); return { q: `Ammonia from ${dp(m)} g of a compound (Kjeldahl) neutralises ${v} mL of 0.10 M HCl. Find the percentage of nitrogen.`, a: (0.14 * v) / m, unit: '%', how: `%N = 1.4 × M × V / m = 1.4 × 0.10 × ${v} / ${dp(m)} = ${dp((0.14 * v) / m)}%.` }; },
      r => { const m = r(0.15, 0.4, 0.05), w = r(0.1, 0.4, 0.02); return { q: `In a Carius estimation ${dp(m)} g of a compound gives ${dp(w)} g of AgBr (188 g/mol). Find the percentage of bromine.`, a: ((80 * w) / 188 / m) * 100, unit: '%', how: `%Br = (80/188) × ${dp(w)}/${dp(m)} × 100 = ${dp(((80 * w) / 188 / m) * 100)}%.` }; },
      r => { const V = r(20, 60, 2); return { q: `${V} mL of nitrogen is collected at 300 K and 715 mm (dry) from 0.30 g of a compound. Find the percentage of nitrogen.`, a: ((V * 715) / (62360 * 300)) * (2800 / 0.3), unit: '%', how: `n = PV/RT = (715/760) × ${V / 1000} / (0.0821 × 300) mol. %N = 28n × 100/0.30 = ${dp(((V * 715) / (62360 * 300)) * (2800 / 0.3))}%.`, tol: 0.02 }; },
    ],
  },
  {
    id: 'jc2-4',
    aim: 'Measure the pKa of organic acids and explain their order from the groups in the molecule.',
    needs: ['Solutions of six acids, 0.10 M', '0.10 M sodium hydroxide', 'Burette and 20 mL pipette', 'pH meter', 'Acid X'],
    idea: "In a partly neutralised acid pH = pKa + log([A⁻]/[HA]). With 20 mL of acid and v mL of base of the same strength, [A⁻]/[HA] = v/(20 − v). At v = 10 mL the pH equals pKa. A group that pulls electrons away makes the anion more stable and the acid stronger.",
    steps: ['Choose an acid and add some base, from 5 to 15 mL.', 'Read the pH meter.', 'Work out pKa from each reading.', 'Do this for all six acids and for acid X.', 'Put the acids in order and look at their groups.'],
    care: ['Phenol and chloroacetic acid burn the skin badly. Wear gloves.', 'Rinse the electrode between acids.', 'Some of these acids hardly dissolve in cold water. A little alcohol is used in practice, and it shifts the values a little.'],
    setup: r => ({ acid: 'Acetic acid', v: 0, x: r(Object.keys(pKa)) }),
    controls: [{ key: 'acid', label: 'Acid', options: [...Object.keys(pKa), 'Acid X'] }, { key: 'v', label: 'Base added', min: 0, max: 18, step: 1, unit: 'mL' }], change: (s, key) => { if (key === 'acid') s.v = 0; },
    draw: (k, s) => { probe(k, 250, acidPH(s), '#e3eef3', 2); k.stand(70, 20, 410, 200, 34); k.burette(205, 12, 262, s.v, {}); k.text('0.10 M NaOH', 246, 44); k.text(`20 mL of 0.10 M ${s.acid === 'Acid X' ? 'acid X' : s.acid.toLowerCase()}`, 250, 428, { align: 'center' }); k.digital(480, 300, s.v.toFixed(1), 'mL'); k.text('Base added', 480, 340, { align: 'center' }); },
    columns: [
      { key: 'acid', label: 'Acid', from: s => s.acid }, { key: 'v', label: 'Base added', unit: 'mL', from: s => s.v },
      { key: 'q', label: 'pH', read: s => +acidPH(s).toFixed(2), tol: 0.02, when: s => (s.v >= 5 && s.v <= 15) || 'Add between 5 and 15 mL of base, so that both the acid and its ion are present.' },
      { key: 'pKa', label: 'pKa', calc: q => q.q - Math.log10(q.v / (20 - q.v)), dp: 2 },
    ],
    unique: true, rows: 7,
    results: [
      { ask: 'pKa of benzoic acid', from: rows => mean(rows.filter(q => q.acid === 'Benzoic acid').map(q => q.pKa)), true: () => 4.2, tol: 0.02 },
      { ask: 'Acid X is', pick: Object.keys(pKa), answer: s => s.x },
      { ask: '4-Nitrobenzoic acid is stronger than benzoic acid because NO₂', pick: ['Pulls electrons away and makes the anion more stable', 'Pushes electrons towards COO⁻', 'Forms a hydrogen bond with water'], answer: () => 'Pulls electrons away and makes the anion more stable' },
    ],
    why: 'Chlorine and NO₂ pull electrons and spread the negative charge, so the acid is stronger. OCH₃ in position 4 pushes electrons by resonance and makes it weaker. Phenol is far weaker, because the charge in its ion spreads to carbon atoms and not over two equal oxygens.',
    trials: [...Object.keys(pKa), 'Acid X'].map((acid, i) => ({ set: { acid, v: [10, 8, 12, 10, 6, 10, 10][i] } })),
    viva: [
      ['Arrange CH₃COOH, ClCH₂COOH and Cl₃CCOOH by strength.', 'Cl₃CCOOH > ClCH₂COOH > CH₃COOH. More chlorine atoms pull more strongly.'],
      ['Why is 2-nitrophenol more volatile than 4-nitrophenol?', 'It has a hydrogen bond inside the molecule, so the molecules do not hold on to each other.'],
      ['How does the inductive effect change with distance?', 'It gets weak fast and is almost gone after three carbon atoms.'],
    ],
    problems: [
      r => { const p = r(3.5, 5.5, 0.1), q = r([2, 3, 4, 9]); return { q: `Find the pH of a buffer with pKa ${dp(p, 1)} in which [A⁻] is ${q} times [HA].`, a: p + Math.log10(q), how: `pH = ${dp(p, 1)} + log ${q} = ${dp(p + Math.log10(q))}.` }; },
      r => { const p = r(3, 5, 0.1), c = r([0.1, 0.2, 0.5]); return { q: `Estimate the pH of a ${c} M solution of a weak acid with pKa ${dp(p, 1)}, using [H⁺] = √(Ka c).`, a: (p - Math.log10(c)) / 2, how: `pH = ½(pKa − log c) = ½(${dp(p, 1)} − (${dp(Math.log10(c))})) = ${dp((p - Math.log10(c)) / 2)}.` }; },
      r => { const a = r(2.5, 3.5, 0.1), b = r(4.2, 4.8, 0.1); return { q: `Acid P has pKa ${dp(a, 1)} and acid Q has pKa ${dp(b, 1)}. How many times larger is Ka of P?`, a: 10 ** (b - a), how: `Ratio = 10^(${dp(b, 1)} − ${dp(a, 1)}) = ${dp(10 ** (b - a), 1)}.`, tol: 0.03 }; },
    ],
  },
  bottles({
    id: 'jc2-5',
    aim: 'Find the structure of an alkene from the products of its ozonolysis.',
    needs: ['Alkenes A, B and C', 'Ozone generator, zinc dust and water', 'Bromine water', "Tollens' reagent", 'Iodine and sodium hydroxide', 'Chromotropic acid in sulphuric acid for methanal'],
    idea: 'Ozone followed by zinc and water cuts the C=C bond and puts oxygen on each of the two carbons. A =CH₂ end gives methanal, a =CHR end another aldehyde, and a =CR₂ end a ketone. Joining the pieces at the oxygens gives back the alkene.',
    steps: ['Test sample A with bromine water to confirm the double bond.', "Do Tollens' test on the products of ozonolysis. It shows an aldehyde.", 'Do the iodoform test. It shows CH₃CO– or ethanal.', 'Test for methanal with chromotropic acid.', 'Repeat for samples B and C and choose the alkene that fits.'],
    care: ['Ozone is poisonous, and ozonides can explode when dry. Work in a fume cupboard and keep the solution cold.', 'Zinc is needed. Without it hydrogen peroxide oxidises the aldehydes to acids.', 'Chromotropic acid is dissolved in strong sulphuric acid, which burns the skin.'],
    kinds: ['Ethene', 'Propene', 'But-2-ene', 'Hex-3-ene', '2,3-Dimethylbut-2-ene'], ask: 'Alkene in sample',
    looks: { 'No change': {}, 'Orange colour goes': { liquid: clear }, 'Silver mirror': { mirror: true }, 'Yellow solid': { solid: '#f3dc4a' }, 'Purple solution': { liquid: '#7a3f9a' } },
    tests: {
      'Bromine water': { how: 'Shake the alkene itself with bromine water.', was: '#e8a04a', see: () => 'Orange colour goes' },
      "Tollens' reagent": { how: "Ozonolysis products, warmed with Tollens' reagent.", see: yes(['Ethene', 'Propene', 'But-2-ene', 'Hex-3-ene'], 'Silver mirror') },
      Iodoform: { how: 'Ozonolysis products, warmed with iodine and sodium hydroxide.', see: yes(['Propene', 'But-2-ene', '2,3-Dimethylbut-2-ene'], 'Yellow solid') },
      'Chromotropic acid': { how: 'Ozonolysis products, warmed with chromotropic acid.', see: yes(['Ethene', 'Propene'], 'Purple solution') },
    },
    rows: 12, unique: true,
    why: 'Ethene gives only methanal. Propene gives methanal and ethanal. But-2-ene gives ethanal only, and hex-3-ene propanal only, which fails the iodoform test. 2,3-Dimethylbut-2-ene gives only propanone, a ketone, so the mirror test is negative.',
    trials: every(['Bromine water', "Tollens' reagent", 'Iodoform', 'Chromotropic acid']),
    viva: [
      ['What do you get from but-1-ene?', 'Methanal and propanal.'],
      ['How does hot KMnO₄ in acid differ from ozone?', 'It oxidises the pieces further: aldehydes to acids and methanal to carbon dioxide.'],
      ['What does a ring such as cyclohexene give?', 'One molecule with two CHO groups, hexanedial.'],
    ],
    problems: [
      r => { const n = r(2, 6, 1); return { q: `An alkene CₙH₂ₙ gives two molecules of an aldehyde with ${n} carbon atoms each on ozonolysis. Find its molar mass.`, a: 28 * n, unit: 'g/mol', how: `The alkene has 2 × ${n} = ${2 * n} carbon atoms, so M = ${2 * n} × 14 = ${28 * n} g/mol.` }; },
      r => { const n = r(2, 6, 1); return { q: `How many moles of O₂ are needed to burn one mole of an alkene with ${n} carbon atoms?`, a: 1.5 * n, unit: 'mol', how: `CₙH₂ₙ + (3n/2)O₂ → nCO₂ + nH₂O, so 1.5 × ${n} = ${1.5 * n}.` }; },
      r => { const m = r(2, 10, 0.5), d = r(1, 3, 1); return { q: `${dp(m, 1)} g of a hydrocarbon of molar mass 80 g/mol takes up ${dp((m / 80) * d * 160)} g of bromine. How many C=C bonds does one molecule have?`, a: d, how: `Moles of Br₂ ÷ moles of hydrocarbon = ${dp((m / 80) * d, 4)}/${dp(m / 80, 4)} = ${d}.` }; },
    ],
  }),
  {
    id: 'jc2-6',
    aim: 'Find the rate laws of two alkyl bromides with hydroxide, and decide which one reacts by SN1 and which by SN2.',
    needs: ['Bromides P and Q in aqueous alcohol', 'Sodium hydroxide solutions', 'Bromide electrode with a timer', 'Water bath at 27 °C'],
    idea: 'R–Br + OH⁻ → R–OH + Br⁻. In SN2 both take part in the single step, so rate = k[RBr][OH⁻]. In SN1 the slow step is R–Br → R⁺ + Br⁻, so rate = k[RBr] and hydroxide does not matter. The timer stops when [Br⁻] reaches 0.001 M, so rate = 0.001/t.',
    steps: ['Choose a bromide and both concentrations, then mix.', 'Read the time when the timer stops.', 'Change only [RBr] and repeat. Then change only [OH⁻].', 'Do the same with the other bromide.', 'Decide which concentrations matter for each one.'],
    care: ['Alkyl bromides are poisonous and some cause cancer. Use gloves and a fume cupboard.', 'Keep the temperature the same in all runs.', 'Only a little reacts before the timer stops, so the concentrations hardly change.'],
    setup: r => ({ halide: 'Halide P', R: 0.1, O: 0.1, sn1: r(halides), k1: r(1.5e-4, 3e-4, 1e-5), k2: r(1.5e-3, 3e-3, 1e-4), on: false, t: 0 }),
    controls: [{ key: 'halide', label: 'Bromide', options: halides }, { key: 'R', label: '[RBr] (M)', options: [0.1, 0.2, 0.4] }, { key: 'O', label: '[OH⁻] (M)', options: [0.1, 0.2, 0.4] }, { label: 'Mix and start the timer', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(timeFor(s), s.t + dt * 15); },
    draw: (k, s) => {
      const p = s.on ? s.t / timeFor(s) : 0; k.bench(); k.beaker(230, 406, 210, 170, { level: 0.72, liquid: '#e2edf2' }); for (let i = 0; i < 18; i++) k.circle(140 + (i * 41) % 180, 300 + (i * 29) % 96, 6, { fill: i < 18 * p ? k.C.orange : '#8fa3b8', color: null });
      k.poly([[290, 310], [290, 120], [560, 120]], { w: 3 }); k.rect(282, 250, 16, 120, { fill: k.C.glass, r: 6 }); k.label('Bromide electrode', 180, 200, 281, 268); k.circle(420, 300, 6, { fill: '#8fa3b8', color: null }); k.text('RBr', 436, 300); k.circle(420, 330, 6, { fill: k.C.orange, color: null }); k.text('Br⁻', 436, 330);
      k.clock(640, 130, s.t, { r: 56, dp: 0 }); k.text(s.on && p >= 1 ? 'The timer has stopped' : 'The clock here is 15 times fast.', 640, 280, { align: 'center', size: 15, color: k.C.soft }); k.text(`${s.halide}: ${s.R} M, hydroxide: ${s.O} M`, 230, 430, { align: 'center' });
    },
    columns: [
      { key: 'halide', label: 'Bromide', from: s => s.halide }, { key: 'R', label: '[RBr]', unit: 'M', from: s => s.R }, { key: 'O', label: '[OH⁻]', unit: 'M', from: s => s.O },
      { key: 't', label: 'Time', unit: 's', read: s => Math.round(timeFor(s)), tol: 1, when: s => (s.on && s.t >= timeFor(s)) || 'Mix and wait until the timer stops.' }, { key: 'v', label: 'Rate', unit: '10⁻⁶ M/s', calc: q => 1000 / q.t, dp: 1 },
    ],
    unique: true, rows: 6,
    results: [
      { ask: 'Which bromide reacts by SN1?', pick: halides, answer: s => s.sn1 },
      { ask: 'Rate constant of the SN2 reaction, in 10⁻³ M⁻¹ s⁻¹', from: (rows, line, s) => mean(rows.filter(q => q.halide !== s.sn1).map(q => q.v / 1000 / (q.R * q.O))), true: s => s.k2 * 1000, tol: 0.03 },
      { ask: 'Which of these is most likely the SN1 bromide?', pick: ['Bromoethane', '1-Bromopropane', '2-Bromo-2-methylpropane'], answer: () => '2-Bromo-2-methylpropane' },
    ],
    why: 'For one bromide the rate does not change with [OH⁻], so hydroxide is not in the slow step: that is SN1. For the other the rate doubles when either concentration doubles: SN2. Tertiary bromides choose SN1, because three alkyl groups make the cation stable and block the attack from behind.',
    trials: halides.flatMap(halide => [[0.1, 0.1], [0.2, 0.1], [0.1, 0.2], [0.2, 0.4]].map(([R, O]) => ({ set: { halide, R, O }, do: ['Mix and start the timer'], wait: 6 }))),
    viva: [
      ['What happens to the shape of the carbon in SN2?', 'It is turned inside out, like an umbrella in the wind. This is called inversion.'],
      ['What does SN1 give from one optical isomer?', 'Mostly a mixture of both, because the flat cation can be attacked from either side.'],
      ['Which solvent helps SN1?', 'A polar one such as water, which surrounds the ions and makes them stable.'],
    ],
    problems: [
      r => { const a = r([2, 3, 4]), b = r([2, 3, 5]); return { q: `In an SN2 reaction [RBr] is made ${a} times and [OH⁻] ${b} times as large. By what factor does the rate grow?`, a: a * b, how: `Rate = k[RBr][OH⁻], so ${a} × ${b} = ${a * b}.` }; },
      r => { const k = r(1, 9, 0.5); return { q: `An SN1 reaction has k = ${dp(k, 1)} × 10⁻⁴ s⁻¹. Find its half-life in minutes.`, a: 0.6931 / (k * 1e-4) / 60, unit: 'min', how: `t½ = 0.693/k = 0.693/(${dp(k, 1)} × 10⁻⁴) s = ${dp(0.6931 / (k * 1e-4) / 60, 1)} min.` }; },
      r => { const ee = r(10, 90, 10); return { q: `A substitution gives a product with ${ee}% enantiomeric excess of the inverted form. What percentage of the product is inverted?`, a: 50 + ee / 2, unit: '%', how: `Inverted − retained = ${ee} and the sum is 100, so inverted = (100 + ${ee})/2 = ${50 + ee / 2}%.` }; },
    ],
  },
  bottles({
    id: 'jc2-7',
    aim: 'Identify alcohols by the Lucas test, oxidation, the iodoform test and an ester test.',
    needs: ['Alcohols A, B and C', 'Lucas reagent (zinc chloride in concentrated HCl)', 'Acid dichromate', 'Iodine and sodium hydroxide', 'Salicylic acid and concentrated sulphuric acid', 'Water bath'],
    idea: 'Lucas reagent turns an alcohol into a chloride that does not dissolve, so the tube goes cloudy: at once for tertiary, in about 5 minutes for secondary and not in the cold for primary. Dichromate oxidises primary and secondary alcohols. Iodoform needs the group CH₃CH(OH)–.',
    steps: ['Do the Lucas test on sample A. It shows primary, secondary or tertiary.', 'Do the iodoform test.', 'Use dichromate and the ester test for what is left open.', 'Repeat for samples B and C.', 'Name each alcohol.'],
    care: ['Alcohols catch fire easily. Heat them only in a water bath.', 'Methanol is poisonous and can cause blindness.', 'Lucas reagent and dichromate are corrosive, and dichromate can cause cancer.'],
    kinds: ['Methanol', 'Ethanol', 'Propan-1-ol', 'Propan-2-ol', '2-Methylpropan-2-ol'], ask: 'Alcohol in sample',
    looks: { 'No change': {}, 'Cloudy at once': { liquid: '#f4f6f6', upper: '#ffffff' }, 'Cloudy after 5 minutes': { liquid: '#eef2f3', upper: '#f7f9f9' }, 'Orange turns green': { liquid: '#4f9a6a' }, 'Yellow solid': { solid: '#f3dc4a' }, 'Smell of oil of wintergreen': { upper: '#f2eccb' } },
    tests: {
      'Lucas reagent': { how: 'Shake with Lucas reagent at room temperature.', see: c => (c === '2-Methylpropan-2-ol' ? 'Cloudy at once' : c === 'Propan-2-ol' ? 'Cloudy after 5 minutes' : 'No change') },
      'Acid dichromate': { how: 'Warm with potassium dichromate and dilute sulphuric acid.', was: '#ec8a2c', see: c => (c === '2-Methylpropan-2-ol' ? 'No change' : 'Orange turns green') },
      Iodoform: { how: 'Warm with iodine and sodium hydroxide.', see: yes(['Ethanol', 'Propan-2-ol'], 'Yellow solid') },
      'Salicylic acid': { how: 'Warm with salicylic acid and a drop of sulphuric acid, then pour into water.', see: yes(['Methanol'], 'Smell of oil of wintergreen') },
    },
    says: s => (s.done && s.t >= 1 && s.test === 'Salicylic acid' ? (s.hidden['ABC'.indexOf(s.sample)] === 'Methanol' ? 'Smell: oil of wintergreen.' : 'Smell: nothing like oil of wintergreen.') : ''),
    rows: 12, unique: true,
    why: 'The Lucas test follows the stability of the cation R⁺, so tertiary alcohols react fastest. A tertiary alcohol has no hydrogen on the carbon with OH and cannot be oxidised without breaking a C–C bond. Only ethanol among primary alcohols gives iodoform.',
    trials: every(['Lucas reagent', 'Acid dichromate', 'Iodoform', 'Salicylic acid']),
    viva: [
      ['What does the Lucas test tell about allyl and benzyl alcohol?', 'They react fast although they are primary, because their cations are stabilised by resonance.'],
      ['How do you tell ethanol from propan-2-ol?', 'Both give iodoform, but only propan-2-ol goes cloudy with Lucas reagent.'],
      ['What is the yellow solid?', 'Iodoform, CHI₃.'],
    ],
    problems: [
      r => { const m = r([32, 46, 60, 74]), g = r(2, 9, 0.5); return { q: `${dp(g, 1)} g of an alcohol with one OH group and molar mass ${m} g/mol reacts with excess sodium. What volume of H₂ forms at STP (22.4 L/mol)?`, a: (g / m / 2) * 22.4, unit: 'L', how: `2ROH → H₂, so V = ½ × (${dp(g, 1)}/${m}) × 22.4 = ${dp((g / m / 2) * 22.4, 3)} L.` }; },
      r => { const n = r(1, 4, 1), M = r(80, 140, 2); return { q: `A compound of molar mass ${M} g/mol becomes ${M + 42 * n} g/mol after acetylation with acetyl chloride. How many OH groups does it have?`, a: n, how: `Each OH becomes OCOCH₃ and adds 42. (${M + 42 * n} − ${M})/42 = ${n}.` }; },
      r => { const y = r(50, 90, 5); return { q: `Ethanol (9.2 g) is heated with excess acid to give ethene in ${y}% yield. What mass of ethene forms?`, a: 5.6 * (y / 100), unit: 'g', how: `9.2 g is 0.20 mol, which can give 5.6 g. 5.6 × ${y / 100} = ${dp(5.6 * (y / 100))} g.` }; },
    ],
  }),
  bottles({
    id: 'jc2-8',
    aim: 'Identify amines with the Hinsberg test, the carbylamine test, nitrous acid and bromine water.',
    needs: ['Amines A, B and C', 'Benzenesulphonyl chloride and potassium hydroxide', 'Chloroform', 'Sodium nitrite, hydrochloric acid and ice', 'Alkaline 2-naphthol', 'Bromine water'],
    idea: 'Primary amines give a sulphonamide that still has an N–H, so it dissolves in alkali. Secondary amines give one that does not dissolve, and tertiary amines do not react. Nitrous acid gives nitrogen with aliphatic primary amines, a diazonium salt with aromatic ones and a yellow oil with secondary amines.',
    steps: ['Do the Hinsberg test on sample A to find primary, secondary or tertiary.', 'Confirm a primary amine with the carbylamine test.', 'Use nitrous acid, then 2-naphthol, and bromine water to see if it is aromatic.', 'Repeat for samples B and C.', 'Name each amine.'],
    care: ['Isocyanides from the carbylamine test smell very bad and are poisonous. Use a fume cupboard and destroy them with acid.', 'The yellow oils are nitrosamines, which cause cancer. Do not touch them.', 'Keep the nitrous acid mixture below 5 °C.'],
    kinds: ['Butan-1-amine', 'Aniline', 'Diethylamine', 'N-Methylaniline', 'Triethylamine'], ask: 'Amine in sample',
    looks: { 'No change': {}, 'Clear solution in alkali': { liquid: '#eef4f4' }, 'Solid that does not dissolve in alkali': { solid: '#f7f4ea' }, 'Oily layer that dissolves in acid': { upper: '#e9d9a0' }, 'Very bad smell': { bubbles: true, liquid: '#efe6cc' }, 'Brisk bubbles': { bubbles: true }, 'Orange-red dye': { solid: '#d9421c', liquid: '#ee9a7a' }, 'Yellow oil': { upper: '#f0d23a' }, 'Colour goes and a white solid forms': { liquid: clear, solid: '#ffffff' } },
    tests: {
      Hinsberg: { how: 'Shake with benzenesulphonyl chloride and excess potassium hydroxide.', see: c => ({ 'Butan-1-amine': 'Clear solution in alkali', Aniline: 'Clear solution in alkali', Triethylamine: 'Oily layer that dissolves in acid' })[c] ?? 'Solid that does not dissolve in alkali' },
      Carbylamine: { how: 'Warm with chloroform and alcoholic potassium hydroxide.', see: yes(['Butan-1-amine', 'Aniline'], 'Very bad smell') },
      'Nitrous acid, then 2-naphthol': { how: 'Add HCl and sodium nitrite in ice, then alkaline 2-naphthol.', see: c => ({ 'Butan-1-amine': 'Brisk bubbles', Aniline: 'Orange-red dye', Triethylamine: 'No change' })[c] ?? 'Yellow oil' },
      'Bromine water': { how: 'Add bromine water drop by drop.', was: '#e8a04a', see: yes(['Aniline', 'N-Methylaniline'], 'Colour goes and a white solid forms') },
    },
    rows: 12, unique: true,
    why: 'The Hinsberg test sorts amines into three classes and the other tests tell aromatic from aliphatic. The NH₂ group makes the ring so rich in electrons that aniline takes up three bromine atoms at once, without a catalyst.',
    trials: every(['Hinsberg', 'Carbylamine', 'Nitrous acid, then 2-naphthol', 'Bromine water']),
    viva: [
      ['Why is aniline a weaker base than butan-1-amine?', 'The lone pair on nitrogen is shared with the ring, so it is less free to take a proton.'],
      ['Why does the diazonium salt have to stay cold?', 'Above about 5 °C it reacts with water to give phenol and nitrogen.'],
      ['Why does aniline not undergo Friedel-Crafts reactions?', 'It forms a salt with AlCl₃, and the positive nitrogen then makes the ring unreactive.'],
    ],
    problems: [
      r => { const g = r(1, 9, 0.5); return { q: `${dp(g, 1)} g of ethylamine (45 g/mol) is treated with excess nitrous acid. What volume of N₂ forms at STP (22.4 L/mol)?`, a: (g / 45) * 22.4, unit: 'L', how: `One mole of N₂ for each mole of amine: ${dp(g, 1)}/45 × 22.4 = ${dp((g / 45) * 22.4)} L.` }; },
      r => { const p = r(3, 4.8, 0.1); return { q: `An amine has pKb = ${dp(p, 1)}. Find the pKa of its conjugate acid at 25 °C.`, a: 14 - p, how: `pKa + pKb = 14, so pKa = ${dp(14 - p, 1)}.` }; },
      r => { const g = r(9.3, 27.9, 9.3), y = r(60, 90, 5); return { q: `Aniline (93 g/mol), ${dp(g, 1)} g, gives 2,4,6-tribromoaniline (330 g/mol) in ${y}% yield. What mass is obtained?`, a: ((g / 93) * 330 * y) / 100, unit: 'g', how: `${dp(g / 93)} mol × 330 × ${y / 100} = ${dp(((g / 93) * 330 * y) / 100, 1)} g.` }; },
    ],
  }),
  {
    id: 'jc2-9',
    aim: 'Titrate an amino acid with a base, find its two pKa values and its isoelectric point, and identify it.',
    needs: ['20 mL of 1.0 M amino acid X in 1.0 mole of HCl for each mole', '1.0 M sodium hydroxide', 'Burette and stirrer', 'pH meter'],
    idea: 'In acid the amino acid is H₃N⁺–CHR–COOH. The base first removes the proton of COOH (pKa₁), then that of NH₃⁺ (pKa₂). Half-way through each step the pH equals the pKa. Between them it is H₃N⁺–CHR–COO⁻ with no net charge, and pI = ½(pKa₁ + pKa₂).',
    steps: ['Read the pH before any base is added.', 'Add base 2 mL at a time and read the pH.', 'Go on until 38 mL have been added.', 'Read pKa₁ at 10 mL and pKa₂ at 30 mL.', 'Work out pI and compare with the list: glycine 6.07, proline 6.30, phenylalanine 5.76, threonine 5.60.'],
    care: ['Add smaller portions near 20 mL, where the pH jumps.', 'Set the meter with buffers of pH 4, 7 and 10.', '1.0 M sodium hydroxide burns skin and eyes.'],
    setup: r => ({ x: r(Object.keys(amino)), v: 0 }), controls: [{ key: 'v', label: 'Base added', min: 0, max: 40, step: 1, unit: 'mL' }],
    draw: (k, s) => { probe(k, 250, aminoPH(s), '#e3eef3', 2); k.stand(70, 20, 410, 200, 34); k.burette(205, 12, 262, s.v, {}); k.text('1.0 M NaOH', 246, 44); k.text('20 mL of amino acid X with HCl', 250, 428, { align: 'center' }); const form = s.v < 10 ? 'H₃N⁺–CHR–COOH' : s.v < 30 ? 'H₃N⁺–CHR–COO⁻' : 'H₂N–CHR–COO⁻'; k.text('Most of it is now', 590, 270, { align: 'center', color: k.C.soft }); k.text(form, 590, 306, { align: 'center', size: 24, bold: true, color: k.C.ink }); },
    columns: [{ key: 'v', label: 'Base added', unit: 'mL', from: s => s.v }, { key: 'q', label: 'pH', read: s => +aminoPH(s).toFixed(2), tol: 0.02 }],
    unique: true, rows: 10, graph: { x: 'v', y: 'q', fit: 'smooth' },
    results: [
      { ask: 'Isoelectric point of X', from: rows => (between(rows, 10) + between(rows, 30)) / 2, true: s => mean(amino[s.x]), tol: 0.015 },
      { ask: 'Amino acid X is', pick: Object.keys(amino), answer: s => s.x },
      { ask: 'In a solution of pH 2 with an electric field, X moves to the', pick: ['Positive electrode', 'Negative electrode', 'Neither'], answer: () => 'Negative electrode' },
    ],
    why: 'The curve has two flat parts, where the solution is a buffer, and a steep part at 20 mL where nearly all of X is the zwitterion. Below pI the molecule is positive and above pI negative. At pI it does not move in an electric field and is least soluble.',
    trials: [0, 4, 8, 10, 12, 16, 20, 24, 28, 30, 32, 38].map(v => ({ set: { v } })),
    viva: [
      ['What is a zwitterion?', 'A molecule that has a positive and a negative charge at the same time, but no net charge.'],
      ['Why do amino acids melt at high temperatures?', 'As zwitterions they are held together like the ions in a salt.'],
      ['How is pI found for lysine, which has two NH₂ groups?', 'It is the mean of the two higher pKa values, those of the two NH₃⁺ groups.'],
    ],
    problems: [
      r => { const a = r(1.8, 2.6, 0.1), b = r(9, 10.6, 0.1); return { q: `An amino acid has pKa values ${dp(a, 1)} (COOH) and ${dp(b, 1)} (NH₃⁺). Find its isoelectric point.`, a: (a + b) / 2, how: `pI = ½(${dp(a, 1)} + ${dp(b, 1)}) = ${dp((a + b) / 2)}.` }; },
      r => { const n = r(3, 8, 1); return { q: `How many peptide bonds are there in a straight chain made from ${n} amino acids?`, a: n - 1, how: `Each bond joins two neighbours, so ${n} − 1 = ${n - 1}.` }; },
      r => { const n = r(2, 6, 1); return { q: `Find the molar mass of a straight chain made from ${n} glycine molecules (75 g/mol).`, a: 75 * n - 18 * (n - 1), unit: 'g/mol', how: `${n} × 75 − ${n - 1} × 18 = ${75 * n - 18 * (n - 1)} g/mol, because each bond frees one water.` }; },
    ],
  },
  titration({
    id: 'jc2-10',
    aim: 'Find which indicator gives the right end point for strong and weak acids and bases.',
    needs: ['0.100 M hydrochloric acid and acetic acid', '0.100 M sodium hydroxide and ammonia', 'Methyl orange, bromothymol blue and phenolphthalein', 'Burette, 20 mL pipette and conical flask'],
    idea: 'All solutions here are 0.100 M, so the true end point is at 20.0 mL. An indicator changes colour in its own range of pH: methyl orange 3.1 to 4.4, bromothymol blue 6.0 to 7.6, phenolphthalein 8.3 to 10. It is right only if this range lies in the steep part of the titration curve.',
    steps: ['Choose the acid and base, and an indicator.', 'Titrate until the colour of the whole flask changes for good.', 'Read the burette and work out the error from 20.0 mL.', 'Try all three pairs with methyl orange and with phenolphthalein.', 'Decide which indicator suits each pair.'],
    care: ['Use only two drops of indicator. It is a weak acid or base itself.', 'Ammonia has a sharp smell. Keep the bottle closed.', 'With the wrong indicator the colour changes slowly over several mL. This page marks the middle of the change.'],
    hidden: () => ({}), extra: [{ key: 'pair', label: 'Flask and burette', options: Object.keys(pairsOf), first: 'HCl with NaOH' }, { key: 'indicator', label: 'Indicator', options: Object.keys(dyes), first: 'Methyl orange' }],
    sets: Object.keys(pairsOf).flatMap(pair => ['Methyl orange', 'Phenolphthalein'].map(indicator => ({ pair, indicator }))),
    info: s => [`Flask: 20.0 mL of 0.100 M ${s.pair.split(' with ')[0]}`, `Burette: 0.100 M ${s.pair.split(' with ')[1]}`, `Indicator: ${s.indicator.toLowerCase()}`], volume: changeAt, colours: s => ({ from: dyes[s.indicator][1], to: dyes[s.indicator][2], deep: { 'Methyl orange': '#f5cf3d', 'Bromothymol blue': '#2f6fd0', Phenolphthalein: '#d6338f' }[s.indicator] }),
    more: [{ key: 'e', label: 'Error', unit: '%', calc: q => ((q.V - 20) / 20) * 100, dp: 1 }],
    results: [
      { ask: 'Acetic acid with NaOH needs', pick: ['Methyl orange', 'Phenolphthalein', 'Either one'], answer: () => 'Phenolphthalein' },
      { ask: 'HCl with ammonia needs', pick: ['Methyl orange', 'Phenolphthalein', 'Either one'], answer: () => 'Methyl orange' },
      { ask: 'HCl with NaOH needs', pick: ['Methyl orange', 'Phenolphthalein', 'Either one'], answer: () => 'Either one' },
    ],
    why: 'At the end point sodium acetate is slightly basic (pH 8.7) and ammonium chloride slightly acidic (pH 5.3). So a weak acid needs phenolphthalein and a weak base needs methyl orange. For a strong pair the pH jumps from about 4 to 10, and any of the three works.',
    viva: [
      ['Why is there no good indicator for acetic acid with ammonia?', 'The curve has no steep part, so every indicator changes slowly.'],
      ['How does an indicator work?', 'It is a weak acid whose molecule and ion have different colours. It changes near pH = pK(In).'],
      ['Which indicator is best for sodium carbonate with HCl to CO₂?', 'Methyl orange, because the solution at the end point is acidic (pH about 4).'],
    ],
    problems: [
      r => { const c = r([0.05, 0.1, 0.2]); return { q: `Find the pH at the end point when acetic acid (pKa 4.76) is titrated and the sodium acetate formed is ${c} M.`, a: 7 + (4.76 + Math.log10(c)) / 2, how: `pH = 7 + ½(pKa + log c) = 7 + ½(4.76 + ${dp(Math.log10(c))}) = ${dp(7 + (4.76 + Math.log10(c)) / 2)}.`, tol: 0.005 }; },
      r => { const v = r(5, 18, 1); return { q: `To 20 mL of 0.10 M HCl you add ${v} mL of 0.10 M NaOH. Find the pH.`, a: -Math.log10((0.1 * (20 - v)) / (20 + v)), how: `[H⁺] = 0.10 × (20 − ${v})/(20 + ${v}) = ${dp((0.1 * (20 - v)) / (20 + v), 4)} M, so pH = ${dp(-Math.log10((0.1 * (20 - v)) / (20 + v)))}.` }; },
      r => { const x = r([1, 2, 3]); return { q: `An indicator HIn has pK = ${dp(5 + x / 2, 1)}. At which pH is [In⁻]/[HIn] = 10?`, a: 6 + x / 2, how: `pH = pK + log 10 = ${dp(5 + x / 2, 1)} + 1 = ${dp(6 + x / 2, 1)}.` }; },
    ],
  }),
];
