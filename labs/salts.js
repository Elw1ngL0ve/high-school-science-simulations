// Tests in test tubes: how a result is drawn, unknown samples on a shelf, and salt analysis for Class 11 and 12.
export const clear = '#dcebf2';
export const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// v is what the tube holds: was (colour before), liquid (colour after), solid, gas, ring, upper, lower, mirror, bubbles, flakes. t runs from 0 to 1.
export function tube(k, x, v = {}, t = 1, label) {
  const r = 36, y = 370, h = 250, top = y - r - 0.6 * (h - r), was = v.was ?? clear;
  k.tube(x, y, h, { r, level: 0.6, liquid: mix(was, v.liquid ?? (v.solid ? clear : was), t) });
  if (v.gas) k.rect(x - r + 2, y - h, 2 * r - 4, top - y + h - 1, { fill: v.gas, color: null, alpha: 0.75 * t });
  if (v.upper) k.rect(x - r + 2, top, 2 * r - 4, 46, { fill: v.upper, color: null, alpha: t });
  if (v.lower) k.tube(x, y, h, { r, level: 0.2, liquid: mix(clear, v.lower, t) });
  if (v.ring) k.ellipse(x, y - 105, r - 2, 8, { fill: v.ring, color: null, alpha: t });
  if (v.mirror) for (const side of [-1, 1]) k.rect(x + side * (r - 5) - 5, top, 10, y - r - top, { fill: '#aeb6bf', color: null, alpha: t });
  if (v.flakes) for (let i = 0; i < 9; i++) k.circle(x - 25 + (i * 17) % 52, top + 34 + (i * 23) % 40, 6, { fill: v.flakes, color: null, alpha: t });
  if (v.solid) {
    for (let i = 0; i < 16; i++) k.circle(x - 27 + (i * 19) % 55, top + 14 + ((i * 31) % 90) * (0.4 + 0.6 * t), 3, { fill: v.solid, color: k.C.soft, w: 0.6 });
    k.tube(x, y, h, { r, level: 0.1 * t + 0.01, liquid: v.solid, solid: v.solid }); k.line(x - r + 2, y - r - 0.1 * t * (h - r), x + r - 2, y - r - 0.1 * t * (h - r), { color: k.C.soft, w: 1 });
  }
  if (v.bubbles) for (let i = 0; i < 14; i++) k.circle(x - 26 + (i * 23) % 54, top + 8 + ((i * 29 + (1 - t) * 60) % 108), 2 + (i % 3), { fill: k.C.white, w: 1 });
  if (label) k.text(label, x, y + 21, { align: 'center', size: 15 });
}

const names = o => Object.keys(o);
const all = lists => [...new Set(lists.flat())];

// Unknown samples A, B and C, and a shelf of tests. A test is { how, was, see: (kind, s) => observation }. looks says how each observation is drawn.
export const bottles = ({ kinds, tests, looks, extra = [], begin = {}, says, ask, side, ...lab }) => {
  const seen = s => tests[s.test].see(s.hidden['ABC'.indexOf(s.sample)], s);
  return {
    setup: r => {
      const left = [...kinds], hidden = [];
      while (hidden.length < 3) hidden.push(left.splice(r(0, left.length - 1, 1), 1)[0]);
      return { sample: 'A', test: names(tests)[0], hidden, done: false, t: 0, ...begin };
    },
    controls: [
      { key: 'sample', label: 'Sample', options: ['A', 'B', 'C'] }, { key: 'test', label: 'Test', options: names(tests) }, ...extra,
      { label: 'Do the test', act: s => { s.done = true; s.t = 0; }, when: s => !s.done },
    ],
    change: s => { s.done = false; s.t = 0; },
    tick: (s, dt) => { if (s.done) s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      const test = tests[s.test], v = s.done ? looks[seen(s)] : {};
      k.bench(); k.text(test.how, 24, 26, { size: 16 });
      ['A', 'B', 'C'].forEach((n, i) => { const x = 60 + i * 74, on = n === s.sample; k.rect(x - 12, 316, 24, 18, { fill: k.C.wood }); k.rect(x - 26, 334, 52, 70, { fill: on ? '#fff3c4' : k.C.glass, r: 6, w: on ? 3 : 1.5 }); k.text(n, x, 370, { align: 'center', size: 22, bold: true }); });
      side?.(k, s);
      if (test.paper) {
        k.poly([[430, 130], [650, 130], [650, 340], [430, 340]], { close: true, fill: k.C.white }); k.text('Filter paper held up to the light', 540, 368, { align: 'center', size: 15 });
        if (s.done) k.circle(540, 235, 44 - (v.spot ? 0 : 40 * s.t), { fill: v.spot ? '#e9dfb4' : clear, color: null });
      } else {
        tube(k, 430, { was: test.was }, 1, 'Before'); if (s.done) { tube(k, 620, { was: test.was, ...v }, s.t, 'After'); }
      }
      if (s.done && says?.(s)) k.text(says(s), 24, 58, { size: 16, color: k.C.ink });
    },
    columns: [
      { key: 'sample', label: 'Sample', from: s => s.sample }, { key: 'test', label: 'Test', from: s => s.test },
      ...extra.map(c => ({ key: c.key, label: c.label, from: s => s[c.key] })),
      { key: 'seen', label: 'What you see', pick: names(looks), read: seen, when: s => (s.done && s.t >= 1) || 'Do the test and wait for the result.' },
    ],
    results: ['A', 'B', 'C'].map((n, i) => ({ ask: `${ask} ${n}`, pick: kinds, answer: s => s.hidden[i] })),
    ...lab,
  };
};

// ---- Salt analysis ----
const metal = { Pb: 'Lead, Pb²⁺', Cu: 'Copper, Cu²⁺', Al: 'Aluminium, Al³⁺', Fe: 'Iron(III), Fe³⁺', Mn: 'Manganese, Mn²⁺', Ni: 'Nickel, Ni²⁺', Zn: 'Zinc, Zn²⁺', Co: 'Cobalt, Co²⁺', Ca: 'Calcium, Ca²⁺', Sr: 'Strontium, Sr²⁺', Ba: 'Barium, Ba²⁺', Mg: 'Magnesium, Mg²⁺', NH4: 'Ammonium, NH₄⁺' };
const acid = { CO3: 'Carbonate, CO₃²⁻', S: 'Sulphide, S²⁻', SO3: 'Sulphite, SO₃²⁻', NO2: 'Nitrite, NO₂⁻', NO3: 'Nitrate, NO₃⁻', Cl: 'Chloride, Cl⁻', Br: 'Bromide, Br⁻', I: 'Iodide, I⁻', SO4: 'Sulphate, SO₄²⁻', PO4: 'Phosphate, PO₄³⁻', Ac: 'Acetate, CH₃COO⁻', C2O4: 'Oxalate, C₂O₄²⁻' };
const groupOf = { NH4: 0, Pb: 1, Cu: 2, Al: 3, Fe: 3, Mn: 4, Ni: 4, Zn: 4, Co: 4, Ca: 5, Sr: 5, Ba: 5, Mg: 6 };
// Only salts that dissolve in water. Ammonium nitrite is left out because it can explode.
export const salts = {
  Pb: ['NO3', 'Ac'], Cu: ['SO4', 'Cl', 'NO3'], Al: ['SO4', 'Cl', 'NO3'], Fe: ['Cl', 'SO4'], Mn: ['SO4', 'Cl', 'Ac'], Ni: ['SO4', 'Cl', 'NO3'], Zn: ['SO4', 'Cl', 'NO3', 'Ac'], Co: ['Cl', 'NO3', 'SO4'],
  Ca: ['Cl', 'NO3', 'NO2', 'Br', 'Ac'], Sr: ['Cl', 'NO3', 'Br'], Ba: ['Cl', 'NO3', 'NO2', 'Br', 'S'], Mg: ['SO4', 'Cl', 'NO3', 'Br'], NH4: ['CO3', 'SO3', 'PO4', 'SO4', 'Cl', 'Br', 'I', 'NO3', 'Ac', 'C2O4'],
};
const tint = { Cu: '#6db9e8', Fe: '#e3b04b', Mn: '#f7d3dd', Ni: '#8fd0a0', Co: '#e07f98' };
const solidTint = { Cu: '#2f7fd0', Fe: '#c98a2a', Mn: '#f0bccb', Ni: '#4fae6d', Co: '#c2456a' };

// Everything a student can see. a = the tube, b = the tube after the second step, hit = colours of the test papers.
const looks = {
  'No change': {}, 'No gas or special smell': {},
  'Solution: colourless': {}, 'Solution: blue': {}, 'Solution: green': {}, 'Solution: yellow-brown': {}, 'Solution: very pale pink': {}, 'Solution: deep pink': {},
  'Solution: turns deep blue': { a: { liquid: '#1f3fae' } }, 'Solution: turns brown': { a: { liquid: '#a9713a' } }, 'Solution: turns blood red': { a: { liquid: '#a3142a' } }, 'Solution: turns violet': { a: { liquid: '#8a4bb5' } }, 'Solution: purple disappears': { a: { liquid: clear } }, 'Solution: milky, pale yellow': { a: { liquid: '#f3eec6' } },
  'Flame: brick red': { flame: '#cf5a2c' }, 'Flame: crimson': { flame: '#d9103f' }, 'Flame: apple green': { flame: '#9ed13c' }, 'Flame: bluish green': { flame: '#17a58e' },
  'Gas: no smell, lime water turns milky': { a: { bubbles: true }, smell: 'No smell.', hit: { 'Lime water': '#ffffff' } },
  'Gas: rotten eggs, lead acetate paper turns black': { a: { bubbles: true }, smell: 'It smells of rotten eggs.', hit: { 'Lead acetate paper': '#2b2523', 'Dichromate paper': '#4e9a63' } },
  'Gas: burning sulphur, dichromate paper turns green': { a: { bubbles: true }, smell: 'It smells of burning sulphur.', hit: { 'Dichromate paper': '#4e9a63', 'Lime water': '#ffffff' } },
  'Gas: brown, starch-iodide paper turns blue': { a: { bubbles: true, gas: '#b5642a' }, smell: 'The smell is sharp and choking.', hit: { 'Starch-iodide paper': '#27408f' } },
  'Gas: vinegar smell': { a: {}, smell: 'It smells of vinegar.', hit: {} },
  'Gas: white fumes with ammonia rod': { a: { bubbles: true }, smell: 'The smell is sharp and pungent.', hit: { 'Ammonia rod': '#ffffff' } },
  'Gas: red-brown, starch paper turns orange': { a: { bubbles: true, gas: '#a8431c', liquid: '#d98a4a' }, smell: 'The smell is sharp and choking.', hit: { 'Starch paper': '#eea43c', 'Ammonia rod': '#ffffff' } },
  'Gas: violet, starch paper turns blue-black': { a: { gas: '#7d3fb0', liquid: '#8a5a4a' }, smell: 'The smell is sharp.', hit: { 'Starch paper': '#1c2450' } },
  'Gas: light brown, darker with copper': { a: { bubbles: true, gas: '#d9a566' }, smell: 'The smell is sharp and choking.', hit: { 'Copper turnings': '#a8541f' } },
  'Gas: burns blue, lime water turns milky': { a: { bubbles: true }, smell: 'No smell.', hit: { 'Lime water': '#ffffff', 'Lighted splint': '#3f7be0' } },
  'Gas: ammonia, red litmus turns blue': { a: { bubbles: true }, smell: 'It smells of ammonia.', hit: { 'Wet red litmus': '#4a63c4', 'Acid rod': '#ffffff' } },
  'Smell: fruity': { a: {}, smell: 'It smells sweet and fruity.' },
  'Precipitate: white': { a: { solid: '#ffffff' } }, 'Precipitate: white, dissolves in excess': { a: { solid: '#ffffff' }, b: {} }, 'Precipitate: white, turns brown in air': { a: { solid: '#ffffff' }, b: { solid: '#8a5a3a' } },
  'Precipitate: white, dissolves in ammonia': { a: { solid: '#ffffff' }, b: {} }, 'Precipitate: pale yellow, partly dissolves in ammonia': { a: { solid: '#f6efb0' }, b: { solid: '#f6efb0', few: true } }, 'Precipitate: yellow, stays in ammonia': { a: { solid: '#f2d94a' } },
  'Precipitate: yellow': { a: { solid: '#f5cf1f' } }, 'Precipitate: black': { a: { solid: '#25211f' } }, 'Precipitate: reddish brown': { a: { solid: '#9a4a22' } }, 'Precipitate: flesh-coloured': { a: { solid: '#f0bfa0' } }, 'Precipitate: blue': { a: { solid: '#58a6e0' } }, 'Precipitate: green': { a: { solid: '#8fcf9c' } },
  'Precipitate: blue, turns pink': { a: { solid: '#4a86d8' }, b: { solid: '#e08fa6' } }, 'Precipitate: pale blue, then a deep blue solution': { a: { solid: '#8cc4ea' }, b: { liquid: '#1f3fae' } }, 'Precipitate: green, then a blue solution': { a: { solid: '#8fcf9c' }, b: { liquid: '#7f9fe0' } }, 'Precipitate: blue, then a brown solution': { a: { solid: '#4a86d8' }, b: { liquid: '#b98a4e' } },
  'Precipitate: off-white in a brown solution': { a: { solid: '#efe6d6', liquid: '#a9713a' } }, 'Precipitate: chocolate brown': { a: { solid: '#5c2c18' } }, 'Precipitate: deep blue': { a: { solid: '#16308a' } }, 'Precipitate: rosy red': { a: { solid: '#e0305c' } },
  'Blue flakes float in a clear liquid': { a: { liquid: clear, flakes: '#3f63c8' } }, 'Brown ring where the liquids meet': { a: { ring: '#7a4a24' } },
  'Layer: orange-brown below': { a: { lower: '#d27a2c' } }, 'Layer: violet below': { a: { lower: '#8a3fb0' } }, 'Layer: blue on top': { a: { upper: '#2f62cf' } },
};

const by = (table, none = 'No change') => ion => table[ion] ?? none;
const onMetal = (table, none) => (c, a) => by(table, none)(c), onAcid = (table, none) => (c, a) => by(table, none)(a);
const NO = 'No gas or special smell', white = 'Precipitate: white', DILUTE = 'Dilute sulphuric acid, then warm', CHROMATE = 'Group V: potassium chromate', SULPHATE = 'Group V: ammonium sulphate';
const dilute = by({ CO3: 'Gas: no smell, lime water turns milky', S: 'Gas: rotten eggs, lead acetate paper turns black', SO3: 'Gas: burning sulphur, dichromate paper turns green', NO2: 'Gas: brown, starch-iodide paper turns blue', Ac: 'Gas: vinegar smell' }, NO);
const soda = by({ Pb: 'Precipitate: white, dissolves in excess', Al: 'Precipitate: white, dissolves in excess', Zn: 'Precipitate: white, dissolves in excess', Cu: 'Precipitate: blue', Fe: 'Precipitate: reddish brown', Mn: 'Precipitate: white, turns brown in air', Ni: 'Precipitate: green', Co: 'Precipitate: blue, turns pink', Ca: white, Mg: white });

const reagent = ['', 'dilute HCl', 'H₂S in dilute HCl', 'NH₄Cl and ammonia', 'H₂S in ammonia', '(NH₄)₂CO₃ in ammonia', 'Na₂HPO₄ in ammonia'], roman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const groupName = g => `Group ${roman[g]}: ${reagent[g]}`;
// An ion leaves the solution in its own group. Lead chloride dissolves a little, so lead shows in groups I and II.
const inGroup = [, { Pb: white }, { Pb: 'Precipitate: black', Cu: 'Precipitate: black', Fe: 'Solution: milky, pale yellow' }, { Al: white, Fe: 'Precipitate: reddish brown' }, { Zn: white, Mn: 'Precipitate: flesh-coloured', Ni: 'Precipitate: black', Co: 'Precipitate: black' }, { Ca: white, Sr: white, Ba: white }, { Mg: white }];
const groupTests = [1, 2, 3, 4, 5, 6].map(g => ({
  name: groupName(g), how: g === 1 ? 'Add dilute hydrochloric acid to the salt solution.' : `Take the clear liquid left from group ${roman[g - 1]} and add the group ${roman[g]} reagent.`,
  see: onMetal(inGroup[g]), left: c => groupOf[c] >= g || groupOf[c] === 0 || (c === 'Pb' && g === 2),
  need: s => { for (let i = 1; i < g; i++) if (!s.tried[groupName(i)]) return `Do group ${roman[i]} first. Metals of an earlier group can also form a solid here.`; return true; },
}));
const fifth = s => (s.tried[groupName(5)] && groupOf[s.c] === 5) || 'This test needs a group V precipitate, dissolved in acetic acid. You do not have one.';

const tests = [
  { name: 'Look at the salt and its solution', kind: 'look', how: 'Look at the crystals, then shake a little with water.', see: onMetal({ Cu: 'Solution: blue', Fe: 'Solution: yellow-brown', Mn: 'Solution: very pale pink', Ni: 'Solution: green', Co: 'Solution: deep pink' }, 'Solution: colourless') },
  { name: 'Flame test', kind: 'flame', how: 'Dip a clean platinum wire in concentrated HCl, then in the salt, and hold it in the flame.', see: onMetal({ Ca: 'Flame: brick red', Sr: 'Flame: crimson', Ba: 'Flame: apple green', Cu: 'Flame: bluish green' }) },
  { name: DILUTE, kind: 'gas', papers: ['Lime water', 'Lead acetate paper', 'Dichromate paper', 'Starch-iodide paper'], how: 'Add dilute sulphuric acid to the solid salt, warm it, and test any gas.', see: (c, a) => dilute(a) },
  {
    name: 'Concentrated sulphuric acid, then warm', kind: 'gas', papers: ['Lime water', 'Ammonia rod', 'Starch paper', 'Copper turnings', 'Lighted splint'], how: 'Add a few drops of concentrated sulphuric acid to fresh solid salt and warm it gently.',
    see: onAcid({ Cl: 'Gas: white fumes with ammonia rod', Br: 'Gas: red-brown, starch paper turns orange', I: 'Gas: violet, starch paper turns blue-black', NO3: 'Gas: light brown, darker with copper', C2O4: 'Gas: burns blue, lime water turns milky' }, NO),
    need: s => (!s.tried[DILUTE] ? 'Try dilute sulphuric acid first.' : dilute(s.a) !== NO ? 'Dilute acid already gave a gas or a smell, so go on to the solution tests.' : true),
  },
  { name: 'Silver nitrate, then ammonia', extract: true, steps: ['Silver nitrate', 'Ammonia added'], how: 'Boil the soda extract with dilute nitric acid, cool, add silver nitrate, then ammonia.', see: onAcid({ Cl: 'Precipitate: white, dissolves in ammonia', Br: 'Precipitate: pale yellow, partly dissolves in ammonia', I: 'Precipitate: yellow, stays in ammonia' }) },
  { name: 'Barium chloride with dilute HCl', extract: true, how: 'Make the soda extract acidic with dilute hydrochloric acid, then add barium chloride.', see: onAcid({ SO4: white }) },
  { name: 'Brown ring test', extract: true, how: 'Add fresh iron(II) sulphate, then run concentrated sulphuric acid down the side of the tube.', see: onAcid({ NO3: 'Brown ring where the liquids meet', Br: 'Brown ring where the liquids meet', I: 'Brown ring where the liquids meet', NO2: 'Solution: turns brown' }) },
  { name: 'Ammonium molybdate with nitric acid', extract: true, how: 'Boil the soda extract with nitric acid, add ammonium molybdate and warm.', see: onAcid({ PO4: 'Precipitate: yellow' }) },
  { name: 'Ethanol and sulphuric acid', kind: 'gas', papers: [], how: 'Warm the salt with ethanol and a little concentrated sulphuric acid, then pour into water.', see: onAcid({ Ac: 'Smell: fruity' }, NO) },
  { name: 'Sodium nitroprusside', extract: true, how: 'Add a few drops of sodium nitroprusside to the alkaline soda extract.', see: onAcid({ S: 'Solution: turns violet' }) },
  { name: 'Chlorine water and chloroform', extract: true, how: 'Add dilute acid, chlorine water and chloroform, then shake. Chloroform settles below.', see: onAcid({ Br: 'Layer: orange-brown below', I: 'Layer: violet below' }) },
  { name: 'Warm acidified permanganate', extract: true, was: '#a05ab5', how: 'Make the soda extract acidic with sulphuric acid, warm it and add a drop of permanganate.', see: onAcid(Object.fromEntries(['SO3', 'NO2', 'S', 'C2O4', 'Br', 'I'].map(a => [a, 'Solution: purple disappears']))) },
  { name: 'Calcium chloride with acetic acid', twelve: true, extract: true, how: 'Make the soda extract acidic with acetic acid, boil off the gas and add calcium chloride.', see: onAcid({ C2O4: white }) },
  { name: 'Heat with sodium hydroxide', kind: 'gas', papers: ['Wet red litmus', 'Acid rod'], how: 'Warm the salt with sodium hydroxide solution. Look only for a gas.', see: onMetal({ NH4: 'Gas: ammonia, red litmus turns blue' }, NO) },
  ...groupTests,
  { name: 'Sodium hydroxide, a little then more', steps: ['A little', 'More, left in air'], how: 'Add sodium hydroxide drop by drop to the salt solution, then add much more.', see: soda },
  { name: 'Ammonia, a little then more', steps: ['A little', 'More, left in air'], how: 'Add ammonia solution drop by drop to the salt solution, then add much more.', see: onMetal({ Cu: 'Precipitate: pale blue, then a deep blue solution', Ni: 'Precipitate: green, then a blue solution', Co: 'Precipitate: blue, then a brown solution', Zn: 'Precipitate: white, dissolves in excess', Al: white, Pb: white, Mg: white, Fe: 'Precipitate: reddish brown', Mn: 'Precipitate: white, turns brown in air' }) },
  { name: 'Potassium iodide', how: 'Add potassium iodide to the salt solution.', see: onMetal({ Pb: 'Precipitate: yellow', Cu: 'Precipitate: off-white in a brown solution', Fe: 'Solution: turns brown' }) },
  { name: 'Potassium ferrocyanide', how: 'Add potassium ferrocyanide to the salt solution.', see: onMetal({ Cu: 'Precipitate: chocolate brown', Fe: 'Precipitate: deep blue', Zn: white, Pb: white, Mn: white, Ni: 'Precipitate: green', Co: 'Precipitate: green' }) },
  { name: 'Ammonium thiocyanate and amyl alcohol', how: 'Add ammonium thiocyanate and a little amyl alcohol, then shake. The alcohol floats on top.', see: onMetal({ Fe: 'Solution: turns blood red', Co: 'Layer: blue on top', Cu: 'Precipitate: black', Pb: white }) },
  { name: 'Dimethylglyoxime with ammonia', how: 'Add a little citrate to hold other metals in solution, then ammonia and dimethylglyoxime.', see: onMetal({ Ni: 'Precipitate: rosy red', Cu: 'Solution: turns deep blue', Co: 'Solution: turns brown' }) },
  { name: 'Lake test with blue litmus', was: '#7f9be0', how: 'Add blue litmus to the acidic solution, then ammonia until the litmus is blue again.', see: onMetal({ Al: 'Blue flakes float in a clear liquid', Fe: 'Precipitate: reddish brown', Pb: white }) },
  { name: CHROMATE, how: 'Dissolve the group V precipitate in acetic acid and add potassium chromate.', see: onMetal({ Ba: 'Precipitate: yellow' }), was: '#f6e58a', need: fifth },
  { name: SULPHATE, how: 'Add ammonium sulphate to a fresh part of the group V solution.', see: onMetal({ Sr: white }), need: s => (fifth(s) !== true ? fifth(s) : !s.tried[CHROMATE] ? 'Rule out barium with potassium chromate first. Barium also gives a white solid here.' : s.c !== 'Ba' || 'You have found barium already. It would give a white solid here too.') },
  { name: 'Group V: ammonium oxalate', how: 'Add ammonium oxalate and a little ammonia to a fresh part of the group V solution.', see: onMetal({ Ca: white }), need: s => (fifth(s) !== true ? fifth(s) : !s.tried[SULPHATE] ? 'Rule out barium and strontium first. They can also give a white solid here.' : s.c !== 'Sr' || 'You have found strontium already. It would give a white solid here too.') },
];

function paper(k, name, x, y, hit, t) {
  const color = hit ?? null;
  if (name === 'Lime water' || name === 'Copper turnings') {
    k.tube(x, y + 34, 74, { r: 15, level: 0.6, liquid: name === 'Lime water' ? mix(clear, hit ?? clear, t) : clear });
    if (name === 'Copper turnings') { if (color) k.rect(x - 13, y - 38, 26, 34, { fill: color, color: null, alpha: t }); for (const d of [-7, 0, 7]) k.line(x + d - 3, y + 26, x + d + 3, y + 20, { color: k.C.copper, w: 3 }); }
  } else if (name.endsWith('rod')) { k.line(x + 40, y - 30, x, y + 8, { w: 5, color: '#9fb6c2' }); if (color) for (const [a, b, r] of [[0, 0, 13], [-16, -8, 11], [-4, -20, 12], [14, -14, 9]]) k.circle(x + a, y + b, r, { fill: color, color: k.C.faint, w: 1, alpha: t }); }
  else if (name === 'Lighted splint') { k.line(x + 34, y + 26, x, y + 4, { w: 5, color: k.C.wood }); if (color) fire(k, x, y + 4, 34, color); else k.circle(x, y + 4, 4, { fill: k.C.orange, color: null }); }
  else k.rect(x - 14, y - 34, 28, 68, { fill: mix(base[name], hit ?? base[name], t) });
  k.text(name, x, y + 54, { align: 'center', size: 14 });
}
const base = { 'Lead acetate paper': '#ffffff', 'Dichromate paper': '#f0a030', 'Starch-iodide paper': '#ffffff', 'Starch paper': '#ffffff', 'Wet red litmus': '#e58a94' };
const fire = (k, x, y, size, color) => k.poly([[0, 0], [-0.26, -0.18], [-0.3, -0.4], [-0.16, -0.7], [0, -1], [0.16, -0.7], [0.3, -0.4], [0.26, -0.18]].map(([a, b]) => [x + a * size, y + b * size]), { close: true, fill: color, color: null });
const crystals = (k, x, y, color) => { k.arc(x, y - 24, 52, 25, 155); [[-24, 0], [-10, -5], [4, -1], [18, -4], [-3, -14], [11, -14], [-16, -12]].forEach(([a, b]) => k.poly([[x + a - 7, y + b + 5], [x + a - 3, y + b - 6], [x + a + 6, y + b - 4], [x + a + 7, y + b + 5]], { close: true, fill: color, w: 1 })); };

export const saltLab = (id, twelve) => {
  const shelf = tests.filter(t => twelve || !t.twelve), find = s => shelf.find(t => t.name === s.test), see = s => find(s).see(s.c, s.a), first = shelf[0].name;
  let page; // The state on the page, for the careful student in trials below.
  return {
    id,
    aim: 'Find the one cation and the one anion in an unknown salt.',
    needs: ['Unknown salt', 'Test tubes, holder and burner', 'Platinum wire', 'Dilute and concentrated acids', 'Group reagents', 'Reagents for the confirmatory tests', 'Test papers and lime water'],
    idea: `Each ion gives its own gas, flame, colour or precipitate. The anion is found with dilute acid, then concentrated acid, then tests on the solution. Cations are found in a fixed order of groups: the reagent of each group makes only that group's metals insoluble, and the clear liquid goes on to the next group. ${twelve ? 'The salt can also be an oxalate.' : 'Ammonium is tested on the salt itself, because the group reagents contain ammonia.'}`,
    steps: ['Look at the salt, then do the flame test.', 'For the anion, use dilute sulphuric acid first. If there is no gas, use concentrated acid.', 'Confirm the anion with tests on its solution.', 'Warm the salt with sodium hydroxide to test for ammonium.', 'Do groups I to VI in order until a precipitate forms.', 'Confirm the metal with the right test, and write down every result, even when nothing happens.'],
    care: ['Hydrogen sulphide, nitrogen dioxide, bromine and sulphur dioxide are poisonous. Work in a fume cupboard and smell a gas only by waving a little towards you.', 'Add concentrated acid drop by drop, never to a wet hot tube, and point the tube away from people.', 'Lead, barium, nickel, cobalt and chromate salts are poisonous. Wash your hands and put waste in the marked bottle.', 'Bromide and iodide also give a brown layer in the brown ring test, so do the acid tests first.', 'Iron(III) turns hydrogen sulphide into pale milky sulphur in group II. That is not a group II precipitate.', 'On this page the salt is pure and the tests for anions use a soda extract, so metals do not disturb them.'],
    setup: r => {
      const ok = a => twelve || a !== 'C2O4', cations = names(salts), anion = r(names(acid).filter(ok));
      // Half the time the anion is chosen first, or rare anions such as carbonate would hardly ever appear.
      const c = r(['c', 'a']) === 'c' ? r(cations) : r(cations.filter(m => salts[m].includes(anion))), a = salts[c].includes(anion) ? anion : r(salts[c].filter(ok));
      return (page = { c, a, test: first, done: false, t: 0, tried: {}, note: '' });
    },
    controls: [
      { key: 'test', label: 'Test', options: shelf.map(t => t.name) },
      { label: 'Do the test', act: s => { const ok = find(s).need?.(s) ?? true; if (ok !== true) { s.note = ok; return; } s.note = ''; s.done = true; s.t = 0; s.tried[s.test] = true; }, when: s => !s.done },
    ],
    change: s => { s.done = false; s.t = 0; s.note = ''; },
    tick: (s, dt) => { if (s.done) s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      const test = find(s), v = s.done ? looks[see(s)] : {}, t = s.t, wet = test.was ?? (test.extract || test.left?.(s.c) === false ? clear : tint[s.c] ?? clear);
      k.bench(); k.text(test.how, 24, 26, { size: 16 });
      if (s.note) k.text(s.note, 24, 60, { size: 16, color: k.C.red });
      crystals(k, 95, 388, solidTint[s.c] ?? '#f8fafb'); k.text('Your salt', 95, 336, { align: 'center', size: 15 });
      if (test.kind === 'flame') { k.burner(420, 410, true, t); if (v.flame) fire(k, 420, 364, 120, mix('#8fb4ea', v.flame, t)); k.line(640, 250, 424, 330, { w: 2 }); k.label('Platinum wire', 660, 220, 600, 264); return; }
      if (test.kind === 'look') { tube(k, 420, { was: s.done ? mix(clear, tint[s.c] ?? clear, t) : clear }, 1, 'Salt shaken with water'); return; }
      if (test.kind === 'gas') {
        const mud = test.name.startsWith('Heat') && looks[soda(s.c)].a?.solid;
        tube(k, 270, { ...v.a, was: clear, ...(mud && s.done ? { solid: mud } : {}) }, t, 'Salt and reagent'); if (s.done) k.text(`Smell: ${v.smell ?? 'nothing special.'}`, 24, 60, { size: 16, color: k.C.ink });
        test.papers.forEach((n, i) => paper(k, n, 440 + (i % 3) * 138, i < 3 ? 150 : 310, v.hit?.[n], t)); return;
      }
      const a = { was: wet, ...v.a };
      tube(k, test.steps ? 340 : 420, s.done ? a : { was: wet }, t, test.steps ? test.steps[0] : test.extract ? 'Soda extract' : 'Salt solution');
      if (test.steps && s.done) { tube(k, 560, { was: wet, ...(v.b ?? v.a) }, v.b?.few ? 0.35 * t : t, test.steps[1]); }
    },
    columns: [
      { key: 'test', label: 'Test', from: s => s.test },
      { key: 'seen', label: 'What you see', pick: all(shelf.map(t => [...names(metal).flatMap(c => names(acid).map(a => t.see(c, a)))])).sort(), read: see, when: s => (s.done && s.t >= 1) || s.note || 'Do the test and wait for the result.' },
    ],
    rows: 8,
    results: [
      { ask: 'Cation in the salt', pick: Object.values(metal), answer: s => metal[s.c] },
      { ask: 'Anion in the salt', pick: names(acid).filter(a => twelve || a !== 'C2O4').map(a => acid[a]), answer: s => acid[s.a] },
      { ask: 'Group of the cation', pick: ['Group 0', ...[1, 2, 3, 4, 5, 6].map(g => `Group ${roman[g]}`)], answer: s => `Group ${roman[groupOf[s.c]] || 0}` },
    ],
    why: 'One test can mislead, because several ions may give the same white or black solid. The group tells you which few metals are possible, and the confirmatory test picks one of them. A good record has at least one test that points to each ion and one more that confirms it.',
    // A careful student tries every test in order and leaves out those that this salt does not allow.
    trials: shelf.map(t => ({ get set() { return { test: (t.need?.(page) ?? true) === true ? t.name : first }; }, do: ['Do the test'], wait: 2 })),
    viva: twelve ? [
      ['How do you tell an oxalate from a carbonate?', 'A carbonate fizzes with cold dilute acid. An oxalate needs warm concentrated sulphuric acid, and its solution removes the colour of warm acidified permanganate.'],
      ['Why is hydrogen sulphide passed in acid for group II but in ammonia for group IV?', 'Acid keeps the sulphide ion concentration low, so only the least soluble sulphides form. Ammonia raises it, so zinc, manganese, nickel and cobalt sulphides also form.'],
      ['Why must barium be tested before strontium and calcium?', 'Barium also gives white solids with sulphate and oxalate, so it must be ruled out first with chromate.'],
      ['What makes the red solid that confirms nickel?', 'Nickel ions join with dimethylglyoxime in ammonia to form an insoluble rosy red complex.'],
      ['Why does lead appear in both group I and group II?', 'Lead chloride is slightly soluble, so some lead stays in the liquid and forms black lead sulphide in group II.'],
    ] : [
      ['Why is ammonium chloride added before ammonia in group III?', 'Its ammonium ions hold back the ionisation of ammonia. The few hydroxide ions left are enough for iron and aluminium but not for magnesium or zinc.'],
      ['Why do we use a soda extract to test for anions?', 'Boiling with sodium carbonate removes most metals as insoluble carbonates, so they cannot disturb the anion tests.'],
      ['Why does sulphur dioxide also turn lime water milky?', 'It forms insoluble calcium sulphite, so check the smell and use dichromate paper as well.'],
      ['Why is platinum wire used for the flame test?', 'It does not react with acid and gives no colour to the flame.'],
      ['Why is nitric acid added before silver nitrate?', 'It removes carbonate and other ions that would also form a solid with silver.'],
    ],
  };
};
