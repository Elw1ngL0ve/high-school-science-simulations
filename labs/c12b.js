import { clear, mix, bottles, saltLab } from './salts.js';
import { titration, titre, agreeing } from './c11b.js';

// ---- Preparations ----
// theory(q) is the largest possible mass in g from the amounts in a row or on the page. batch(s) says what this batch gives: good and dirt in g, and how it looks.
const prep = ({ inputs, theory, batch, purify = (s, good, dirt) => [good * 0.88, dirt * 0.12], start, speed = 6, unit = 'min', mp, looks, tints, heat = s => s.temp, vessel = 'Reaction flask', ...lab }) => {
  const clean = s => { s.stage = 'ready'; s.clock = s.good = s.dirt = s.times = 0; s.look = ''; };
  const mass = s => Math.round((s.good + s.dirt) * 100) / 100, melts = s => mp - Math.min(30, (130 * s.dirt) / (s.good + s.dirt || 1)), ready = s => s.stage === 'dry' || 'Finish the batch first: start it, wait, then filter, dry and weigh.';
  return {
    setup: () => { const s = Object.fromEntries(inputs.map(c => [c.key, c.first])); clean(s); return s; },
    controls: [
      ...inputs,
      { label: start, act: s => { s.stage = 'running'; }, when: s => s.stage === 'ready' },
      { label: 'Filter, dry and weigh', act: s => { const b = batch(s), keep = s.r(0.94, 0.97, 0.01); s.good = Math.max(0, b.good) * keep; s.dirt = b.good > 0 ? b.dirt : 0; s.look = b.look; s.stage = 'dry'; }, when: s => s.stage === 'over' },
      ...(mp ? [{ label: 'Recrystallise', act: s => { [s.good, s.dirt] = purify(s, s.good, s.dirt); s.good = Math.max(0, s.good); s.times++; }, when: s => s.stage === 'dry' && s.times < 2 }] : []),
      { label: 'New batch', act: clean, when: s => s.stage !== 'ready' },
    ],
    change: clean,
    tick: (s, dt) => { if (s.stage === 'running') { s.clock = Math.min(s.time, s.clock + dt * speed); if (s.clock >= s.time) s.stage = 'over'; } },
    draw: (k, s) => {
      const T = heat(s), hot = T > 45, y = hot ? 318 : 396, done = s.stage === 'ready' ? 0 : s.time ? s.clock / s.time : 1, dry = s.stage === 'dry';
      k.bench();
      if (hot) { k.burner(150, 410, s.stage === 'running', s.clock); k.line(80, 320, 220, 320, { w: 4 }); k.line(88, 320, 74, 410); k.line(212, 320, 226, 410); }
      if (T < 15) { k.beaker(150, 404, 210, 120, { level: 0.9, liquid: '#cfe3ee' }); for (const [x, q] of [[56, 300], [62, 332], [56, 366], [218, 298], [212, 330], [220, 364]]) k.rect(x, q, 22, 20, { fill: k.C.white, w: 1, r: 3 }); }
      k.flask(150, y, 170, { level: dry ? 0 : 0.5, liquid: mix(tints[0], tints[1], done) });
      k.text(T < 15 ? 'In ice' : hot ? 'Heated' : 'Kept at the bench', 150, 430, { align: 'center' }); k.label(vessel, 30, 84, 146, y - 130, { align: 'left' });
      k.digital(330, 60, Math.floor(s.clock), unit, { width: 130 }); k.text({ ready: 'Not started', running: 'Running', over: 'Ready to filter', dry: 'Weighed' }[s.stage], 330, 98, { align: 'center', color: k.C.ink });
      k.rect(330, 364, 160, 46, { fill: k.C.metal, r: 6 }); k.digital(410, 387, dry ? mass(s).toFixed(2) : '0.00', 'g'); k.arc(410, 306, 52, 25, 155); k.text('Dry product', 410, 430, { align: 'center' });
      if (dry && mass(s) > 0) { const n = Math.min(44, 10 + 9 * Math.sqrt(mass(s))), dirty = Math.min(1, (3 * s.dirt) / (s.good + s.dirt)); k.poly([[410 - n, 354], [410 - n * 0.3, 354 - n * 0.6], [410 + n * 0.4, 354 - n * 0.55], [410 + n, 354]], { close: true, fill: mix(tints[2], tints[3], dirty) }); }
      if (mp) { k.text('Bath when the crystals melt', 650, 18, { align: 'center' }); k.thermometer(650, 36, 370, dry ? melts(s) : 0, mp - 34, mp + 6, { step: 1, big: 10 }); if (!dry) k.text('No sample yet', 650, 428, { align: 'center', size: 15 }); return; }
      k.text('Under the magnifier', 650, 60, { align: 'center' }); k.circle(650, 200, 116, { fill: k.C.white, w: 4, color: k.C.soft });
      if (dry) looks[s.look].forEach(([color, shape], n) => [[-62, -40], [6, -66], [62, -20], [-22, 4], [-66, 44], [30, 40], [-8, 78]].forEach(([a, b], i) => {
        if (n && i % 2 === 0) return; const x = 650 + a + n * 30, q = 200 + b + n * 14;
        if (shape === 'powder') for (let j = 0; j < 9; j++) k.circle(x - 16 + (j * 13) % 34, q - 14 + (j * 19) % 30, 3.5, { fill: color, w: 0.7 });
        else k.poly(shape === 'octahedron' ? [[x - 22, q], [x, q - 24], [x + 22, q], [x, q + 24], [x - 22, q], [x + 22, q]] : [[x - 24, q + 10], [x - 12, q - 14], [x + 24, q - 10], [x + 12, q + 14]], { close: true, fill: color, w: 1.5 });
      }));
    },
    columns: [
      ...inputs.map(c => ({ key: c.key, label: c.label, unit: c.unit, from: s => s[c.key] })), ...(mp ? [{ key: 'times', label: 'Times recrystallised', from: s => s.times }] : []),
      { key: 'mass', label: 'Mass of dry product', unit: 'g', read: mass, tol: 0.01, when: ready },
      mp ? { key: 'mp', label: 'Melting point', unit: '°C', read: s => Math.round(melts(s)), tol: 1, when: s => mass(s) > 0 || 'There is no product to melt.' } : { key: 'look', label: 'What the product looks like', pick: Object.keys(looks), read: s => s.look },
      { key: 'yield', label: 'Yield', unit: '%', calc: q => (100 * q.mass) / theory(q), dp: 1 },
    ],
    unique: true, rows: 3, ...lab,
  };
};
const go = (start, sets) => sets.map(([set, again]) => ({ set, do: [start, 'Filter, dry and weigh', ...(again ? ['Recrystallise'] : [])], wait: 7 }));
const melting = { ask: 'A sample that melts below the accepted melting point and over a wide range is', pick: ['Impure', 'Pure', 'Too small to test'], answer: () => 'Impure' };

const double = { 'Potash alum': { a: 174.3, b: 666.4, M: 948.8, left: T => 0.058 * Math.exp(0.042 * T) }, "Mohr's salt": { a: 132.1, b: 278, M: 392.1, left: T => 0.18 * Math.exp(0.02 * T) } };
const alum = q => { const d = double[q.salt]; return Math.min(q.a / d.a, q.b / d.b) * d.M; };
const oxalato = q => Math.min(q.fe / 162.2, q.ox / 126.1 / 3, q.koh / 56.1 / 3) * 491.2;
const acetanilide = q => Math.min((q.an * 1.02) / 93.1, (q.ah * 1.08) / 102.1) * 135.2;
const dba = q => Math.min((q.bz * 1.04) / 106.1 / 2, (q.ac * 0.79) / 58.1) * 234.3;
const nitro = q => Math.min(q.am / 135.2, q.ni * 0.0158) * 180.2;
const azo = q => Math.min((q.an * 1.02) / 93.1, q.no / 69, q.nap / 144.2) * 248.3;

// c12b-7 and c12b-8: what each kind of sample does in each test.
const yes = (list, good, bad = 'No change') => c => (list.includes(c) ? good : bad);
const PURPLE = '#7b2a78', manganate = { liquid: PURPLE, colours: () => ({ from: clear, to: '#f3c6dc', deep: '#a83a88' }) };

export default [
  prep({
    id: 'c12b-1',
    aim: "Prepare crystals of a double salt, potash alum or Mohr's salt, and find the best conditions for a high yield of clean crystals.",
    needs: ['Potassium sulphate and aluminium sulphate', 'Ammonium sulphate and iron(II) sulphate', 'Dilute sulphuric acid', 'Beaker, china dish, funnel and burner', 'Balance'],
    idea: "Potash alum is K₂SO₄·Al₂(SO₄)₃·24H₂O (949 g/mol). Mohr's salt is FeSO₄·(NH₄)₂SO₄·6H₂O (392 g/mol). Both form when equal moles of the two simple sulphates crystallise together. The reactant that runs out first decides the greatest possible mass. Some of the product always stays dissolved in the cold liquid.",
    steps: ['Choose which salt to make.', 'Work out amounts that give equal moles. Molar masses: K₂SO₄ 174, Al₂(SO₄)₃·18H₂O 666, (NH₄)₂SO₄ 132, FeSO₄·7H₂O 278.', 'Choose the acid, how far to boil the solution down, the cooling temperature and the time.', 'Leave the solution to crystallise, then filter, dry and weigh.', 'Look at the crystals under the magnifier.', 'Change one thing and make at least three batches.'],
    care: ['Wear goggles. Do not boil a solution to dryness, because hot solid jumps out of the dish.', 'Never add water to concentrated sulphuric acid. Add the acid to water.', "Heat Mohr's salt gently and for a short time. Air oxidises hot iron(II).", 'Do not shake the dish while crystals grow.', 'On this page a small excess of one sulphate stays in the liquid.'],
    start: 'Boil down and leave to cool', speed: 5, unit: 'h', heat: () => 27, vessel: 'Clear solution', tints: ['#dcebf2', '#d5e8e0', '#e9f1ee', '#d9c79a'],
    inputs: [
      { key: 'salt', label: 'Double salt', options: Object.keys(double), first: 'Potash alum' }, { key: 'a', label: 'K₂SO₄ or (NH₄)₂SO₄', min: 1, max: 6, step: 0.5, unit: 'g', first: 5 }, { key: 'b', label: 'Al₂(SO₄)₃·18H₂O or FeSO₄·7H₂O', min: 2, max: 14, step: 0.5, unit: 'g', first: 5 },
      { key: 'acid', label: 'Dilute H₂SO₄', options: ['None', 'A few drops'], first: 'None' }, { key: 'vol', label: 'Boil down to', min: 5, max: 40, step: 5, unit: 'mL', first: 40 }, { key: 'temp', label: 'Cool to', min: 5, max: 35, step: 5, unit: '°C', first: 25 }, { key: 'time', label: 'Leave for', min: 2, max: 24, step: 2, unit: 'h', first: 4 },
    ],
    theory: alum,
    batch: s => {
      const d = double[s.salt], full = alum(s), n = full / d.M;
      if (s.vol < 10) return { good: full, dirt: 0.04 * full + s.a - n * d.a + s.b - n * d.b, look: 'White crust and powder' };
      const good = (full - d.left(s.temp) * s.vol) * (1 - Math.exp(-s.time / 4)), sour = s.acid !== 'None', Mohr = s.salt !== 'Potash alum';
      return { good, dirt: sour ? 0 : 0.05 * good, look: good <= 0 ? 'No crystals' : sour ? (Mohr ? 'Clear pale green crystals' : 'Clear colourless eight-sided crystals') : Mohr ? 'Yellow-brown crystals' : 'Cloudy white lumps' };
    },
    looks: { 'Clear colourless eight-sided crystals': [['#eaf4f8', 'octahedron']], 'Clear pale green crystals': [['#bfe3c6', 'slab']], 'Yellow-brown crystals': [['#cfa45a', 'slab']], 'Cloudy white lumps': [['#f7f7f4', 'powder'], ['#e4e7e6', 'slab']], 'White crust and powder': [['#f4f1e6', 'powder']], 'No crystals': [] },
    results: [
      { ask: 'Greatest mass of potash alum from 2.5 g of K₂SO₄ and plenty of aluminium sulphate', unit: 'g', from: () => alum({ salt: 'Potash alum', a: 2.5, b: 99 }), true: () => alum({ salt: 'Potash alum', a: 2.5, b: 99 }), tol: 0.02 },
      { ask: "Greatest mass of Mohr's salt from 7.0 g of FeSO₄·7H₂O and plenty of ammonium sulphate", unit: 'g', from: () => alum({ salt: "Mohr's salt", a: 99, b: 7 }), true: () => alum({ salt: "Mohr's salt", a: 99, b: 7 }), tol: 0.02 },
      { ask: "Dilute sulphuric acid is added for Mohr's salt because it", pick: ['Stops iron(II) reacting with water and turning brown', 'Makes the crystals larger', 'Adds to the mass of the product'], answer: () => 'Stops iron(II) reacting with water and turning brown' },
    ],
    why: 'Equal moles waste nothing. A smaller volume and a lower temperature leave less salt in the liquid, so the yield rises, and enough time lets crystals grow. Boiling to dryness gives a large mass, but it is a powder that also holds the leftover sulphate, so a yield above 100% is a sign of an impure product.',
    trials: go('Boil down and leave to cool', [[{ salt: 'Potash alum', a: 2.5, b: 9.5, acid: 'A few drops', vol: 20, temp: 5, time: 24 }], [{ salt: 'Potash alum', a: 2.5, b: 9.5, acid: 'None', vol: 5, temp: 25, time: 24 }], [{ salt: "Mohr's salt", a: 3.5, b: 7, acid: 'A few drops', vol: 15, temp: 5, time: 24 }], [{ salt: "Mohr's salt", a: 3.5, b: 7, acid: 'None', vol: 25, temp: 30, time: 12 }]]),
    viva: [
      ['What is the difference between a double salt and a complex?', "In water a double salt such as Mohr's salt breaks up into all its simple ions. A complex ion such as [Fe(CN)₆]⁴⁻ stays whole."],
      ['Why are the solutions cooled slowly?', 'Slow cooling gives a few large, clean crystals. Fast cooling gives many small ones that trap liquid.'],
      ["Why is Mohr's salt preferred to iron(II) sulphate for titrations?", 'Its crystals do not lose water or oxidise easily in air, so it can be weighed as a standard.'],
      ['What is alum used for?', 'It clears muddy water, because its aluminium ions make fine clay particles clump and settle.'],
    ],
  }),
  prep({
    id: 'c12b-2',
    aim: 'Prepare green crystals of potassium trioxalatoferrate(III), often called potassium ferric oxalate, and find what lowers its yield and purity.',
    needs: ['Anhydrous iron(III) chloride', 'Potassium hydroxide', 'Oxalic acid crystals', 'Beakers, funnel and china dish', 'Water bath', 'Dark cupboard', 'Balance'],
    idea: 'Iron(III) chloride and potassium hydroxide first give brown iron(III) hydroxide, which is washed. It then dissolves in a warm solution of oxalic acid and potassium hydroxide: Fe(OH)₃ + 3H₂C₂O₄ + 3KOH → K₃[Fe(C₂O₄)₃] + 6H₂O. The crystals are K₃[Fe(C₂O₄)₃]·3H₂O, 491 g/mol. Light breaks the complex into yellow iron(II) oxalate.',
    steps: ['Work out amounts in the ratio 1 : 3 : 3 in moles. Molar masses: FeCl₃ 162, oxalic acid crystals 126, KOH 56. The potassium hydroxide here is only for the second step.', 'Choose the temperature and time for dissolving the brown hydroxide.', 'Choose where to leave the solution to crystallise.', 'Run the batch, filter, dry and weigh.', 'Look at the crystals under the magnifier.', 'Change one thing and make at least three batches.'],
    care: ['Oxalic acid and oxalates are poisonous. Wear gloves and wash your hands.', 'Potassium hydroxide burns skin and eyes and gets hot in water. Wear goggles.', 'Anhydrous iron(III) chloride fumes in damp air. Open the bottle only for a short time.', 'On this page the solution is boiled down to 30 mL and cooled in ice, which leaves 1.4 g of product in the liquid.'],
    start: 'Dissolve the brown hydroxide', speed: 6, vessel: 'Oxalate solution', tints: ['#a5552a', '#8fc552', '#4fae4a', '#d8c84a'],
    inputs: [
      { key: 'fe', label: 'FeCl₃', min: 2, max: 5, step: 0.5, unit: 'g', first: 5 }, { key: 'ox', label: 'Oxalic acid crystals', min: 4, max: 12, step: 0.5, unit: 'g', first: 5 }, { key: 'koh', label: 'KOH', min: 2, max: 6, step: 0.5, unit: 'g', first: 3 },
      { key: 'temp', label: 'Temperature', min: 30, max: 90, step: 10, unit: '°C', first: 30 }, { key: 'time', label: 'Stir for', min: 5, max: 30, step: 5, unit: 'min', first: 10 }, { key: 'place', label: 'Crystallise in', options: ['Sunlight', 'A dark cupboard'], first: 'Sunlight' },
    ],
    theory: oxalato,
    batch: s => {
      const full = oxalato(s), made = full * (1 - Math.exp(-0.03 * 2 ** ((s.temp - 30) / 20) * s.time)), spare = Math.max(0, (s.ox / 126.1 / 3) / (full / 491.2) - 1.3), sun = s.place === 'Sunlight';
      const good = made * (sun ? 0.7 : 1) - 1.4;
      return { good, dirt: (sun ? 0.12 * made : 0) + spare * 0.3 * full, look: good <= 0 ? 'No crystals' : sun ? 'Green crystals with yellow powder' : spare ? 'Green crystals with white crystals' : 'Clear emerald green crystals' };
    },
    looks: { 'Clear emerald green crystals': [['#4fb552', 'slab']], 'Green crystals with yellow powder': [['#7fb84a', 'slab'], ['#ecd23a', 'powder']], 'Green crystals with white crystals': [['#4fb552', 'slab'], ['#f7f8f6', 'slab']], 'No crystals': [] },
    results: [
      { ask: 'Greatest mass of the green crystals from 3.5 g of FeCl₃', unit: 'g', from: () => (3.5 / 162.2) * 491.2, true: () => (3.5 / 162.2) * 491.2, tol: 0.02 },
      { ask: 'The solution is kept in the dark because light', pick: ['Changes iron(III) to iron(II) and breaks the complex', 'Makes the water evaporate too fast', 'Turns the oxalate into oxalic acid'], answer: () => 'Changes iron(III) to iron(II) and breaks the complex' },
    ],
    why: 'The best batches use one mole of iron for three of oxalic acid and three of potassium hydroxide, stay warm long enough to dissolve the hydroxide, and crystallise in the dark. Sunlight lowers the yield and adds yellow iron(II) oxalate. Too much oxalic acid leaves white crystals in the product.',
    trials: go('Dissolve the brown hydroxide', [[{ fe: 3.5, ox: 8, koh: 3.5, temp: 80, time: 25, place: 'A dark cupboard' }], [{ fe: 3.5, ox: 8, koh: 3.5, temp: 80, time: 25, place: 'Sunlight' }], [{ fe: 3.5, ox: 12, koh: 3.5, temp: 60, time: 15, place: 'A dark cupboard' }]]),
    viva: [
      ['What is the oxidation number and coordination number of iron here?', 'The oxidation number is +3. Three oxalate ions hold the iron at two places each, so the coordination number is 6.'],
      ['Why is the hydroxide washed before use?', 'To remove chloride and extra alkali, which would end up in the crystals.'],
      ['What are ligands such as oxalate called?', 'Chelating ligands. Each one grips the metal with two oxygen atoms and forms a ring.'],
      ['Will the solution give a deep blue colour with potassium ferrocyanide?', 'Not at first, because very little free iron(III) is present. After acid is added, iron(III) is set free and the blue appears.'],
    ],
  }),
  prep({
    id: 'c12b-3',
    aim: 'Prepare acetanilide from aniline and acetic anhydride, purify it, and judge its purity by the melting point.',
    needs: ['Aniline', 'Acetic anhydride mixed with glacial acetic acid', 'Round-bottom flask with air condenser', 'Ice-cold water', 'Funnel and filter paper', 'Melting point apparatus', 'Balance'],
    idea: 'C₆H₅NH₂ + (CH₃CO)₂O → C₆H₅NHCOCH₃ + CH₃COOH. Aniline is 93.1 g/mol (1.02 g/mL), acetic anhydride 102 g/mol (1.08 g/mL) and acetanilide 135 g/mol. The product dissolves in hot water much better than in cold water, so it can be recrystallised from water. Pure acetanilide melts at 114 °C.',
    steps: ['Choose the volumes of aniline and acetic anhydride. Work out which one runs out first.', 'Choose how long to heat, and pour the mixture into cold water when it is done.', 'Filter, dry and weigh the crude product and find its melting point.', 'Choose the volume of hot water and the temperature to cool to, before you start the batch.', 'Recrystallise, then read the mass and the melting point again.', 'Compare at least three batches.'],
    care: ['Aniline is poisonous and passes through skin. Wear gloves and work in a fume cupboard.', 'Acetic anhydride burns skin and its vapour hurts the eyes. Keep it away from water until the end.', 'Put boiling chips in the flask before you heat it.', 'The melting point shown is the temperature at which the last crystals melt.'],
    start: 'Heat the mixture', speed: 5, vessel: 'Flask with air condenser', heat: () => 100, mp: 114, tints: ['#e8c98a', '#e9b77a', '#fbfbf8', '#cfa878'],
    inputs: [
      { key: 'an', label: 'Aniline', min: 2, max: 8, step: 1, unit: 'mL', first: 8 }, { key: 'ah', label: 'Acetic anhydride', min: 2, max: 10, step: 1, unit: 'mL', first: 4 }, { key: 'time', label: 'Heat for', min: 0, max: 30, step: 5, unit: 'min', first: 0 },
      { key: 'water', label: 'Hot water to recrystallise', min: 50, max: 400, step: 50, unit: 'mL', first: 400 }, { key: 'temp', label: 'Then cool to', min: 5, max: 40, step: 5, unit: '°C', first: 40 },
    ],
    theory: acetanilide,
    batch: s => { const full = acetanilide(s), made = full * (1 - 0.4 * Math.exp(-s.time / 5)), ratio = (s.ah * 1.08 / 102.1) / (s.an * 1.02 / 93.1); return { good: made - 0.4, dirt: full * (0.05 + (ratio < 1 ? 0.06 : 0) + (ratio > 1.5 && s.time > 15 ? 0.08 : 0)), look: '' }; },
    // Cold water still dissolves about 4 g per litre at 5 °C and 8 g per litre at 40 °C. With under 18 mL for each gram, the solid never dissolves fully and keeps its impurities.
    purify: (s, good, dirt) => [good - 0.0035 * Math.exp(0.02 * s.temp) * s.water, dirt * (s.water < 18 * good ? 0.6 : 0.1)],
    results: [
      { ask: 'Greatest mass of acetanilide from 5.0 mL of aniline', unit: 'g', from: () => acetanilide({ an: 5, ah: 99 }), true: () => acetanilide({ an: 5, ah: 99 }), tol: 0.02 },
      { ask: 'Using much more hot water than needed to recrystallise', pick: ['Lowers the yield', 'Raises the yield', 'Changes nothing'], answer: () => 'Lowers the yield' }, melting,
    ],
    why: 'Slightly more anhydride than aniline and about 15 minutes of heating give the most product. Recrystallising removes most impurities, so the melting point rises towards 114 °C, but some product stays in the cold water. A higher melting point costs a little yield.',
    trials: go('Heat the mixture', [[{ an: 5, ah: 6, time: 15, water: 150, temp: 5 }], [{ an: 5, ah: 6, time: 15, water: 150, temp: 5 }, true], [{ an: 5, ah: 3, time: 5, water: 400, temp: 40 }, true]]),
    viva: [
      ['Why is this reaction called acetylation?', 'A hydrogen on the nitrogen is replaced by an acetyl group, CH₃CO.'],
      ['Why is the hot mixture poured into cold water?', 'Water uses up the leftover anhydride and dissolves the acetic acid, while acetanilide comes out as a solid.'],
      ['Why is acetanilide less basic than aniline?', 'The lone pair on nitrogen is shared with the C=O group, so it is less free to take up H⁺.'],
      ['Why do impurities lower the melting point?', 'They disturb the regular packing of the crystal, so it breaks up at a lower temperature.'],
    ],
  }),
  prep({
    id: 'c12b-4',
    aim: 'Prepare dibenzalacetone from benzaldehyde and acetone, and find the conditions for a good yield of pure crystals.',
    needs: ['Benzaldehyde', 'Acetone', 'Sodium hydroxide in water and ethanol', 'Conical flask, stirrer and water bath', 'Funnel and filter paper', 'Melting point apparatus', 'Balance'],
    idea: '2C₆H₅CHO + CH₃COCH₃ → (C₆H₅CH=CH)₂CO + 2H₂O, with sodium hydroxide as catalyst. It is a Claisen-Schmidt reaction. Two moles of benzaldehyde (106 g/mol, 1.04 g/mL) need one of acetone (58.1 g/mol, 0.79 g/mL). The product is 234 g/mol and melts at about 111 °C. Too much acetone stops the reaction half-way, at benzalacetone, which melts at 42 °C.',
    steps: ['Choose the volumes so that there are two moles of benzaldehyde for each mole of acetone.', 'Choose the temperature and how long to stir.', 'Start the reaction. Yellow crystals form.', 'Filter, wash with water, dry and weigh, and read the melting point.', 'Recrystallise from ethanol and read both again.', 'Compare at least three batches.'],
    care: ['Acetone and ethanol catch fire easily. Keep flames away and use a water bath.', 'Sodium hydroxide burns skin and eyes. Wear goggles and gloves.', 'Wash the product until the water is no longer basic.', 'Old benzaldehyde holds benzoic acid, so use a fresh bottle.'],
    start: 'Add the alkali and stir', speed: 8, mp: 111, tints: ['#f2efd8', '#f3dc62', '#f6e04c', '#cf9a3a'],
    inputs: [{ key: 'bz', label: 'Benzaldehyde', min: 2, max: 8, step: 1, unit: 'mL', first: 4 }, { key: 'ac', label: 'Acetone', min: 0.5, max: 5, step: 0.5, unit: 'mL', first: 5 }, { key: 'temp', label: 'Temperature', min: 5, max: 45, step: 5, unit: '°C', first: 45 }, { key: 'time', label: 'Stir for', min: 5, max: 40, step: 5, unit: 'min', first: 5 }],
    theory: dba,
    batch: s => {
      const full = dba(s), spare = Math.max(0, (s.ac * 0.79 / 58.1) / (s.bz * 1.04 / 106.1 / 2) - 1.15), half = Math.min(0.8, spare * 0.35), tar = Math.max(0, s.temp - 25) * 0.012;
      const made = full * (1 - Math.exp(-0.12 * 2 ** ((s.temp - 25) / 14) * s.time));
      return { good: made * (1 - half) * (1 - tar) - 0.1, dirt: made * (0.05 + half * 0.4 + tar), look: '' };
    },
    results: [
      { ask: 'Greatest mass of dibenzalacetone from 5.0 mL of benzaldehyde', unit: 'g', from: () => dba({ bz: 5, ac: 99 }), true: () => dba({ bz: 5, ac: 99 }), tol: 0.02 },
      { ask: 'With too much acetone the main impurity is', pick: ['Benzalacetone, from one benzaldehyde', 'Benzoic acid', 'Ethanol'], answer: () => 'Benzalacetone, from one benzaldehyde' }, melting,
    ],
    why: 'The product needs two benzaldehyde molecules for each acetone, a temperature of about 20 to 25 °C and about half an hour of stirring. Cold makes the reaction slow, warmth makes sticky side products, and extra acetone gives the half-way product that lowers the melting point.',
    trials: go('Add the alkali and stir', [[{ bz: 5, ac: 2, temp: 25, time: 30 }], [{ bz: 5, ac: 2, temp: 25, time: 30 }, true], [{ bz: 5, ac: 5, temp: 40, time: 10 }]]),
    viva: [
      ['Which hydrogen atoms of acetone react?', 'The ones on carbon next to the C=O group. A base can remove them, and the ion formed attacks benzaldehyde.'],
      ['Why can benzaldehyde not react with itself in this way?', 'It has no hydrogen on the carbon next to its CHO group.'],
      ['Why is the product yellow?', 'Its double bonds and rings form one long conjugated system, which absorbs violet and blue light.'],
      ['Where is dibenzalacetone used?', 'In some sunscreens, and as a ligand in palladium catalysts.'],
    ],
  }),
  prep({
    id: 'c12b-5',
    aim: 'Prepare p-nitroacetanilide by nitrating acetanilide, and see how temperature controls the product.',
    needs: ['Acetanilide', 'Glacial acetic acid', 'Concentrated sulphuric and nitric acids', 'Flask in an ice and salt bath', 'Dropping funnel', 'Crushed ice, funnel and filter paper', 'Melting point apparatus', 'Balance'],
    idea: 'C₆H₅NHCOCH₃ + HNO₃ → O₂N-C₆H₄-NHCOCH₃ + H₂O, with concentrated sulphuric acid. The NHCOCH₃ group sends the nitro group mainly to the para position, with a little ortho product. Acetanilide is 135 g/mol and the product 180 g/mol. 1.0 mL of the nitric acid holds 0.0158 mol. Pure p-nitroacetanilide melts at about 214 °C.',
    steps: ['Choose the mass of acetanilide and work out the least volume of nitric acid it needs.', 'Choose the temperature of the mixture and how long to leave it.', 'Add the nitrating mixture and wait.', 'Pour onto crushed ice, filter, wash, dry and weigh. Read the melting point.', 'Recrystallise from ethanol, which keeps the ortho product dissolved, and read both again.', 'Compare at least three batches.'],
    care: ['Concentrated nitric and sulphuric acids cause deep burns. Wear goggles, a face shield, gloves and a lab coat, and let a teacher do this step.', 'Add the acid mixture drop by drop, with stirring, and keep it below 10 °C. A hot nitration can boil over.', 'Nitro compounds are poisonous. Don\'t touch the product.', 'Pour the mixture onto ice, never water into the acid.'],
    start: 'Add the nitrating mixture', speed: 8, mp: 214, tints: ['#f1ecd2', '#ecd98a', '#f4eec4', '#cc8f3a'],
    inputs: [{ key: 'am', label: 'Acetanilide', min: 2, max: 5, step: 0.5, unit: 'g', first: 5 }, { key: 'ni', label: 'Nitric acid', min: 0.5, max: 5, step: 0.5, unit: 'mL', first: 5 }, { key: 'temp', label: 'Temperature', min: 0, max: 40, step: 5, unit: '°C', first: 35 }, { key: 'time', label: 'Leave for', min: 5, max: 40, step: 5, unit: 'min', first: 5 }],
    theory: nitro,
    batch: s => {
      const full = nitro(s), made = full * (1 - Math.exp(-0.1 * 2 ** ((s.temp - 5) / 10) * s.time)), hot = Math.max(0, s.temp - 10) / 30, spare = Math.max(0, (s.ni * 0.0158) / (s.am / 135.2) - 1.2), more = Math.min(0.7, hot * (0.3 + 0.5 * spare));
      return { good: made * 0.9 * (1 - more) - 0.1, dirt: made * (0.08 + more * 0.5) + (full - made) * 0.3, look: '' };
    },
    results: [
      { ask: 'Greatest mass of p-nitroacetanilide from 5.0 g of acetanilide', unit: 'g', from: () => (5 / 135.2) * 180.2, true: () => (5 / 135.2) * 180.2, tol: 0.02 },
      { ask: 'The mixture is kept below 10 °C mainly to stop', pick: ['A second nitro group from going on', 'The ice from melting', 'The product from dissolving'], answer: () => 'A second nitro group from going on' }, melting,
    ],
    why: 'In the cold the ring takes one nitro group, mostly at the para position. In warm acid a second group goes on and part of the amide breaks down, so the yield and the melting point fall. Recrystallising from ethanol removes the ortho product.',
    trials: go('Add the nitrating mixture', [[{ am: 5, ni: 2.5, temp: 5, time: 30 }], [{ am: 5, ni: 2.5, temp: 5, time: 30 }, true], [{ am: 5, ni: 5, temp: 35, time: 30 }]]),
    viva: [
      ['Why is aniline not nitrated directly?', 'Nitric acid oxidises aniline to dark tar, and in acid it becomes the anilinium ion, which gives much meta product.'],
      ['What does the sulphuric acid do?', 'It helps nitric acid form the nitronium ion, NO₂⁺, which attacks the ring.'],
      ['Why is there more para than ortho product?', 'The large NHCOCH₃ group blocks the ortho positions next to it.'],
      ['How would you turn the product into p-nitroaniline?', 'Heat it with dilute acid or alkali, which removes the acetyl group.'],
    ],
  }),
  prep({
    id: 'c12b-6',
    aim: 'Prepare an orange-red azo dye by diazotising aniline and coupling it with 2-naphthol.',
    needs: ['Aniline', 'Dilute hydrochloric acid', 'Sodium nitrite', '2-Naphthol in sodium hydroxide', 'Ice bath and thermometer', 'Starch-iodide paper', 'Funnel and filter paper', 'Melting point apparatus', 'Balance'],
    idea: 'Aniline, sodium nitrite and hydrochloric acid give benzenediazonium chloride at 0 to 5 °C: C₆H₅NH₂ + NaNO₂ + 2HCl → C₆H₅N₂⁺Cl⁻ + NaCl + 2H₂O. In alkaline solution it couples with 2-naphthol to form 1-phenylazo-2-naphthol, 248 g/mol, which melts at about 133 °C. Above 5 °C the diazonium salt breaks down to phenol and nitrogen.',
    steps: ['Work out amounts for equal moles. Aniline is 93.1 g/mol (1.02 g/mL), sodium nitrite 69.0 and 2-naphthol 144.', 'Choose the temperature of the aniline solution and what the naphthol is dissolved in.', 'Mix the solutions and stir for the time you chose.', 'Filter, wash, dry and weigh the dye, and read its melting point.', 'Recrystallise from ethanoic acid and read both again.', 'Compare at least three batches.'],
    care: ['Keep the diazonium salt cold and wet. Dry diazonium salts can explode.', 'Aniline is poisonous through the skin, and sodium nitrite is poisonous too. Wear gloves and goggles.', 'This dye may cause cancer and stains everything. Do not touch it and never use it in food.', 'Do not mix sodium nitrite with ammonium salts.'],
    start: 'Mix the cold solutions', speed: 6, mp: 133, tints: ['#f3e3c0', '#e2542a', '#d9401f', '#7c2f1d'],
    inputs: [
      { key: 'an', label: 'Aniline', min: 1, max: 3, step: 0.5, unit: 'mL', first: 2 }, { key: 'no', label: 'Sodium nitrite', min: 0.5, max: 3, step: 0.1, unit: 'g', first: 0.8 }, { key: 'nap', label: '2-Naphthol', min: 1, max: 5, step: 0.5, unit: 'g', first: 2 },
      { key: 'temp', label: 'Temperature', min: 0, max: 30, step: 5, unit: '°C', first: 25 }, { key: 'medium', label: 'Naphthol dissolved in', options: ['Dilute acid and ethanol', 'Sodium hydroxide'], first: 'Dilute acid and ethanol' }, { key: 'time', label: 'Stir for', min: 5, max: 30, step: 5, unit: 'min', first: 5 },
    ],
    theory: azo,
    batch: s => {
      const full = azo(s), alive = Math.exp(-0.05 * Math.max(0, s.temp - 5)), couple = (s.medium === 'Sodium hydroxide' ? 1 : 0.15) * (1 - Math.exp(-s.time / 6)), n = full / 248.3;
      return { good: full * alive * couple - 0.05, dirt: full * (0.05 + (1 - alive) * 0.2) + Math.max(0, s.nap - n * 144.2 * 1.1) * 0.3, look: '' };
    },
    results: [
      { ask: 'Greatest mass of dye from 2.0 mL of aniline', unit: 'g', from: () => azo({ an: 2, no: 99, nap: 99 }), true: () => azo({ an: 2, no: 99, nap: 99 }), tol: 0.02 },
      { ask: 'Above 5 °C the diazonium salt', pick: ['Breaks down to phenol and nitrogen', 'Couples with itself', 'Turns back into aniline'], answer: () => 'Breaks down to phenol and nitrogen' }, melting,
    ],
    why: 'The dye forms best when the diazonium salt stays at 0 to 5 °C and the naphthol is in alkali, where it is the more reactive naphthoxide ion. Warmth destroys the diazonium salt before it can couple, and unused naphthol stays in the solid as an impurity.',
    trials: go('Mix the cold solutions', [[{ an: 2, no: 1.6, nap: 3, temp: 5, medium: 'Sodium hydroxide', time: 25 }], [{ an: 2, no: 1.6, nap: 3, temp: 5, medium: 'Sodium hydroxide', time: 25 }, true], [{ an: 2, no: 1.6, nap: 3, temp: 25, medium: 'Sodium hydroxide', time: 25 }], [{ an: 2, no: 1.6, nap: 3, temp: 0, medium: 'Dilute acid and ethanol', time: 30 }]]),
    viva: [
      ['What is diazotisation?', 'Turning a primary aromatic amine into a diazonium salt with nitrous acid at 0 to 5 °C.'],
      ['How do you know that enough nitrite was added?', 'A drop of the solution turns starch-iodide paper blue, because free nitrous acid is left over.'],
      ['Why is the dye coloured?', 'The N=N group joins the two ring systems into one conjugated system that absorbs blue and green light.'],
      ['What removes extra nitrous acid?', 'A little urea. It reacts to give nitrogen, carbon dioxide and water.'],
    ],
  }),
  bottles({
    id: 'c12b-7',
    aim: 'Find the functional group in organic compounds by simple tests.',
    needs: ['Organic samples A, B and C', 'Sodium hydrogencarbonate, neutral ferric chloride, ceric ammonium nitrate', '2,4-dinitrophenylhydrazine (2,4-DNP)', "Fresh Tollens' reagent", 'Bromine water', 'Sodium nitrite, hydrochloric acid, 2-naphthol and ice'],
    idea: "Each functional group reacts in its own way. Acids free carbon dioxide from hydrogencarbonate. Phenols colour ferric chloride. Both aldehydes and ketones give an orange solid with 2,4-DNP, but only aldehydes reduce Tollens' reagent. Aromatic primary amines give an azo dye.",
    steps: ['Choose sample A and do the hydrogencarbonate test first.', 'Do the other tests one by one and write down what you see.', "If 2,4-DNP gives a solid, use Tollens' reagent to tell an aldehyde from a ketone.", 'Do the same for samples B and C.', 'Name the group in each sample.'],
    care: ["Make Tollens' reagent fresh and wash it away after use. It can form an explosive solid on standing.", 'Bromine water and phenol burn the skin. Use gloves.', 'Keep the diazonium solution below 5 °C.', 'Warm Tollens\' reagent in a water bath, not over a flame.'],
    kinds: ['Alcohol', 'Phenol', 'Aldehyde', 'Ketone', 'Carboxylic acid', 'Aromatic primary amine'], ask: 'Functional group in sample',
    looks: { 'No change': {}, 'Brisk bubbles': { bubbles: true }, 'Violet solution': { liquid: '#6f3fa0' }, 'Red solution': { liquid: '#c0392b' }, 'Orange solid': { solid: '#ea8a2c' }, 'Silver mirror': { mirror: true }, 'Colour goes and a white solid forms': { liquid: clear, solid: '#ffffff' }, 'Orange-red dye': { solid: '#d9421c', liquid: '#ee9a7a' } },
    tests: {
      'Sodium hydrogencarbonate': { how: 'Add the sample to sodium hydrogencarbonate solution.', see: yes(['Carboxylic acid'], 'Brisk bubbles') },
      'Ferric chloride': { how: 'Add two drops of neutral ferric chloride.', was: '#f3e3a2', see: yes(['Phenol'], 'Violet solution') },
      'Ceric ammonium nitrate': { how: 'Add a few drops of ceric ammonium nitrate and shake.', was: '#f2c53d', see: yes(['Alcohol'], 'Red solution') },
      '2,4-DNP': { how: 'Add 2,4-dinitrophenylhydrazine solution and shake.', was: '#f2d98a', see: yes(['Aldehyde', 'Ketone'], 'Orange solid') },
      "Tollens' reagent": { how: "Add Tollens' reagent and warm in a water bath.", see: yes(['Aldehyde'], 'Silver mirror') },
      'Bromine water': { how: 'Add bromine water drop by drop.', was: '#e8a04a', see: yes(['Phenol', 'Aromatic primary amine'], 'Colour goes and a white solid forms') },
      'Azo dye test': { how: 'Cool in ice with HCl, add sodium nitrite, then alkaline 2-naphthol.', see: yes(['Aromatic primary amine'], 'Orange-red dye') },
    },
    rows: 12, unique: true,
    why: 'One positive test is a hint and a second one makes it sure. Phenol and aniline both decolourise bromine water, but only phenol gives a violet colour with ferric chloride and only aniline gives the dye. On this page phenols with ceric ammonium nitrate, which give a brown or green solid, are shown as no change.',
    trials: ['A', 'B', 'C'].flatMap(sample => ['Sodium hydrogencarbonate', 'Ferric chloride', '2,4-DNP', "Tollens' reagent", 'Azo dye test'].map(test => ({ set: { sample, test }, do: ['Do the test'], wait: 2 }))),
    viva: [
      ["What is in Tollens' reagent?", 'The complex ion [Ag(NH₃)₂]⁺ in ammonia solution. An aldehyde reduces it to silver.'],
      ['Why does a ketone not reduce Tollens\' reagent?', 'It has no hydrogen on the C=O group, so it is not oxidised easily.'],
      ['Phenol is an acid. Why does it not give bubbles with hydrogencarbonate?', 'It is a weaker acid than carbonic acid, so it cannot free carbon dioxide.'],
    ],
  }),
  bottles({
    id: 'c12b-8',
    aim: 'Test foods for carbohydrates, fats and proteins.',
    needs: ['Food samples A, B and C', 'Molisch reagent and concentrated sulphuric acid', 'Fehling solutions A and B', 'Iodine solution', 'Sodium hydroxide and copper sulphate', 'Ninhydrin', 'Filter paper'],
    idea: 'All carbohydrates give a violet ring in the Molisch test. Reducing sugars turn hot Fehling solution into a red solid, and starch turns iodine blue. Proteins give violet with the biuret test. Fats leave a greasy spot on paper that lets light through.',
    steps: ['Choose sample A and do the Molisch test.', 'If it is a carbohydrate, use iodine and Fehling solution to find which kind.', 'Do the biuret test for protein and the paper test for fat.', 'Repeat for samples B and C.', 'Name the food in each sample.'],
    care: ['Pour concentrated sulphuric acid slowly down the side of the tube, so that it forms a layer below.', 'Mix Fehling A and B just before use.', 'Use very little copper sulphate in the biuret test. Its blue can hide the violet.'],
    kinds: ['Glucose', 'Cane sugar', 'Starch', 'Protein', 'Fat or oil'], ask: 'Food in sample',
    looks: { 'No change': {}, 'Violet ring': { ring: '#7a3fa5', lower: '#efe2bd' }, 'Red solid': { solid: '#b8371f', liquid: '#dbe6ee' }, 'Blue-black solution': { liquid: '#1f2748' }, 'Violet solution': { liquid: '#8a5cc0' }, 'Greasy spot that lets light through': { spot: true }, 'No spot after drying': {} },
    tests: {
      Molisch: { how: 'Add Molisch reagent, then sulphuric acid down the side of the tube.', see: yes(['Glucose', 'Cane sugar', 'Starch'], 'Violet ring') },
      'Fehling solution': { how: 'Add Fehling A and B and heat in a water bath.', was: '#3f7fd0', see: yes(['Glucose'], 'Red solid') },
      Iodine: { how: 'Add two drops of iodine solution to the cold sample.', was: '#e6b96a', see: yes(['Starch'], 'Blue-black solution') },
      Biuret: { how: 'Add sodium hydroxide, then a drop of dilute copper sulphate.', was: '#cfe0f2', see: yes(['Protein'], 'Violet solution') },
      'Filter paper': { how: 'Rub a little on filter paper, let it dry and hold it up to the light.', paper: true, see: yes(['Fat or oil'], 'Greasy spot that lets light through', 'No spot after drying') },
    },
    rows: 12, unique: true,
    why: 'Glucose has a free aldehyde group, so it reduces Fehling solution. Cane sugar does not, until it is boiled with dilute acid and splits into glucose and fructose. The biuret test needs at least two peptide bonds, so single amino acids do not give it.',
    trials: ['A', 'B', 'C'].flatMap(sample => ['Molisch', 'Fehling solution', 'Iodine', 'Biuret', 'Filter paper'].map(test => ({ set: { sample, test }, do: ['Do the test'], wait: 2 }))),
    viva: [
      ['What is the red solid in the Fehling test?', 'Copper(I) oxide, Cu₂O.'],
      ['Why does iodine turn starch blue?', 'Iodine fits inside the coils of amylose, and this complex absorbs light.'],
      ['Why does the blue colour go away when starch is heated?', 'The coils open up and let the iodine go. The colour returns on cooling.'],
    ],
  }),
  titration({
    ...manganate, id: 'c12b-9',
    aim: 'Find the molarity of a potassium permanganate solution by titrating it against standard oxalic acid.',
    needs: ['0.0500 M oxalic acid', 'Potassium permanganate of unknown strength', 'Dilute sulphuric acid', 'Burette with glass tap, 10 mL pipette with bulb', 'Conical flask and white tile', 'Burner and thermometer'],
    idea: '2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O. So M(KMnO₄) = (2/5) × 0.0500 × 10.0 / V. No indicator is needed, because the first drop too many stays pink. The reaction is slow when cold, so the flask is heated to about 60 °C.',
    steps: ['Choose how to prepare the flask, then take a fresh flask with 10.0 mL of oxalic acid.', 'Read the burette at the start.', 'Run in permanganate, and slow down when the pink takes longer to go away.', 'Finish drop by drop until a faint pink stays.', 'Read the burette again. Repeat until three volumes agree within 0.1 mL.'],
    care: ['Do not boil the flask. Oxalic acid breaks down above about 70 °C.', 'Use sulphuric acid. Permanganate oxidises hydrochloric acid to chlorine, and nitric acid is itself an oxidiser.', 'The solution is dark, so in a real burette read the top edge of the meniscus.', 'Oxalic acid is poisonous. Never pipette by mouth.'],
    hidden: r => ({ M: r(0.009, 0.014, 0.0005) }), extra: [{ key: 'heat', label: 'Flask', options: ['Cold', 'Heated to 60 °C'], first: 'Cold' }, { key: 'acid', label: 'Acid added', options: ['Dilute hydrochloric acid', 'Dilute sulphuric acid'], first: 'Dilute hydrochloric acid' }], good: { heat: 'Heated to 60 °C', acid: 'Dilute sulphuric acid' },
    info: s => ['Flask: 10.0 mL of 0.0500 M oxalic acid', 'Burette: potassium permanganate', `${s.heat}, with ${s.acid.toLowerCase()}`],
    // Cold, the pink stays for a while before all the acid has reacted. Hydrochloric acid uses up some permanganate.
    volume: s => (0.2 / s.M) * (s.heat === 'Cold' ? 0.8 : 1) * (s.acid === 'Dilute sulphuric acid' ? 1 : 1.07),
    results: [agreeing, { ask: 'Molarity of the potassium permanganate', unit: 'M', from: rows => 0.2 / titre(rows), true: s => s.M, tol: 0.02 }, { ask: 'Strength of the potassium permanganate (molar mass 158)', unit: 'g/L', from: rows => (0.2 / titre(rows)) * 158, true: s => s.M * 158, tol: 0.02 }],
    why: 'Each MnO₄⁻ takes 5 electrons and each oxalate gives 2, so they react in the ratio 2 : 5. In a cold flask the pink stays too early and the volume is too small. With hydrochloric acid some permanganate is wasted and the volume is too large.',
    viva: [
      ['Why does the reaction get faster after the first few drops?', 'Mn²⁺ ions that form in the reaction speed it up. This is autocatalysis.'],
      ['Why is potassium permanganate not a primary standard?', 'It is hard to get pure, and light and dust slowly turn it into manganese dioxide.'],
      ['What is the change in oxidation state of manganese?', 'From +7 to +2.'],
    ],
  }),
  titration({
    ...manganate, id: 'c12b-10',
    aim: "Find the molarity of a potassium permanganate solution by titrating it against standard ferrous ammonium sulphate (Mohr's salt).",
    needs: ["0.100 M Mohr's salt in dilute sulphuric acid", 'Potassium permanganate of unknown strength', 'Dilute sulphuric acid', 'Burette with glass tap, 10 mL pipette with bulb', 'Conical flask and white tile'],
    idea: "MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O. So M(KMnO₄) = 0.100 × 10.0 / (5V). The reaction is fast at room temperature, and permanganate is its own indicator.",
    steps: ["Choose how to prepare the flask, then take a fresh flask with 10.0 mL of Mohr's salt.", 'Read the burette at the start.', 'Run in permanganate, and slow down near the end.', 'Finish drop by drop until a faint pink stays.', 'Read the burette again. Repeat until three volumes agree within 0.1 mL.'],
    care: ['Do not heat this flask. Air oxidises warm iron(II) to iron(III).', "Dissolve Mohr's salt in water with sulphuric acid, so that iron does not form a brown solid.", 'Permanganate stains skin and clothes brown.'],
    hidden: r => ({ M: r(0.009, 0.014, 0.0005) }), extra: [{ key: 'heat', label: 'Flask', options: ['Heated to 60 °C', 'At room temperature'], first: 'Heated to 60 °C' }], good: { heat: 'At room temperature' },
    info: s => ["Flask: 10.0 mL of 0.100 M Mohr's salt", 'Burette: potassium permanganate', `${s.heat}, with dilute sulphuric acid`],
    volume: s => (0.2 / s.M) * (s.heat === 'At room temperature' ? 1 : 0.93),
    results: [agreeing, { ask: 'Molarity of the potassium permanganate', unit: 'M', from: rows => 0.2 / titre(rows), true: s => s.M, tol: 0.02 }, { ask: 'Strength of the potassium permanganate (molar mass 158)', unit: 'g/L', from: rows => (0.2 / titre(rows)) * 158, true: s => s.M * 158, tol: 0.02 }],
    why: 'One MnO₄⁻ takes one electron from each of five Fe²⁺ ions. If the flask is heated, air turns some iron(II) into iron(III) before you titrate, so less permanganate is needed and its strength seems too high.',
    viva: [
      ["Why is Mohr's salt used and not iron(II) sulphate?", 'Its crystals are not oxidised by air and do not lose water, so it can be weighed exactly. It is a primary standard.'],
      ["What is the formula of Mohr's salt?", 'FeSO₄·(NH₄)₂SO₄·6H₂O, molar mass 392 g/mol.'],
      ['Is an indicator needed?', 'No. One extra drop of permanganate makes the whole flask pink.'],
    ],
  }),
  saltLab('c12b-11', true),
];
