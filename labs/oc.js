import { fit } from '../src/engine.js';
import { clear, mix, tube, bottles } from './salts.js';
import { titration, titre, agreeing } from './c11b.js';
import { timed } from './c12a.js';

const mean = list => list.reduce((a, b) => a + b, 0) / list.length, dp = (v, n = 3) => String(+v.toPrecision(n));

// ---- 1: five bottles that test each other ----
const FIVE = ['Sodium carbonate', 'Barium chloride', 'Hydrochloric acid', 'Sulphuric acid', 'Silver nitrate'], LETTERS = ['A', 'B', 'C', 'D', 'E'];
const [SAME, GAS, WHITE, PALE] = ['No change', 'Bubbles of gas', 'White solid', 'Pale yellow solid'];
const meets = [[SAME, WHITE, GAS, GAS, PALE], [WHITE, SAME, SAME, WHITE, WHITE], [GAS, SAME, SAME, SAME, WHITE], [GAS, WHITE, SAME, SAME, SAME], [PALE, WHITE, WHITE, SAME, SAME]];
const seen = s => meets[s.hidden[LETTERS.indexOf(s.a)]][s.hidden[LETTERS.indexOf(s.b)]];
const pairs = LETTERS.flatMap((a, i) => LETTERS.slice(i + 1).map(b => [a, b]));

// ---- 2 and 3: mean volume of the runs with one indicator, or at one pH ----
const by = (rows, ind) => mean(rows.filter(q => q.ind === ind).map(q => q.V)), at = (rows, ph) => mean(rows.filter(q => q.ph === ph).map(q => q.V));

// ---- 5: absorbance of a complex MLn at 1 cm. Near the top the bend is rounded, because a little of the complex splits up. ----
const CONC = 1e-3, absorb = s => { const m = 1 - s.v / 10, l = s.v / 10 / s.n; return m && l ? s.eps * CONC * (m ** -12 + l ** -12) ** (-1 / 12) + s.noise[Math.round(s.v * 2)] : 0; };
const sides = rows => { const left = fit(rows.filter(q => q.x > 0 && q.x <= 0.4).map(q => [q.x, q.A]), 'origin'), right = fit(rows.filter(q => q.x >= 0.8).map(q => [1 - q.x, q.A]), 'origin'); return left && right ? { n: right.m / left.m, eps: right.m / CONC } : { n: NaN, eps: NaN }; };

// ---- 7: solids that hardly dissolve. L is the molar conductivity in S cm² mol⁻¹, s the solubility in mol/L. ----
const WATER = 'The water used', solids = { 'Silver chloride': { L: 138.3, s: 1.33e-5 }, 'Barium sulphate': { L: 286.9, s: 1.04e-5 }, 'Lead sulphate': { L: 302, s: 1.33e-4 }, 'Calcium fluoride': { L: 227.8, s: 2.14e-4 } };
const soluble = (s, name) => solids[name].s * s.luck[name], kappa = s => s.pure + (s.what === WATER ? 0 : solids[s.what].L * soluble(s, s.what) * 1000 * (1 - Math.exp(-s.t / 1.2)));
const found = (rows, name) => (rows.find(q => q.what === name)?.K - rows.find(q => q.what === WATER)?.K) / (solids[name].L * 1000);

// ---- 8: compounds with three carbon atoms ----
const [ACID, ACETATE, FORMATE, ALDEHYDE, KETONE, ALCOHOL] = ['Propanoic acid', 'Methyl acetate', 'Ethyl methanoate', 'Propanal', 'Propanone', 'Prop-2-en-1-ol'];
const only = (look, ...list) => kind => (list.includes(kind) ? look : 'No change');

export default [
  {
    id: 'oc-1',
    aim: 'Name five colourless solutions by mixing them with each other only.',
    needs: ['Bottles A to E with sodium carbonate, barium chloride, hydrochloric acid, sulphuric acid and silver nitrate, all 0.1 M', 'Ten clean test tubes', 'Five droppers'],
    idea: 'Five bottles give ten different pairs. Before you start, write down what each pair of the five substances should do. The pattern of gas and solids is different for every substance.',
    steps: ['On paper, make a table of what you expect for all ten pairs.', 'Mix two of the bottles and note what you see.', 'Go on until you have mixed all ten pairs.', 'Compare your results with the table and name the bottles.'],
    care: ['Never put a dropper into another bottle.', 'Silver nitrate stains the skin, and barium salts are poisonous.', 'Look at a solid against a dark and a white background to tell white from pale yellow.'],
    setup: r => { const left = [0, 1, 2, 3, 4], hidden = []; while (left.length) hidden.push(left.splice(r(0, left.length - 1, 1), 1)[0]); return { hidden, a: 'A', b: 'B', on: false, t: 0 }; },
    controls: [{ key: 'a', label: 'First bottle', options: LETTERS }, { key: 'b', label: 'Second bottle', options: LETTERS }, { label: 'Mix them', act: s => { s.on = true; s.t = 0; }, when: s => !s.on && s.a !== s.b }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      k.bench(); k.text(s.a === s.b ? 'Choose two different bottles.' : `Mix 2 mL from bottle ${s.a} with 2 mL from bottle ${s.b}.`, 24, 26, { size: 16 });
      LETTERS.forEach((n, i) => { const x = 56 + i * 72, on = n === s.a || n === s.b; k.rect(x - 11, 296, 22, 18, { fill: k.C.wood }); k.rect(x - 26, 314, 52, 90, { fill: on ? '#fff3c4' : k.C.glass, r: 6, w: on ? 3 : 1.5 }); k.text(n, x, 360, { align: 'center', size: 22, bold: true }); });
      const look = s.on ? { [SAME]: {}, [GAS]: { bubbles: true }, [WHITE]: { solid: '#ffffff' }, [PALE]: { solid: '#f3e79a' } }[seen(s)] : {}; if (s.on) tube(k, 580, look, s.t, `${s.a} and ${s.b}`); else k.tube(580, 370, 250, { r: 36 });
    },
    columns: [{ key: 'pair', label: 'Bottles', from: s => [s.a, s.b].sort().join(' + ') }, { key: 'seen', label: 'What you see', pick: [SAME, GAS, WHITE, PALE], read: seen, when: s => (s.on && s.t >= 1) || 'Mix two bottles and wait for the result.' }],
    unique: true, rows: 10,
    results: LETTERS.map((n, i) => ({ ask: `Bottle ${n} holds`, pick: FIVE, answer: s => FIVE[s.hidden[i]] })),
    why: 'Sodium carbonate is the only one that gives gas twice, a white solid and a pale yellow solid. Of the two acids, only sulphuric acid gives a solid with barium chloride, and only hydrochloric acid gives one with silver nitrate. Barium chloride gives three white solids. The rest is silver nitrate.',
    trials: pairs.map(([a, b]) => ({ set: { a, b }, do: ['Mix them'], wait: 1.7 })),
    viva: [['Why does sulphuric acid give no solid with silver nitrate here?', 'Silver sulphate dissolves well enough to stay in solution at this dilution.'], ['How could you tell AgCl from BaSO₄?', 'AgCl dissolves in ammonia and darkens in light. BaSO₄ does neither.'], ['Which gas forms?', 'Carbon dioxide, from the carbonate and an acid.']],
    problems: [
      r => { const n = r(4, 12, 1); return { q: `How many different pairs can you mix from ${n} bottles?`, a: (n * (n - 1)) / 2, unit: '', how: `Each of the ${n} bottles meets ${n - 1} others, and each pair is counted twice: ${n} × ${n - 1} / 2 = ${(n * (n - 1)) / 2}.` }; },
      r => { const v = r(10, 40, 5); return { q: `${v} mL of 0.10 M BaCl₂ is mixed with excess Na₂SO₄. Find the mass of BaSO₄ (molar mass 233).`, a: v * 0.0233, unit: 'g', how: `Moles = ${v} × 0.10 / 1000. Mass = moles × 233 = ${dp(v * 0.0233)} g.` }; },
    ],
  },
  titration({
    id: 'oc-2',
    aim: 'Find the concentrations of sodium carbonate and sodium bicarbonate in a mixture with two indicators.',
    needs: ['Mixture of sodium carbonate and sodium bicarbonate', '0.100 M hydrochloric acid', 'Phenolphthalein and methyl orange', 'Burette, 10 mL pipette, conical flask and white tile'],
    idea: 'Phenolphthalein changes when CO₃²⁻ has become HCO₃⁻, so it needs only one H⁺ for each carbonate. Methyl orange changes when everything has become CO₂, so it needs 2 H⁺ for each carbonate and 1 H⁺ for each bicarbonate.',
    steps: ['Choose phenolphthalein and take a fresh flask with 10.0 mL of the mixture.', 'Read the burette, run in the acid until the pink is gone and read again.', 'Do a second run with the same indicator.', 'Now do two runs with methyl orange. Stop when yellow turns orange-red.', 'Work out both concentrations from the two volumes.'],
    care: ['Use a new flask for each run.', 'Swirl well. Acid that is not mixed gives CO₂ too early.', 'Go drop by drop near the end.'],
    hidden: r => ({ c1: r(0.06, 0.12, 0.005), c2: r(0.08, 0.15, 0.005) }), extra: [{ key: 'ind', label: 'Indicator', options: ['Phenolphthalein', 'Methyl orange'], first: 'Phenolphthalein' }],
    sets: ['Phenolphthalein', 'Phenolphthalein', 'Methyl orange', 'Methyl orange'].map(ind => ({ ind })),
    info: s => ['Flask: 10.0 mL of the mixture', 'Burette: 0.100 M hydrochloric acid', `Indicator: ${s.ind.toLowerCase()}`],
    volume: s => 100 * (s.ind === 'Phenolphthalein' ? s.c1 : 2 * s.c1 + s.c2), colours: s => (s.ind === 'Phenolphthalein' ? { from: '#f0a0c4', to: clear, deep: clear } : { from: '#f6df6a', to: '#f0a04a', deep: '#e0563a' }),
    results: [
      { ask: 'Concentration of sodium carbonate', unit: 'M', from: rows => by(rows, 'Phenolphthalein') / 100, true: s => s.c1, tol: 0.03 },
      { ask: 'Concentration of sodium bicarbonate', unit: 'M', from: rows => (by(rows, 'Methyl orange') - 2 * by(rows, 'Phenolphthalein')) / 100, true: s => s.c2, tol: 0.06 },
    ],
    why: 'Let V₁ be the volume with phenolphthalein and V₂ the volume with methyl orange. The carbonate needs V₁ for its first step and V₁ again for its second one. What is left, V₂ − 2V₁, belongs to the bicarbonate of the mixture.',
    viva: [['What does it mean if V₂ = 2V₁?', 'The sample holds carbonate only.'], ['What if V₁ = 0?', 'The sample holds bicarbonate only.'], ['Why can phenolphthalein not show the second step?', 'The solution of bicarbonate has a pH near 8.3, where the indicator is already colourless.']],
    problems: [
      r => { const a = r(5, 12, 1), b = r(2, 10, 1); return { q: `10.0 mL of a mixture needs ${a}.0 mL of 0.100 M HCl with phenolphthalein and ${2 * a + b}.0 mL with methyl orange, each from the start. Find the molarity of NaHCO₃.`, a: b / 100, unit: 'M', how: `Volume for bicarbonate = ${2 * a + b} − 2 × ${a} = ${b} mL. M = ${b} × 0.100 / 10.0 = ${b / 100} M.` }; },
      r => { const a = r(12, 20, 1), b = r(2, 9, 1); return { q: `A mixture of NaOH and Na₂CO₃ needs ${a} mL of 0.100 M HCl with phenolphthalein and then ${b} mL more with methyl orange. How many mmol of NaOH does it hold?`, a: (a - b) / 10, unit: 'mmol', how: `The second step of the carbonate needs ${b} mL, so its first step also needed ${b} mL. NaOH took ${a} − ${b} = ${a - b} mL, which is ${(a - b) / 10} mmol.` }; },
    ],
  }),
  titration({
    id: 'oc-3',
    aim: 'Find how much calcium and magnesium a sample of hard water holds, by titration with EDTA.',
    needs: ['Hard water', '0.0100 M EDTA', 'Buffer of pH 10 and sodium hydroxide solution', 'Eriochrome black T and murexide', 'Burette, 50 mL pipette, conical flask'],
    idea: 'One EDTA ion takes up one Ca²⁺ or Mg²⁺ ion. At pH 10 it takes both metals. At pH 12 magnesium has already left the solution as Mg(OH)₂, so EDTA finds calcium only.',
    steps: ['Choose pH 10. The indicator is eriochrome black T.', 'Titrate until wine red has turned to pure blue. Do two runs.', 'Choose pH 12. The indicator is murexide.', 'Titrate until pink has turned to purple. Do two runs.', 'Work out calcium first, then magnesium from the difference.'],
    care: ['Near the end the colour changes slowly. Wait a few seconds after each drop.', 'Add the buffer before the indicator.', 'The buffer of pH 10 smells strongly of ammonia. Work near a window.'],
    hidden: r => ({ Ca: r(2, 3.5, 0.1), Mg: r(1, 2, 0.1) }), extra: [{ key: 'ph', label: 'Flask', options: ['pH 10', 'pH 12'], first: 'pH 10' }], sets: ['pH 10', 'pH 10', 'pH 12', 'pH 12'].map(ph => ({ ph })),
    info: s => ['Flask: 50.0 mL of hard water', 'Burette: 0.0100 M EDTA', s.ph === 'pH 10' ? 'pH 10, eriochrome black T' : 'pH 12, murexide'],
    volume: s => 5 * (s.Ca + (s.ph === 'pH 10' ? s.Mg : 0)), colours: s => (s.ph === 'pH 10' ? { from: '#b0446e', to: '#3f62c0', deep: '#2f55b8' } : { from: '#ee9fbd', to: '#9a62c4', deep: '#8a50b8' }),
    results: [
      { ask: 'Calcium in the water (40.1 g/mol)', unit: 'mg/L', from: rows => at(rows, 'pH 12') * 0.2 * 40.1, true: s => s.Ca * 40.1, tol: 0.03 },
      { ask: 'Magnesium in the water (24.3 g/mol)', unit: 'mg/L', from: rows => (at(rows, 'pH 10') - at(rows, 'pH 12')) * 0.2 * 24.3, true: s => s.Mg * 24.3, tol: 0.06 },
      { ask: 'Total hardness, written as CaCO₃ (100 g/mol)', unit: 'mg/L', from: rows => at(rows, 'pH 10') * 0.2 * 100, true: s => (s.Ca + s.Mg) * 100, tol: 0.03 },
    ],
    why: 'EDTA is a hexadentate ligand and binds each metal ion 1 : 1. The indicator holds the last metal ions more weakly than EDTA does. When EDTA takes them away, the free indicator shows its own colour.',
    viva: [['What makes water hard?', 'Dissolved salts of calcium and magnesium.'], ['Which hardness goes away on boiling?', 'Temporary hardness, caused by hydrogencarbonates.'], ['Why is a buffer needed?', 'EDTA sets H⁺ free when it binds a metal. Without a buffer the pH would fall and the colour change would be unclear.']],
    problems: [
      r => { const v = r(8, 25, 1); return { q: `50.0 mL of water needs ${v}.0 mL of 0.0100 M EDTA at pH 10. Find the total hardness as mg of CaCO₃ in 1 L.`, a: v * 20, unit: 'mg/L', how: `Moles in 1 L = ${v} × 0.0100 / 50.0 = ${dp(v / 5000)} mol. Times 100 g/mol gives ${v * 20} mg/L.` }; },
      r => { const h = r(120, 400, 20); return { q: `Water has a hardness of ${h} mg/L as CaCO₃. How many grams of washing soda, Na₂CO₃ (106 g/mol), soften 1000 L?`, a: h * 1.06, unit: 'g', how: `${h} g of CaCO₃ is ${h / 100} mol. The same number of moles of Na₂CO₃ has the mass ${h / 100} × 106 = ${dp(h * 1.06, 4)} g.` }; },
    ],
  }),
  titration({
    id: 'oc-4',
    aim: 'Find the percentage of copper in brass by iodine titration.',
    needs: ['Solution of 2.50 g of brass in 250 mL, free from nitrate', 'Potassium iodide', '0.100 M sodium thiosulphate', 'Fresh starch solution', 'Burette, 25 mL pipette, conical flask'],
    idea: '2Cu²⁺ + 4I⁻ → 2CuI + I₂, and then I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻. So one Cu²⁺ ion needs one thiosulphate ion. Each flask holds 25.0 mL of the solution, which came from 0.250 g of brass.',
    steps: ['Choose when to add the starch, then take a fresh flask. It already holds an excess of KI.', 'Read the burette and run in the thiosulphate.', 'Slow down when the brown has faded, and go on until the blue is gone.', 'A cream-coloured solid stays in the flask. Read the burette.', 'Repeat until three volumes agree within 0.1 mL.'],
    care: ['Add starch only when the brown has faded to pale yellow. Earlier it traps iodine and lets go of it too slowly.', 'Titrate at once, because iodine escapes and air makes more of it.', 'If the blue returns after a minute, do not add more. That is the air.'],
    hidden: r => ({ pc: r(60, 75, 0.5) }), extra: [{ key: 'starch', label: 'Add the starch', options: ['At the start', 'When the brown has faded'], first: 'At the start' }], good: { starch: 'When the brown has faded' }, liquid: clear,
    info: s => ['Flask: 25.0 mL of brass solution with KI', 'Burette: 0.100 M sodium thiosulphate', `Starch: ${s.starch.toLowerCase()}`],
    volume: s => (s.pc / 100) * 0.25 * 1e4 / 63.55 + (s.starch === 'At the start' ? 0.7 : 0),
    colours: s => { const p = (s.used - s.start) / ((s.pc * 25) / 63.55); return { from: s.starch === 'At the start' ? '#2c3a78' : p < 0.9 ? mix('#a4602a', '#efe2a6', Math.max(0, p) / 0.9) : '#5a6db4', to: '#f4eede', deep: '#f4eede' }; },
    results: [agreeing, { ask: 'Copper in the brass (63.55 g/mol)', unit: '%', from: rows => (titre(rows) * 0.1 * 63.55) / 1000 / 0.25 * 100, true: s => s.pc, tol: 0.015 }],
    why: 'Copper(II) oxidises iodide to iodine and falls out as white copper(I) iodide, which looks cream because it holds some iodine. The zinc of the brass does not react with iodide, so it does not disturb. With starch from the start, the volume is too large.',
    viva: [['Why must nitrate be removed from the solution?', 'In acid it also oxidises iodide, and the result would be too high.'], ['Why is KI taken in excess?', 'It drives the reaction to the end and keeps iodine dissolved as I₃⁻.'], ['Which metals does brass contain?', 'Copper and zinc.']],
    problems: [
      r => { const v = r(18, 30, 1); return { q: `The iodine set free by a copper(II) solution needs ${v}.0 mL of 0.100 M thiosulphate. Find the mass of copper.`, a: v * 6.355, unit: 'mg', how: `n(Cu) = n(S₂O₃²⁻) = ${v / 10} mmol. Mass = ${v / 10} × 63.55 = ${dp(v * 6.355, 4)} mg.` }; },
      r => { const v = r(10, 25, 1); return { q: `Iodate reacts with excess iodide: IO₃⁻ + 5I⁻ + 6H⁺ → 3I₂ + 3H₂O. The iodine needs ${v}.0 mL of 0.120 M thiosulphate. How many mmol of iodate were there?`, a: v * 0.02, unit: 'mmol', how: `One IO₃⁻ gives 3 I₂, and they need 6 S₂O₃²⁻. n = ${v} × 0.120 / 6 = ${dp(v * 0.02)} mmol.` }; },
    ],
  }),
  {
    id: 'oc-5',
    aim: "Find the formula of a coloured complex MLₙ by Job's method.",
    needs: ['0.00100 M solution of the metal ion M²⁺', '0.00100 M solution of the ligand L', 'Two burettes', 'Colorimeter with a 1 cm cell and the right filter'],
    idea: 'Mix the two solutions in different ratios, but keep the total at 10.0 mL. Only the complex is coloured. The absorbance is greatest when metal and ligand are mixed in the ratio of the formula. With x as the fraction of ligand, the top is at x = n/(n + 1).',
    steps: ['Choose the volume of ligand solution. The metal solution fills up to 10.0 mL.', 'Put the mixture in the colorimeter and read the absorbance.', 'Take at least nine mixtures from 1 mL to 9.5 mL.', 'Draw the straight lines on the left and on the right of the graph.', 'Find where they meet and work out n.'],
    care: ['Both solutions must have the same molarity.', 'Set the colorimeter to zero with water.', 'Near the top the graph is rounded, because a little of the complex splits up. Use the straight parts.'],
    setup: r => ({ n: r([1, 2, 3]), eps: r(1300, 2500, 50), noise: Array.from({ length: 21 }, () => r(-0.004, 0.004, 0.001)), v: 5 }), controls: [{ key: 'v', label: 'Ligand solution', min: 0, max: 10, step: 0.5, unit: 'mL' }],
    draw: (k, s) => {
      const A = Math.max(0, absorb(s)), tint = mix(clear, '#8c1f3c', Math.min(1, A / 1.6)); k.bench();
      [['Ligand L', s.v, 90], ['Metal ion M²⁺', 10 - s.v, 230]].forEach(([t, v, x]) => { k.rect(x - 16, 60, 32, 270, { fill: k.C.white }); k.rect(x - 14, 326 - v * 24, 28, v * 24, { fill: k.C.water, color: null }); for (let i = 0; i <= 10; i++) { k.line(x + 16, 326 - i * 24, x + (i % 5 ? 8 : 2), 326 - i * 24, { w: 1 }); if (i % 5 === 0) k.text(i, x + 22, 326 - i * 24, { size: 14 }); } k.text(t, x, 360, { align: 'center', size: 16 }); k.text(`${v} mL`, x, 384, { align: 'center', size: 16 }); });
      k.circle(360, 240, 20, { fill: k.C.yellow }); k.text('Lamp', 360, 278, { align: 'center', size: 15 }); k.line(382, 240, 430, 240, { color: k.C.orange, w: 4 }); k.rect(432, 180, 56, 120, { fill: tint }); k.line(490, 240, 560, 240, { color: k.C.orange, w: 1 + 3 * 10 ** -A }); k.text('Cell, 1 cm', 460, 320, { align: 'center', size: 15 }); k.rect(560, 160, 200, 160, { fill: '#e7ebef', r: 8 }); k.text('Absorbance', 660, 190, { align: 'center' }); k.digital(660, 244, A.toFixed(3));
    },
    columns: [{ key: 'v', label: 'Ligand solution', unit: 'mL', from: s => s.v }, { key: 'x', label: 'Fraction of ligand x', calc: q => q.v / 10, dp: 2 }, { key: 'A', label: 'Absorbance', read: s => +Math.max(0, absorb(s)).toFixed(3), tol: 0.003 }],
    unique: true, rows: 9, graph: { x: 'x', y: 'A', fit: 'none' },
    results: [
      { ask: 'n = slope of the right side ÷ slope of the left side (without sign)', from: rows => sides(rows).n, true: s => s.n, tol: 0.06 },
      { ask: 'Formula of the complex', pick: ['ML', 'ML₂', 'ML₃'], answer: s => ['ML', 'ML₂', 'ML₃'][s.n - 1] },
      { ask: 'Molar absorptivity of the complex', unit: 'L mol⁻¹ cm⁻¹', from: rows => sides(rows).eps, true: s => s.eps, tol: 0.05 },
    ],
    why: 'On the left there is too little ligand, so the amount of complex is x·c/n. On the right there is too little metal, so it is (1 − x)·c. The two lines meet at x = n/(n + 1): 0.50 for ML, 0.67 for ML₂ and 0.75 for ML₃.',
    trials: [1, 2, 3, 4, 5, 6.5, 7.5, 8, 8.5, 9, 9.5].map(v => ({ set: { v } })),
    viva: [['What does the Beer-Lambert law say?', 'A = εcl. The absorbance is proportional to the concentration and to the length of the cell.'], ['What if the ligand also absorbs light?', 'Subtract its absorbance, or choose a wavelength at which only the complex absorbs.'], ['What does a strongly rounded top tell you?', 'The complex is weak and splits up a lot.']],
    problems: [
      r => { const n = r(1, 4, 1); return { q: `In Job's method the greatest absorbance is at a ligand fraction of ${(n / (n + 1)).toFixed(3)}. Find n in MLₙ.`, a: n, unit: '', how: `n = x/(1 − x) = ${(n / (n + 1)).toFixed(3)}/${(1 / (n + 1)).toFixed(3)} = ${n}.` }; },
      r => { const A = r(0.2, 0.9, 0.05), e = r(1000, 5000, 500); return { q: `A solution has an absorbance of ${A.toFixed(2)} in a 1 cm cell, and ε = ${e} L mol⁻¹ cm⁻¹. Find the concentration in mmol/L.`, a: (A / e) * 1000, unit: 'mmol/L', how: `c = A/(εl) = ${A.toFixed(2)}/${e} = ${dp((A / e) * 1000)} × 10⁻³ mol/L.` }; },
    ],
  },
  timed({
    id: 'oc-6', fast: 15, sudden: true, T: true,
    aim: 'Find the activation energy of the reaction between persulphate and iodide ions.',
    needs: ['Potassium persulphate solution', 'Potassium iodide solution', 'Sodium thiosulphate and fresh starch solution', 'Water bath and thermometer', 'Conical flasks and stopwatch'],
    idea: 'S₂O₈²⁻ + 2I⁻ → 2SO₄²⁻ + I₂. A small fixed amount of thiosulphate holds back the blue colour, so 1/time is proportional to the rate. By the Arrhenius equation, ln k = ln A − Eₐ/(RT), so ln(1/time) against 1/T gives a straight line with the slope −Eₐ/R.',
    steps: ['Keep the persulphate at 20 mL and choose a temperature.', 'Mix, start the watch and read the time at which the blue appears.', 'Repeat at five temperatures from 20 °C to 60 °C.', 'Go back to 30 °C and do one run with 10 mL of persulphate.', 'Find the slope of the graph and work out Eₐ.'],
    care: ['Bring both solutions to the temperature of the bath before you mix them.', 'Use the same amounts each time, apart from the last run.', 'Use kelvin in the Arrhenius equation, not °C.'],
    vary: { label: 'Persulphate solution', first: 20, min: 10, max: 20, step: 5, unit: 'mL', show: s => `${s.v} mL persulphate, water to 100 mL, with fixed amounts of KI, Na₂S₂O₃ and starch` },
    init: r => ({ Ea: r(46, 60, 1), t30: r(120, 160, 5) }), time: s => s.t30 * (20 / s.v) * Math.exp((s.Ea / 8.314e-3) * (1 / (s.T + 273) - 1 / 303)), flask: (s, p) => (p >= 1 ? '#22307c' : '#f0f3f0'),
    columns: [{ key: 'x', label: '1000 ÷ T', unit: 'K⁻¹', calc: q => 1000 / (q.T + 273), dp: 3 }, { key: 'y', label: 'ln(1000 ÷ (time × mL))', calc: q => Math.log(1000 / (q.t * q.v)), dp: 3 }],
    unique: true, rows: 6, graph: { x: 'x', y: 'y', fit: 'line' },
    results: [
      { ask: 'Activation energy Eₐ = −slope × 8.314', unit: 'kJ/mol', from: rows => -(fit(rows.map(q => [q.x, q.y]), 'line')?.m ?? NaN) * 8.314, true: s => s.Ea, tol: 0.06 },
      { ask: 'With half as much persulphate, the time is', pick: ['Half as long', 'The same', 'Twice as long'], answer: () => 'Twice as long' },
    ],
    why: 'The reaction is first order in persulphate, so dividing by the volume of persulphate puts all runs on one line. The steeper the line, the higher the activation energy and the more the rate depends on the temperature.',
    trials: [[20, 20], [20, 30], [20, 40], [20, 50], [20, 60], [10, 30]].map(([v, T]) => ({ set: { v, T }, do: ['Mix and start the watch'], wait: 48 })),
    viva: [['What does a catalyst do to the graph?', 'It lowers the activation energy, so the line becomes less steep.'], ['Why does the rate rise so quickly with temperature?', 'The part of the molecules with energy above Eₐ grows exponentially.'], ['What do you find where the line meets the y-axis?', 'ln A, plus a constant that depends on the amounts used.']],
    problems: [
      r => { const E = r(40, 100, 5); return { q: `A reaction has Eₐ = ${E} kJ/mol. By what factor does its rate grow from 300 K to 310 K? R = 8.314 J/(mol K).`, a: Math.exp((E / 8.314e-3) * (1 / 300 - 1 / 310)), unit: '', how: `ln(k₂/k₁) = (Eₐ/R)(1/300 − 1/310) = ${dp((E / 8.314e-3) * (1 / 300 - 1 / 310))}, so the factor is ${dp(Math.exp((E / 8.314e-3) * (1 / 300 - 1 / 310)))}.` }; },
      r => { const f = r([2, 3, 4]); return { q: `The rate of a reaction becomes ${f} times as large from 298 K to 308 K. Find Eₐ. R = 8.314 J/(mol K).`, a: (8.314e-3 * Math.log(f)) / (1 / 298 - 1 / 308), unit: 'kJ/mol', how: `Eₐ = R ln ${f} / (1/298 − 1/308) = ${dp((8.314e-3 * Math.log(f)) / (1 / 298 - 1 / 308))} kJ/mol.` }; },
    ],
  }),
  {
    id: 'oc-7',
    aim: 'Find the solubility products of salts that hardly dissolve by measuring conductivity.',
    needs: ['Conductivity meter with cell', 'Very pure water', 'Washed silver chloride, barium sulphate, lead sulphate and calcium fluoride', 'Magnetic stirrer', 'Water bath at 25 °C'],
    idea: 'A saturated solution of such a salt is so dilute that its ions move freely. Its conductivity is κ = Λ° × s, with Λ° from tables and the solubility s. The water itself also conducts a little, so its κ must be subtracted.',
    steps: ['Measure the conductivity of the water first.', 'Put a solid in the water and stir until the reading no longer rises.', 'Read the conductivity.', 'Do this for all four solids.', 'Work out s = (κ − κ of the water)/Λ° and then Kₛₚ.'],
    care: ['Rinse the cell with pure water before each reading.', 'Wash the solid well. Traces of a soluble salt spoil the result.', 'Lead and barium salts are poisonous.'],
    setup: r => ({ what: WATER, pure: r(0.8, 1.6, 0.05), luck: Object.fromEntries(Object.keys(solids).map(n => [n, r(0.94, 1.06, 0.01)])), t: 0, on: false }),
    controls: [{ key: 'what', label: 'In the beaker', options: [WATER, ...Object.keys(solids)] }, { label: 'Stir', act: s => { s.on = true; }, when: s => !s.on }], change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(10, s.t + dt); },
    draw: (k, s) => {
      k.bench(); k.rect(80, 384, 220, 24, { fill: '#e7ebef', r: 4 }); k.beaker(190, 382, 190, 200, { level: 0.8 }); if (s.what !== WATER) for (let i = 0; i < 16; i++) { const a = s.on ? s.t * 3 + i : 0; k.circle(190 + (s.on ? 60 * Math.cos(a) : -60 + i * 8), s.on ? 320 + 40 * Math.sin(a * 1.3 + i) : 372 - (i % 3) * 5, 3, { fill: k.C.white, w: 0.8 }); }
      k.rect(214, 100, 26, 220, { fill: k.C.white }); k.rect(218, 296, 18, 18, { fill: k.C.metal }); k.wire([[227, 100], [227, 70], [500, 70], [500, 110]]); k.rect(400, 110, 200, 110, { fill: '#e7ebef', r: 8 }); k.text('Conductivity', 500, 134, { align: 'center' }); const v = kappa(s); k.digital(500, 176, v.toFixed(v < 10 ? 2 : 1), 'µS/cm', { width: 160 });
      k.text('Λ° at 25 °C in S cm² mol⁻¹', 400, 262, { size: 16, bold: true }); Object.entries(solids).forEach(([n, q], i) => { k.text(n, 400, 292 + i * 26, { size: 16 }); k.text(q.L.toFixed(1), 640, 292 + i * 26, { size: 16, align: 'right' }); }); k.text(s.what, 190, 430, { align: 'center' });
    },
    columns: [{ key: 'what', label: 'In the beaker', from: s => s.what }, { key: 'K', label: 'Conductivity κ', unit: 'µS/cm', read: s => { const v = kappa(s); return +v.toFixed(v < 10 ? 2 : 1); }, tol: 0.05, when: s => s.t > 9 || 'Stir until the reading no longer rises. It takes about ten seconds here.' }],
    unique: true, rows: 5,
    results: [
      { ask: 'Solubility of barium sulphate × 10⁵', unit: 'mol/L', from: rows => found(rows, 'Barium sulphate') * 1e5, true: s => soluble(s, 'Barium sulphate') * 1e5, tol: 0.03 },
      { ask: 'Kₛₚ of silver chloride × 10¹⁰', from: rows => found(rows, 'Silver chloride') ** 2 * 1e10, true: s => soluble(s, 'Silver chloride') ** 2 * 1e10, tol: 0.05 },
      { ask: 'Kₛₚ of calcium fluoride × 10¹¹', from: rows => 4 * found(rows, 'Calcium fluoride') ** 3 * 1e11, true: s => 4 * soluble(s, 'Calcium fluoride') ** 3 * 1e11, tol: 0.05 },
    ],
    why: 'κ in S/cm is Λ° × s/1000 with s in mol/L, so s = κ(µS/cm)/(1000 Λ°). For AgCl and BaSO₄, Kₛₚ = s². Calcium fluoride gives two fluoride ions, so Kₛₚ = s × (2s)² = 4s³. For barium sulphate the water makes up a large part of the reading and must not be left out.',
    trials: [WATER, ...Object.keys(solids)].map(what => ({ set: { what }, do: ['Stir'], wait: 10.2 })),
    viva: [['Why can Λ° be used for a saturated solution?', 'The solution is so dilute that the ions hardly disturb each other.'], ['How is Λ° of BaSO₄ found?', "From Kohlrausch's law: add the values of the ions Ba²⁺ and SO₄²⁻."], ['What happens to the solubility of AgCl in a NaCl solution?', 'It becomes much smaller, because of the common ion Cl⁻.']],
    problems: [
      r => { const s0 = r(1, 9, 1); return { q: `A salt MX₂ has a solubility of ${s0} × 10⁻⁴ mol/L. Find Kₛₚ × 10¹².`, a: 4 * s0 ** 3, unit: '', how: `Kₛₚ = 4s³ = 4 × (${s0} × 10⁻⁴)³ = ${4 * s0 ** 3} × 10⁻¹².` }; },
      r => { const c = r([0.01, 0.02, 0.05, 0.1]); return { q: `Kₛₚ of AgCl is 1.8 × 10⁻¹⁰. Find its solubility in ${c} M NaCl, in units of 10⁻⁹ mol/L.`, a: 0.18 / c, unit: '10⁻⁹ mol/L', how: `s = Kₛₚ/[Cl⁻] = 1.8 × 10⁻¹⁰/${c} = ${dp(0.18 / c)} × 10⁻⁹ mol/L.` }; },
    ],
  },
  bottles({
    id: 'oc-8',
    aim: 'Find the structures of three unknown organic compounds from combustion data and test tube reactions.',
    needs: ['Unknown liquids A, B and C', 'Sodium hydrogencarbonate, 2,4-dinitrophenylhydrazine and Tollens reagent', 'Bromine in tetrachloromethane', 'Iodine and sodium hydroxide', 'Hydroxylamine and iron(III) chloride', 'Water bath'],
    idea: 'The composition by mass and the molar mass give the molecular formula. Several structures share one formula, so each functional group must be tested. All six possible compounds have three carbon atoms.',
    steps: ['From the data card, work out the molecular formula of each sample.', 'List the compounds that fit the formula.', 'Do the tests that tell them apart.', 'Write what you see, also when nothing changes.', 'Name the three samples.'],
    care: ['Do bromine tests in a fume hood. Its vapour burns the lungs and eyes.', 'Make Tollens reagent fresh and wash it away at once. It can explode when it dries.', 'All six liquids burn easily. Use a water bath and never a flame.'],
    kinds: [ACID, ACETATE, FORMATE, ALDEHYDE, KETONE, ALCOHOL],
    tests: {
      'Sodium hydrogencarbonate': { how: 'Add a pinch of sodium hydrogencarbonate.', see: only('Bubbles of gas', ACID) },
      '2,4-Dinitrophenylhydrazine': { how: 'Add 2,4-dinitrophenylhydrazine solution and shake.', was: '#f5cf8a', see: only('Orange-yellow solid', ALDEHYDE, KETONE) },
      'Tollens reagent': { how: 'Add Tollens reagent and warm the tube in a water bath.', see: only('Silver mirror', ALDEHYDE, FORMATE) },
      'Bromine in tetrachloromethane': { how: 'Add a few drops of bromine in tetrachloromethane, in the dark.', was: '#c0662c', see: only('Red-brown colour disappears', ALCOHOL) },
      'Iodine and sodium hydroxide': { how: 'Add sodium hydroxide, warm gently, then add iodine solution.', was: '#d9a066', see: only('Pale yellow solid', KETONE, FORMATE) },
      'Hydroxylamine, then iron(III) chloride': { how: 'Warm with hydroxylamine and alkali, make acidic, add iron(III) chloride.', was: '#f0dda0', see: only('Deep wine-red colour', ACETATE, FORMATE) },
    },
    looks: { 'No change': {}, 'Bubbles of gas': { bubbles: true }, 'Orange-yellow solid': { solid: '#f0a22e' }, 'Silver mirror': { mirror: true }, 'Red-brown colour disappears': { liquid: clear }, 'Pale yellow solid': { solid: '#f6ec9c' }, 'Deep wine-red colour': { liquid: '#8c1c3c' } },
    ask: 'Sample', side: (k, s) => {
      const heavy = [ACID, ACETATE, FORMATE].includes(s.hidden['ABC'.indexOf(s.sample)]); k.rect(24, 86, 300, 200, { fill: k.C.white, r: 6 }); k.text(`Data card for sample ${s.sample}`, 174, 110, { align: 'center', bold: true });
      (heavy ? ['Carbon: 48.6 %', 'Hydrogen: 8.2 %', 'Oxygen: 43.2 %', 'Molar mass: 74 g/mol'] : ['Carbon: 62.0 %', 'Hydrogen: 10.4 %', 'Oxygen: 27.6 %', 'Molar mass: 58 g/mol']).forEach((t, i) => k.text(t, 50, 146 + i * 32));
    },
    unique: true, rows: 9,
    why: 'C₃H₆O₂ can be propanoic acid, methyl acetate or ethyl methanoate. The acid gives gas with hydrogencarbonate. Both esters give the wine-red colour, but only the methanoate gives a mirror. C₃H₆O can be propanal, propanone or prop-2-en-1-ol, which the mirror, the iodoform test and bromine tell apart.',
    trials: ['A', 'B', 'C'].flatMap(sample => ['Sodium hydrogencarbonate', '2,4-Dinitrophenylhydrazine', 'Tollens reagent', 'Bromine in tetrachloromethane', 'Iodine and sodium hydroxide', 'Hydroxylamine, then iron(III) chloride'].map(test => ({ set: { sample, test }, do: ['Do the test'], wait: 1.7 }))),
    viva: [['Why does ethyl methanoate give a yellow solid with iodine and alkali?', 'The alkali splits it into methanoate and ethanol, and ethanol gives iodoform.'], ['Why does a methanoate reduce Tollens reagent?', 'Its H–C=O group is like that of an aldehyde.'], ['How many double bonds or rings has C₃H₆O?', 'One, because it has two hydrogen atoms fewer than C₃H₈O.']],
    problems: [
      r => { const n = r(2, 6, 1), m = 14 * n + 2 + 16; return { q: `An alcohol CₙH₂ₙ₊₂O has the molar mass ${m} g/mol. Find n.`, a: n, unit: '', how: `12n + 2n + 2 + 16 = ${m}, so 14n = ${m - 18} and n = ${n}.` }; },
      r => { const c = r(2, 5, 1), h = 2 * c, m = r([0.1, 0.2, 0.3]); return { q: `Complete combustion of ${m} mol of C${'₀₁₂₃₄₅₆₇₈₉'[c]}H${h > 9 ? '₁₀' : '₀₁₂₃₄₅₆₇₈₉'[h]}O needs how many moles of O₂?`, a: m * (c + h / 4 - 0.5), unit: 'mol', how: `One mole needs C + H/4 − O/2 = ${c} + ${h / 4} − 0.5 = ${c + h / 4 - 0.5} mol. For ${m} mol this is ${dp(m * (c + h / 4 - 0.5))} mol.` }; },
    ],
  }),
];
