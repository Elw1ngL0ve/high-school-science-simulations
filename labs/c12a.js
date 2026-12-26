import { fit } from '../src/engine.js';
import { clear, mix } from './salts.js';

const to = (v, step) => +(Math.round(v / step) * step).toFixed(4), mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const line = (rows, x, y) => fit(rows.map(x), y);

// ---- 1: sols ----
const [COLD, BOIL] = ['Cold water', 'Boiling water'];
const sols = { Starch: { loves: true, color: '#e6ecec' }, 'Egg albumin': { loves: true, color: '#efeedd', cold: true }, 'Ferric hydroxide': { color: '#9c3b1c' }, 'Aluminium hydroxide': { color: '#e4ebef' } };
const dose = { 'No electrolyte': 0, 'Sodium chloride, 2 mL': 0.4, 'Sodium sulphate, 2 mL': 3, 'Sodium sulphate, 10 mL': 9 };
const made = s => (sols[s.sol].cold ? s.water === COLD : s.water === BOIL);
const solLook = s => (!made(s) ? (sols[s.sol].loves ? 'Lumps settle, no sol' : 'Clear solution, no beam') : !sols[s.sol].loves && dose[s.add] >= 1 ? 'Solid separates and settles' : 'Sol: the beam of light shows');

// ---- 2: dialysis. 100 mL of sol in the bag, 400 mL of water outside. Concentrations in mmol/L. ----
const NEVER = 'Never changed', OFTEN = 'Changed every 10 minutes';
const inBag = (s, t = s.t) => { let c = s.c0; const step = (m, out) => { const mid = (c + 4 * out) / 5; c = mid + (c - mid) * Math.exp(-0.05 * m); }; if (s.water === NEVER) step(t, 0); else for (let left = t; left > 1e-9; left -= 10) step(Math.min(10, left), 0); return c; };

// ---- 3: emulsions. Seconds until the layers part. ----
const oils = { 'Mustard oil': 1, 'Groundnut oil': 1.15, Kerosene: 0.7 }, agents = { 'No agent': 22, 'Gum solution': 95, 'Soap solution': 190, 'Detergent solution': 260 };
const parts = s => Math.round(oils[s.oil] * agents[s.agent] * s.luck);

// ---- 4 to 6: reactions timed with a stopwatch ----
// time(s) is the true time in seconds. The clock on the page runs `fast` times faster than real life.
export const timed = ({ vary, T, fast = 15, time, init, flask, sudden, columns = [], ...lab }) => ({
  setup: r => ({ v: vary.first, T: 30, on: false, t: 0, slip: 1, ...init(r) }),
  controls: [{ key: 'v', ...vary }, ...(T ? [{ key: 'T', label: 'Temperature', min: 20, max: 60, step: 10, unit: '°C' }] : []), { label: 'Mix and start the watch', act: s => { s.on = true; s.t = 0; s.slip = s.r(0.99, 1.01, 0.005); }, when: s => !s.on }, { label: 'Fresh flask', act: s => { s.on = false; s.t = 0; } }],
  change: s => { s.on = false; s.t = 0; },
  tick: (s, dt) => { if (s.on) s.t = Math.min(time(s) * s.slip, s.t + dt * fast); },
  draw: (k, s) => {
    const p = s.on ? s.t / (time(s) * s.slip) : 0, f = flask(s, p);
    k.bench(); k.rect(130, 400, 260, 8, { fill: k.C.white }); if (!sudden) { const a = Math.max(0, 1 - p) ** 0.7; for (const d of [-1, 1]) k.poly([[246, 384 - 14 * d], [274, 384 + 14 * d], [276, 380 + 14 * d], [248, 380 - 14 * d]], { close: true, fill: k.C.black, color: null, alpha: a }); }
    if (sudden) k.flask(260, 398, 220, { level: 0.55, liquid: f }); else { k.beaker(260, 340, 200, 110, { level: 0.75, liquid: f }); k.line(170, 344, 350, 344, { color: k.C.soft, w: 1 }); k.label('Cross on paper, seen from above', 390, 372, 282, 384); }
    k.text(!s.on ? 'Ready to mix' : p < 1 ? 'Running' : sudden ? 'The blue colour came all at once' : 'The cross has just gone', 260, 430, { align: 'center' });
    k.thermometer(420, 60, 230, s.T, 10, 70, { step: 2, big: 10 }); k.text('°C', 420, 306, { align: 'center' });
    k.clock(640, 130, s.t, { dp: 0, r: 56 }); k.text('Your partner stops the watch.', 640, 270, { align: 'center', size: 15 }); k.text(`The clock here is ${fast} times fast.`, 640, 296, { align: 'center', size: 15, color: k.C.soft });
    k.text(vary.show(s), 24, 26, { size: 16 });
  },
  columns: [
    { key: 'v', label: vary.label, unit: vary.unit, from: s => s.v }, ...(T ? [{ key: 'T', label: 'Temperature', unit: '°C', from: s => s.T }] : []),
    { key: 't', label: 'Time', unit: 's', read: s => Math.round(s.t), tol: 1, when: s => (s.on && s.t >= time(s) * s.slip) || 'Mix the solutions and wait until the watch stops.' },
    { key: 'rate', label: '1000 ÷ time', unit: 's⁻¹', calc: q => 1000 / q.t, dp: 2 }, ...columns,
  ],
  ...lab,
});
const order = (rows, x = 'v') => line(rows, q => [Math.log(q[x]), Math.log(1000 / q.t)])?.m ?? NaN;
const mixed = { do: ['Mix and start the watch'], wait: 24 };

// ---- 7 to 9: a calorimeter. warmth(s) is the heat given out in J, load(s) the J per °C of the contents. The calorimeter takes 30 J per °C. ----
const CUP = 30;
const calorimeter = ({ inputs, begin, warmth, load, notes, rise = [], ...lab }) => {
  const after = s => s.T1 + warmth(s) / (load(s) + CUP), clean = s => { s.on = false; s.t = 0; };
  return {
    setup: r => ({ ...begin(r), T1: r(26, 28, 0.2), on: false, t: 0 }),
    controls: [...inputs, { label: 'Mix and stir', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }, { label: 'Clean the calorimeter', act: clean, when: s => s.on }],
    change: clean, tick: (s, dt) => { if (s.on) s.t = Math.min(3, s.t + dt); },
    draw: (k, s) => {
      const T = s.on ? after(s) + (s.T1 - after(s)) * (s.t >= 3 ? 0 : Math.exp(-2 * s.t)) : s.T1;
      k.bench(); k.rect(100, 200, 230, 206, { fill: '#e9ddc8', r: 8 }); k.rect(135, 218, 160, 176, { fill: k.C.white }); k.rect(138, 270, 154, 121, { fill: s.on ? '#c9e2ec' : k.C.water, color: null }); k.rect(92, 188, 246, 16, { fill: k.C.wood });
      k.thermometer(180, 60, 316, T, 0, 60, { step: 2, big: 20 }); const y = 340 + 14 * Math.sin(s.on && s.t < 3 ? s.t * 14 : 0); k.line(262, 130, 262, y, { w: 4, color: k.C.metal }); k.ellipse(262, y, 20, 6, { fill: k.C.metal });
      k.label('Stirrer', 330, 140, 266, 150); k.label('Insulated cup', 360, 384, 326, 384);
      k.text('Before (°C)', 510, 24, { align: 'center' }); k.eyepiece(510, 124, 82, s.T1, { step: 0.2, big: 1 }); k.text('Now (°C)', 700, 24, { align: 'center' }); k.eyepiece(700, 124, 82, T, { step: 0.2, big: 1 });
      [...notes(s), 'The cup and stirrer take 30 J per °C.'].forEach((t, i) => k.text(t, 420, 256 + i * 28, { size: 16 }));
    },
    columns: [
      ...inputs.map(c => ({ key: c.key, label: c.label, unit: c.unit, from: s => s[c.key] })),
      { key: 'T1', label: 'Before', unit: '°C', read: s => s.T1, tol: 0.1, when: s => (s.on && s.t >= 3) || 'Mix, stir and wait until the temperature is steady.' },
      { key: 'T2', label: 'After', unit: '°C', read: s => to(after(s), 0.1), tol: 0.1 }, ...rise,
    ],
    ...lab,
  };
};
const heat = q => load7(q) * (q.T2 - q.T1), load7 = q => (100 + q.m) * 4.18 + CUP;
const solids = { 'Potassium nitrate': [101.1, 34.9], 'Anhydrous copper sulphate': [159.6, -66.5], 'Copper sulphate crystals': [249.7, 11.7], 'Ammonium chloride': [53.5, 14.8] };
const perMole = (rows, name) => mean(rows.filter(q => q.solid === name).map(q => (-heat(q) / 1000) * (solids[name][0] / q.m)));
const acids = { 'Hydrochloric acid': 57.1, 'Nitric acid': 57.1, 'Acetic acid': 55.2 };

// ---- 11 and 12: paper chromatography. Every spot travels Rf times as far as the solvent. ----
const chroma = ({ samples, spots, look, minutes = 30, hint, ...lab }) => {
  const front = s => 130 * Math.sqrt(s.t / 40) * s.paper, spotList = s => samples(s), at = s => spots[s.spot].Rf * front(s) * 1;
  return {
    setup: r => ({ ...lab.begin(r), paper: r(0.96, 1.04, 0.01), t: 0, goal: 0 }),
    controls: [...lab.inputs, { label: 'Let the solvent rise for 10 minutes', act: s => { s.goal += 10; }, when: s => s.goal === s.t && s.goal < 40 }, { label: 'Take a new strip', act: s => { s.t = s.goal = 0; } }],
    change: (s, key) => { if (key === 'sample') s.t = s.goal = 0; },
    tick: (s, dt) => { s.t = Math.min(s.goal, s.t + dt * 8); },
    draw: (k, s) => {
      const y = q => 370 - q * 2.35, F = front(s);
      k.bench(); k.rect(70, 20, 200, 386, { r: 8 }); k.rect(74, 384, 192, 20, { fill: '#d8e8ee', color: null }); k.rect(120, 40, 100, 354, { fill: k.C.white }); k.rect(121, y(F), 98, 394 - y(F), { fill: '#eaf2f4', color: null });
      k.line(120, y(0), 220, y(0), { w: 1 }); k.line(120, y(F), 220, y(F), { w: 1.5, dash: [5, 4], color: k.C.blue }); k.label('Start', 60, 398, 119, 371); k.label('Front', 60, y(F) - 8, 119, y(F));
      for (const n of spotList(s)) { const c = look(s, n); if (c) k.ellipse(170, y(spots[n].Rf * F), 13 + F * 0.05, 5 + F * 0.04, { fill: c, color: null, alpha: s.t ? 0.85 : 0.5 }); }
      const v = at(s), inIt = spotList(s).includes(s.spot) && look(s, s.spot);
      k.scale(330, y(150), 352.5, 0, 150, { vertical: true, step: 2, big: 10, thick: 52 }); k.text('mm', 356, 404, { align: 'center', size: 14 });
      k.text('Solvent front (mm)', 560, 24, { align: 'center' }); k.eyepiece(560, 112, 72, F, { step: 1, big: 10, min: 0 }); k.text('Middle of the chosen spot (mm)', 560, 214, { align: 'center' });
      if (inIt) k.eyepiece(560, 302, 72, v, { step: 1, big: 10, min: 0 }); else { k.circle(560, 302, 72, { fill: k.C.white, w: 4, color: k.C.soft }); k.text('No such spot', 560, 302, { align: 'center' }); }
      k.text(hint(s), 420, 430, { size: 15, color: k.C.ink });
    },
    columns: [
      { key: 'sample', label: 'Sample', from: s => s.sample }, { key: 'spot', label: 'Spot', from: s => s.spot },
      { key: 'F', label: 'Solvent front', unit: 'mm', read: s => Math.round(front(s)), tol: 1, when: s => (s.t !== s.goal ? 'Wait until the watch stops.' : s.t < minutes ? `Let the solvent rise for at least ${minutes} minutes, so that the spots separate well.` : !spotList(s).includes(s.spot) || !look(s, s.spot) ? 'This spot is not on the strip. Choose another one.' : true) },
      { key: 'd', label: 'Spot', unit: 'mm', read: s => Math.round(at(s)), tol: 1 }, { key: 'Rf', label: 'Rf', calc: q => q.d / q.F, dp: 2 },
    ],
    unique: true, ...lab,
  };
};
const Rf = (rows, spot) => mean(rows.filter(q => q.spot === spot).map(q => q.Rf));
const run30 = Array(3).fill('Let the solvent rise for 10 minutes');
const pigments = { Carotene: { Rf: 0.95, color: '#f2a922' }, Xanthophyll: { Rf: 0.71, color: '#e8d13a' }, 'Chlorophyll a': { Rf: 0.59, color: '#2f8f6b' }, 'Chlorophyll b': { Rf: 0.42, color: '#8fb83a' }, Anthocyanin: { Rf: 0.26, color: '#b0356f' } };
const plants = { 'Spinach leaf': ['Carotene', 'Xanthophyll', 'Chlorophyll a', 'Chlorophyll b'], 'Croton leaf, red': ['Carotene', 'Chlorophyll a', 'Chlorophyll b', 'Anthocyanin'], 'Marigold petal': ['Carotene', 'Xanthophyll'], 'Rose petal': ['Anthocyanin'] };
const ions = { 'Nickel, Ni²⁺': { Rf: 0.13, color: '#d9587e' }, 'Cobalt, Co²⁺': { Rf: 0.35, color: '#a8743a' }, 'Copper, Cu²⁺': { Rf: 0.6, color: '#4f7a3f' }, 'Iron(III), Fe³⁺': { Rf: 0.9, color: '#6b3a2a' } };

// Lab 10: potential of the cell at 27 °C with 1.0 M zinc sulphate.
const cellE = s => 1.1 + 0.02975 * Math.log10(+s.c);
// Lab 12: the hidden mixture, so the trials can read the spots that are really there.
let mixture;

export default [
  {
    id: 'c12a-1',
    aim: 'Prepare lyophilic and lyophobic sols, and compare how they behave when an electrolyte is added.',
    needs: ['Starch, egg white, ferric chloride and aluminium chloride', 'Distilled water, beakers and burner', 'Sodium chloride and sodium sulphate solutions', 'Torch for the Tyndall effect'],
    idea: 'A sol has particles of 1 to 1000 nm in a liquid. They scatter light, so a beam shows its path. Lyophilic sols such as starch attract water and are stable. Lyophobic sols such as ferric hydroxide are held apart only by their charge, so a little electrolyte makes them settle.',
    steps: ['Choose a substance and the water to pour it into.', 'Shine the torch and note what you see. Find the water that gives a sol.', 'Add an electrolyte to the sol and look again.', 'Test each of the four sols with sodium sulphate, and compare it with sodium chloride.'],
    care: ['Clean the glass well and use distilled water. Traces of salt spoil a lyophobic sol.', 'Egg white sets if the water is hot, so use cold water.', 'Add ferric chloride drop by drop to boiling water.'],
    setup: () => ({ sol: 'Starch', water: COLD, add: 'No electrolyte', on: false, t: 0 }),
    controls: [{ key: 'sol', label: 'Substance', options: Object.keys(sols) }, { key: 'water', label: 'Pour it into', options: [COLD, BOIL] }, { key: 'add', label: 'Then add', options: Object.keys(dose) }, { label: 'Prepare and shine the torch', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(1, s.t + dt / 1.5); },
    draw: (k, s) => {
      const see = solLook(s), q = sols[s.sol], sol = made(s), sunk = see.includes('settle'), fill = !s.on ? clear : sunk ? mix(q.color, clear, 0.8 * s.t) : sol ? q.color : see[0] === 'C' ? '#efe0a8' : clear;
      k.bench(); const hot = s.water === BOIL, y = hot ? 330 : 404; if (hot) { k.burner(400, 410, true, s.t); k.line(310, 334, 490, 334, { w: 4 }); k.line(320, 334, 304, 410); k.line(480, 334, 496, 410); }
      k.beaker(400, y, 190, 190, { level: 0.75, liquid: fill, alpha: 1 }); const top = y - 100;
      if (s.on) { if (sunk) for (let i = 0; i < 34; i++) k.circle(318 + (i * 37) % 166, y - 8 - ((i * 23) % 22) - (1 - s.t) * ((i * 41) % 90), 4, { fill: q.color, w: 0.7 }); }
      k.rect(120, top - 14, 90, 28, { fill: k.C.lead, r: 5 }); k.poly([[210, top - 5], [306, top - 5], [306, top + 5], [210, top + 5]], { close: true, fill: '#f8e58c', color: null, alpha: 0.5 }); k.poly([[494, top - 5], [600, top - 5], [600, top + 5], [494, top + 5]], { close: true, fill: '#f8e58c', color: null, alpha: 0.5 });
      if (s.on && sol && !sunk) k.poly([[306, top - 6], [494, top - 12], [494, top + 12], [306, top + 6]], { close: true, fill: '#fff6c2', color: null, alpha: 0.9 * s.t });
      k.text('Torch', 165, top + 32, { align: 'center' }); k.text(s.sol, 400, 430, { align: 'center' }); k.text(s.add, 640, 120, { align: 'center' });
    },
    columns: [
      { key: 'sol', label: 'Substance', from: s => s.sol }, { key: 'water', label: 'Water', from: s => s.water }, { key: 'add', label: 'Added', from: s => s.add },
      { key: 'see', label: 'What you see', pick: ['Clear solution, no beam', 'Sol: the beam of light shows', 'Lumps settle, no sol', 'Solid separates and settles'], read: solLook, when: s => (s.on && s.t >= 1) || 'Prepare it and shine the torch first.' },
    ],
    unique: true, rows: 8,
    results: [
      { ask: 'Which of these is a lyophobic sol?', pick: ['Starch', 'Egg albumin', 'Ferric hydroxide'], answer: () => 'Ferric hydroxide' },
      { ask: 'Ferric hydroxide needs much less sodium sulphate than sodium chloride to settle, because', pick: ['Sulphate has two negative charges', 'Sulphate is heavier', 'Sodium ions pull it down'], answer: () => 'Sulphate has two negative charges' },
    ],
    why: 'Starch and albumin are wrapped in water, so 2 mL of electrolyte does nothing. Ferric hydroxide particles carry a positive charge. Negative ions cancel it, the particles join and settle. The ion with the greater charge does this at a far lower concentration, which is the Hardy-Schulze rule.',
    trials: [['Starch', COLD, 0], ['Starch', BOIL, 0], ['Starch', BOIL, 3], ['Egg albumin', COLD, 0], ['Egg albumin', COLD, 2], ['Ferric hydroxide', COLD, 0], ['Ferric hydroxide', BOIL, 0], ['Ferric hydroxide', BOIL, 1], ['Ferric hydroxide', BOIL, 2], ['Aluminium hydroxide', BOIL, 2]].map(([sol, water, i]) => ({ set: { sol, water, add: Object.keys(dose)[i] }, do: ['Prepare and shine the torch'], wait: 2 })),
    viva: [
      ['What is the Tyndall effect?', 'The scattering of light by colloidal particles, which makes the path of a beam visible.'],
      ['Why is a lyophilic sol called reversible?', 'If the water is taken away, adding water again gives back the sol.'],
      ['Where does the charge on ferric hydroxide come from?', 'The particles take up Fe³⁺ ions from the solution on their surface.'],
    ],
  },
  {
    id: 'c12a-2',
    aim: 'Purify a ferric hydroxide sol by dialysis, and see how changing the water affects it.',
    needs: ['Ferric hydroxide sol that contains hydrochloric acid', 'Bag of parchment or cellophane', 'Trough with 400 mL of distilled water', 'Chloride meter', 'Silver nitrate solution', 'Stopwatch'],
    idea: 'The holes in the membrane let small ions pass, but not the large sol particles. Ions move out until their concentration is equal on both sides. If the outer water is replaced, the ions keep moving out.',
    steps: ['Choose whether to change the water, and read the chloride in the sol at the start.', 'Let 10 minutes pass and read again.', 'Take readings for 50 minutes.', 'Repeat with the other choice and compare.'],
    care: ['Tie the bag tightly and check it for holes.', 'Keep the open end of the bag above the water.', 'Do not remove all the ions. The sol needs a few of them for its charge, or it settles.'],
    setup: r => ({ water: NEVER, c0: r(40, 60, 1), t: 0, goal: 0 }),
    controls: [{ key: 'water', label: 'Outer water', options: [NEVER, OFTEN] }, { label: 'Let 10 minutes pass', act: s => { s.goal += 10; }, when: s => s.t === s.goal && s.t < 60 }, { label: 'Start with fresh sol', act: s => { s.t = s.goal = 0; } }],
    change: s => { s.t = s.goal = 0; }, tick: (s, dt) => { s.t = Math.min(s.goal, s.t + dt * 10); },
    draw: (k, s) => {
      const c = inBag(s), out = s.water === NEVER ? (s.c0 - c) / 4 : (inBag(s, Math.floor(s.t / 10 - 1e-9) * 10 || 0) - c) / 4;
      k.bench(); k.beaker(250, 406, 330, 230, { level: 0.85, liquid: '#dcecf3' }); k.line(70, 130, 430, 130, { w: 6, color: k.C.wood }); k.line(250, 130, 250, 160); k.poly([[236, 160], [264, 160], [300, 220], [300, 340], [270, 368], [230, 368], [200, 340], [200, 220]], { close: true, fill: '#9c3b1c' });
      for (let i = 0; i < Math.round(c / 3); i++) k.circle(212 + (i * 29) % 78, 226 + (i * 47) % 130, 3, { fill: k.C.yellow, color: null }); for (let i = 0; i < Math.round(Math.max(0, out) * 2); i++) k.circle((i % 2 ? 100 : 310) + (i * 31) % 86, 230 + (i * 53) % 160, 3, { fill: k.C.orange, color: null });
      k.label('Membrane bag', 440, 180, 292, 206); k.label('Chloride ions', 440, 250, 384, 290); k.text('Chloride in the sol', 640, 60, { align: 'center' }); k.digital(640, 100, c.toFixed(1), 'mmol/L', { width: 180 }); k.digital(640, 340, Math.round(s.t), 'min', { width: 120 });
    },
    columns: [
      { key: 'water', label: 'Outer water', from: s => s.water }, { key: 't', label: 'Time', unit: 'min', from: s => Math.round(s.t) },
      { key: 'c', label: 'Chloride in the sol', unit: 'mmol/L', read: s => to(inBag(s), 0.1), tol: 0.1, when: s => s.t === s.goal || 'Wait until the clock stops.' },
    ],
    unique: true, rows: 12, graph: { x: 't', y: 'c', fit: 'none' },
    results: [
      { ask: 'Chloride removed in 50 minutes when the water is changed', unit: '%', from: rows => { const v = rows.filter(q => q.water === OFTEN), at = t => v.find(q => q.t === t)?.c; return 100 * (1 - at(50) / at(0)); }, true: s => 100 * (1 - inBag({ ...s, water: OFTEN }, 50) / s.c0), tol: 0.02 },
      { ask: 'If the water is never changed, the chloride in the sol', pick: ['Falls to zero', 'Falls and then stays steady', 'Does not change'], answer: () => 'Falls and then stays steady' },
    ],
    why: 'Without a change of water the ions spread evenly and dialysis stops with about a fifth of them still inside. Fresh water keeps the difference large, so nearly all of them leave. An artificial kidney cleans blood in the same way.',
    trials: [NEVER, OFTEN].flatMap(water => [0, 1, 2, 3, 4, 5].map(i => ({ set: i ? {} : { water }, do: i ? ['Let 10 minutes pass'] : [], wait: 1.5 }))),
    viva: [
      ['Why do the sol particles stay in the bag?', 'They are larger than the holes in the membrane.'],
      ['How can you test that the outer water has chloride?', 'Add silver nitrate. A white solid of silver chloride forms.'],
      ['What is electrodialysis?', 'Dialysis with electrodes in the outer water. The electric field pulls the ions out faster.'],
    ],
  },
  {
    id: 'c12a-3',
    aim: 'Compare how well different agents make an emulsion of oil and water last.',
    needs: ['Mustard oil, groundnut oil and kerosene', 'Soap, detergent and gum solutions', 'Test tubes with corks', 'Dropper and stopwatch'],
    idea: 'Oil and water do not mix. When shaken they form an emulsion, which soon parts into two layers. An emulsifying agent collects between oil and water, covers the droplets and keeps them apart, so the emulsion lasts longer.',
    steps: ['Choose an oil and an agent.', 'Shake for 5 minutes, then put the tube in the rack and start the watch.', 'Read the time at which the two layers are clear.', 'Test one oil with all four choices, then test another oil.'],
    care: ['Use the same amounts of oil, water and agent every time.', 'Shake every tube in the same way and for the same time.', 'Keep kerosene away from flames.'],
    setup: r => ({ oil: 'Mustard oil', agent: 'No agent', luck: r(0.9, 1.1, 0.02), on: false, t: 0 }),
    controls: [{ key: 'oil', label: 'Oil', options: Object.keys(oils) }, { key: 'agent', label: 'Agent', options: Object.keys(agents) }, { label: 'Shake, then start the watch', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }],
    change: s => { s.on = false; s.t = 0; }, tick: (s, dt) => { if (s.on) s.t = Math.min(parts(s), s.t + dt * 25); },
    draw: (k, s) => {
      const p = s.on ? s.t / parts(s) : 1, top = 176, oil = s.oil === 'Kerosene' ? '#e9ecc4' : '#eec24a';
      k.bench(); k.tube(260, 400, 280, { r: 44, level: 0.8, liquid: mix('#f3e9c6', '#d3e6ee', p) }); k.rect(218, 167, 84, 44 * p, { fill: oil, color: null }); if (p > 0.05) k.line(216, 167 + 44 * p, 304, 167 + 44 * p, { w: 1.5, color: k.C.soft });
      if (p < 1) for (let i = 0; i < 46 * (1 - p); i++) k.circle(224 + (i * 31) % 72, top + 44 * p + ((i * 53) % 190), 4 + (i % 3), { fill: oil, w: 0.7 });
      k.label('Oil', 360, 190, 296, 188); k.label('Water', 360, 340, 296, 320); k.text(!s.on ? 'Two layers before shaking' : p < 1 ? 'Milky emulsion' : 'The layers have parted', 260, 430, { align: 'center' });
      k.clock(620, 150, s.t, { dp: 0, r: 56 }); k.text('The clock here is 25 times fast.', 620, 300, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'oil', label: 'Oil', from: s => s.oil }, { key: 'agent', label: 'Agent', from: s => s.agent },
      { key: 't', label: 'Time for the layers to part', unit: 's', read: s => Math.round(s.t), tol: 1, when: s => (s.on && s.t >= parts(s)) || 'Shake it and wait for two clear layers.' },
    ],
    unique: true, rows: 6,
    results: [
      { ask: 'Which agent keeps the emulsion longest?', pick: Object.keys(agents), answer: () => 'Detergent solution' },
      { ask: 'How many times longer does mustard oil stay mixed with soap than without an agent?', from: rows => { const t = a => rows.find(q => q.oil === 'Mustard oil' && q.agent === a)?.t; return t('Soap solution') / t('No agent'); }, true: () => 190 / 22, tol: 0.05 },
      { ask: 'Milk is an emulsion of', pick: ['Fat in water', 'Water in fat', 'Sugar in water'], answer: () => 'Fat in water' },
    ],
    why: 'Without an agent the droplets meet, join and rise within half a minute. Soap and detergent have one end that likes oil and one that likes water. They form a charged coat around each droplet, so the droplets push each other away. Gum makes a thicker coat but gives less charge. The exact times depend on how you shake.',
    trials: [...Object.keys(agents).map(agent => ['Mustard oil', agent]), ['Kerosene', 'No agent'], ['Kerosene', 'Soap solution'], ['Groundnut oil', 'Detergent solution']].map(([oil, agent]) => ({ set: { oil, agent }, do: ['Shake, then start the watch'], wait: 14 })),
    viva: [
      ['What are the two types of emulsion?', 'Oil in water, such as milk, and water in oil, such as butter.'],
      ['How can you find out the type?', 'Add a dye that dissolves in oil, or add water. An oil-in-water emulsion mixes with more water.'],
      ['How does soap clean?', 'It makes an emulsion of grease in water, which is washed away.'],
    ],
  },
  timed({
    id: 'c12a-4', T: true, fast: 15,
    aim: 'Study how concentration and temperature affect the rate of the reaction between sodium thiosulphate and hydrochloric acid.',
    needs: ['0.1 M sodium thiosulphate', '1 M hydrochloric acid', 'Conical flask on paper with a cross', 'Measuring cylinders', 'Water bath and thermometer', 'Stopwatch'],
    idea: 'Na₂S₂O₃ + 2HCl → 2NaCl + SO₂ + S + H₂O. The solid sulphur makes the liquid cloudy. The same amount of sulphur is needed each time to hide the cross, so the rate is proportional to 1/time.',
    steps: ['Choose the volume of thiosulphate. Water is added to make 50 mL, and then 10 mL of acid.', 'Mix, start the watch and look down at the cross.', 'Read the time at which the cross goes.', 'Take five volumes at 30 °C.', 'Then keep 50 mL and take readings at two other temperatures.'],
    care: ['Sulphur dioxide irritates the lungs. Work in a well-aired place and wash the flask at once.', 'Use the same flask and the same cross every time.', 'Bring both solutions to the same temperature before mixing.'],
    vary: { label: 'Thiosulphate', first: 50, min: 10, max: 50, step: 10, unit: 'mL', show: s => `${s.v} mL thiosulphate + ${50 - s.v} mL water + 10 mL acid` },
    init: r => ({ k: r(1500, 1900, 50), q: r(1.8, 2.2, 0.05) }), time: s => (s.k / s.v) * s.q ** ((30 - s.T) / 10), flask: (s, p) => mix('#e3eff4', '#f0e6a0', p),
    unique: true, rows: 7,
    results: [
      { ask: 'Order of the reaction with respect to thiosulphate', from: rows => order(rows.filter(q => q.T === 30)), true: () => 1, tol: 0.06 },
      { ask: 'How many times faster is it at 40 °C than at 30 °C?', from: rows => rows.find(q => q.v === 50 && q.T === 30)?.t / rows.find(q => q.v === 50 && q.T === 40)?.t, true: s => s.q, tol: 0.06 },
    ],
    why: 'When the concentration is doubled the time is halved, so the rate is proportional to the concentration of thiosulphate. A rise of 10 °C makes the reaction about twice as fast, because many more molecules have the energy they need.',
    trials: [...[50, 40, 30, 20, 10].map(v => ({ set: { v, T: 30 }, ...mixed })), { set: { v: 50, T: 40 }, ...mixed }, { set: { v: 50, T: 50 }, ...mixed }],
    viva: [
      ['Why is water added to keep the volume the same?', 'So that only the concentration of thiosulphate changes, and the depth of liquid above the cross stays equal.'],
      ['Why can 1/time stand for the rate?', 'The cross goes when a fixed amount of sulphur has formed, so rate = fixed amount ÷ time.'],
      ['What is the temperature coefficient?', 'The ratio of the rate constants at two temperatures 10 °C apart. It is often between 2 and 3.'],
    ],
  }),
  timed({
    id: 'c12a-5', fast: 15, sudden: true,
    aim: 'Study how the concentration of iodide ions affects the rate of their reaction with hydrogen peroxide.',
    needs: ['0.1 M potassium iodide', '3% hydrogen peroxide', 'Dilute sulphuric acid', '0.05 M sodium thiosulphate', 'Fresh starch solution', 'Conical flasks, measuring cylinders and stopwatch'],
    idea: 'H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O. A small fixed amount of thiosulphate removes the iodine as it forms. When the thiosulphate is used up, iodine turns starch blue at once. So the rate is proportional to 1/time.',
    steps: ['Choose the volume of potassium iodide. Water keeps the total at 100 mL.', 'Add acid, starch and thiosulphate, then the peroxide, and start the watch.', 'Read the time at which the blue colour appears.', 'Repeat for five volumes.', 'See how the rate changes with the concentration of iodide.'],
    care: ['Add the peroxide last and all at once.', 'Hydrogen peroxide and sulphuric acid harm skin and eyes.', 'Keep all solutions at the same temperature.'],
    vary: { label: 'Potassium iodide', first: 10, min: 5, max: 25, step: 5, unit: 'mL', show: s => `${s.v} mL KI, water to 100 mL, with fixed amounts of acid, starch, Na₂S₂O₃ and H₂O₂` },
    init: r => ({ k: r(900, 1300, 50) }), time: s => s.k / s.v, flask: (s, p) => (p >= 1 ? '#22307c' : '#eef3f3'),
    unique: true, rows: 5, graph: { x: 'v', y: 'rate', fit: 'origin' },
    results: [
      { ask: 'Order of the reaction with respect to iodide', from: rows => order(rows), true: () => 1, tol: 0.06 },
      { ask: 'If the concentration of iodide is made three times as large, the time becomes', pick: ['Three times as long', 'One third', 'One ninth'], answer: () => 'One third' },
    ],
    why: 'The graph of 1/time against the volume of iodide is a straight line through zero, so the reaction is first order in iodide. It is also first order in hydrogen peroxide. The slow step joins one molecule of H₂O₂ and one iodide ion.',
    trials: [5, 10, 15, 20, 25].map(v => ({ set: { v }, ...mixed })),
    viva: [
      ['Why is thiosulphate added?', 'It turns iodine back into iodide, so the blue colour is held back until a fixed amount of iodine has formed.'],
      ['Why does the colour come suddenly?', 'As soon as the last thiosulphate is gone, the next trace of iodine turns starch blue.'],
      ['Can the order be read from the balanced equation?', 'No. It must be found by experiment. Here the equation has 2I⁻, but the order is 1.'],
    ],
  }),
  timed({
    id: 'c12a-6', fast: 6, sudden: true,
    aim: 'Study the rate of the reaction between potassium iodate and sodium sulphite with starch as indicator.',
    needs: ['0.01 M potassium iodate', '0.01 M sodium sulphite with sulphuric acid', 'Fresh starch solution', 'Conical flasks and measuring cylinders', 'Stopwatch'],
    idea: 'IO₃⁻ + 3SO₃²⁻ → I⁻ + 3SO₄²⁻ is slow. The iodide then reacts with more iodate to give iodine, but sulphite removes this at once. When all the sulphite has gone, iodine stays and turns starch blue. This is a clock reaction, and 1/time shows the rate.',
    steps: ['Choose the volume of iodate. Water keeps the total at 100 mL.', 'Add it to the acid sulphite with starch and start the watch.', 'Read the time at which the liquid turns blue.', 'Repeat for five volumes.', 'Predict the time for a volume that you did not try.'],
    care: ['Make the sulphite solution fresh. Air slowly turns it into sulphate.', 'Mix fast and in the same way every time.', 'Potassium iodate is an oxidiser. Keep it away from paper and cloth.'],
    vary: { label: 'Potassium iodate', first: 10, min: 10, max: 60, step: 5, unit: 'mL', show: s => `${s.v} mL iodate, water to 100 mL, with fixed amounts of acid sulphite and starch` },
    init: r => ({ k: r(900, 1300, 50) }), time: s => s.k / s.v, flask: (s, p) => (p >= 1 ? '#1d2a6e' : '#eef3f3'),
    unique: true, rows: 5, graph: { x: 'v', y: 'rate', fit: 'origin' },
    results: [
      { ask: 'Time you expect with 25 mL of iodate', unit: 's', from: (rows, fitted) => 1000 / (fitted.m * 25), true: s => s.k / 25, tol: 0.04 },
      { ask: 'Which substance must run out before the blue colour appears?', pick: ['Sulphite', 'Iodate', 'Starch'], answer: () => 'Sulphite' },
    ],
    why: 'Time × volume of iodate is nearly the same for all readings, so the rate is proportional to the concentration of iodate. The blue colour marks the moment when the sulphite has run out. If there is too little iodate, some sulphite remains and the liquid never turns blue.',
    trials: [10, 20, 30, 40, 60].map(v => ({ set: { v }, ...mixed })),
    viva: [
      ['Why is starch used?', 'It gives a deep blue colour with even a trace of iodine.'],
      ['Which steps are fast and which is slow?', 'The first step, iodate with sulphite, is slow. The steps that make and remove iodine are fast.'],
      ['What would a higher temperature do?', 'All the times would be shorter.'],
    ],
  }),
  calorimeter({
    id: 'c12a-7',
    aim: 'Find the enthalpy of dissolution of salts in water.',
    needs: ['Insulated calorimeter with stirrer', 'Thermometer read to 0.1 °C', 'Potassium nitrate, ammonium chloride, anhydrous copper sulphate and copper sulphate crystals', 'Balance', '100 mL of distilled water'],
    idea: 'Dissolving breaks up the crystal, which takes heat, and wraps the ions in water, which gives heat. The heat given out is q = (mass of solution × 4.18 + 30) × rise in temperature, in joules. Then ΔH = −q × M/m for one mole.',
    steps: ['Choose a solid and its mass. The cup holds 100 g of water.', 'Read the temperature of the water, add the solid and stir.', 'Read the highest or lowest temperature.', 'Take two readings each for potassium nitrate and anhydrous copper sulphate, and one for the others.', 'Work out ΔH for one mole.'],
    care: ['Powder the solid, so that it dissolves fast.', 'Keep the lid on and stir gently.', 'Write the sign: ΔH is positive when the water gets colder.'],
    inputs: [{ key: 'solid', label: 'Solid', options: Object.keys(solids) }, { key: 'm', label: 'Mass of solid', min: 2, max: 10, step: 1, unit: 'g' }], begin: () => ({ solid: 'Potassium nitrate', m: 5 }),
    warmth: s => (-solids[s.solid][1] * 1000 * s.m) / solids[s.solid][0], load: s => (100 + s.m) * 4.18, notes: s => [`100 g of water + ${s.m} g of solid`, `Molar mass: ${solids[s.solid][0]} g/mol`],
    rise: [{ key: 'q', label: 'Heat given out', unit: 'J', calc: heat, dp: 0 }], unique: true, rows: 5,
    results: [
      { ask: 'ΔH of dissolution of potassium nitrate', unit: 'kJ/mol', from: rows => perMole(rows, 'Potassium nitrate'), true: () => 34.9, tol: 0.05 },
      { ask: 'ΔH of dissolution of anhydrous copper sulphate', unit: 'kJ/mol', from: rows => perMole(rows, 'Anhydrous copper sulphate'), true: () => -66.5, tol: 0.05 },
      { ask: 'Copper sulphate crystals cool the water, but the anhydrous solid heats it. The reason is that the anhydrous solid', pick: ['Has weaker bonds', 'Gives out heat as water joins its ions', 'Is heavier'], answer: () => 'Gives out heat as water joins its ions' },
    ],
    why: 'Potassium nitrate and ammonium chloride take heat from the water, so they are used in cold packs. Anhydrous copper sulphate gives out much heat because its ions bind water strongly. In the crystals this water is already there, so only a small amount of heat is taken in.',
    trials: [['Potassium nitrate', 8], ['Potassium nitrate', 10], ['Anhydrous copper sulphate', 5], ['Anhydrous copper sulphate', 8], ['Copper sulphate crystals', 10], ['Ammonium chloride', 8]].map(([solid, m]) => ({ set: { solid, m }, do: ['Mix and stir'], wait: 4 })),
    viva: [
      ['What is enthalpy of dissolution?', 'The change in enthalpy when one mole of a substance dissolves in so much solvent that more solvent makes no difference.'],
      ['How can the solubility be judged from ΔH?', 'If ΔH is positive, the solubility rises with temperature.'],
      ['How is the enthalpy of hydration of copper sulphate found?', 'By Hess\'s law: −66.5 − 11.7 = −78.2 kJ/mol.'],
    ],
  }),
  calorimeter({
    id: 'c12a-8',
    aim: 'Find the enthalpy of neutralisation of acids by sodium hydroxide.',
    needs: ['1.0 M hydrochloric, nitric and acetic acid', '1.0 M sodium hydroxide', 'Insulated calorimeter with stirrer', 'Thermometer read to 0.1 °C', 'Measuring cylinders'],
    idea: 'For a strong acid and a strong base the reaction is always H⁺ + OH⁻ → H₂O, with ΔH = −57.1 kJ/mol. A weak acid needs some heat to break up into ions, so less heat is given out. Here q = (total mass × 4.18 + 30) × rise, and 1 mL weighs 1 g.',
    steps: ['Choose the acid and the volume. The same volume of 1.0 M base is used.', 'Read the temperature of the acid. The base is at the same temperature.', 'Pour in the base quickly, stir and read the highest temperature.', 'Take two volumes for hydrochloric acid and for acetic acid, and one for nitric acid.', 'Work out the heat for each mole of water formed.'],
    care: ['Both solutions must be at the same temperature before mixing.', 'Pour quickly but do not splash. Both solutions harm the eyes.', 'Rinse the calorimeter between runs.'],
    inputs: [{ key: 'acid', label: 'Acid', options: Object.keys(acids) }, { key: 'v', label: 'Volume of acid and of base', min: 50, max: 100, step: 10, unit: 'mL' }], begin: () => ({ acid: 'Hydrochloric acid', v: 50 }),
    warmth: s => acids[s.acid] * s.v, load: s => 2 * s.v * 4.18, notes: s => [`${s.v} mL of 1.0 M acid + ${s.v} mL of 1.0 M NaOH`, `Water formed: ${(s.v / 1000).toFixed(3)} mol`],
    rise: [{ key: 'H', label: 'Heat per mole of water', unit: 'kJ', calc: q => ((2 * q.v * 4.18 + CUP) * (q.T2 - q.T1)) / q.v, dp: 1 }], unique: true, rows: 5,
    results: [
      { ask: 'Heat of neutralisation of hydrochloric acid', unit: 'kJ/mol', from: rows => mean(rows.filter(q => q.acid === 'Hydrochloric acid').map(q => q.H)), true: () => 57.1, tol: 0.03 },
      { ask: 'Hydrochloric and nitric acid give the same heat because', pick: ['They have the same molar mass', 'The reaction is H⁺ + OH⁻ in both', 'Both are used in the same volume'], answer: () => 'The reaction is H⁺ + OH⁻ in both' },
    ],
    why: 'The heat per mole of water does not depend on the volume or on which strong acid you use. Acetic acid gives about 2 kJ less, because some heat is used to ionise it. Larger volumes give a temperature rise that is only slightly higher, since both the heat and the mass double.',
    trials: [['Hydrochloric acid', 60], ['Hydrochloric acid', 100], ['Nitric acid', 100], ['Acetic acid', 80], ['Acetic acid', 100]].map(([acid, v]) => ({ set: { acid, v }, do: ['Mix and stir'], wait: 4 })),
    viva: [
      ['Define enthalpy of neutralisation.', 'The enthalpy change when one mole of H⁺ ions reacts with one mole of OH⁻ ions in dilute solution.'],
      ['How much heat is given by 1 mol of H₂SO₄ with excess NaOH?', 'About 2 × 57.1 = 114.2 kJ, because it gives two moles of H⁺.'],
      ['Why is the value for ammonia with HCl less than 57.1 kJ/mol?', 'Ammonia is a weak base, and some heat is used to ionise it.'],
    ],
  }),
  calorimeter({
    id: 'c12a-9',
    aim: 'Find the heat given out when acetone and chloroform are mixed, and link it to the hydrogen bond between them.',
    needs: ['Dry acetone and dry chloroform', 'Insulated calorimeter with stirrer', 'Thermometer read to 0.1 °C', 'Burettes or measuring cylinders', 'Fume cupboard'],
    idea: 'Neither liquid has hydrogen bonds of its own. When they are mixed, the hydrogen of CHCl₃ is attracted to the oxygen of (CH₃)₂CO and heat is given out. In all mixtures here there is 0.25 mol of liquid. Heat = (contents + 30) × rise. The specific heats are 0.96 J/g °C for chloroform and 2.16 J/g °C for acetone.',
    steps: ['Choose how much of the 0.25 mol is acetone.', 'Read the temperature, mix, stir and read the highest temperature.', 'Repeat for at least five mixtures.', 'Draw the graph of heat against the fraction of acetone and find where it is highest.'],
    care: ['Chloroform vapour is harmful and may cause cancer. Work in a fume cupboard and wear gloves.', 'Acetone catches fire easily. No flames nearby.', 'Never mix chloroform and acetone with a base such as sodium hydroxide. The reaction can be violent. Put the waste in the halogen bottle.'],
    inputs: [{ key: 'x', label: 'Fraction of acetone', min: 0.1, max: 0.9, step: 0.1 }], begin: r => ({ x: 0.2, h: r(1800, 2000, 20) }),
    warmth: s => 0.25 * 4 * s.h * s.x * (1 - s.x), load: s => 0.25 * (s.x * 58.1 * 2.16 + (1 - s.x) * 119.4 * 0.96), notes: s => [`Acetone: ${(0.25 * s.x).toFixed(3)} mol, ${(0.25 * s.x * 58.1).toFixed(1)} g`, `Chloroform: ${(0.25 * (1 - s.x)).toFixed(3)} mol, ${(0.25 * (1 - s.x) * 119.4).toFixed(1)} g`],
    rise: [{ key: 'q', label: 'Heat given out', unit: 'J', calc: q => (0.25 * (q.x * 58.1 * 2.16 + (1 - q.x) * 119.4 * 0.96) + CUP) * (q.T2 - q.T1), dp: 0 }], unique: true, rows: 5, graph: { x: 'x', y: 'q', fit: 'smooth' },
    results: [
      { ask: 'Heat given out by the mixture of equal moles', unit: 'J', from: rows => rows.find(q => q.x === 0.5)?.q, true: s => 0.25 * s.h, tol: 0.04 },
      { ask: 'Heat is given out because', pick: ['Hydrogen bonds form between the two', 'Acetone burns', 'Chloroform breaks up'], answer: () => 'Hydrogen bonds form between the two' },
    ],
    why: 'The heat is greatest for equal moles, which fits one molecule of chloroform joined to one of acetone. The attraction also makes the volume and the vapour pressure lower than expected, so this pair deviates negatively from Raoult\'s law. Only part of the molecules are paired, so the bond itself is stronger than this heat suggests.',
    trials: [0.2, 0.4, 0.5, 0.6, 0.8].map(x => ({ set: { x }, do: ['Mix and stir'], wait: 4 })),
    viva: [
      ['Which hydrogen forms the bond?', 'The hydrogen of CHCl₃. Three chlorine atoms pull electrons away from carbon and leave it slightly positive.'],
      ['Does this mixture boil at a higher or a lower temperature than expected?', 'Higher. It forms an azeotrope with a maximum boiling point.'],
      ['Why must the liquids be dry?', 'Water forms hydrogen bonds with acetone and would add its own heat.'],
    ],
  }),
  {
    id: 'c12a-10',
    aim: 'Study how the potential of a zinc-copper cell changes with the concentration of the copper ions.',
    needs: ['Zinc strip in 1.0 M zinc sulphate', 'Copper strip', 'Copper sulphate of 1.0 M and dilutions down to 0.001 M', 'Salt bridge', 'Voltmeter of high resistance, read to 1 mV'],
    idea: 'Zn + Cu²⁺ → Zn²⁺ + Cu. The Nernst equation gives E = E° − (0.0595/n) log([Zn²⁺]/[Cu²⁺]) at 27 °C. With [Zn²⁺] = 1 M, E is a straight line against log[Cu²⁺], with slope 0.0595/n and height E° at log = 0.',
    steps: ['Choose the concentration of copper sulphate.', 'Put in the salt bridge and wait for a steady reading.', 'Read the voltmeter.', 'Repeat for at least five concentrations, from the weakest to the strongest.', 'Use the graph to find E° and n.'],
    care: ['Clean the strips with sandpaper just before use.', 'Take out the salt bridge between readings.', 'Rinse the copper strip when you change the solution.'],
    setup: () => ({ c: '0.001', on: false, t: 0 }),
    controls: [{ key: 'c', label: 'Copper sulphate (M)', options: ['0.001', '0.005', '0.01', '0.05', '0.1', '0.5', '1'] }, { label: 'Put in the salt bridge', act: s => { s.on = true; s.t = 0; }, when: s => !s.on }, { label: 'Take it out', act: s => { s.on = false; }, when: s => s.on }],
    change: s => { s.on = false; }, tick: (s, dt) => { if (s.on) s.t = Math.min(2, s.t + dt); },
    draw: (k, s) => {
      const blue = mix('#e6f1f6', '#3f9ade', (3 + Math.log10(+s.c)) / 3);
      k.bench(); k.beaker(200, 406, 170, 170, { level: 0.7, liquid: '#e6eff2' }); k.beaker(520, 406, 170, 170, { level: 0.7, liquid: blue, alpha: 1 });
      k.wire([[160, 220], [160, 80], [270, 80]]); k.wire([[450, 80], [560, 80], [560, 220]]); k.rect(148, 210, 24, 160, { fill: '#a9b3bd' }); k.rect(548, 210, 24, 160, { fill: k.C.copper });
      if (s.on) { k.poly([[240, 350], [240, 200], [480, 200], [480, 350]], { w: 20 }); k.poly([[240, 350], [240, 200], [480, 200], [480, 350]], { w: 16, color: '#efe7c9' }); k.text('Salt bridge', 360, 172, { align: 'center' }); }
      k.rect(270, 40, 180, 90, { fill: '#e7ebef', r: 8 }); k.digital(360, 76, s.on ? cellE(s).toFixed(3) : '0.000', 'V', { width: 130 }); k.text('Voltmeter', 360, 112, { align: 'center', size: 15 });
      k.text('Zinc', 138, 214, { align: 'right' }); k.text('Copper', 584, 214); k.text('1.0 M ZnSO₄', 200, 428, { align: 'center' }); k.text(`${s.c} M CuSO₄`, 520, 428, { align: 'center' });
    },
    columns: [
      { key: 'c', label: '[Cu²⁺]', unit: 'M', from: s => s.c }, { key: 'E', label: 'Cell potential', unit: 'V', read: s => +cellE(s).toFixed(3), tol: 0.001, when: s => (s.on && s.t >= 2) || 'Put in the salt bridge and wait for a steady reading.' },
      { key: 'L', label: 'log[Cu²⁺]', calc: q => Math.log10(+q.c), dp: 2 },
    ],
    unique: true, rows: 5, graph: { x: 'L', y: 'E', fit: 'line' },
    results: [
      { ask: 'Standard potential E° of the cell', unit: 'V', from: (rows, fitted) => fitted.c, true: () => 1.1, tol: 0.01 },
      { ask: 'Number of electrons n in the cell reaction', from: (rows, fitted) => 0.0595 / fitted.m, true: () => 2, tol: 0.04 },
      { ask: 'When the copper solution is diluted, the cell potential', pick: ['Rises', 'Falls', 'Stays the same'], answer: () => 'Falls' },
    ],
    why: 'Cu²⁺ is used up in the reaction, so less of it gives a weaker push and a lower potential. The change is small, about 30 mV for ten times the dilution. In real solutions the ions disturb each other, so the slope is a little different above 0.1 M.',
    trials: ['0.001', '0.005', '0.01', '0.1', '1'].map(c => ({ set: { c }, do: ['Put in the salt bridge'], wait: 3 })),
    viva: [
      ['What does the salt bridge do?', 'It completes the circuit and keeps both solutions electrically neutral.'],
      ['Which electrode is the anode?', 'Zinc. It is oxidised, and it is the negative terminal of the cell.'],
      ['What is the cell potential at equilibrium?', 'Zero.'],
    ],
  },
  chroma({
    id: 'c12a-11', samples: s => plants[s.sample], spots: pigments, look: (s, n) => pigments[n].color, hint: s => (s.t ? `Time: ${Math.round(s.t)} minutes` : 'The extract is on the start line.'),
    aim: 'Separate the pigments of leaves and flowers by paper chromatography and find their Rf values.',
    needs: ['Extracts of leaves and petals in acetone', 'Strips of Whatman No. 1 paper', 'Jar with lid', 'Petroleum ether with a little acetone as solvent', 'Fine capillary tube', 'Pencil and scale'],
    idea: 'As the solvent climbs the paper, it carries each pigment along. A pigment that dissolves well in the solvent and holds weakly to the paper goes farther. Rf = distance of the spot ÷ distance of the solvent front. It is fixed for a given pigment, paper, solvent and temperature.',
    steps: ['Choose an extract and let the solvent rise for at least 30 minutes.', 'Choose a spot, and read the distance of the solvent front and of the middle of the spot.', 'Read every spot on the strip.', 'Repeat with other extracts until you have at least eight spots.', 'Compare the Rf of the same pigment from different plants.'],
    care: ['Draw the start line with a pencil. Ink would travel too.', 'Keep the start line above the solvent.', 'Close the jar, and mark the solvent front as soon as you take the strip out.', 'The solvents catch fire easily.'],
    begin: () => ({ sample: 'Spinach leaf', spot: 'Carotene' }), inputs: [{ key: 'sample', label: 'Extract', options: Object.keys(plants) }, { key: 'spot', label: 'Read the spot of', options: Object.keys(pigments) }], rows: 8,
    results: [
      { ask: 'Rf of chlorophyll a (mean)', from: rows => Rf(rows, 'Chlorophyll a'), true: () => 0.59, tol: 0.04 },
      { ask: 'Which pigment holds most strongly to the paper?', pick: Object.keys(pigments), answer: () => 'Anthocyanin' },
      { ask: 'Two spots from different plants are probably the same pigment if they have', pick: ['The same distance from the start', 'The same Rf and colour', 'The same size'], answer: () => 'The same Rf and colour' },
    ],
    why: 'Carotene has no polar groups and travels almost with the solvent. Anthocyanin has many OH groups and holds to the wet paper. The same pigment has the same Rf in every extract, even though the solvent front is not equally high on every strip.',
    trials: Object.entries(plants).flatMap(([sample, list]) => list.map((spot, i) => ({ set: i ? { spot } : { sample, spot }, do: i ? [] : run30, wait: 1.6 }))),
    viva: [
      ['Which phase is fixed in paper chromatography?', 'The water held in the paper. The solvent is the moving phase.'],
      ['Can Rf be greater than 1?', 'No. A spot cannot travel farther than the solvent.'],
      ['Why does the jar need a lid?', 'The vapour keeps the paper from drying, so the solvent rises evenly.'],
    ],
  }),
  chroma({
    id: 'c12a-12', samples: s => (s.sample === 'Mixture X' ? s.x : Object.keys(ions)), spots: ions, look: (s, n) => (s.spray === 'Rubeanic acid and ammonia' ? ions[n].color : null), hint: s => (s.spray === 'No spray' ? 'The spots cannot be seen yet.' : 'Sprayed and dried strip'),
    aim: 'Separate and identify the two metal ions in a mixture by paper chromatography.',
    needs: ['Mixture X of two metal salts', 'Known solutions of Ni²⁺, Co²⁺, Cu²⁺ and Fe³⁺', 'Whatman No. 1 paper', 'Acetone, hydrochloric acid and water as solvent', 'Rubeanic acid spray and ammonia vapour', 'Jar, capillary and scale'],
    idea: 'Metal ions travel at different speeds because their chloro complexes dissolve in acetone to different degrees. The dilute ions can hardly be seen, so the dry strip is sprayed with a reagent that gives coloured compounds. Rf and colour together identify each ion.',
    steps: ['Take mixture X and let the solvent rise for at least 30 minutes.', 'Spray the strip to show the spots, and read the ones that are there.', 'Run the four known ions in the same way and read their Rf values.', 'Compare the Rf values and name the two ions in X.'],
    care: ['Spray in a fume cupboard and wear gloves. Nickel and cobalt salts are poisonous.', 'Mark the solvent front before the paper dries.', 'Use small spots. Large ones run into each other.'],
    begin: r => { const all = Object.keys(ions), i = r(0, 3, 1), j = (i + r(1, 3, 1)) % 4; return (mixture = { sample: 'Mixture X', spot: all[0], spray: 'No spray', x: [all[i], all[j]] }); },
    inputs: [{ key: 'sample', label: 'Sample', options: ['Mixture X', 'All four known ions'] }, { key: 'spray', label: 'Spray', options: ['No spray', 'Rubeanic acid and ammonia'] }, { key: 'spot', label: 'Read the spot of', options: Object.keys(ions) }], rows: 6,
    results: [
      { ask: 'Which ion in mixture X travels farther?', pick: Object.keys(ions), answer: s => [...s.x].sort((a, b) => ions[b].Rf - ions[a].Rf)[0] },
      { ask: 'Which is the other ion in mixture X?', pick: Object.keys(ions), answer: s => [...s.x].sort((a, b) => ions[a].Rf - ions[b].Rf)[0] },
      { ask: 'Rf of copper(II) in this solvent', from: rows => Rf(rows, 'Copper, Cu²⁺'), true: () => 0.6, tol: 0.03 },
    ],
    why: 'Each spot of mixture X has the same Rf and colour as one of the known ions. Iron(III) and copper(II) form chloro complexes that acetone dissolves well, so they go far. Nickel hardly forms one and stays near the start.',
    get trials() { const known = Object.keys(ions).map((spot, i) => ({ set: i ? { spot } : { sample: 'All four known ions', spray: 'Rubeanic acid and ammonia', spot }, do: i ? [] : run30, wait: 1.6 })); return [...known, { set: { sample: 'Mixture X', get spot() { return mixture.x[0]; } }, do: run30, wait: 1.6 }, { set: { get spot() { return mixture.x[1]; } } }]; },
    viva: [
      ['Why is the strip sprayed?', 'The ions are nearly colourless on paper in such small amounts. The reagent turns them into coloured compounds.'],
      ['Why are the known ions run on the same kind of paper in the same solvent?', 'Rf depends on both, so only then can the values be compared.'],
      ['Which reagent gives a rose red spot with nickel?', 'Dimethylglyoxime with ammonia.'],
    ],
  }),
];
