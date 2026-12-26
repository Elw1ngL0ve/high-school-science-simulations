import { fit } from '../src/engine.js';

const to = (v, step) => +(Math.round(v / step) * step).toFixed(4);
// A clock that jumps ahead when a button is pressed, so that every reading can be taken in peace. rate = page seconds per real second.
const wait = (label, amount) => ({ label, act: s => { s.goal += amount; }, when: s => s.t === s.goal });
const pass = rate => (s, dt) => { s.t = Math.min(s.goal, s.t + dt * rate); };
const still = s => s.t === s.goal || 'Wait until the clock stops.';
const slope = (rows, x, y) => fit(rows.map(q => [q[x], q[y]]), 'origin')?.m ?? NaN;

// 1: wax cools to its melting point Tm, stays there for `flat` minutes while it freezes, then cools again.
const wax = s => { const a = Math.log(53 / (s.Tm - 27)) / 0.12; return s.t < a ? 27 + 53 * Math.exp(-0.12 * s.t) : s.t < a + s.flat ? s.Tm : 27 + (s.Tm - 27) * Math.exp(-0.14 * (s.t - a - s.flat)); };
// 2: expansion in 10⁻⁶ per °C of the upper and the lower metal. Bend in mm of a strip 200 mm long and 2 mm thick.
const pairs = { 'Brass and iron': [19, 12, '#c99a3b', '#7d858e'], 'Aluminium and iron': [23, 12, '#d5dbe0', '#7d858e'], 'Brass and copper': [19, 17, '#c99a3b', '#b8693d'] };
const bend = s => { const [a, b] = pairs[s.pair]; return (3 * (a - b) * 1e-6 * (s.T - 30) * 200 ** 2) / (4 * 2); };
// 3: the glass warms first (fast), the liquid after it (slowly).
const liquids = { Glycerine: [12.4, '#f3ead0'], Water: [8.6, '#b9dcee'] };
const level = s => 8 - s.glass * (1 - Math.exp(-s.t / 4)) + (liquids[s.liquid][0] + s.glass) * (1 - Math.exp(-s.t / 70)) * (1 - Math.exp(-s.t / 12));
// 4: rise in mm in a tube of radius s.bore mm
const tension = n => 0.028 + 0.044 * Math.exp(-n / 2.5), climb = s => ((2 * tension(s.n)) / (s.bore * 1e-3 * 1000 * 9.8)) * 1000;
// 5
const [NARROW, WIDE, BLACK, SHINY, STILL, FAN] = ['Tall narrow can', 'Wide shallow can', 'Black', 'Shiny', 'Still air', 'Fan on'];
const cooling = s => 0.03 * (s.shape === WIDE ? 1.8 : 1) * (s.skin === BLACK ? 1.4 : 1) * (s.air === FAN ? 2 : 1), warm = s => 27 + (s.T0 - 27) * Math.exp(-cooling(s) * s.t);
// 6: depression in mm for each gram
const [END, MIDDLE] = ['Clamped at one end, load at the free end', 'Supported at both ends, load in the middle'];
const unit = s => (s.hold === END ? 10 : 100), sag = s => s.n * unit(s) * s.soft * (s.hold === END ? 0.36 : 0.036);
// 7: areas in cm², flow in cm³/s, levels in cm
const drop = s => (s.Q ** 2 * (1 / s.a ** 2 - 1 / 16)) / 1960;

export default [
  {
    id: 'p11y-1',
    aim: 'Draw the cooling curve of molten wax and find its melting point from the curve.',
    needs: ['Paraffin wax in a boiling tube', 'Water bath and burner', 'Thermometer 0 to 100 °C', 'Stand and clamp', 'Stopwatch'],
    idea: 'Liquid wax loses heat to the room and its temperature falls. While it freezes, it gives out latent heat that makes up for the loss, so the temperature stays steady. That flat part of the curve is at the melting point.',
    steps: ['The wax is already molten at 80 °C. Read the thermometer at the start.', 'Let 1 minute pass and read again.', 'Carry on until all the wax is solid and its temperature falls again.', 'Find the flat part of your graph.'],
    care: ['Melt the wax in a water bath, never over a bare flame. Wax vapour can catch fire.', 'Keep the bulb in the middle of the wax and do not touch the glass with it.', 'Do not pull the thermometer out of solid wax. Melt the wax again first.'],
    setup: r => ({ Tm: r(52, 60, 1), flat: r(4, 6, 1), t: 0, goal: 0 }),
    controls: [wait('Let 1 minute pass', 1), { label: 'Melt the wax again', act: s => { s.t = s.goal = 0; } }],
    tick: pass(3),
    draw: (k, s) => {
      const T = wax(s), a = Math.log(53 / (s.Tm - 27)) / 0.12, solid = Math.max(0, Math.min(1, (s.t - a) / s.flat));
      k.bench(); k.stand(90, 30, 410, 240, 60); k.tube(230, 380, 250, { r: 40, level: 0.6, liquid: '#f6eed6' });
      if (solid > 0) k.inside(190, 200, 80, 182, () => { for (const x of [190, 270]) k.rect(x === 190 ? 192 : 268 - 34 * solid, 214, 34 * solid, 164, { fill: '#e6dcc0', color: null }); k.rect(192, 378 - 60 * solid, 76, 60 * solid, { fill: '#e6dcc0', color: null }); });
      k.thermometer(230, 40, 300, T, 20, 90, { step: 2, big: 10 });
      k.label('Wax', 330, 330, 262, 320); k.text(solid === 0 ? 'The wax is clear and liquid' : solid < 1 ? 'Solid is forming at the glass' : 'The wax is all solid', 230, 430, { align: 'center' });
      k.text('Close-up of the thermometer (°C)', 520, 30, { align: 'center' }); k.eyepiece(520, 150, 100, T, { step: 0.5, big: 5 }); k.clock(690, 300, s.t * 60, { dp: 0 });
    },
    columns: [
      { key: 't', label: 'Time', unit: 'min', from: s => Math.round(s.t) },
      { key: 'T', label: 'Temperature', unit: '°C', read: s => to(wax(s), 0.5), tol: 0.5, when: still },
    ],
    unique: true, rows: 12, graph: { x: 't', y: 'T', fit: 'smooth' },
    results: [
      { ask: 'Melting point of the wax', unit: '°C', from: rows => { const v = [...rows].sort((a, b) => a.t - b.t); let i = 1; for (let j = 1; j < v.length; j++) if (Math.abs(v[j].T - v[j - 1].T) < Math.abs(v[i].T - v[i - 1].T)) i = j; return (v[i].T + v[i - 1].T) / 2; }, true: s => s.Tm, tol: 0.02 },
      { ask: 'While the temperature is steady, the wax', pick: ['Loses no heat', 'Loses heat that comes from freezing', 'Takes heat from the room'], answer: () => 'Loses heat that comes from freezing' },
    ],
    why: 'The curve has two falling parts with a flat part between them. The wax loses heat all the time, but while it freezes the latent heat keeps the temperature steady. Real paraffin wax is a mixture, so its flat part slopes a little.',
    trials: Array.from({ length: 16 }, (_, i) => ({ do: i ? ['Let 1 minute pass'] : [], wait: 1 })),
    viva: [
      ['What is latent heat of fusion?', 'The heat needed to melt 1 kg of a solid at its melting point without changing the temperature.'],
      ['Why does the curve get less steep at lower temperatures?', 'The difference from room temperature is smaller, so heat is lost more slowly.'],
      ['Would more wax change the melting point?', 'No. The flat part would only last longer.'],
    ],
  },
  {
    id: 'p11y-2',
    aim: 'Observe how a bimetallic strip bends when it is heated or cooled, and explain it.',
    needs: ['Bimetallic strips of three kinds, 20 cm long and 2 mm thick', 'Clamp and stand', 'Oil bath with heater and ice', 'Thermometer', 'Millimetre scale beside the free end'],
    idea: 'Two different metals are joined along their length. When the strip is heated, the metal that expands more must become longer, so it takes the outside of the curve. The bend is proportional to the change in temperature and to the difference between the two expansions.',
    steps: ['Choose a strip. It is straight at 30 °C.', 'Set the temperature and wait for the strip to bend.', 'Read the position of the free end on the scale. Down is positive.', 'Take at least three temperatures for each strip, with one below 30 °C.', 'Compare the strips at the same temperature.'],
    care: ['Do not touch the hot strip.', 'Clamp one end tightly, so that only the bend moves the free end.', 'Look at the free end straight on.'],
    setup: () => ({ pair: 'Brass and iron', T: 30, now: 0 }),
    controls: [{ key: 'pair', label: 'Strip (upper and lower metal)', options: Object.keys(pairs) }, { key: 'T', label: 'Temperature', min: 0, max: 130, step: 10, unit: '°C' }],
    tick: (s, dt) => { const d = bend(s) - s.now; s.now = Math.abs(d) < 0.02 ? bend(s) : s.now + d * Math.min(1, dt * 4); },
    draw: (k, s) => {
      const [, , up, low] = pairs[s.pair], y = x => 190 + s.now * 6 * ((x - 120) / 380) ** 2, arc = shift => Array.from({ length: 31 }, (_, i) => { const x = 120 + (i * 380) / 30; return [x, y(x) + shift]; });
      k.bench(); k.stand(80, 60, 410); k.rect(66, 166, 62, 48, { fill: k.C.metal }); k.poly(arc(-6), { w: 11, color: up }); k.poly(arc(6), { w: 11, color: low });
      k.line(500, y(500), 536, y(500), { color: k.C.red }); k.scale(540, 70, 240, 20, -20, { vertical: true, step: 1, big: 10 }); k.text('mm', 564, 330, { align: 'center', size: 15 });
      const [a, b] = s.pair.split(' and '); k.label(a, 210, 110, 230, y(230) - 10); k.label(b[0].toUpperCase() + b.slice(1), 210, 270, 230, y(230) + 12);
      if (s.T > 30) for (const x of [180, 260, 340, 420]) k.flame(x, 406, 26 + s.T / 5); if (s.T < 30) for (const x of [180, 260, 340, 420]) k.rect(x - 14, 380, 28, 26, { fill: k.C.white, r: 4 });
      k.text(s.T > 30 ? 'Heated from below' : s.T < 30 ? 'Cooled with ice' : 'At 30 °C', 300, 432, { align: 'center' });
      k.text('Free end (mm)', 690, 70, { align: 'center' }); k.eyepiece(690, 180, 88, s.now, { step: 0.5, big: 5, down: true });
    },
    columns: [
      { key: 'pair', label: 'Strip', from: s => s.pair }, { key: 'T', label: 'Temperature', unit: '°C', from: s => s.T },
      { key: 'd', label: 'Free end', unit: 'mm', read: s => to(s.now, 0.5), tol: 0.5, when: s => s.now === bend(s) || 'Wait until the strip stops moving.' },
      { key: 'rise', label: 'Change from 30 °C', unit: '°C', calc: q => q.T - 30, dp: 0 },
    ],
    unique: true, rows: 9,
    results: [
      { ask: 'Bend of the brass and iron strip for a rise of 100 °C', unit: 'mm', from: rows => slope(rows.filter(q => q.pair === 'Brass and iron'), 'rise', 'd') * 100, true: s => bend({ ...s, pair: 'Brass and iron', T: 130 }), tol: 0.06 },
      { ask: 'When the brass and iron strip is heated, the outside of the curve is', pick: ['Brass', 'Iron', 'Either one'], answer: () => 'Brass' },
      { ask: 'Which strip would make the most sensitive thermostat?', pick: Object.keys(pairs), answer: () => 'Aluminium and iron' },
    ],
    why: 'Brass and aluminium expand more than iron, so the strip bends towards the iron when heated and away from it when cooled. The greater the difference between the two metals, the greater the bend. Thermostats and dial thermometers use this.',
    trials: Object.keys(pairs).flatMap(pair => [0, 80, 130].map(T => ({ set: { pair, T }, wait: 3 }))),
    viva: [
      ['What happens if both metals are the same?', 'Both sides grow by the same amount, so the strip only gets longer and does not bend.'],
      ['How does the strip switch off an iron?', 'When it is hot enough, the strip bends away from a contact and breaks the circuit.'],
      ['Why does a thin strip bend more than a thick one?', 'The same difference in length is spread over a smaller thickness, so the curve is sharper.'],
    ],
  },
  {
    id: 'p11y-3',
    aim: 'Observe how the level of a liquid in a flask changes from the moment the flask is heated.',
    needs: ['Flask with a stopper and a long narrow tube', 'Glycerine and coloured water', 'Trough of hot water', 'Scale fixed behind the tube', 'Stopwatch'],
    idea: 'Heat reaches the glass first and the liquid later. So the flask grows before the liquid does. After a short time the liquid warms too, and liquids expand far more than glass. The level shows the difference between the two.',
    steps: ['Choose a liquid and read its level at the start.', 'Let 5 seconds pass and read again. Do this three times.', 'Then use longer steps until the level hardly changes.', 'Repeat with the other liquid.', 'Compare the first few seconds with the rest.'],
    care: ['Leave no air bubble in the flask, because air expands much more than a liquid.', 'Take the first readings quickly. The fall lasts only a few seconds.', 'Hot water can scald you. Lower the flask gently.'],
    setup: r => ({ liquid: 'Glycerine', glass: r(1, 1.4, 0.1), t: 0, goal: 0 }),
    controls: [{ key: 'liquid', label: 'Liquid', options: Object.keys(liquids) }, wait('Let 5 seconds pass', 5), wait('Let 60 seconds pass', 60), { label: 'Start again', act: s => { s.t = s.goal = 0; } }],
    change: s => { s.t = s.goal = 0; },
    tick: (s, dt) => { s.t = Math.min(s.goal, s.t + dt * (s.goal - s.t > 6 ? 40 : 5)); },
    draw: (k, s) => {
      const color = liquids[s.liquid][1], h = level(s), y = 270 - h * 10;
      k.bench(); k.beaker(230, 406, 260, 130, { level: 0.85, liquid: '#f6cfc0' }); k.flask(230, 396, 150, { level: 0.95, liquid: color });
      k.rect(222, 20, 16, 262, { fill: k.C.white }); k.rect(224, y, 12, 390 - y - 100, { fill: color === '#b9dcee' ? '#6fb3d6' : '#d9c078', color: null }); k.scale(244, 20, 250, 0, 25, { vertical: true, step: 0.5, big: 5 }); k.text('cm', 267, 284, { size: 14, align: 'center' });
      k.label('Hot water', 96, 250, 120, 320); k.label('Narrow tube', 130, 120, 221, 120);
      k.text('Level (cm)', 520, 30, { align: 'center' }); k.eyepiece(520, 140, 92, h, { step: 0.1, big: 1, liquid: color }); k.clock(690, 280, s.t, { dp: 0 });
    },
    columns: [
      { key: 'liquid', label: 'Liquid', from: s => s.liquid }, { key: 't', label: 'Time', unit: 's', from: s => Math.round(s.t) },
      { key: 'h', label: 'Level', unit: 'cm', read: s => to(level(s), 0.1), tol: 0.1, when: still },
    ],
    unique: true, rows: 10,
    results: [
      { ask: 'In the first few seconds the level', pick: ['Rises', 'Falls', 'Does not change'], answer: () => 'Falls' },
      { ask: 'This happens because', pick: ['The liquid shrinks when heated', 'The flask warms and grows first', 'Some liquid turns to vapour'], answer: () => 'The flask warms and grows first' },
      { ask: 'Which liquid expands more for the same rise in temperature?', pick: Object.keys(liquids), answer: () => 'Glycerine' },
    ],
    why: 'The glass grows first, which leaves more room, so the level falls. Then the liquid warms and expands much more than the glass, and the level climbs far above the start. The rise you see is called the apparent expansion. The real expansion is a little more, because the flask has grown too.',
    trials: Object.keys(liquids).flatMap(liquid => [[], ...Array(3).fill(['Let 5 seconds pass']), ...Array(3).fill(['Let 60 seconds pass'])].map((go, i) => ({ set: i ? {} : { liquid }, do: go, wait: 5 }))),
    viva: [
      ['What is apparent expansion?', 'The expansion of the liquid that we see, which is less than the real one because the vessel expands as well.'],
      ['Why is the tube narrow?', 'A small change in volume then gives a large change in level.'],
      ['How is water different between 0 °C and 4 °C?', 'It shrinks when it is warmed from 0 °C to 4 °C. Its density is greatest at 4 °C.'],
    ],
  },
  {
    id: 'p11y-4',
    aim: 'Study the effect of detergent on the surface tension of water by watching the rise in a capillary tube.',
    needs: ['Clean glass capillary tube', 'Beaker of distilled water', 'Detergent solution and dropper', 'Glass rod for stirring', 'Millimetre scale and magnifier'],
    idea: 'Water climbs a narrow glass tube to a height h = 2T/(rρg). For the same tube the height is proportional to the surface tension T. So if h falls to half, the surface tension has fallen to half.',
    steps: ['Read the height in clean water first.', 'Add one drop of detergent, stir and wait for the level to settle.', 'Read the height again.', 'Repeat until more drops make little difference.', 'Compare the last height with the first.'],
    care: ['Wash the tube with water after each use. A trace of grease spoils the rise.', 'Stir slowly, so that no foam forms.', 'Measure from the flat surface of the water to the bottom of the meniscus.'],
    setup: r => { const s = { bore: r(0.4, 0.55, 0.05), n: 0 }; s.h = climb(s); return s; },
    controls: [{ label: 'Add a drop and stir', act: s => { s.n++; }, when: s => s.n < 10 }, { label: 'Start with clean water', act: s => { s.n = 0; } }],
    tick: (s, dt) => { const d = climb(s) - s.h; s.h = Math.abs(d) < 0.03 ? climb(s) : s.h + d * Math.min(1, dt * 4); },
    draw: (k, s) => {
      const y = 330 - s.h * 6;
      k.bench(); k.beaker(230, 406, 220, 130, { level: 0.62, liquid: mixed(s.n) }); k.rect(224, 70, 14, 300, { fill: k.C.white }); k.rect(226, y, 10, 368 - y, { fill: '#7dbbd9', color: null }); k.arc(231, y - 1, 5, 0, 180, { color: k.C.lead });
      k.scale(250, 78, 252, 0, 42, { vertical: true, step: 1, big: 10 }); k.text('mm', 273, 62, { size: 14, align: 'center' }); k.line(122, 330, 250, 330, { color: k.C.red, w: 1, dash: [4, 4] });
      k.label('Capillary tube', 140, 130, 223, 130); k.label('Water surface', 124, 240, 150, 328);
      k.text('Height above the water (mm)', 580, 40, { align: 'center' }); k.eyepiece(580, 170, 104, s.h, { step: 0.5, big: 5, liquid: k.C.water }); k.text(`Drops of detergent: ${s.n}`, 580, 320, { align: 'center' });
    },
    columns: [
      { key: 'n', label: 'Drops of detergent', from: s => s.n },
      { key: 'h', label: 'Height h', unit: 'mm', read: s => to(s.h, 0.5), tol: 0.5, when: s => s.h === climb(s) || 'Wait until the level settles.' },
    ],
    unique: true, rows: 6, graph: { x: 'n', y: 'h', fit: 'smooth' },
    results: [
      { ask: 'Surface tension with 6 drops ÷ surface tension of clean water', from: rows => rows.find(q => q.n === 6)?.h / rows.find(q => q.n === 0)?.h, true: () => tension(6) / tension(0), tol: 0.06 },
      { ask: 'Detergent makes the surface tension of water', pick: ['Greater', 'Smaller', 'No different'], answer: () => 'Smaller' },
    ],
    why: 'Detergent molecules collect at the surface and weaken the pull between water molecules there. The first drops have the greatest effect. Later the surface is full, so more drops change little. With less surface tension, water wets cloth and reaches into the dirt.',
    trials: [0, 1, 2, 3, 4, 5, 6].map(n => ({ do: n ? ['Add a drop and stir'] : [], wait: 4 })),
    viva: [
      ['What is surface tension?', 'The force along each metre of a line in the liquid surface. Its unit is N/m.'],
      ['Why does mercury go down in a glass tube?', 'Its molecules pull each other more than glass does, so the angle of contact is more than 90°.'],
      ['How does hot water help in washing?', 'Surface tension falls as the temperature rises, so hot water wets cloth better.'],
    ],
  },
  {
    id: 'p11y-5',
    aim: 'Study what affects the rate at which a hot liquid loses heat.',
    needs: ['Two cans of equal volume: tall and narrow, wide and shallow', 'Black and shiny coats', 'Thermometer', 'Table fan', 'Hot water', 'Stopwatch'],
    idea: "A body loses heat by radiation from its surface and by air moving over it. The loss is faster with a larger surface, a dull black surface, moving air and a greater difference from the room. Newton's law of cooling says that the rate is proportional to this difference when it is not too large.",
    steps: ['Set all five conditions and read the starting temperature.', 'Let 5 minutes pass and read again. Write down both readings.', 'Start again with only one condition changed.', 'Repeat until you have tested the shape, the coat, the air and the starting temperature.', 'Compare the fall in temperature of pairs that differ in one thing only.'],
    care: ['Change one thing at a time, or you will not know what made the difference.', 'Use the same volume of water each time.', 'Stir gently before each reading. Hot water can scald you.'],
    setup: () => ({ shape: NARROW, skin: BLACK, air: STILL, T0: 80, t: 0, goal: 0 }),
    controls: [
      { key: 'shape', label: 'Can', options: [NARROW, WIDE] }, { key: 'skin', label: 'Coat', options: [BLACK, SHINY] }, { key: 'air', label: 'Air', options: [STILL, FAN] },
      { key: 'T0', label: 'Fill with water at', min: 50, max: 90, step: 10, unit: '°C' }, { ...wait('Let 5 minutes pass', 5), when: s => s.goal === 0 }, { label: 'Fill again', act: s => { s.t = s.goal = 0; } },
    ],
    change: s => { s.t = s.goal = 0; },
    tick: pass(2.5),
    draw: (k, s) => {
      const [w, h] = s.shape === WIDE ? [230, 110] : [120, 210], fill = s.skin === BLACK ? '#33383f' : '#d5dbe0', T = warm(s);
      k.bench(); k.rect(230 - w / 2, 408 - h, w, h, { fill, r: 4 }); k.thermometer(230, 60, 330 - (s.shape === WIDE ? 0 : 60), T, 20, 95, { step: 5, big: 20 }); k.rect(221, 408 - h + 8, 18, h - 16, { fill, color: null });
      for (const d of [-0.3, 0.3]) k.line(230 + w * d, 400 - h, 230 + w * d, 372 - h, { color: k.C.soft, w: 1.5, dash: [5, 5] });
      if (s.air === FAN) { k.circle(420, 330, 34, { fill: k.C.glass }); for (let i = 0; i < 3; i++) k.ellipse(420 + 16 * Math.cos(k.rad(i * 120 + s.t * 400)), 330 + 16 * Math.sin(k.rad(i * 120 + s.t * 400)), 15, 6, { angle: i * 120 + s.t * 400, fill: k.C.soft }); k.line(420, 364, 420, 408, { w: 6, color: k.C.metal }); k.text('Fan', 420, 428, { align: 'center' }); }
      k.text('At the start (°C)', 470, 30, { align: 'center' }); k.eyepiece(470, 126, 76, s.T0, { step: 0.5, big: 5 }); k.text('Now (°C)', 670, 30, { align: 'center' }); k.eyepiece(670, 126, 76, T, { step: 0.5, big: 5 }); k.clock(670, 290, s.t * 60, { dp: 0 });
    },
    columns: [
      { key: 'shape', label: 'Can', from: s => s.shape }, { key: 'skin', label: 'Coat', from: s => s.skin }, { key: 'air', label: 'Air', from: s => s.air },
      { key: 'T1', label: 'Start', unit: '°C', read: s => s.T0, tol: 0.5, when: s => (s.goal === 5 && s.t === 5) || 'Let 5 minutes pass first.' },
      { key: 'T2', label: 'After 5 min', unit: '°C', read: s => to(warm(s), 0.5), tol: 0.5 },
      { key: 'fall', label: 'Fall', unit: '°C', calc: q => q.T1 - q.T2, dp: 1 },
    ],
    rows: 5,
    results: [
      { ask: 'With everything else equal, the shiny can cools', pick: ['Faster than the black can', 'Slower than the black can', 'Just as fast'], answer: () => 'Slower than the black can' },
      { ask: 'The fan makes the water cool', pick: ['Faster', 'Slower', 'Just as fast'], answer: () => 'Faster' },
      { ask: 'Water that starts hotter loses heat', pick: ['Faster', 'Slower', 'Just as fast'], answer: () => 'Faster' },
    ],
    why: 'A large surface, a black coat, moving air and a high starting temperature all make cooling faster. A steel flask is shiny and closed for the opposite reasons. The fall in 5 minutes is nearly proportional to the difference from the room, as Newton said.',
    trials: [{}, { shape: WIDE }, { shape: NARROW, skin: SHINY }, { skin: BLACK, air: FAN }, { air: STILL, T0: 60 }].map(set => ({ set: { ...set, T0: set.T0 ?? 80 }, do: ['Let 5 minutes pass'], wait: 3 })),
    viva: [
      ['Why are cooking pots black outside and shiny inside a flask?', 'Black surfaces take in and give out heat well, so pots heat fast. Shiny surfaces give out little, so the flask stays hot.'],
      ['Why is tea in a saucer ready to drink sooner?', 'Its surface is larger, so it loses heat faster by evaporation and to the air.'],
      ["When does Newton's law of cooling hold?", 'When the difference from the surroundings is small, about 30 °C or less, or when the air moves steadily.'],
    ],
  },
  {
    id: 'p11y-6',
    aim: 'Study how far a loaded metre scale bends when it is clamped at one end, and when it is supported at both ends.',
    needs: ['Wooden metre scale', 'Clamp and two knife edges', 'Slotted weights of 10 g and 100 g with hangers', 'Pin and millimetre scale to read the bend'],
    idea: 'A beam bends until the elastic forces inside it balance the load. As long as the bend is small, the depression is proportional to the load. For the same length and load, a beam clamped at one end bends 16 times as far as one held at both ends.',
    steps: ['Choose how to hold the scale. The pointer is at zero with no load.', 'Add weights one by one and read the depression each time.', 'Take five readings, then change the way it is held and take five more.', 'Work out the depression for each 100 g in both cases.'],
    care: ['Add weights gently, so that the scale does not swing.', 'Do not load the scale so much that it stays bent.', 'The weights are 10 g each at the free end and 100 g each in the middle.'],
    setup: r => ({ hold: END, n: 0, soft: r(0.9, 1.1, 0.02) }),
    controls: [{ key: 'hold', label: 'Hold the scale', options: [END, MIDDLE] }, { key: 'n', label: 'Number of weights', min: 0, max: 6, step: 1 }],
    change: (s, key) => { if (key === 'hold') s.n = 0; },
    draw: (k, s) => {
      const y = sag(s) * 3, end = s.hold === END, f = u => (end ? (u * u * (3 - u)) / 2 : 1 - Math.abs(2 * u - 1) ** 2 * (1.5 - 0.5 * Math.abs(2 * u - 1))), pts = Array.from({ length: 41 }, (_, i) => [70 + i * 11, 150 + y * f(i / 40)]), x = end ? 510 : 290;
      k.bench(); if (end) { k.rect(30, 158, 50, 252, { fill: k.C.wood }); k.rect(36, 126, 46, 20, { fill: k.C.metal }); } else for (const q of [70, 510]) k.poly([[q, 156], [q - 22, 410], [q + 22, 410]], { close: true, fill: k.C.wood });
      k.poly(pts, { w: 13, color: k.C.lead }); k.poly(pts, { w: 10, color: '#f0d9a6' });
      k.line(x, 156 + y, x, 230 + y, { w: 1.5 }); for (let i = 0; i < s.n; i++) k.rect(x - 24, 232 + y - i * 10, 48, 9, { fill: k.C.brass, w: 1 });
      k.text(`${s.n} × ${unit(s)} g`, x - 34, 226 + y, { align: 'right' }); k.text(end ? 'Clamped end' : 'Knife edge', end ? 100 : 100, 300, {}); k.line(x, 150 + y, x + 34, 150 + y, { color: k.C.red });
      k.text('Depression (mm)', 670, 60, { align: 'center' }); k.eyepiece(670, 180, 100, sag(s), { step: 0.5, big: 5, down: true, min: 0 });
    },
    columns: [
      { key: 'hold', label: 'Held', from: s => s.hold }, { key: 'm', label: 'Load', unit: 'g', from: s => s.n * unit(s) },
      { key: 'y', label: 'Depression', unit: 'mm', read: s => to(sag(s), 0.5), tol: 0.5, when: s => s.n > 0 || 'Put on a weight first.' },
      { key: 'per', label: 'For each 100 g', unit: 'mm', calc: q => (100 * q.y) / q.m, dp: 1 },
    ],
    unique: true, rows: 10,
    results: [
      { ask: 'Depression for 100 g at the free end of the clamped scale', unit: 'mm', from: rows => 100 * slope(rows.filter(q => q.hold === END), 'm', 'y'), true: s => 36 * s.soft, tol: 0.03 },
      { ask: 'Depression for 100 g in the middle of the supported scale', unit: 'mm', from: rows => 100 * slope(rows.filter(q => q.hold === MIDDLE), 'm', 'y'), true: s => 3.6 * s.soft, tol: 0.05 },
      { ask: 'When the load is doubled, the depression is', pick: ['The same', 'Doubled', 'Four times as large'], answer: () => 'Doubled' },
    ],
    why: 'In both cases the depression is proportional to the load. The clamped scale bends much more, so a balcony needs a stronger beam than a bridge of the same length. Here the free length is 80 cm and the supported length 94 cm, so the ratio is 10 and not 16.',
    trials: [END, MIDDLE].flatMap(hold => [1, 2, 3, 4, 6].map((n, i) => ({ set: i ? { n } : { hold, n } }))),
    viva: [
      ['How does the depression depend on the length of the beam?', 'It is proportional to the cube of the length, so doubling the length makes it 8 times as large.'],
      ['Why are beams made with more depth than width?', 'The depression is inversely proportional to the cube of the depth, so a deep beam bends far less.'],
      ['What does the bend tell about the material?', "A larger Young's modulus means a stiffer material and a smaller depression."],
    ],
  },
  {
    id: 'p11y-7',
    aim: 'Show that the pressure in a flowing liquid falls where its speed is greater.',
    needs: ['Horizontal glass tube with a wide and a narrow part', 'Two upright tubes to show the pressure', 'Water supply with a valve', 'Measuring cylinder and stopwatch for the flow'],
    idea: "The same volume of water passes every part each second, so it moves faster where the tube is narrow: a₁v₁ = a₂v₂. Bernoulli's equation for a level tube is P + ½ρv² = constant, so the pressure is lower there. The height of water in an upright tube shows the pressure: h₁ − h₂ = Q²(1/a₂² − 1/a₁²)/(2g).",
    steps: ['Set the flow with the valve.', 'Read the level in the tube above the wide part and in the tube above the narrow part.', 'Repeat for at least five flows.', 'Use the slope of the graph of h₁ − h₂ against Q² to find the narrow area.'],
    care: ['Keep the tube level.', 'Let all air bubbles out before you read.', 'Open the valve slowly. This page leaves out friction, so a real tube also loses a little pressure along its length.'],
    setup: r => ({ a: r(1, 1.5, 0.05), Q: 60 }),
    controls: [{ key: 'Q', label: 'Flow Q', min: 0, max: 140, step: 10, unit: 'cm³/s' }],
    draw: (k, s) => {
      const h2 = 24 - drop(s), w = 18 * Math.sqrt(s.a / 4) * 2, y = 350, water = { fill: '#8cc4e0', color: null }, H = q => 332 - q * 11;
      k.rect(134, H(24), 12, 332 - H(24), water); k.rect(334, H(h2), 12, y - H(h2), water);
      k.poly([[30, y - 24], [230, y - 24], [280, y - w / 2], [410, y - w / 2], [460, y - 24], [500, y - 24], [500, y + 24], [460, y + 24], [410, y + w / 2], [280, y + w / 2], [230, y + 24], [30, y + 24]], { close: true, fill: '#8cc4e0' });
      for (const x of [140, 340]) { const top = x === 140 ? y - 24 : y - w / 2; k.line(x - 7, 30, x - 7, top); k.line(x + 7, 30, x + 7, top); }
      if (s.Q) { k.arrow(80, y, 80 + s.Q * 0.35 + 12, y, { color: k.C.white, w: 3 }); k.arrow(290, y, Math.min(405, 290 + (s.Q * 1.1) / s.a + 12), y, { color: k.C.white, w: 3 }); }
      k.text('Wide part, 4.00 cm²', 40, 400); k.text('Narrow part', 345, 400, { align: 'center' }); k.text('1', 140, 16, { align: 'center', bold: true }); k.text('2', 340, 16, { align: 'center', bold: true });
      k.text('Level 1 (cm)', 640, 18, { align: 'center' }); k.eyepiece(640, 116, 82, 24, { step: 0.1, big: 1, liquid: k.C.water }); k.text('Level 2 (cm)', 640, 228, { align: 'center' }); k.eyepiece(640, 326, 82, h2, { step: 0.1, big: 1, liquid: k.C.water });
    },
    columns: [
      { key: 'Q', label: 'Flow Q', unit: 'cm³/s', from: s => s.Q },
      { key: 'h1', label: 'Level 1', unit: 'cm', read: () => 24, tol: 0.1 }, { key: 'h2', label: 'Level 2', unit: 'cm', read: s => to(24 - drop(s), 0.1), tol: 0.1 },
      { key: 'Q2', label: 'Q²', unit: 'cm⁶/s²', calc: q => q.Q ** 2, dp: 0 }, { key: 'd', label: 'h₁ − h₂', unit: 'cm', calc: q => q.h1 - q.h2, dp: 1 },
    ],
    unique: true, rows: 5, graph: { x: 'Q2', y: 'd', fit: 'origin' },
    results: [
      { ask: 'Area of the narrow part', unit: 'cm²', from: (rows, line) => 1 / Math.sqrt(1960 * line.m + 1 / 16), true: s => s.a, tol: 0.03 },
      { ask: 'Where the water moves faster, its pressure is', pick: ['Higher', 'Lower', 'The same'], answer: () => 'Lower' },
    ],
    why: 'Water speeds up as it enters the narrow part, so something must push it forward: the higher pressure behind it. The pressure difference grows with the square of the flow. A flow meter, a paint sprayer and the wing of an aircraft all use this.',
    trials: [60, 80, 100, 120, 140].map(Q => ({ set: { Q } })),
    viva: [
      ["What must be true for Bernoulli's equation to hold?", 'The flow is steady, the liquid does not compress and friction can be ignored.'],
      ['Why do two sheets of paper move together when you blow between them?', 'The moving air has a lower pressure than the still air outside.'],
      ['Which law gives a₁v₁ = a₂v₂?', 'Conservation of mass, for a liquid that does not compress.'],
    ],
  },
];
// Detergent makes the water slightly cloudy.
function mixed(n) { return ['#b9dcee', '#bcdcec', '#c0dcea', '#c4dde9', '#c8dee8', '#cbdfe7', '#cfe0e6', '#d2e1e6', '#d5e2e6', '#d8e3e6', '#dbe4e6'][n]; }
