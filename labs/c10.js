// Most reactive first. A metal pushes out any metal below it.
const order = ['Aluminium', 'Zinc', 'Iron', 'Copper'];
const salts = {
  'Aluminium sulphate': { metal: 'Aluminium', color: '#eef3f6' },
  'Zinc sulphate': { metal: 'Zinc', color: '#eef3f6' },
  'Iron(II) sulphate': { metal: 'Iron', color: '#bfe0b4' },
  'Copper sulphate': { metal: 'Copper', color: '#4aa3e0' },
};
const strip = { Aluminium: '#d5dbe0', Zinc: '#a9b3bd', Iron: '#7d858e', Copper: '#b8693d' };
const deposit = { Aluminium: '#d5dbe0', Zinc: '#8c959e', Iron: '#5a6068', Copper: '#a4532a' };
const reacts = s => order.indexOf(s.metal) < order.indexOf(salts[s.salt].metal);
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// c10-1: universal indicator colours for pH 1 to 14.
const shades = ['#d7191c', '#e5461f', '#ee7a22', '#f4a12c', '#f7c63a', '#dfd845', '#7cc142', '#3aa066', '#1f8f8a', '#1d78a4', '#2b5bb0', '#4049a6', '#553695', '#3f2070'];
const bottles = { 'Dilute hydrochloric acid': 'acid', 'Dilute sodium hydroxide': 'base', 'Dilute ethanoic acid': 'ethanoic', 'Lemon juice': 'lemon', Water: 'water', 'Dilute sodium hydrogencarbonate': 'soda', 'Sample X': 'x' };
const pH = s => s.ph[bottles[s.sample]];
const nature = q => (q < 7 ? 'Acidic' : q > 7 ? 'Basic' : 'Neutral');

const BLUE = '#5b7fd0', RED = '#dc6478', CLEAR = '#d8eaf2', DARK = '#4d5762', SEEN = '#8fa6b3';
// Bubbles rising in a tube w wide between top and bottom.
const fizz = (k, x, top, bottom, w, t) => { for (let i = 0; i < 16; i++) k.circle(x - w / 2 + ((i * 37) % w), bottom - ((t * 45 + i * 29) % (bottom - top)), 3, { fill: '#ffffff', w: 1 }); };
// Cork and glass tube that carry the gas from the tube at x = 330 into lime water, seen against a dark card. milk is 0 to 1.
const limeWater = (k, milk, gas, t) => {
  k.rect(498, 236, 84, 172, { fill: DARK, color: null }); k.tube(540, 400, 150, { r: 26, level: 0.6, liquid: mix(SEEN, '#ffffff', milk) });
  k.poly([[330, 150], [330, 100], [540, 100], [540, 372]], { w: 6 }); k.poly([[330, 150], [330, 100], [540, 100], [540, 372]], { w: 2.5, color: k.C.glass });
  if (gas) for (let i = 0; i < 4; i++) k.circle(552 + (i % 2) * 7, 372 - ((t * 45 + i * 15) % 50), 3, { fill: '#ffffff', w: 1 });
  k.label('Lime water', 610, 290, 560, 330);
};
const run = (s, dt) => { if (s.on) s.t = Math.min(6, s.t + dt); };
const clear = s => { s.on = false; s.t = 0; };
const over = (s, what) => (s.on && s.t >= 6) || what;

// c10-2: which test gives what with the acid and with the base.
const solids = ['Zinc granules', 'Zinc granules, warmed', 'Sodium carbonate'], isAcid = s => s.bottle === s.acid;
const gasOf = s => (s.test === 'Sodium carbonate' ? isAcid(s) && 'CO2' : s.test === 'Zinc granules' ? isAcid(s) && 'H2' : s.test === 'Zinc granules, warmed' && 'H2');

// c10-3: the four reactions, and cards to sort.
const kindsOf = ['Combination', 'Decomposition', 'Displacement', 'Double displacement'];
const four = {
  'Quicklime and water': { type: 'Combination', see: 'Hisses, gets hot and forms a white paste', mins: 2 },
  'Ferrous sulphate crystals': { mins: 8 },
  'Iron nail in copper sulphate': { type: 'Displacement', see: 'Brown coat on the nail and the blue fades to pale green', mins: 20 },
  'Sodium sulphate and barium chloride': { type: 'Double displacement', see: 'Thick white solid forms at once', mins: 1 },
};
const heated = { 'No flame': ['No reaction', 'No visible change'], 'Gentle flame': ['Decomposition', 'Green crystals turn white and water drops form'], 'Strong flame': ['Decomposition', 'Solid turns red-brown and a choking gas comes out'] };
const isSalt = s => s.reaction === 'Ferrous sulphate crystals';
const cards = [['2Mg + O₂ → 2MgO', 0], ['2H₂O → 2H₂ + O₂', 1], ['CaCO₃ → CaO + CO₂', 1], ['Zn + CuSO₄ → ZnSO₄ + Cu', 2], ['AgNO₃ + NaCl → AgCl + NaNO₃', 3]];

// c10-5: what is in each bottle, and how it behaves in the four tests.
const liquids = {
  acid: { Smell: 'Sharp smell of vinegar', 'Mix with water': 'One clear layer', 'Blue litmus paper': 'Paper turns red', 'Sodium hydrogencarbonate': 'Brisk bubbles, and lime water turns milky' },
  ethanol: { Smell: 'Smell of spirit', 'Mix with water': 'One clear layer', 'Blue litmus paper': 'No change', 'Sodium hydrogencarbonate': 'No change' },
  oil: { Smell: 'Smell of cooking oil', 'Mix with water': 'Two layers', 'Blue litmus paper': 'No change', 'Sodium hydrogencarbonate': 'No change' },
};
const inside = s => (s.sample === 'Ethanoic acid' || s.sample === s.same ? 'acid' : s.other);

// c10-6: soap that calcium ions use up (mL), then foam height in cm.
const waters = ['Distilled water', 'Hard water', 'Hard water with washing soda', 'Well water'];
const isHard = s => s.water === 'Hard water' || (s.water === 'Well water' && s.well === 'Hard');
const foam = s => 8 * (1 - Math.exp(-Math.max(0, s.soap - (isHard(s) ? s.use : 0)) / 4));

export default [
  {
    id: 'c10-1',
    aim: 'Find the pH of common solutions with pH paper, and say whether each one is acidic, basic or neutral.',
    needs: ['pH paper and its colour chart', 'Glass rod and white tile', 'Dilute hydrochloric acid, sodium hydroxide, ethanoic acid and sodium hydrogencarbonate', 'Lemon juice', 'Boiled and cooled distilled water'],
    idea: 'The pH scale tells how acidic or basic a solution is. Below 7 it is acidic, at 7 it is neutral and above 7 it is basic. pH paper holds a mixture of dyes that shows a different colour at each pH.',
    steps: ['Choose a sample and put one drop of it on a fresh strip.', 'Slide the strip along the chart until the two colours match.', 'Write down the pH printed above that colour, and the nature of the sample.', 'Test at least six samples, with sample X as one of them.'],
    care: ['Use a clean glass rod for each sample, or the drops will mix.', 'Compare the colour within half a minute, before the strip dries.', 'Do not dip the strip into the bottle, and do not taste any sample.', 'Sodium hydroxide and hydrochloric acid hurt the skin and eyes, even when dilute.'],
    setup: r => ({ sample: 'Dilute hydrochloric acid', place: 7, on: false, t: 0, ph: { acid: r([1, 2]), base: r([12, 13]), ethanoic: 3, lemon: 2, water: 7, soda: 8, x: r([4, 5, 9, 10, 11]) } }),
    controls: [
      { key: 'sample', label: 'Sample', options: Object.keys(bottles) },
      { label: 'Put a drop on the strip', act: s => { s.on = true; s.t = 0; }, when: s => !s.on },
      { key: 'place', label: 'Slide the strip to colour', min: 1, max: 14, step: 1 },
    ],
    change: (s, key) => { if (key === 'sample') clear(s); },
    tick: run,
    draw: (k, s) => {
      const { C } = k, X = q => 26 + (q - 1) * 54, x = X(s.place), wet = mix('#e9cf73', shades[pH(s) - 1], Math.min(1, s.t / 2));
      k.text('Colour chart of the pH paper', 400, 26, { align: 'center', bold: true });
      for (let q = 1; q <= 14; q++) { k.text(q, X(q) + 23, 58, { align: 'center', bold: true }); k.rect(X(q), 74, 46, 60, { fill: shades[q - 1], w: 1 }); }
      k.rect(x + 3, 136, 40, 116, { fill: '#e9cf73', w: 1.5 }); if (s.on) k.rect(x + 4, 137, 38, 52, { fill: wet, color: null });
      k.label('pH paper', s.place > 7 ? x - 60 : x + 110, 226, s.place > 7 ? x + 2 : x + 44, 226);
      k.bench();
      k.beaker(300, 408, 130, 110, { level: 0.6, liquid: s.sample === 'Lemon juice' ? '#eee9b4' : CLEAR }); k.line(330, 398, 392, 268, { w: 6, color: C.metal }); k.label('Glass rod', 440, 290, 384, 288);
      k.text(s.sample, 300, 429, { align: 'center' }); k.text(!s.on ? 'Strip is dry' : s.t < 2 ? 'Colour is coming' : 'Colour is steady', 580, 360, { align: 'center' });
    },
    columns: [
      { key: 'sample', label: 'Sample', from: s => s.sample },
      { key: 'ph', label: 'pH from the chart', read: pH, tol: 0.5, when: s => (s.on && s.t >= 2) || 'Put a drop on the strip and wait for a steady colour.' },
      { key: 'nature', label: 'Nature', pick: ['Neutral', 'Acidic', 'Basic'], read: s => nature(pH(s)) },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'What is sample X?', pick: ['Acidic', 'Basic', 'Neutral'], answer: s => nature(s.ph.x) },
      { ask: 'Hydrochloric acid and ethanoic acid of the same strength in mol/L have different pH. Why?', pick: ['Ethanoic acid has no hydrogen ions', 'Hydrochloric acid gives more H⁺ ions in water', 'Hydrochloric acid is heavier'], answer: () => 'Hydrochloric acid gives more H⁺ ions in water' },
    ],
    why: 'The lower the pH, the more H⁺ ions the solution has. Hydrochloric acid breaks up completely into ions, while ethanoic acid does so only a little, so its pH is higher. Sodium hydrogencarbonate is only slightly basic. A step of 1 on the scale means 10 times as many H⁺ ions.',
    trials: [...Object.keys(bottles)].map(sample => ({ set: { sample }, do: ['Put a drop on the strip'], wait: 3 })),
    viva: [
      ['What is the pH of pure water?', '7 at 25 °C. Water left in air is slightly acidic, because it dissolves carbon dioxide.'],
      ['Why is the pH paper not dipped in the sample?', 'Dyes from the paper would run into the bottle and spoil the sample.'],
      ['Which is more acidic, pH 2 or pH 4?', 'pH 2. It has 100 times as many H⁺ ions as pH 4.'],
      ['Which acid is in lemon juice?', 'Citric acid.'],
    ],
  },
  {
    id: 'c10-2',
    aim: 'Compare how an acid and a base act on litmus, zinc and sodium carbonate, and find which bottle holds the acid.',
    needs: ['Two unlabelled bottles: dilute hydrochloric acid and dilute sodium hydroxide', 'Blue and red litmus paper', 'Zinc granules and solid sodium carbonate', 'Test tubes, cork and delivery tube', 'Burner and splint', 'Lime water'],
    idea: 'Acids turn blue litmus red, and bases turn red litmus blue. Zinc pushes hydrogen out of a dilute acid, and also out of sodium hydroxide when it is warmed. An acid sets carbon dioxide free from a carbonate, but a base does not. Hydrogen burns with a pop, and carbon dioxide turns lime water milky.',
    steps: ['Choose a bottle and a test, then add the solution.', 'Watch for a change of colour or for bubbles.', 'If there is a gas, test it with a burning splint or with lime water.', 'Do at least eight different tests, using both bottles.', 'Decide which bottle holds the acid.'],
    care: ['Hydrogen can explode. Make only a little, and bring the splint to the mouth of the tube at arm’s length.', 'Wear eye protection. Hot sodium hydroxide is very harmful, so warm it gently and point the tube away from people.', 'Use dilute solutions and small amounts.', 'Take the delivery tube out of the lime water before you stop heating, or the lime water will be sucked back.'],
    setup: r => ({ acid: r(['Bottle A', 'Bottle B']), bottle: 'Bottle A', test: 'Blue litmus paper', gas: 'Burning splint', on: false, t: 0 }),
    controls: [
      { key: 'bottle', label: 'Solution', options: ['Bottle A', 'Bottle B'] },
      { key: 'test', label: 'Add it to', options: ['Blue litmus paper', 'Red litmus paper', ...solids] },
      { key: 'gas', label: 'Test for gas', options: ['Burning splint', 'Lime water'] },
      { label: 'Add the solution', act: s => { s.on = true; s.t = 0; }, when: s => !s.on },
    ],
    change: clear,
    tick: run,
    draw: (k, s) => {
      const { C } = k, gas = s.on && gasOf(s), p = Math.min(1, s.t / 2);
      k.bench(); k.rect(90, 290, 70, 118, { fill: C.glass, r: 8 }); k.rect(110, 262, 30, 30, { fill: C.wood }); k.rect(94, 322, 62, 38, { fill: C.white, w: 1 }); k.text(s.bottle.slice(-1), 125, 341, { align: 'center', size: 21, bold: true });
      if (!solids.includes(s.test)) {
        const was = s.test[0] === 'B' ? BLUE : RED, now = s.on ? (isAcid(s) ? RED : BLUE) : was;
        k.rect(290, 380, 260, 26, { fill: C.white }); k.rect(330, 330, 180, 50, { fill: was, w: 1 }); if (s.on) k.ellipse(420, 355, 20 + 42 * p, 12 + 10 * p, { fill: mix(was, now, p), color: null });
        k.poly([[414, 180], [426, 180], [426, 270], [420, 292], [414, 270]], { close: true, fill: C.glass }); k.rect(410, 150, 20, 32, { fill: C.pink, r: 8 }); if (s.on && s.t < 0.6) k.circle(420, 300 + s.t * 60, 5, { fill: C.water });
        k.label(s.test, 580, 330, 511, 350); k.label('Dropper', 500, 200, 428, 215); k.label('White tile', 600, 370, 551, 390);
      } else {
        const zinc = s.test !== 'Sodium carbonate', warm = s.test.endsWith('warmed'), base = warm ? 330 : 400, lime = s.gas === 'Lime water', slow = warm && !isAcid(s);
        k.tube(330, base, base - 140, { r: 30, level: s.on ? 0.5 : 0, liquid: CLEAR });
        if (zinc) for (let i = 0; i < 5; i++) k.circle(312 + i * 9, base - 13 - (i % 2) * 9, 7, { fill: '#8f99a3', w: 1 }); else if (!s.on || gas || p < 1) k.ellipse(330, base - 12, 20, 9 * (s.on && !gas ? 1 - p : 1), { fill: '#ffffff', w: 1 });
        if (gas) fizz(k, 332, base - 110, base - 16, 46, s.t * (slow ? 0.4 : 1));
        if (warm) k.burner(330, 408, s.on, s.t);
        if (lime) { k.rect(304, 128, 52, 28, { fill: C.wood }); limeWater(k, gas === 'CO2' ? Math.max(0, (s.t - 2.5) / 3) : 0, gas && s.t > 1.5, s.t); }
        else {
          const near = s.t > 2.5, x = near ? 338 : 440, lit = !(gas === 'CO2' && near); k.line(x, 122, x + 170, 60, { w: 5, color: C.wood });
          if (lit) { k.ellipse(x - 2, 112, 8, 17, { fill: C.orange, color: null }); k.ellipse(x - 2, 117, 4, 9, { fill: C.yellow, color: null }); } else for (let i = 0; i < 3; i++) k.arc(x - 8 + i * 6, 100 - i * 14, 8, 90, 270, { color: C.soft, w: 1.5, back: i % 2 });
          if (gas === 'H2' && near) { for (let a = 200; a <= 340; a += 28) k.line(330 + 26 * Math.cos(k.rad(a)), 122 + 26 * Math.sin(k.rad(a)), 330 + 50 * Math.cos(k.rad(a)), 122 + 50 * Math.sin(k.rad(a)), { color: C.blue, w: 3 }); k.text('Pop', 222, 78, { size: 24, bold: true, color: C.blue }); }
          k.label('Splint', 560, 120, x + 120, 80);
        }
        k.label(zinc ? 'Zinc granules' : 'Sodium carbonate', 268, 225, 312, base - 14);
      }
      k.text(s.on ? (s.t < 6 ? 'Watch closely' : 'Test complete') : 'Ready', 700, 429, { align: 'center' });
    },
    columns: [
      { key: 'bottle', label: 'Solution', from: s => s.bottle },
      { key: 'test', label: 'Added to', from: s => s.test },
      { key: 'gas', label: 'Gas test', from: s => (solids.includes(s.test) ? s.gas : 'Not needed') },
      { key: 'see', label: 'What you see', pick: ['No bubbles or change of colour', 'Paper turns red', 'Paper turns blue', 'Bubbles of gas'], when: s => over(s, 'Add the solution and wait until the test is complete.'),
        read: s => (gasOf(s) ? 'Bubbles of gas' : s.test === 'Blue litmus paper' && isAcid(s) ? 'Paper turns red' : s.test === 'Red litmus paper' && !isAcid(s) ? 'Paper turns blue' : 'No bubbles or change of colour') },
      { key: 'gasSeen', label: 'Result of the gas test', pick: ['No gas', 'Gas burns with a pop', 'Flame goes out', 'Lime water turns milky', 'Lime water stays clear'],
        read: s => (!gasOf(s) ? 'No gas' : s.gas === 'Lime water' ? (gasOf(s) === 'CO2' ? 'Lime water turns milky' : 'Lime water stays clear') : gasOf(s) === 'H2' ? 'Gas burns with a pop' : 'Flame goes out') },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Which bottle holds the acid?', pick: ['Bottle A', 'Bottle B'], answer: s => s.acid },
      { ask: 'Which gas comes off when the acid meets zinc?', pick: ['Oxygen', 'Carbon dioxide', 'Hydrogen', 'Chlorine'], answer: () => 'Hydrogen' },
      { ask: 'Which single test tells an acid from a base for certain?', pick: ['Warm it with zinc', 'Add it to sodium carbonate', 'Look at its colour'], answer: () => 'Add it to sodium carbonate' },
    ],
    why: 'Zn + 2HCl → ZnCl₂ + H₂, and Zn + 2NaOH → Na₂ZnO₂ + H₂ when warm. Both give hydrogen, so warm zinc cannot tell them apart. Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂ happens only with the acid. In the base, sodium carbonate just dissolves.',
    trials: [['Bottle A', 'Blue litmus paper'], ['Bottle A', 'Red litmus paper'], ['Bottle B', 'Blue litmus paper'], ['Bottle B', 'Red litmus paper'], ['Bottle A', 'Zinc granules'], ['Bottle B', 'Zinc granules, warmed'], ['Bottle A', 'Sodium carbonate', 'Lime water'], ['Bottle B', 'Sodium carbonate', 'Lime water'], ['Bottle B', 'Zinc granules', 'Lime water'], ['Bottle A', 'Sodium carbonate']]
      .map(([bottle, test, gas = 'Burning splint']) => ({ set: { bottle, test, gas }, do: ['Add the solution'], wait: 7 })),
    viva: [
      ['Why does lime water turn milky?', 'Carbon dioxide reacts with calcium hydroxide and makes calcium carbonate, a white solid that does not dissolve.'],
      ['What happens if carbon dioxide is passed for a long time?', 'The milky colour goes away, because soluble calcium hydrogencarbonate forms.'],
      ['Which salt forms when zinc reacts with sodium hydroxide?', 'Sodium zincate, Na₂ZnO₂.'],
      ['Does dry litmus paper change colour in dry hydrogen chloride gas?', 'No. The gas gives H⁺ ions only when water is present.'],
    ],
  },
  {
    id: 'c10-3',
    aim: 'Carry out four reactions and sort them into combination, decomposition, displacement and double displacement.',
    needs: ['Quicklime and water', 'Ferrous sulphate crystals', 'Clean iron nails and copper sulphate solution', 'Sodium sulphate and barium chloride solutions', 'Beaker, boiling tube, test tubes, thermometer and burner'],
    idea: 'In a combination reaction, substances join to make one product. In a decomposition, one substance breaks into two or more. In a displacement, a more reactive element takes the place of another. In a double displacement, two compounds exchange ions.',
    steps: ['Choose a reaction and start it.', 'For the ferrous sulphate crystals, choose the flame first. Try no flame, a gentle flame and a strong flame.', 'Watch the colour, the temperature and any solid or gas.', 'Write what you see and decide the type. Record at least five runs.', 'Use what you learnt to sort the equation on the card.'],
    care: ['Add water to quicklime a little at a time and stand back. It can boil and splash, and it burns the skin.', 'Heat ferrous sulphate in a fume cupboard or near an open window. The gases are sulphur dioxide and sulphur trioxide.', 'Point the mouth of a hot tube away from everyone.', 'Barium chloride is poisonous. Wash your hands afterwards.'],
    setup: r => ({ reaction: 'Quicklime and water', heat: 'No flame', card: r([0, 1, 2, 3, 4]), on: false, t: 0 }),
    controls: [
      { key: 'reaction', label: 'Reaction', options: Object.keys(four) },
      { key: 'heat', label: 'Flame for the crystals', options: Object.keys(heated) },
      { label: 'Start', act: s => { s.on = true; s.t = 0; }, when: s => !s.on },
    ],
    change: clear,
    tick: run,
    draw: (k, s) => {
      const { C } = k, p = s.t / 6, x = 270;
      k.bench();
      if (s.reaction === 'Quicklime and water') {
        const T = 27 + (s.on ? 58 * Math.min(1, p * 1.6) : 0);
        k.beaker(x, 408, 190, 190, { level: s.on ? 0.45 : 0, liquid: mix(CLEAR, '#e6e3d3', Math.min(1, p * 1.5)) });
        for (let i = 0; i < 7; i++) if (!s.on || p < 0.15 + i * 0.09) k.rect(x - 72 + i * 20, 384 - (i % 3) * 7, 18, 16, { fill: '#ffffff', w: 1, r: 3 });
        if (s.on) { k.rect(x - 93, 384, 186, 22, { fill: '#f6f5ee', color: C.soft, w: 1, alpha: p }); if (p > 0.15 && p < 1) { fizz(k, x, 330, 402, 150, s.t); for (let i = 0; i < 5; i++) k.circle(x - 60 + i * 30, 300 - ((s.t * 40 + i * 33) % 90), 10, { fill: C.faint, color: null, alpha: 0.6 }); } }
        k.thermometer(x + 30, 118, 265, T, 0, 110, { step: 5, big: 20 }); k.label('Thermometer, °C', 390, 130, x + 38, 138); k.label(s.on ? 'Quicklime and water' : 'Quicklime', 390, 385, x + 97, 385);
      } else if (isSalt(s)) {
        const white = s.heat === 'Gentle flame' ? p : s.heat === 'Strong flame' ? Math.min(1, p * 2.5) : 0, red = s.heat === 'Strong flame' ? Math.max(0, p * 1.7 - 0.7) : 0, flame = s.on && s.heat !== 'No flame';
        k.tube(x, 330, 220, { r: 34 }); k.poly([[x - 31, 306], [x - 20, 276], [x + 18, 272], [x + 31, 306], [x + 20, 322], [x, 328], [x - 20, 322]], { close: true, fill: mix(mix('#8fcfa0', '#f0f0ea', white), '#a34a2c', Math.min(1, red)), w: 1 });
        k.rect(x - 24, 400, 48, 8, { fill: C.metal }); k.rect(x - 7, 378, 14, 22, { fill: C.metal }); if (flame) k.flame(x, 378, s.heat === 'Strong flame' ? 46 : 22, s.t);
        if (white > 0.3 && red < 0.6) for (let i = 0; i < 6; i++) k.circle(x + (i % 2 ? 29 : -29), 130 + i * 15, 4, { fill: C.water, w: 1 });
        if (red > 0) for (let i = 0; i < 7; i++) k.circle(x - 16 + ((i * 23) % 34), 250 - ((s.t * 45 + i * 41) % 180), 11, { fill: '#c9ccd0', color: null, alpha: 0.6 });
        k.label('Boiling tube', 390, 150, x + 35, 170); k.label('Crystals', 390, 270, x + 30, 296);
      } else if (s.reaction === 'Iron nail in copper sulphate') {
        const y = s.on ? 215 : 60;
        k.tube(x, 400, 240, { r: 44, level: 0.72, liquid: mix('#4aa3e0', '#bfe0b4', p) });
        k.poly([[x - 5, y], [x + 5, y], [x + 5, y + 130], [x, y + 146], [x - 5, y + 130]], { close: true, fill: '#7d858e' }); k.rect(x - 13, y - 6, 26, 7, { fill: '#7d858e' });
        if (s.on) k.poly([[x - 6, Math.max(y, 222)], [x + 6, Math.max(y, 222)], [x + 6, y + 130], [x, y + 147], [x - 6, y + 130]], { close: true, fill: '#a4532a', color: null, alpha: p });
        k.label('Iron nail', 390, 100, x + 14, y - 2); k.label('Copper sulphate', 390, 300, x + 45, 320);
      } else {
        const q = Math.min(1, s.t * 1.2), settle = Math.max(0, p - 0.3) / 0.7;
        k.rect(x - 80, 140, 160, 268, { fill: DARK, color: null }); k.tube(x, 400, 240, { r: 40, level: s.on ? 0.7 : 0.35, liquid: s.on ? mix(mix(SEEN, '#ffffff', q), SEEN, settle * 0.7) : SEEN, solid: s.on && settle > 0.4 ? '#ffffff' : undefined });
        if (s.on && settle > 0.4) k.line(x - 39, 360, x + 39, 360, { color: C.soft, w: 1 });
        if (s.on && s.t < 1.2) k.line(x + 10, 130, x + 10, 250, { color: C.water, w: 5 }); if (s.on && q > 0.5 && settle < 1) for (let i = 0; i < 14; i++) k.circle(x - 30 + ((i * 37) % 62), 250 + ((i * 53 + s.t * 25) % 110), 4, { fill: '#ffffff', color: null });
        if (s.on) k.label('Barium chloride added', 390, 120, x + 14, 180); k.label('Sodium sulphate', 390, 320, x + 30, 335); k.label('Dark card', 390, 390, x + 76, 390);
      }
      k.text(s.on ? (s.reaction.startsWith('Sodium') ? (s.t < 1 ? 'Pouring' : 'Mixed') : `${Math.floor(p * four[s.reaction].mins)} min`) : 'Ready', 90, 60, { align: 'center', size: 21, bold: true });
      k.rect(540, 200, 244, 84, { fill: '#fff7dd', r: 6, w: 1.5 }); k.text('Card to sort', 662, 222, { align: 'center', bold: true }); k.text(cards[s.card][0], 662, 257, { align: 'center', size: 16 });
    },
    columns: [
      { key: 'reaction', label: 'Reaction', from: s => s.reaction },
      { key: 'heat', label: 'Flame', from: s => (isSalt(s) ? s.heat : 'Not needed') },
      { key: 'see', label: 'What you see', pick: ['No visible change', 'Thick white solid forms at once', 'Solid turns red-brown and a choking gas comes out', 'Hisses, gets hot and forms a white paste', 'Brown coat on the nail and the blue fades to pale green', 'Green crystals turn white and water drops form'], read: s => (isSalt(s) ? heated[s.heat][1] : four[s.reaction].see), when: s => over(s, 'Start the reaction and wait until it is over.') },
      { key: 'type', label: 'Type of reaction', pick: ['No reaction', ...kindsOf], read: s => (isSalt(s) ? heated[s.heat][0] : four[s.reaction].type) },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'What type of reaction is on your card?', pick: kindsOf, answer: s => kindsOf[cards[s.card][1]] },
      { ask: 'Which of these reactions gave out so much heat that the thermometer rose sharply?', pick: Object.keys(four), answer: () => 'Quicklime and water' },
    ],
    why: 'CaO + H₂O → Ca(OH)₂ is a combination and gives out heat. FeSO₄·7H₂O first loses its water, and then 2FeSO₄ → Fe₂O₃ + SO₂ + SO₃ needs strong heat. Fe + CuSO₄ → FeSO₄ + Cu is a displacement. Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl is a double displacement, and the white solid is barium sulphate.',
    trials: [['Quicklime and water'], ['Ferrous sulphate crystals', 'No flame'], ['Ferrous sulphate crystals', 'Gentle flame'], ['Ferrous sulphate crystals', 'Strong flame'], ['Iron nail in copper sulphate'], ['Sodium sulphate and barium chloride']].map(([reaction, heat]) => ({ set: { reaction, ...(heat && { heat }) }, do: ['Start'], wait: 7 })),
    viva: [
      ['Which gases come out when ferrous sulphate is heated strongly?', 'Sulphur dioxide and sulphur trioxide.'],
      ['Why must the iron nails be cleaned with sandpaper?', 'Rust and grease keep the solution away from the iron.'],
      ['What is a precipitate?', 'A solid that forms when two solutions are mixed, because it does not dissolve.'],
      ['Is a combination reaction always exothermic?', 'No. Most are, but nitrogen and oxygen take in heat when they join.'],
    ],
  },
  {
    id: 'c10-4',
    aim: 'See which metals push others out of their salt solutions, and put zinc, iron, copper and aluminium in order of reactivity.',
    needs: ['Strips of zinc, iron, copper and cleaned aluminium', 'Solutions of their sulphates', 'Test tubes and stand', 'Sandpaper'],
    idea: 'A more reactive metal displaces a less reactive one from its salt solution. You can see it as a new coating on the strip, and often as a change in the colour of the solution.',
    steps: ['Choose a clean metal strip and a salt solution.', 'Dip the strip and wait for the clock to reach 20 minutes.', 'Look for a coating on the strip or a change in colour, and write what you see.', 'Try at least six different pairs.', 'Use your table to put the metals in order.'],
    care: ['Clean each strip with sandpaper first, especially aluminium, which has an oxide layer.', 'Use a fresh strip for every solution.'],
    setup: () => ({ metal: 'Iron', salt: 'Copper sulphate', time: 0, in: false }),
    controls: [
      { key: 'metal', label: 'Metal strip', options: ['Zinc', 'Iron', 'Copper', 'Aluminium'] },
      { key: 'salt', label: 'Solution', options: Object.keys(salts) },
      { label: 'Dip the strip', act: s => { s.in = true; s.time = 0; }, when: s => !s.in },
    ],
    change: s => { s.in = false; s.time = 0; },
    tick: (s, dt) => { if (s.in) s.time = Math.min(20, s.time + dt * 5); },
    draw: (k, s) => {
      const done = reacts(s) ? s.time / 20 : 0, from = salts[s.salt], liquid = mix(from.color, s.metal === 'Iron' ? '#bfe0b4' : '#eef3f6', done), y = s.in ? 150 : 40;
      k.bench(); k.tube(330, 400, 260, { r: 52, level: 0.72, liquid });
      k.rect(316, y, 28, 205, { fill: strip[s.metal] });
      if (s.in && done) k.rect(315, 197, 30, 158, { fill: deposit[from.metal], color: null, alpha: done });
      k.label(`${s.metal} strip`, 470, 90, 346, y + 40); k.label(`${s.salt} solution`, 470, 290, 384, 300);
      k.clock(120, 130, s.time * 3, { r: 40, dp: 0 }); k.text(`${Math.floor(s.time)} min in the solution`, 120, 236, { align: 'center' });
    },
    columns: [
      { key: 'metal', label: 'Metal', from: s => s.metal },
      { key: 'salt', label: 'Solution', from: s => s.salt },
      { key: 'seen', label: 'What you see', pick: ['No change', 'New coating on the strip'], read: s => (reacts(s) ? 'New coating on the strip' : 'No change'), when: s => (s.in && s.time >= 20) || 'Dip the strip and wait 20 minutes.' },
    ],
    unique: true,
    rows: 6,
    results: [{ ask: 'Order of reactivity, most reactive first', pick: ['Al > Zn > Fe > Cu', 'Zn > Al > Fe > Cu', 'Cu > Fe > Zn > Al', 'Al > Fe > Zn > Cu'], answer: () => 'Al > Zn > Fe > Cu' }],
    why: 'Aluminium displaces the other three, zinc displaces iron and copper, iron displaces only copper, and copper displaces none of them.',
    trials: [['Zinc', 'Copper sulphate'], ['Zinc', 'Iron(II) sulphate'], ['Iron', 'Copper sulphate'], ['Iron', 'Zinc sulphate'], ['Aluminium', 'Zinc sulphate'], ['Copper', 'Zinc sulphate']].map(([metal, salt]) => ({ set: { metal, salt }, do: ['Dip the strip'], wait: 5 })),
    viva: [
      ['Why does copper sulphate lose its blue colour with iron?', 'Iron takes the place of copper, so blue copper sulphate becomes pale green iron(II) sulphate.'],
      ['Why must the aluminium strip be cleaned?', 'It has a thin layer of oxide that stops the solution from reaching the metal.'],
      ['Why can copper sulphate not be stored in an iron pot?', 'Iron displaces copper, so the pot is slowly eaten away.'],
    ],
  },
  {
    id: 'c10-5',
    aim: 'Study the smell, solubility, litmus test and hydrogencarbonate test of ethanoic (acetic) acid, and use them to find it in an unlabelled bottle.',
    needs: ['Dilute ethanoic acid', 'Two unlabelled bottles, P and Q', 'Distilled water', 'Blue litmus paper', 'Sodium hydrogencarbonate', 'Test tubes, cork, delivery tube and lime water'],
    idea: 'Ethanoic acid, CH₃COOH, is the acid in vinegar. It smells sharp and mixes with water in any amount. It is a weak acid, but it still turns blue litmus red and sets carbon dioxide free from a hydrogencarbonate.',
    steps: ['Do all four tests on the bottle marked ethanoic acid and write what you find.', 'Do tests on bottles P and Q. Record at least eight tests in all.', 'Compare them with ethanoic acid.', 'Decide which bottle also holds ethanoic acid.'],
    care: ['To smell a liquid, wave a little of the vapour towards your nose. Never put your nose over the bottle.', 'Pure ethanoic acid burns the skin. Use the dilute acid and wear eye protection.', 'Add the hydrogencarbonate a little at a time, because the froth rises quickly.', 'Ethanol catches fire easily. Keep flames away.'],
    setup: r => ({ sample: 'Ethanoic acid', test: 'Smell', same: r(['Bottle P', 'Bottle Q']), other: r(['ethanol', 'oil']), on: false, t: 0 }),
    controls: [
      { key: 'sample', label: 'Liquid', options: ['Ethanoic acid', 'Bottle P', 'Bottle Q'] },
      { key: 'test', label: 'Test', options: Object.keys(liquids.acid) },
      { label: 'Do the test', act: s => { s.on = true; s.t = 0; }, when: s => !s.on },
    ],
    change: clear,
    tick: run,
    draw: (k, s) => {
      const { C } = k, what = inside(s), p = Math.min(1, s.t / 3), color = what === 'oil' ? '#f0d873' : CLEAR;
      k.bench(); k.rect(80, 290, 84, 118, { fill: C.glass, r: 8 }); k.rect(82, 330, 80, 76, { fill: color, color: null, alpha: 0.8 }); k.rect(104, 262, 36, 28, { fill: s.test === 'Smell' && s.on ? C.glass : C.wood }); k.rect(86, 340, 72, 44, { fill: C.white, w: 1 });
      s.sample === 'Ethanoic acid' ? (k.text('Ethanoic', 122, 353, { align: 'center', size: 15 }), k.text('acid', 122, 371, { align: 'center', size: 15 })) : k.text(s.sample.slice(-1), 122, 362, { align: 'center', size: 23, bold: true });
      if (s.test === 'Smell') {
        if (s.on) for (let i = 0; i < 3; i++) { const pts = []; for (let q = 0; q <= 1; q += 0.05) if (q <= p) pts.push([140 + q * 210, 250 - i * 16 - 60 * q + 7 * Math.sin(q * 14 + s.t * 3)]); if (pts.length > 1) k.poly(pts, { color: C.soft, w: 1.5 }); }
        k.poly([[400, 90], [388, 140], [360, 176], [376, 190], [398, 190]], { w: 3 }); k.label('Nose, well away from the bottle', 440, 120, 396, 130);
        k.text('What you smell', 560, 250, { align: 'center', color: C.soft }); k.text(!s.on || p < 1 ? 'Nothing yet' : { acid: 'Sharp, like vinegar', ethanol: 'Spirit, as in hand rub', oil: 'Cooking oil' }[what], 560, 282, { align: 'center', size: 21, bold: true });
      } else if (s.test === 'Mix with water') {
        const layer = what === 'oil' && s.on;
        k.tube(330, 400, 250, { r: 42, level: s.on ? 0.7 : 0.4, liquid: layer && p < 1 ? '#ece6bd' : CLEAR }); if (layer && p >= 1) k.rect(290, 212, 80, 56, { fill: '#f0d873', color: null });
        if (s.on && p < 1) for (const d of [-1, 1]) k.arc(330, 260, 70, d < 0 ? 150 : -30, d < 0 ? 210 : 30, { color: C.soft });
        k.label('Water', 460, 340, 373, 345); k.text(!s.on ? 'Liquid not added yet' : p < 1 ? 'Shaking' : 'Left to stand', 330, 429, { align: 'center' });
      } else if (s.test === 'Blue litmus paper') {
        k.rect(290, 380, 260, 26, { fill: C.white }); k.rect(330, 330, 180, 50, { fill: BLUE, w: 1 }); if (s.on) k.ellipse(420, 355, 20 + 42 * p, 12 + 10 * p, { fill: mix(BLUE, what === 'acid' ? RED : '#4b6dbb', p), color: null });
        k.line(440, 190, 424, 326, { w: 6, color: C.metal }); k.label('Glass rod', 510, 220, 440, 226); k.label('Blue litmus paper', 580, 330, 511, 350); k.label('White tile', 600, 370, 551, 390);
      } else {
        const gas = s.on && what === 'acid';
        k.tube(330, 400, 250, { r: 34, level: 0.4, liquid: color }); if (!s.on || !gas || p < 1) k.ellipse(330, 388, 23 * (gas ? 1 - 0.7 * p : 1), 9, { fill: '#ffffff', w: 1 });
        if (gas) { fizz(k, 330, 290, 388, 54, s.t); k.rect(297, 268, 66, 30, { fill: '#ffffff', color: null, alpha: 0.8 }); }
        k.rect(301, 130, 58, 30, { fill: C.wood }); limeWater(k, gas ? Math.max(0, (s.t - 2) / 3) : 0, gas && s.t > 1, s.t); k.label('Sodium hydrogencarbonate', 275, 215, 318, 384);
      }
      k.text(s.on ? (s.t < 6 ? 'Watch closely' : 'Test complete') : 'Ready', 700, 429, { align: 'center' });
    },
    columns: [
      { key: 'sample', label: 'Liquid', from: s => s.sample },
      { key: 'test', label: 'Test', from: s => s.test },
      { key: 'see', label: 'What you find', pick: ['No change', 'Smell of spirit', 'Sharp smell of vinegar', 'Smell of cooking oil', 'Two layers', 'One clear layer', 'Paper turns red', 'Brisk bubbles, and lime water turns milky'], read: s => liquids[inside(s)][s.test], when: s => over(s, 'Do the test and wait until it is complete.') },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Which bottle also holds ethanoic acid?', pick: ['Bottle P', 'Bottle Q'], answer: s => s.same },
      { ask: 'Which gas turned the lime water milky?', pick: ['Hydrogen', 'Carbon dioxide', 'Oxygen'], answer: () => 'Carbon dioxide' },
    ],
    why: 'Ethanoic acid smells of vinegar, mixes with water, turns blue litmus red and gives brisk bubbles with sodium hydrogencarbonate: CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂. One test alone is not enough, since ethanol also mixes with water. The litmus and hydrogencarbonate tests show that it is an acid.',
    trials: ['Ethanoic acid', 'Bottle P', 'Bottle Q'].flatMap(sample => Object.keys(liquids.acid).map(test => ({ set: { sample, test }, do: ['Do the test'], wait: 7 }))),
    viva: [
      ['What is glacial acetic acid?', 'Pure ethanoic acid. It freezes at about 17 °C into crystals that look like ice.'],
      ['How much ethanoic acid is in vinegar?', 'About 5 to 8 percent in water.'],
      ['Why is ethanoic acid called a weak acid?', 'Only a small part of it breaks up into ions in water.'],
      ['What forms when ethanoic acid is warmed with ethanol and a little concentrated sulphuric acid?', 'Ethyl ethanoate, an ester with a sweet, fruity smell.'],
    ],
  },
  {
    id: 'c10-6',
    aim: 'Compare how well soap cleans in soft and hard water by measuring the foam it makes.',
    needs: ['Soap solution in a dropper marked in mL', 'Distilled water', 'Hard water with calcium sulphate', 'Washing soda', 'Water from a well', 'Wide test tubes, stopper and scale'],
    idea: 'Soap is the sodium salt of a long-chain fatty acid. Hard water holds calcium and magnesium ions, which join with soap and make a sticky solid called scum. Foam appears only after these ions are used up, so soap is wasted in hard water.',
    steps: ['Choose the water, and choose how much soap solution to add to 10 mL of it.', 'Shake the tube 10 times and let it stand.', 'Read the height of the foam above the water line.', 'Look for scum, and write both down.', 'Record at least six runs. Compare the waters with the same amount of soap, and find out whether your well water is hard.'],
    care: ['Use the same volume of water and the same number of shakes every time.', 'Wash the tube with distilled water before each run.', 'Read the foam soon after shaking, because it slowly breaks down.', 'The page uses a simple curve for foam height. Real foam varies a little from one shake to the next.'],
    setup: r => ({ water: 'Distilled water', soap: 4, use: r(3, 5, 0.5), well: r(['Soft', 'Hard']), on: false, t: 0 }),
    controls: [
      { key: 'water', label: 'Water', options: waters },
      { key: 'soap', label: 'Soap solution', min: 2, max: 10, step: 1, unit: 'mL' },
      { label: 'Shake 10 times', act: s => { s.on = true; s.t = 0; }, when: s => !s.on },
    ],
    change: clear,
    tick: run,
    draw: (k, s) => {
      const { C } = k, px = 30, line = 326, p = Math.min(1, s.t / 3), dx = s.on && p < 1 ? 9 * Math.sin(s.t * 21) : 0, x = 330 + dx, h = foam(s) * px * p, hard = isHard(s) && s.on;
      k.bench(); k.tube(x, 408, 362, { r: 46, level: (408 - 46 - line) / (362 - 46), liquid: hard ? mix(CLEAR, '#e9e9e2', p) : s.on ? '#e2eef2' : CLEAR });
      if (h > 1) { k.rect(x - 45, line - h, 90, h, { fill: '#ffffff', color: null }); k.inside(x - 45, line - h, 90, h, () => { for (let i = 0; i < 90; i++) k.circle(x - 42 + ((i * 37) % 88), line - 5 - Math.floor(i / 6) * 17 - (i % 3) * 5, 6 + (i % 4), { color: '#a9bccb', w: 1 }); }); k.line(x - 45, line - h, x + 45, line - h, { color: '#7e95a6', w: 1.5 }); }
      if (hard && p > 0.5) for (let i = 0; i < 12; i++) k.rect(x - 42 + i * 7, line + 2 + ((i * 5) % 9), 8, 4, { fill: '#b9b6a6', color: null });
      k.line(x - 46, line, x + 46, line, { color: C.soft, w: 1 }); k.scale(400, line - 9 * px, 9 * px, 0, 9, { vertical: true, step: 0.2, big: 1 });
      k.text('cm', 455, line - 9 * px, { size: 14 }); k.label('Zero of the scale is at the water line', 480, line + 34, 400, line); k.label('Tube', 230, 90, 283, 110);
      k.rect(100, 200, 60, 110, { fill: C.glass, r: 6 }); k.rect(103, 240, 54, 67, { fill: '#f4e3ec', color: null }); k.text('Soap solution', 130, 328, { align: 'center' });
      k.text(s.water, 600, 60, { align: 'center', bold: true }); k.text(s.on ? (p < 1 ? 'Shaking' : 'Left to stand') : 'Soap not added yet', 600, 92, { align: 'center' });
    },
    columns: [
      { key: 'water', label: 'Water', from: s => s.water },
      { key: 'soap', label: 'Soap solution', unit: 'mL', from: s => s.soap },
      { key: 'foam', label: 'Height of foam', unit: 'cm', read: s => +(Math.round(foam(s) * 5) / 5).toFixed(1), tol: 0.2, when: s => (s.on && s.t >= 3) || 'Shake the tube 10 times first.' },
      { key: 'scum', label: 'Scum', pick: ['No scum', 'Grey-white scum'], read: s => (isHard(s) ? 'Grey-white scum' : 'No scum') },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'soap', y: 'foam', fit: 'none' },
    results: [
      { ask: 'Is your well water soft or hard?', pick: ['Soft', 'Hard'], answer: s => s.well },
      { ask: 'What does washing soda do to the hard water?', pick: ['It adds more soap', 'It removes the calcium ions, so soap foams again', 'It makes the water harder'], answer: () => 'It removes the calcium ions, so soap foams again' },
      { ask: 'In which water does soap clean better?', pick: ['Hard water', 'Soft water', 'Both the same'], answer: () => 'Soft water' },
    ],
    why: 'In hard water the first few mL of soap only make scum. Foam comes after that, so the points for hard water start further along the soap axis. Washing soda, Na₂CO₃, takes calcium ions out as solid calcium carbonate and makes the water soft. Detergents clean well even in hard water, because their calcium salts dissolve.',
    trials: [['Distilled water', 4], ['Distilled water', 8], ['Hard water', 4], ['Hard water', 8], ['Hard water with washing soda', 8], ['Well water', 4], ['Well water', 8]].map(([water, soap]) => ({ set: { water, soap }, do: ['Shake 10 times'], wait: 4 })),
    viva: [
      ['Which ions make water hard?', 'Calcium and magnesium ions.'],
      ['How does soap remove oil?', 'The long tails of soap go into the oil and the ionic heads stay in water, so the oil is lifted off in tiny drops called micelles.'],
      ['Which hardness goes away on boiling?', 'Temporary hardness, which comes from the hydrogencarbonates of calcium and magnesium.'],
      ['Why does a detergent work in hard water?', 'It does not make an insoluble solid with calcium or magnesium ions.'],
    ],
  },
];
