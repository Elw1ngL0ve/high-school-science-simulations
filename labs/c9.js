const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const CLEAR = '#d3e9f4';

// c9-1: what each substance makes when stirred into water.
const kinds = { true: { color: CLEAR, hide: 0.2 }, colloid: { color: '#eceadf', hide: 0.86 }, suspension: { color: '#c9b79a', hide: 1 } };
const samples = {
  'Common salt': ['true'], Sugar: ['true'], Alum: ['true'], Soil: ['suspension', '#9a7448'], 'Chalk powder': ['suspension', '#e4e0d4'], 'Fine sand': ['suspension', '#cdb383'],
  Starch: ['colloid'], 'Egg albumin': ['colloid', '#f0ecd0'], 'Milk, a few drops': ['colloid', '#f5f3ec'], 'Sample X': [],
};
const kindOf = s => samples[s.sample][0] ?? s.x;
const colorOf = s => samples[s.sample][1] ?? kinds[kindOf(s)].color;
const names = { true: 'True solution', colloid: 'Colloid', suspension: 'Suspension' };

// c9-2: the method that suits each mixture, and what it shows.
const jobs = {
  'Oil and water': ['Separating funnel', 'Water runs out below, oil stays in the funnel'],
  'Black ink': ['Paper chromatography', 'Spots of different colours on the paper'],
  'Ammonium chloride and salt': ['Sublimation', 'White solid on the cool funnel and white solid left in the dish'],
  'Muddy water': ['Alum', 'Mud settles in clumps under clear water'],
};
const minutes = { 'Separating funnel': 5, 'Paper chromatography': 30, Sublimation: 10, Alum: 30 };
const dyes = [['#e3b41f', 0.86], ['#c8324b', 0.64], ['#2f6fd0', 0.42], ['#2f8f5b', 0.2]];
const suits = s => jobs[s.mix][0] === s.method;
const oily = s => s.mix === 'Oil and water';
const WATER = 60, OIL = 40;
// Paints a mixture that is standing in a vessel w wide with its bottom at y.
const standing = (k, s, x, y, w, h) => {
  if (oily(s)) { k.rect(x - w / 2, y - h * 0.6, w, h * 0.6, { fill: k.C.water, color: null }); k.rect(x - w / 2, y - h, w, h * 0.4, { fill: k.C.yellow, color: null, alpha: 0.8 }); }
  else if (s.mix === 'Ammonium chloride and salt') k.poly([[x - w / 2, y], [x - w * 0.2, y - h * 0.35], [x + w * 0.2, y - h * 0.35], [x + w / 2, y]], { close: true, fill: '#eef0f2', w: 1 });
  else k.rect(x - w / 2, y - h, w, h, { fill: s.mix === 'Black ink' ? '#2a2c3a' : '#a07c50', color: null });
};

// c9-3: what happens in the flask.
const mixes = {
  'Barium chloride + sodium sulphate': { a: CLEAR, b: CLEAR, end: '#f4f5f2', solid: '#ffffff', seen: 'White solid forms', extra: 0 },
  'Copper sulphate + sodium hydroxide': { a: '#5fb0e6', b: CLEAR, end: '#a9cdea', solid: '#5f9fe0', seen: 'Blue solid forms', extra: 1.37 },
  'Sodium carbonate + hydrochloric acid': { a: CLEAR, b: CLEAR, end: CLEAR, gas: true, seen: 'Bubbles of gas', extra: 0.62 },
};
const m1 = s => +(s.flask + mixes[s.reaction].extra + (s.cork === 'Cork in' ? 8.42 : 0)).toFixed(2);
const m2 = s => +(m1(s) - (mixes[s.reaction].gas && s.cork === 'No cork' ? s.gas * s.p : 0)).toFixed(2);

export default [
  {
    id: 'c9-1',
    aim: 'Stir common substances into water and sort the mixtures into true solutions, suspensions and colloids.',
    needs: ['Salt, sugar and alum', 'Soil, chalk powder and fine sand', 'Starch, egg albumin and milk', 'Beakers, glass rod and a card with a cross', 'Torch and dark box', 'Funnel, filter paper and test tube'],
    idea: 'The size of the particles decides how a mixture behaves. In a true solution they are smaller than 1 nm, in a colloid about 1 to 1000 nm, and in a suspension larger still. Larger particles scatter light, and only those of a suspension are big enough to settle or to be stopped by filter paper.',
    steps: ['Choose a substance and stir it into water.', 'Look at the cross through the beaker straight away.', 'Shine the torch and look for the path of the beam inside the liquid.', 'Filter some of it, and leave some to stand for 10 minutes.', 'Write all four observations, then change the sample. Do at least seven, with sample X as one of them.'],
    care: ['Make the starch into a paste with cold water and pour it into hot water. Mix egg white with cold water, because heat makes it set.', 'Use the same amount of water each time and only a little of each substance.', 'Do the torch test in a dark place.', 'Real soil can leave the water slightly cloudy because its finest clay stays up for hours. The page leaves this out.'],
    setup: r => ({ sample: 'Common salt', x: r(['true', 'colloid', 'suspension']), mixed: false, beam: false, filter: -1, stand: -1 }),
    controls: [
      { key: 'sample', label: 'Substance', options: Object.keys(samples) },
      { label: 'Stir into water', act: s => { s.mixed = true; }, when: s => !s.mixed },
      { label: 'Shine the torch', act: s => { s.beam = true; }, when: s => s.mixed && !s.beam },
      { label: 'Filter some', act: s => { s.filter = 0; }, when: s => s.mixed && s.filter < 0 },
      { label: 'Leave for 10 minutes', act: s => { s.stand = 0; }, when: s => s.mixed && s.stand < 0 },
    ],
    change: s => { s.mixed = s.beam = false; s.filter = s.stand = -1; },
    tick: (s, dt) => { for (const q of ['filter', 'stand']) if (s[q] >= 0) s[q] = Math.min(1, s[q] + dt / 3); },
    draw: (k, s) => {
      const kind = kindOf(s), color = s.mixed ? colorOf(s) : CLEAR, hide = s.mixed ? kinds[kind].hide : 0.2, bits = s.mixed && kind === 'suspension', f = Math.max(0, s.filter), q = Math.max(0, s.stand);
      k.bench();
      for (const [t, x] of [['Look through', 105], ['Torch in a dark box', 305], ['Filter', 505], ['Stand', 700]]) k.text(t, x, 30, { align: 'center', bold: true });
      // The cross is on a card behind the beaker.
      k.rect(40, 200, 130, 150, { fill: k.C.white, w: 1 });
      k.line(75, 262, 135, 332, { color: k.C.ink, w: 7 }); k.line(135, 262, 75, 332, { color: k.C.ink, w: 7 });
      k.beaker(105, 408, 124, 190, { level: 0.85, liquid: color, alpha: hide });
      k.label('Card with a cross', 172, 130, 150, 204);
      k.text(s.mixed ? 'Just stirred' : 'Plain water', 105, 429, { align: 'center' });
      // Dark box with the torch.
      k.rect(212, 240, 186, 168, { fill: '#5b6672' });
      k.rect(262, 292, 92, 106, { fill: color, color: null, alpha: s.mixed ? 0.25 + hide * 0.3 : 0.3 });
      if (s.beam && kind !== 'true') k.poly([[262, 330], [354, 322], [354, 352], [262, 344]], { close: true, fill: '#fff0a0', color: null, alpha: 0.95 });
      if (s.beam) k.circle(394, 337, 5, { fill: '#fff0a0', color: null });
      k.poly([[262, 276], [262, 398], [354, 398], [354, 276]], { color: '#e6edf2' });
      k.rect(218, 326, 34, 22, { fill: s.beam ? k.C.yellow : k.C.metal, r: 3 });
      k.label('Torch', 250, 205, 236, 325); k.text(s.beam ? 'Torch on' : 'Torch off', 305, 429, { align: 'center' });
      // Funnel and filter paper over a flask.
      k.flask(505, 408, 150, { level: f * 0.5, liquid: kind === 'suspension' ? CLEAR : color });
      if (s.filter >= 0 && f < 1) { const top = 160 + 62 * f, half = 52 * (222 - top) / 72; k.poly([[505 - half, top], [505 + half, top], [505, 222]], { close: true, fill: color, color: null }); k.line(505, 268, 505, 340, { color: color === '#f5f3ec' ? k.C.soft : k.C.water, dash: [3, 7] }); }
      k.poly([[447, 150], [505, 226], [563, 150]], { close: true, w: 1.5 });
      if (bits && f > 0.2) k.poly([[505 - 27 * f, 222 - 36 * f], [505 + 27 * f, 222 - 36 * f], [505, 223]], { close: true, fill: colorOf(s), w: 1 });
      k.poly([[437, 140], [499, 228], [499, 276]]); k.poly([[573, 140], [511, 228], [511, 276]]);
      k.label('Filter paper', 590, 90, 550, 164); k.text(s.filter < 0 ? 'Not poured yet' : f < 1 ? 'Filtering' : 'All through', 505, 429, { align: 'center' });
      // Standing tube.
      k.tube(700, 408, 230, { r: 32, level: s.mixed ? 0.8 : 0, liquid: bits ? mix(color, CLEAR, q) : color, solid: bits && q > 0.25 ? colorOf(s) : undefined });
      k.text(s.stand < 0 ? 'Not started' : `${Math.floor(q * 10)} min`, 700, 429, { align: 'center' });
    },
    columns: [
      { key: 'sample', label: 'Substance', from: s => s.sample },
      { key: 'look', label: 'Looking through', pick: ['Transparent', 'Translucent', 'Opaque'], read: s => ({ true: 'Transparent', colloid: 'Translucent', suspension: 'Opaque' })[kindOf(s)], when: s => s.mixed || 'Stir the substance into water first.' },
      { key: 'beam', label: 'Beam in the liquid', pick: ['Path seen', 'Path not seen'], read: s => (kindOf(s) === 'true' ? 'Path not seen' : 'Path seen'), when: s => s.beam || 'Shine the torch through the mixture.' },
      { key: 'filter', label: 'On the filter paper', pick: ['Residue', 'No residue'], read: s => (kindOf(s) === 'suspension' ? 'Residue' : 'No residue'), when: s => s.filter >= 1 || 'Filter some of the mixture and wait until it is all through.' },
      { key: 'stand', label: 'After 10 minutes', pick: ['Solid settles', 'Nothing settles'], read: s => (kindOf(s) === 'suspension' ? 'Solid settles' : 'Nothing settles'), when: s => s.stand >= 1 || 'Leave some of the mixture to stand for 10 minutes.' },
    ],
    unique: true,
    rows: 7,
    results: [
      { ask: 'What does sample X make with water?', pick: Object.values(names), answer: s => names[s.x] },
      { ask: 'Which pair are both colloids?', pick: ['Sugar and alum', 'Starch and egg albumin', 'Chalk and starch', 'Salt and egg albumin'], answer: () => 'Starch and egg albumin' },
    ],
    why: 'Salt, sugar and alum make true solutions. Soil, chalk and sand make suspensions, which settle and leave a residue. Starch, egg albumin and milk make colloids: they pass through filter paper and do not settle, but they show the path of a beam. This scattering is called the Tyndall effect.',
    trials: ['Common salt', 'Alum', 'Soil', 'Chalk powder', 'Starch', 'Egg albumin', 'Milk, a few drops', 'Sample X'].map(sample => ({ set: { sample }, do: ['Stir into water', 'Shine the torch', 'Filter some', 'Leave for 10 minutes'], wait: 4 })),
    viva: [
      ['Why does a colloid pass through filter paper?', 'Its particles are smaller than the holes in the paper.'],
      ['Why can you not see the beam inside salt water?', 'The dissolved particles are too small to scatter visible light.'],
      ['Is milk a true solution?', 'No. It is a colloid of tiny fat drops and protein in water.'],
      ['Name one place outside the laboratory where you see the Tyndall effect.', 'Sunlight coming through a gap into a dusty or smoky room, or the light of a car in fog.'],
    ],
  },
  {
    id: 'c9-2',
    aim: 'Separate four mixtures, and match each one with the method that suits it.',
    needs: ['Separating funnel, stand and beakers', 'Chromatography paper, jar and pencil', 'China dish, glass funnel, cotton plug and burner', 'Alum', 'The four mixtures'],
    idea: 'A method works when the parts of a mixture differ in some property. Oil and water do not mix and have different densities. Dyes move different distances up wet paper. Ammonium chloride turns into vapour when heated, but salt does not. Alum makes fine mud collect into heavy clumps.',
    steps: ['Choose a mixture and a method, and start it.', 'For oil and water, let the layers form, then open the tap. Close it just as the last of the water leaves.', 'Watch until the clock stops, and write what you see.', 'Separate all four mixtures, and try at least one method that does not suit its mixture.', 'Count the dyes in your ink.'],
    care: ['Take the stopper out of the funnel before you open the tap.', 'Draw the base line in pencil, because pen ink also runs. Keep the spot above the water.', 'Close the stem of the inverted funnel with cotton and heat the dish gently, in a place with fresh air. The fumes irritate the nose and eyes.', 'Alum removes mud, not germs. The water is not yet safe to drink.', 'On this page a liquid in the china dish is only warmed, not boiled.'],
    setup: r => ({ mix: 'Oil and water', method: 'Separating funnel', dyes: r([3, 4]), on: false, p: 0, tap: false, out: 0 }),
    controls: [
      { key: 'mix', label: 'Mixture', options: Object.keys(jobs) },
      { key: 'method', label: 'Method', options: Object.keys(minutes) },
      { label: 'Start', act: s => { s.on = true; s.p = s.out = 0; s.tap = false; }, when: s => !s.on },
      { label: 'Open the tap', act: s => { s.tap = true; }, when: s => s.on && s.p >= 1 && !s.tap && oily(s) && suits(s) && s.out < WATER + OIL },
      { label: 'Close the tap', act: s => { s.tap = false; }, when: s => s.tap },
      { label: 'Start again', act: s => { s.on = s.tap = false; s.p = s.out = 0; }, when: s => s.on },
    ],
    change: s => { s.on = s.tap = false; s.p = s.out = 0; },
    // The tap is turned down for the last 10 mL of water.
    tick: (s, dt) => { if (s.on) s.p = Math.min(1, s.p + dt / 5); if (s.tap) s.out = Math.min(WATER + OIL, s.out + dt * (s.out > WATER - 10 ? 2.5 : 5)); },
    draw: (k, s) => {
      const { C } = k, p = s.p, good = suits(s) && s.on, x = 330, salts = s.mix === 'Ammonium chloride and salt';
      k.bench();
      if (s.method === 'Separating funnel') {
        const Y = v => 312 - 1.9 * v, w = Math.max(0, WATER - s.out), oil = Math.min(OIL, WATER + OIL - s.out), half = y => (y > 280 ? 6 + ((312 - y) / 32) * 44 : 50);
        const band = (lo, hi, fill) => { const a = Y(lo), b = Y(hi), pts = [a, ...(a > 280 && b < 280 ? [280] : []), b]; if (hi > lo) k.poly([...pts.map(y => [x - half(y), y]), ...pts.reverse().map(y => [x + half(y), y])], { close: true, fill, color: null, alpha: 0.9 }); };
        k.stand(190, 40, 410, 280, 150);
        if (oily(s)) { if (s.on && p > 0.3) { band(0, w, C.water); band(w, w + oil, C.yellow); } else band(0, 100, '#e3dfa0'); }
        else if (salts) band(0, 22, '#eef0f2');
        else band(0, 90, s.mix === 'Black ink' ? '#2a2c3a' : '#a07c50');
        k.poly([[x - 12, 74], [x - 12, 92], [x - 50, 112], [x - 50, 280], [x - 6, 312], [x - 6, 352]]); k.poly([[x + 12, 74], [x + 12, 92], [x + 50, 112], [x + 50, 280], [x + 6, 312], [x + 6, 352]]);
        k.rect(x - 11, 318, 22, 10, { fill: C.brass }); s.tap ? k.rect(x + 11, 319, 26, 7, { fill: C.brass }) : k.rect(x + 14, 308, 7, 30, { fill: C.brass });
        const got = Math.min(s.out, WATER), lost = Math.max(0, s.out - WATER);
        k.rect(x - 38, 408 - got * 0.55, 76, got * 0.55, { fill: C.water, color: null }); k.rect(x - 38, 408 - (got + lost) * 0.55, 76, lost * 0.55, { fill: C.yellow, color: null, alpha: 0.9 });
        if (s.tap) k.line(x, 352, x, 380, { color: s.out < WATER ? '#7db9d8' : C.yellow, w: 3 });
        k.beaker(x, 410, 80, 52);
        k.label('Separating funnel', 460, 130, x + 51, 160); k.label('Tap', 460, 323, x + (s.tap ? 38 : 22), 323); k.label('Beaker', 460, 385, x + 42, 385);
        if (oily(s) && s.on && p >= 1) k.text(s.tap ? 'Tap open' : 'Tap closed', 640, 290, { align: 'center' });
      } else if (s.method === 'Paper chromatography') {
        const base = 330, front = base - 220 * p;
        k.beaker(x, 408, 170, 330, { level: 0.14, liquid: C.water }); k.line(x - 100, 70, x + 100, 70, { w: 5, color: C.wood });
        k.rect(x - 40, 70, 80, 310, { fill: '#fffdf4', w: 1 });
        if (s.on) k.rect(x - 39, front, 78, 379 - front, { fill: C.water, color: null, alpha: 0.35 });
        k.line(x - 40, base, x + 40, base, { color: C.soft, w: 1 });
        if (good) for (const [color, rf] of dyes.slice(0, s.dyes)) k.ellipse(x, base - 220 * p * rf, 13, 9 + 3 * p, { fill: color, color: null, alpha: 0.9 });
        if (s.mix === 'Black ink') k.circle(x, base, 8, { fill: '#2a2c3a', color: null, alpha: s.on ? 1 - p : 1 });
        else if (!salts) k.circle(x, base, 9, { fill: oily(s) ? C.yellow : '#a07c50', color: null, alpha: 0.7 });
        k.label('Chromatography paper', 460, 130, x + 41, 150); k.label('Pencil line', 460, 330, x + 41, base); k.label('Water', 460, 385, x + 80, 385);
        if (s.on) k.label('Water front', 200, 230, x - 40, front);
      } else if (s.method === 'Sublimation') {
        k.poly([[x - 90, 408], [x - 78, 300], [x + 78, 300], [x + 90, 408]]); k.burner(x, 408, s.on, p * 5);
        k.poly([[x - 62, 262], [x - 40, 298], [x + 40, 298], [x + 62, 262]], { close: true, fill: C.white });
        if (salts) { k.poly([[x - 40, 292], [x - 24 + 10 * p, 270 + 10 * p], [x + 24 - 10 * p, 270 + 10 * p], [x + 40, 292]], { close: true, fill: '#e3e7ea', w: 1 }); }
        else { k.poly([[x - 56, 270], [x - 40, 296], [x + 40, 296], [x + 56, 270]], { close: true, fill: s.mix === 'Black ink' ? '#2a2c3a' : oily(s) ? C.water : '#a07c50', color: null }); if (oily(s)) k.rect(x - 56, 266, 112, 7, { fill: C.yellow, color: null }); }
        if (good && p < 1) for (let i = 0; i < 6; i++) k.circle(x - 20 + i * 8, 254 - ((p * 400 + i * 31) % 60), 6, { fill: '#dfe4e8', color: null, alpha: 0.7 });
        if (good) for (const d of [-1, 1]) k.poly([[x + d * 40, 222], [x + d * 13, 160], [x + d * 13, 160], [x + d * (40 - 12 * p), 222]], { close: true, fill: '#ffffff', color: C.soft, w: 1 });
        k.poly([[x - 7, 90], [x - 7, 142], [x - 58, 258]]); k.poly([[x + 7, 90], [x + 7, 142], [x + 58, 258]]); k.rect(x - 9, 80, 18, 20, { fill: C.white, r: 6 });
        k.label('Cotton plug', 460, 110, x + 10, 92); k.label('Inverted funnel', 460, 170, x + 24, 180); k.label('China dish', 460, 280, x + 54, 280);
      } else {
        const mud = s.mix === 'Muddy water', y = 406;
        if (mud) { const n = 34 * (good ? p : 0); k.rect(x - 78, 190, 156, y - 190, { fill: mix('#a07c50', CLEAR, good ? p : 0), color: null }); k.rect(x - 78, y - n, 156, n, { fill: '#8a683f', color: null }); if (good && p < 1) for (let i = 0; i < 12; i++) k.circle(x - 66 + i * 12, 210 + ((i * 47 + p * 380) % 170), 4 + 2 * p, { fill: '#7d5c36', color: null }); }
        else standing(k, s, x, y, 156, 200);
        k.beaker(x, 408, 160, 260);
        k.label('Beaker', 460, 180, x + 82, 200); if (s.on) k.text('Alum stirred in', x, 429, { align: 'center' });
      }
      k.text(s.on ? `${Math.floor(p * minutes[s.method])} min` : 'Ready', 640, 330, { align: 'center', size: 21, bold: true });
      k.text(s.mix, 640, 40, { align: 'center', bold: true }); k.text(s.method, 640, 66, { align: 'center' });
    },
    columns: [
      { key: 'mix', label: 'Mixture', from: s => s.mix },
      { key: 'method', label: 'Method', from: s => s.method },
      { key: 'see', label: 'What you see at the end', pick: [...Object.values(jobs).map(j => j[1]).reverse(), 'Not separated'],
        read: s => (suits(s) && s.out <= WATER ? jobs[s.mix][1] : 'Not separated'),
        when: s => (!s.on || s.p < 1 ? 'Start the method and wait until the clock stops.' : !oily(s) || !suits(s) ? true : s.tap ? 'Close the tap first.' : s.out < WATER - 4 ? 'There is still water in the funnel. Open the tap again.' : true) },
    ],
    rows: 5,
    results: [
      { ask: 'How many dyes are in your black ink?', pick: ['1', '2', '3', '4', '5'], answer: s => String(s.dyes) },
      { ask: 'Camphor turns into vapour when it is warmed. How would you separate camphor from sand?', pick: Object.keys(minutes), answer: () => 'Sublimation' },
      { ask: 'How would you separate kerosene from water?', pick: Object.keys(minutes), answer: () => 'Separating funnel' },
    ],
    why: 'Water is denser than oil, so it leaves the funnel first. A dye that dissolves well in water and holds weakly to paper climbs higher. Ammonium chloride vapour turns back into solid on the cool funnel. The mud particles carry a negative charge, and the aluminium ions of alum cancel it, so the particles join and sink.',
    trials: [
      { set: { mix: 'Oil and water', method: 'Separating funnel' }, do: ['Start', 'Open the tap', 'Close the tap'], wait: 13 },
      { set: { mix: 'Black ink', method: 'Separating funnel' }, do: ['Start'], wait: 6 },
      { set: { mix: 'Black ink', method: 'Paper chromatography' }, do: ['Start'], wait: 6 },
      { set: { mix: 'Ammonium chloride and salt', method: 'Sublimation' }, do: ['Start'], wait: 6 },
      { set: { mix: 'Muddy water', method: 'Alum' }, do: ['Start'], wait: 6 },
      { set: { mix: 'Muddy water', method: 'Paper chromatography' }, do: ['Start'], wait: 6 },
    ],
    viva: [
      ['Why does oil float on water?', 'Oil is less dense than water and does not mix with it.'],
      ['Why is the base line drawn in pencil?', 'Pencil lead does not dissolve in water, so the line stays where it is.'],
      ['What is sublimation?', 'The change of a solid straight into vapour, without melting first.'],
      ['Why is alum added to muddy water?', 'It makes the fine particles join into larger clumps that sink quickly.'],
    ],
  },
  {
    id: 'c9-3',
    aim: 'Weigh a flask before and after a reaction, and test whether mass changes in a chemical reaction.',
    needs: ['Conical flask with a tight cork', 'Small tube on a thread', 'Digital balance reading 0.01 g', 'Barium chloride and sodium sulphate solutions', 'Copper sulphate and sodium hydroxide solutions', 'Sodium carbonate and dilute hydrochloric acid'],
    idea: 'Atoms are not made or destroyed in a chemical reaction. They only join in new ways, so the total mass of the products equals the total mass of the reactants. To test this you must weigh everything, and that includes any gas.',
    steps: ['Choose a reaction, and choose whether to close the flask with a cork.', 'Read the mass before mixing on the left balance.', 'Tilt the flask so that the solution in the small tube mixes with the one below.', 'Read the mass after mixing on the right balance and write what you see.', 'Do all three reactions, each with the cork and without it.'],
    care: ['Dry the outside of the flask before you weigh it.', 'Weigh the same things both times: flask, tube, thread and cork.', 'Gas raises the pressure in a closed flask. Use only a pinch of sodium carbonate, a strong flask and eye protection.', 'Barium chloride is poisonous and sodium hydroxide burns the skin. Wash your hands afterwards.'],
    setup: r => ({ reaction: 'Barium chloride + sodium sulphate', cork: 'Cork in', flask: r(138, 156, 0.01), gas: r(0.15, 0.25, 0.01), on: false, p: 0 }),
    controls: [
      { key: 'reaction', label: 'Reaction', options: Object.keys(mixes) },
      { key: 'cork', label: 'Mouth of the flask', options: ['Cork in', 'No cork'] },
      { label: 'Tilt the flask to mix', act: s => { s.on = true; }, when: s => !s.on },
      { label: 'Take a fresh flask', act: s => { s.on = false; s.p = 0; }, when: s => s.on },
    ],
    change: s => { s.on = false; s.p = 0; },
    tick: (s, dt) => { if (s.on) s.p = Math.min(1, s.p + dt / 4); },
    draw: (k, s) => {
      const { C } = k, q = mixes[s.reaction], pan = 300;
      const flask = (x, after) => {
        const p = after ? s.p : 0;
        k.flask(x, pan, 200, { level: after ? 0.42 : 0.32, liquid: after ? mix(q.a, q.end, p) : q.a });
        if (after && q.solid) k.poly([[x - 78, pan - 2], [x - 78 + 14 * p, pan - 24 * p - 2], [x + 78 - 14 * p, pan - 24 * p - 2], [x + 78, pan - 2]], { close: true, fill: q.solid, color: C.soft, w: 1 });
        if (after && q.gas && p < 1) for (let i = 0; i < 14; i++) k.circle(x - 55 + ((i * 37) % 110), pan - 6 - ((p * 500 + i * 23) % 60), 3, { w: 1, fill: C.white });
        if (after && q.gas && p < 1 && s.cork === 'No cork') for (let i = 0; i < 4; i++) k.arrow(x - 12 + i * 8, pan - 206, x - 21 + i * 14, pan - 232, { color: C.soft, w: 1.5, head: 6 });
        // The small tube hangs upright before mixing and lies on its side after.
        if (after) k.rect(x - 28, pan - 20, 62, 15, { fill: C.glass, r: 7, w: 1.5 });
        else { k.line(x, pan - 204, x, pan - 140, { w: 1 }); k.tube(x, pan - 62, 82, { r: 10, level: 0.7, liquid: q.b }); }
        if (s.cork === 'Cork in') k.poly([[x - 32, pan - 214], [x + 32, pan - 214], [x + 26, pan - 184], [x - 26, pan - 184]], { close: true, fill: C.wood });
      };
      k.bench();
      for (const [x, after, name] of [[190, false, 'Before mixing'], [570, true, 'After mixing']]) {
        k.text(name, x, 34, { align: 'center', bold: true });
        k.rect(x - 105, pan + 4, 210, 10, { fill: C.metal }); k.rect(x - 14, pan + 14, 28, 14, { fill: C.metal }); k.rect(x - 120, pan + 28, 240, 80, { fill: '#eef1f4', r: 8 });
        if (!after || s.on) flask(x, after);
        k.digital(x, pan + 68, (after ? (s.on ? m2(s) : 0) : m1(s)).toFixed(2), 'g', { width: 150 });
      }
      k.label('Small tube', 330, 130, 201, 172); if (s.cork === 'Cork in') k.label('Cork', 330, 90, 219, 98);
      k.text(s.on ? (s.p < 1 ? 'Reacting' : 'Reaction over') : 'Not mixed yet', 380, 240, { align: 'center' });
    },
    columns: [
      { key: 'reaction', label: 'Reaction', from: s => s.reaction },
      { key: 'cork', label: 'Flask', from: s => s.cork },
      { key: 'm1', label: 'Mass before', unit: 'g', read: m1, tol: 0.01 },
      { key: 'seen', label: 'What you see', pick: ['White solid forms', 'Blue solid forms', 'Bubbles of gas', 'No change'], read: s => mixes[s.reaction].seen, when: s => s.p >= 1 || 'Tilt the flask and wait until the reaction is over.' },
      { key: 'm2', label: 'Mass after', unit: 'g', read: m2, tol: 0.01 },
      { key: 'd', label: 'Mass after − mass before', unit: 'g', calc: r => r.m2 - r.m1, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Mass of carbon dioxide that left the open flask in the carbonate reaction', unit: 'g', from: rows => { const open = rows.find(r => mixes[r.reaction].gas && r.cork === 'No cork'); return open.m1 - open.m2; }, true: s => s.gas, tol: 0.08 },
      { ask: 'What do the runs with the cork in show?', pick: ['Mass falls when a solid forms', 'Total mass stays the same', 'Mass rises when a gas forms'], answer: () => 'Total mass stays the same' },
    ],
    why: 'In every closed flask the mass before and after is the same, even when a solid or a gas forms. The open flask seems to lose mass only because carbon dioxide leaves it. That gas still has its mass, so the law holds. The page counts all the gas as gone, though in real life a little stays dissolved and in the flask.',
    trials: [['Barium chloride + sodium sulphate', 'Cork in'], ['Copper sulphate + sodium hydroxide', 'Cork in'], ['Sodium carbonate + hydrochloric acid', 'Cork in'], ['Sodium carbonate + hydrochloric acid', 'No cork'], ['Barium chloride + sodium sulphate', 'No cork'], ['Copper sulphate + sodium hydroxide', 'No cork']].map(([reaction, cork]) => ({ set: { reaction, cork }, do: ['Tilt the flask to mix'], wait: 5 })),
    viva: [
      ['Who first stated the law of conservation of mass?', 'Antoine Lavoisier, after careful weighing in closed vessels.'],
      ['Wood leaves only a little ash when it burns. Is mass lost?', 'No. Most of the products are gases, carbon dioxide and water vapour, which go into the air.'],
      ['Why is the flask closed with a cork?', 'So that nothing can enter or leave while the reaction takes place.'],
      ['What is the white solid from barium chloride and sodium sulphate?', 'Barium sulphate, which does not dissolve in water.'],
    ],
  },
];
