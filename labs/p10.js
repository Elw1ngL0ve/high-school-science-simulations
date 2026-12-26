const to = (v, step) => +(Math.round(v / step) * step).toFixed(4), mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const sin = a => Math.sin((a * Math.PI) / 180), cos = a => Math.cos((a * Math.PI) / 180), tan = a => sin(a) / cos(a), asin = v => (Math.asin(v) * 180) / Math.PI;

// ---- Circuits: a 3 V battery, rheostat, ammeter and voltmeter ----
const [ONE, TWO, SERIES, PARALLEL] = ['R₁ alone', 'R₂ alone', 'R₁ and R₂ in series', 'R₁ and R₂ in parallel'];
const loadOf = s => ({ [ONE]: s.R1, [TWO]: s.R2, [SERIES]: s.R1 + s.R2, [PARALLEL]: (s.R1 * s.R2) / (s.R1 + s.R2) })[s.join];
const amps = s => (s.closed ? 3 / (loadOf(s) + s.rheo + 0.5) : 0), volts = s => amps(s) * loadOf(s);
const board = (k, s) => {
  const slider = 440 + (120 * s.rheo) / 25;
  k.wire([[36, 150], [20, 150], [20, 48], [740, 48], [740, 150], [224, 150]]);
  k.cell(130, 48); k.text('Battery, 3 V', 130, 18, { align: 'center', size: 15 }); k.key(290, 48, s.closed);
  k.resistor(500, 48, 'Rheostat', { width: 120 }); k.arrow(slider, 88, slider, 60, { color: k.C.lead });
  k.wire([[390, 150], [390, 330], [566, 330]]); k.wire([[754, 330], [776, 330], [776, 215], [610, 215], [610, 150]]);
  if (s.join === SERIES) { k.resistor(445, 150, 'R₁'); k.resistor(555, 150, 'R₂'); }
  else if (s.join === PARALLEL) { k.wire([[420, 150], [420, 190], [580, 190], [580, 150]]); k.resistor(500, 150, 'R₁'); k.resistor(500, 190); k.text('R₂', 500, 213, { align: 'center' }); }
  else k.resistor(500, 150, s.join === ONE ? 'R₁' : 'R₂');
  k.meter(130, 150, amps(s), 0.6, 'A', { r: 80, div: 6 }); k.meter(660, 330, volts(s), 3, 'V', { r: 80, div: 6 });
  k.text('Ammeter', 130, 242, { align: 'center' }); k.text('Voltmeter', 660, 420, { align: 'center' });
  k.text('Ammeter: 5 small divisions = 0.1 A', 30, 330, { size: 15, color: k.C.soft }); k.text('Voltmeter: 5 small divisions = 0.5 V', 30, 358, { size: 15, color: k.C.soft });
};
const meters = [
  { key: 'I', label: 'Current I', unit: 'A', read: s => to(amps(s), 0.01), tol: 0.02, when: s => (!s.closed ? 'Close the key first.' : amps(s) <= 0.6 || 'The ammeter pointer is off the scale. Increase the rheostat.') },
  { key: 'V', label: 'Potential difference V', unit: 'V', read: s => to(volts(s), 0.05), tol: 0.1 },
  { key: 'R', label: 'V ÷ I', unit: 'Ω', calc: q => q.V / q.I, dp: 1 },
];
const wiring = [{ key: 'rheo', label: 'Rheostat', min: 0, max: 25, step: 1, unit: 'Ω' }, { label: 'Close the key', act: s => { s.closed = true; }, when: s => !s.closed }, { label: 'Open the key', act: s => { s.closed = false; }, when: s => s.closed }];
const joined = (rows, join) => mean(rows.filter(q => q.join === join).map(q => q.R));

// ---- Focal length from a distant object. The scale is 60 cm long. ----
const things = {
  Tree: (k, x, y, a) => { k.rect(x - 5, y - 40, 10, 34, { fill: '#8a6b42', color: null, alpha: a }); k.circle(x, y + 14, 27, { fill: k.C.green, color: null, alpha: a }); },
  Building: (k, x, y, a) => { k.rect(x - 24, y - 40, 48, 76, { fill: '#a8765a', color: null, alpha: a }); for (const [i, j] of [[-15, -26], [5, -26], [-15, 2], [5, 2]]) k.rect(x + i, y + j, 10, 14, { fill: k.C.white, color: null, alpha: a }); },
  'Water tower': (k, x, y, a) => { k.poly([[x - 20, y - 40], [x + 20, y - 40], [x + 7, y + 10], [x - 7, y + 10]], { close: true, fill: k.C.soft, color: null, alpha: a }); k.rect(x - 26, y + 10, 52, 26, { fill: k.C.blue, color: null, alpha: a }); },
};
const distant = ({ mirror, ...lab }) => {
  const sign = mirror ? -1 : 1, gap = s => sign * (s.screen - s.at), name = mirror ? 'Mirror' : 'Lens';
  const sharp = s => Math.abs(gap(s) - s.f) < 0.26;
  let page; // The state on the page, so the trials can move the screen to where the picture is sharp.
  return {
    setup: r => (page = { f: r(12, 20, 0.5), thing: 'Tree', at: mirror ? 45 : 15, screen: mirror ? 38 : 22 }),
    controls: [
      { key: 'thing', label: 'Distant object', options: Object.keys(things) },
      { key: 'at', label: `${name} stand`, ...(mirror ? { min: 35, max: 50 } : { min: 10, max: 25 }), step: 1 },
      { key: 'screen', label: 'Screen', ...(mirror ? { min: 10, max: 45 } : { min: 15, max: 50 }), step: 0.5 },
    ].map(c => (c.key === 'thing' ? c : { ...c, unit: 'cm mark' })),
    draw: (k, s) => {
      const X = q => 60 + q * 11.3, y = 250, x = X(s.at), z = X(s.screen), F = x + sign * s.f * 11.3;
      k.rect(40, 386, 720, 64, { fill: '#e4ddd0', color: null }); k.scale(60, 386, 678, 0, 60, { step: 0.5, big: 5 }); k.text('cm', 752, 430, { size: 15, align: 'center' });
      for (const d of [-44, 0, 44]) {
        k.ray([[20, y + d], [x, y + d]], { color: k.C.orange, w: 1.5 });
        const end = mirror ? Math.max(20, F - 60) : Math.min(780, F + 60); k.line(x, y + d, end, y + d - (d * (end - x)) / (F - x), { color: k.C.orange, w: 1.5 });
      }
      mirror ? k.mirror(x, y, 130) : k.lens(x, y, 130); k.line(x, y + 66, x, 384, { w: 4, color: k.C.metal }); k.poly([[x - 5, 376], [x, 385], [x + 5, 376]], { close: true, fill: k.C.red, color: null });
      k.rect(z - 3, y - 50, 6, 100, { fill: k.C.white }); k.line(z, y + 50, z, 384, { w: 4, color: k.C.metal }); k.poly([[z - 5, 376], [z, 385], [z + 5, 376]], { close: true, fill: k.C.red, color: null });
      k.text(name, x, y - 84, { align: 'center' }); k.text('Screen', z, y - (Math.abs(x - z) < 70 ? 110 : 84), { align: 'center' }); k.text('Light from far away', 24, 150, { size: 15, color: k.C.soft });
      k.circle(400, 72, 66, { fill: k.C.white, w: 3, color: k.C.soft }); const blur = Math.min(26, Math.abs(gap(s) - s.f) * 4);
      k.inside(334, 6, 132, 132, () => { for (let i = 0; i < 8; i++) things[s.thing](k, 400 + blur * Math.cos(i * 0.785), 72 + blur * Math.sin(i * 0.785), blur < 1.1 ? 1 : 0.16); });
      k.text('Seen on the screen', 478, 40);
    },
    columns: [
      { key: 'thing', label: 'Object', from: s => s.thing },
      { key: 'a', label: `${name} position`, unit: 'cm', read: s => s.at, tol: 0.5, when: s => sharp(s) || 'The image is still blurred. Move the screen until it is sharp.' },
      { key: 'b', label: 'Screen position', unit: 'cm', read: s => s.screen, tol: 0.5 },
      { key: 'f', label: 'Focal length f', unit: 'cm', calc: q => Math.abs(q.a - q.b), dp: 1 },
    ],
    rows: 3,
    results: [
      { ask: `Focal length of the ${name.toLowerCase()} (mean)`, unit: 'cm', from: rows => mean(rows.map(q => q.f)), true: s => s.f, tol: 0.04 },
      { ask: 'What kind of image is on the screen?', pick: ['Real, upright and larger', 'Real, inverted and much smaller', 'Virtual, upright and smaller'], answer: () => 'Real, inverted and much smaller' },
    ],
    trials: Object.keys(things).map((thing, i) => { const at = (mirror ? 40 : 12) + i * 3; return { set: { thing, at, get screen() { return at + sign * page.f; } } }; }),
    ...lab,
  };
};

// ---- Slab and prism ----
const inSlab = s => asin(sin(s.i) / s.n);
const prism = s => { const r1 = asin(sin(s.i) / s.n), r2 = s.A - r1, e = asin(s.n * sin(r2)); return { r1, r2, e, D: s.i + e - s.A }; };
const step = ([x, y], a, d) => [x + d * cos(a), y + d * sin(a)];
const eyes = (k, list) => list.forEach(([title, v], i) => { k.text(title, 640, 20 + i * 214, { align: 'center' }); k.eyepiece(640, 124 + i * 214, 88, v, { step: 1, big: 10, span: 12 }); });

export default [
  {
    id: 'p10-1',
    aim: 'Study how the current through a resistor depends on the potential difference across it, and find its resistance.',
    needs: ['Resistor', 'Battery of 3 V', 'Ammeter 0 to 0.6 A', 'Voltmeter 0 to 3 V', 'Rheostat', 'Plug key and connecting wires'],
    idea: "Ohm's law says that V = IR when the temperature stays the same. So V ÷ I is the same number for every pair of readings, and the graph of V against I is a straight line through zero. Its slope is the resistance.",
    steps: ['Close the key and set the rheostat.', 'Read the ammeter and the voltmeter, looking straight at the pointer.', 'Write both readings in your table.', 'Change the rheostat and repeat for at least six settings.', 'Use the slope of the graph to find the resistance.'],
    care: ['Connect the ammeter in series and the voltmeter in parallel, with + to the + side of the battery.', 'Open the key between readings, so that the resistor does not get hot.', 'Check that both pointers rest at zero before you start.'],
    setup: r => ({ R1: r(5, 10, 0.5), R2: 0, join: ONE, rheo: 10, closed: false }),
    controls: wiring, draw: board, columns: meters, rows: 6, graph: { x: 'I', y: 'V', fit: 'origin' },
    results: [
      { ask: 'Resistance of the resistor', unit: 'Ω', from: (rows, line) => line.m, true: s => s.R1, tol: 0.04 },
      { ask: 'When the potential difference is doubled, the current is', pick: ['The same', 'Doubled', 'Halved'], answer: () => 'Doubled' },
    ],
    why: 'The points lie on a straight line through zero, so the current is proportional to the potential difference. The slope V/I is the resistance, and it does not change when you move the rheostat. The rheostat only changes how the 3 V is shared.',
    trials: [0, 3, 6, 10, 15, 22].map((rheo, i) => ({ set: { rheo }, do: i ? [] : ['Close the key'] })),
    viva: [
      ['What is the job of the rheostat?', 'It changes the resistance of the whole circuit, so the current can be set to different values.'],
      ['Why is a voltmeter connected in parallel?', 'It must have the same potential difference across it as the resistor. Its high resistance lets very little current pass.'],
      ['Is a bulb filament ohmic?', 'No. It gets much hotter as the current grows, so its resistance rises.'],
    ],
  },
  {
    id: 'p10-2',
    aim: 'Find the total resistance of two resistors joined in series and in parallel.',
    needs: ['Two resistors R₁ and R₂', 'Battery of 3 V', 'Ammeter 0 to 0.6 A', 'Voltmeter 0 to 3 V', 'Rheostat', 'Plug key and connecting wires'],
    idea: 'In series the same current passes through both resistors, so R = R₁ + R₂. In parallel both have the same potential difference and the currents add, so 1/R = 1/R₁ + 1/R₂. Each resistance is found from V ÷ I.',
    steps: ['Connect R₁ alone and close the key.', 'Take two pairs of readings with different rheostat settings.', 'Do the same with R₂ alone, then with both in series and both in parallel.', 'Work out the mean resistance for each connection.', 'Compare with the two formulas.'],
    care: ['Read the ammeter before you trust it. If the pointer is off the scale, increase the rheostat.', 'Make every joint tight, because a loose joint adds resistance.', 'Open the key when you change the connections.'],
    setup: r => ({ R1: r(4, 6, 0.5), R2: r(7, 11, 0.5), join: ONE, rheo: 10, closed: false }),
    controls: [{ key: 'join', label: 'Connect', options: [ONE, TWO, SERIES, PARALLEL] }, ...wiring],
    change: (s, key) => { if (key === 'join') s.closed = false; },
    draw: board, columns: [{ key: 'join', label: 'Connection', from: s => s.join }, ...meters], rows: 8,
    results: [
      { ask: 'Resistance of R₁ and R₂ in series', unit: 'Ω', from: rows => joined(rows, SERIES), true: s => s.R1 + s.R2, tol: 0.06 },
      { ask: 'Resistance of R₁ and R₂ in parallel', unit: 'Ω', from: rows => joined(rows, PARALLEL), true: s => (s.R1 * s.R2) / (s.R1 + s.R2), tol: 0.06 },
      { ask: 'The resistance in parallel is', pick: ['Less than either resistor', 'Between the two', 'More than either resistor'], answer: () => 'Less than either resistor' },
    ],
    why: 'In series the current must pass through both resistors one after the other, so the resistances add. In parallel the current has two paths, so more current flows for the same voltage and the total is less than the smaller resistor. That is why home appliances are joined in parallel: each gets the full voltage.',
    trials: [ONE, TWO, SERIES, PARALLEL].flatMap(join => [[2, 6], [0, 5], [0, 2], [4, 7]][[ONE, TWO, SERIES, PARALLEL].indexOf(join)].map((rheo, i) => ({ set: i ? { rheo } : { join, rheo }, do: i ? [] : ['Close the key'] }))),
    viva: [
      ['Which quantity is the same for resistors in series?', 'The current.'],
      ['Which quantity is the same for resistors in parallel?', 'The potential difference.'],
      ['How would you join three 6 Ω resistors to get 9 Ω?', 'Two in parallel give 3 Ω, and that pair in series with the third gives 9 Ω.'],
    ],
  },
  distant({
    mirror: true, id: 'p10-3',
    aim: 'Find the focal length of a concave mirror by forming the image of a distant object.',
    needs: ['Concave mirror on a stand', 'White screen on a stand', 'Metre scale', 'A bright distant object, such as a tree seen through a window'],
    idea: 'Rays from a very distant object reach the mirror almost parallel to each other. After reflection they meet at the focus. So the distance from the mirror to the sharp image is the focal length f, and the radius of curvature is 2f.',
    steps: ['Choose a distant object and turn the mirror towards it.', 'Move the screen in front of the mirror until the image has sharp edges.', 'Read the positions of the mirror and of the screen on the scale.', 'Repeat with other objects and other places of the mirror.', 'Take the mean of the focal lengths.'],
    care: ['Never form an image of the Sun for your eyes. It can blind you and set paper on fire.', 'Keep the mirror and screen upright and the scale parallel to the line between them.', 'Move the screen to and fro to find the sharpest place.'],
    why: 'The distance is the same for every distant object and every place of the mirror, because it belongs to the mirror itself. A nearer object would form its image farther from the mirror, so the object must be far away.',
    viva: [
      ['Why do we use a distant object?', 'Its rays are nearly parallel, so they meet at the focus.'],
      ['Can a convex mirror be used this way?', 'No. It spreads the rays, so its image is virtual and cannot be caught on a screen.'],
      ['What is the radius of curvature if f = 15 cm?', 'R = 2f = 30 cm.'],
    ],
  }),
  distant({
    mirror: false, id: 'p10-4',
    aim: 'Find the focal length of a convex lens by forming the image of a distant object.',
    needs: ['Convex lens in a holder', 'White screen on a stand', 'Metre scale', 'A bright distant object, such as a tree seen through a window'],
    idea: 'Rays from a very distant object reach the lens almost parallel. The lens bends them to meet at its focus on the other side. So the distance from the lens to the sharp image is the focal length f. The power is 1/f, with f in metres.',
    steps: ['Choose a distant object and face the lens towards it.', 'Move the screen behind the lens until the image has sharp edges.', 'Read the positions of the lens and of the screen on the scale.', 'Repeat with other objects and other places of the lens.', 'Take the mean of the focal lengths.'],
    care: ['Never look at the Sun through a lens, and do not leave a lens in sunlight.', 'Keep the lens and the screen upright and at the same height.', 'Hold the lens by its edge.'],
    why: 'The image of a distant object always forms at the same distance behind the lens. That distance is the focal length, and a thicker lens of the same glass has a shorter one.',
    viva: [
      ['Is the image real or virtual?', 'Real, because it falls on the screen. It is also inverted and very small.'],
      ['What is the power of a lens with f = 20 cm?', 'P = 1/0.20 = +5 dioptres.'],
      ['What happens if the lower half of the lens is covered?', 'The whole image is still there, but it is dimmer.'],
    ],
  }),
  {
    id: 'p10-5',
    aim: 'Trace a ray of light through a rectangular glass slab, and compare the angles of incidence, refraction and emergence.',
    needs: ['Rectangular glass slab', 'Drawing board, white paper and pins', 'Protractor and scale', 'Sharp pencil'],
    idea: 'Light bends towards the normal when it enters glass and away from it when it leaves. The two faces of a slab are parallel, so the second bend undoes the first one. The ratio sin i / sin r is the refractive index of the glass.',
    steps: ['Set the angle of incidence i.', 'Read the angle of refraction r on the protractor placed at O.', 'Read the angle of emergence e on the protractor placed at Q, where the ray leaves.', 'Repeat for at least five angles.', 'Compare e with i, and work out sin i / sin r.'],
    care: ['Fix the pins upright and at least 5 cm apart.', 'Look at the feet of the pins, not at their heads.', 'Draw thin lines with a sharp pencil.'],
    setup: r => ({ n: r(1.46, 1.6, 0.02), i: 30 }),
    controls: [{ key: 'i', label: 'Angle of incidence i', min: 20, max: 70, step: 5, unit: '°' }],
    draw: (k, s) => {
      const r = inSlab(s), O = [230, 150], Q = [230 + 140 * tan(r), 290], from = [O[0] - 140 * sin(s.i), O[1] - 140 * cos(s.i)], end = [Q[0] + 130 * sin(s.i), Q[1] + 130 * cos(s.i)];
      k.rect(90, 150, 380, 140, { fill: k.C.glass });
      for (const [x, y] of [O, Q]) k.line(x, y - 75, x, y + 75, { color: k.C.soft, w: 1.5, dash: [6, 5] });
      k.line(...O, O[0] + 250 * sin(s.i), O[1] + 250 * cos(s.i), { color: k.C.soft, w: 1.5, dash: [3, 6] });
      k.ray([from, O, Q, end]); k.arc(...O, 40, -90 - s.i, -90, { color: k.C.ink }); k.arc(...O, 48, 90 - r, 90, { color: k.C.ink }); k.arc(...Q, 40, 90 - s.i, 90, { color: k.C.ink });
      k.text('i', O[0] - 58 * sin(s.i / 2), O[1] - 58 * cos(s.i / 2), { align: 'center', bold: true }); k.text('r', O[0] + 66 * sin(r / 2), O[1] + 66 * cos(r / 2), { align: 'center', bold: true }); k.text('e', Q[0] + 58 * sin(s.i / 2), Q[1] + 58 * cos(s.i / 2), { align: 'center', bold: true });
      k.text('O', O[0] - 16, O[1] + 14, { align: 'center' }); k.text('Q', Q[0] - 16, Q[1] - 14, { align: 'center' }); k.text('Glass slab', 455, 272, { align: 'right' }); k.text('Dotted: the way the ray would go without glass', 24, 434, { size: 15, color: k.C.soft });
      eyes(k, [['Protractor at O: angle r', r], ['Protractor at Q: angle e', s.i]]);
    },
    columns: [
      { key: 'i', label: 'Angle i', unit: '°', from: s => s.i },
      { key: 'r', label: 'Angle r', unit: '°', read: s => to(inSlab(s), 0.5), tol: 1 },
      { key: 'e', label: 'Angle e', unit: '°', read: s => s.i, tol: 1 },
      { key: 'n', label: 'sin i ÷ sin r', calc: q => sin(q.i) / sin(q.r), dp: 2 },
    ],
    unique: true, rows: 5,
    results: [
      { ask: 'Refractive index of the glass (mean)', from: rows => mean(rows.map(q => q.n)), true: s => s.n, tol: 0.03 },
      { ask: 'Compared with the ray that enters, the ray that leaves is', pick: ['Bent towards the normal', 'Parallel and shifted sideways', 'In the same straight line'], answer: () => 'Parallel and shifted sideways' },
    ],
    why: 'Angle e equals angle i every time, so the ray that leaves is parallel to the one that enters. It is only shifted sideways. Angle r is always smaller than i, because light is slower in glass, and sin i / sin r stays the same.',
    trials: [25, 35, 45, 55, 65].map(i => ({ set: { i } })),
    viva: [
      ['When does a ray pass through the slab without bending?', 'When it falls along the normal, so that i = 0.'],
      ['What does the sideways shift depend on?', 'It grows with the thickness of the slab, the refractive index and the angle of incidence.'],
      ['Why does light bend when it enters glass?', 'Its speed is less in glass than in air.'],
    ],
  },
  {
    id: 'p10-6',
    aim: 'Trace a ray of light through a glass prism and find how the angle of deviation is related to the other angles.',
    needs: ['Glass prism', 'Drawing board, white paper and pins', 'Protractor and scale', 'Sharp pencil'],
    idea: 'The two faces of a prism are not parallel, so the bend at the second face adds to the first. The ray turns towards the base through the angle of deviation D. The angles are related by i + e = A + D, where A is the angle of the prism.',
    steps: ['Set the angle of incidence i.', 'Read the angle of emergence e.', 'Read the angle of deviation D between the first ray made longer and the last ray.', 'Repeat for at least five angles.', 'Work out A from i + e − D, and see how D changes.'],
    care: ['Use a sharp pencil and mark the outline of the prism before you start.', 'Keep the pins upright, and look at their feet.', 'Do not touch the faces that the ray passes through.'],
    setup: r => ({ A: r([58, 59, 60]), n: r(1.5, 1.54, 0.01), i: 40 }),
    controls: [{ key: 'i', label: 'Angle of incidence i', min: 35, max: 70, step: 5, unit: '°' }],
    draw: (k, s) => {
      const { r1, r2, e, D } = prism(s), h = s.A / 2, top = [250, 50], L = [top[0] - 290 * sin(h), top[1] + 290 * cos(h)], R = [top[0] + 290 * sin(h), L[1]], P = [top[0] - 145 * sin(h), top[1] + 145 * cos(h)], q = (145 * cos(r1)) / cos(r2), Q = [top[0] + q * sin(h), top[1] + q * cos(h)];
      k.poly([top, L, R], { close: true, fill: k.C.glass }); k.text('A', top[0], 78, { align: 'center', bold: true });
      k.poly([step(P, h, 60), step(P, h + 180, 70)], { color: k.C.soft, w: 1.5, dash: [6, 5] }); k.poly([step(Q, -h, 70), step(Q, 180 - h, 60)], { color: k.C.soft, w: 1.5, dash: [6, 5] });
      k.poly([P, step(P, h - s.i, 270)], { color: k.C.soft, w: 1.5, dash: [3, 6] });
      k.ray([step(P, h - s.i + 180, 120), P, Q, step(Q, e - h, 150)]);
      k.text('i', ...step(P, h + 180 - s.i / 2, 52), { align: 'center', bold: true }); k.text('e', ...step(Q, e / 2 - h, 58), { align: 'center', bold: true });
      k.text('Prism', 250, 285, { align: 'center' }); k.text('D is the angle between the dotted line and the last ray.', 24, 400, { size: 16 }); k.text('Dotted: the first ray made longer', 24, 428, { size: 15, color: k.C.soft });
      eyes(k, [['Protractor: angle e', e], ['Protractor: angle D', D]]);
    },
    columns: [
      { key: 'i', label: 'Angle i', unit: '°', from: s => s.i },
      { key: 'e', label: 'Angle e', unit: '°', read: s => to(prism(s).e, 0.5), tol: 1 },
      { key: 'D', label: 'Angle D', unit: '°', read: s => to(prism(s).D, 0.5), tol: 1 },
      { key: 'A', label: 'i + e − D', unit: '°', calc: q => q.i + q.e - q.D, dp: 1 },
    ],
    unique: true, rows: 5, graph: { x: 'i', y: 'D', fit: 'smooth' },
    results: [
      { ask: 'Angle A of the prism', unit: '°', from: rows => mean(rows.map(q => q.A)), true: s => s.A, tol: 0.02 },
      { ask: 'As i grows from 35° to 70°, the angle of deviation', pick: ['Always grows', 'First falls, then grows', 'Stays the same'], answer: () => 'First falls, then grows' },
    ],
    why: 'i + e − D gives the same angle every time, which is the angle of the prism. The deviation is least when the ray passes through evenly, with i equal to e. On both sides of that angle it is larger.',
    trials: [35, 40, 50, 60, 70].map(i => ({ set: { i } })),
    viva: [
      ['Towards which side does the ray bend?', 'Towards the base, which is the thick side of the prism.'],
      ['What would white light do in this prism?', 'It would spread into colours, because the refractive index is a little different for each colour. Violet bends most.'],
      ['What is special about the angle of least deviation?', 'The angles i and e are equal, and the ray inside is parallel to the base.'],
    ],
  },
];
