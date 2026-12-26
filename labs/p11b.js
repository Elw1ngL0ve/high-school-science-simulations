const G = 9.8;
const to = (v, step) => +(Math.round(v / step) * step).toFixed(4);
const mean = list => list.reduce((t, x) => t + x, 0) / list.length;

// Young's modulus in 10¹¹ Pa, and the stretch of the wire in mm.
const wires = { Steel: 2.0, Copper: 1.2, Brass: 0.91, Aluminium: 0.7 };
const area = d => (Math.PI / 4) * d * d;
const stretch = s => (s.M * G * s.L) / (area(s.d) * 1e-6 * wires[s.metal] * 1e11) * 1000;
const across = s => to(s.d + [0, 0.01, -0.01][(s.M * 2) % 3], 0.01);

const pointer = s => s.rest + ((s.m / 1000) * G / s.k) * 100;

// Closed tube of 1 cm² with its end at 70 cm. The mercury in both tubes and the hose keeps its volume.
const END = 70;
const mercury = s => { const b = 2 * END + s.H + 90 + s.z, A = (b - Math.sqrt(b * b - 8 * (END * (s.H + 90 + s.z) - s.K))) / 4; return { A, B: 90 + s.z - A }; };

const tension = s => 75.64 - 0.1391 * s.temp - 0.0003 * s.temp ** 2; // water, in mN/m
const rise = s => (4 * tension(s)) / (G * 1000 * s.bores[s.tube - 1]) * 100; // cm, bore in mm

const STEEL = 7800, GLYC = 1250;
const fall = s => (2 * (s.balls[s.ball - 1] / 2000) ** 2 * (STEEL - GLYC) * G) / (9 * s.eta) * 100; // cm/s
const watch = s => Math.max(0, Math.min(30 / fall(s) + s.slip, s.time - 7.5 / fall(s)));

const hot = s => s.room + (80 - s.room) * Math.exp(-s.k * s.t);

// Specific heat capacity in J/(kg K). The mixture settles in about 8 seconds on this page.
const heats = { Aluminium: 900, Iron: 450, Copper: 390, Lead: 130 };
const mixture = s => { if (!s.in) return s.cold; const a = s.m * heats[s.metal] / 1000, b = s.water * 4.186 + s.W * 0.39, T = s.T - (s.move === 'Slowly' ? 10 : 0); return s.cold + (a * (T - s.cold)) / (a + b) * (1 - Math.exp(-s.t)); };

// Sonometer: bridge P is fixed at 10 cm, Q slides. The rider jumps within 0.1 cm of the tuned length.
const forks = [512, 480, 426.7, 384, 341.3, 320, 288, 256];
const tuned = s => Math.sqrt((s.M * G) / (s.mu / 1000)) / (2 * s.fork) * 100;
const push = dir => s => { s.dir = dir; s.off = false; s.late = s.r(0, 0.1); };
const slides = [
  { label: 'Slide bridge Q outwards', act: push(1), when: s => s.dir !== 1 },
  { label: 'Slide bridge Q inwards', act: push(-1), when: s => s.dir !== -1 },
  { label: 'Stop', act: s => { s.dir = 0; }, when: s => s.dir !== 0 },
];
const slide = (s, dt) => {
  if (!s.dir) return;
  const stop = 10 + tuned(s) - s.dir * s.late, next = s.Q + s.dir * 4 * dt;
  if ((stop - s.Q) * s.dir > 0 && (stop - next) * s.dir <= 0) { s.Q = stop; s.dir = 0; s.off = true; return; }
  s.Q = Math.max(14, Math.min(95, next)); if (s.Q !== next) s.dir = 0;
};
// Close-up of a level scale in cm, with the red line over the reading.
const strip = (k, x, y, w, value) => {
  const X = q => x + w / 2 + (q - value) * 44, half = w / 88;
  k.rect(x, y, w, 60, { fill: '#f5e7c8' });
  k.inside(x, y, w, 60, () => {
    for (let i = Math.ceil((value - half) * 10); i <= (value + half) * 10; i++) { k.line(X(i / 10), y, X(i / 10), y + (i % 10 ? i % 5 ? 13 : 20 : 28), { w: 1.5 }); if (i % 10 === 0) k.text(i / 10, X(i / 10), y + 44, { align: 'center', bold: true }); }
    k.line(x + w / 2, y, x + w / 2, y + 60, { color: k.C.red });
  });
};
const sonometer = (k, s) => {
  const X = q => 80 + 6 * q, p = X(10), q = X(s.Q), mid = (p + q) / 2, swing = 12 / (1 + ((s.Q - 10 - tuned(s)) / 0.6) ** 2);
  k.rect(-4, 340, 706, 114, { fill: '#e4ddd0', color: null }); k.poly([[0, 340], [702, 340], [702, 450]]);
  k.rect(50, 250, 650, 90, { fill: k.C.wood }); k.scale(80, 250, 600, 0, 100, { step: 1, big: 10 }); k.text('cm', 690, 274, { align: 'center', size: 14 }); k.ellipse(375, 314, 50, 12, { fill: '#8a6b42' });
  k.circle(722, 226, 11, { fill: k.C.metal }); k.line(700, 250, 722, 226, { w: 4 }); k.circle(62, 236, 6, { fill: k.C.lead }); k.line(62, 236, p, 215, { w: 1.5 }); k.line(q, 215, 722, 215, { w: 1.5 });
  for (const side of [-1, 1]) k.poly(Array.from({ length: 25 }, (_, i) => [p + (q - p) * i / 24, 215 + side * swing * Math.sin(Math.PI * i / 24)]), { w: 1.5 });
  for (const [x, name] of [[p, 'P'], [q, 'Q']]) { k.poly([[x, 215], [x - 9, 250], [x + 9, 250]], { close: true, fill: k.C.brass }); k.text(name, x, 196, { align: 'center', bold: true }); }
  const y = s.off ? 238 : 215 - swing; k.poly([[mid - 6, y + 11], [mid, y], [mid + 6, y + 11]], { w: 3, color: k.C.red });
  k.line(100, 250, 100, 170, { w: 5, color: k.C.metal }); k.poly([[88, 100], [88, 160], [100, 170], [112, 160], [112, 100]], { w: 5, color: k.C.metal }); k.text(`${s.fork} Hz`, 100, 82, { align: 'center' });
  k.line(733, 226, 733, 300, { w: 1.5 }); for (let i = 0; i < s.M * 2; i++) k.weight(733, 300 + i * 9, 46, 9); k.text(`${s.M} kg`, 733, 428, { align: 'center' });
  k.label('Paper rider', mid + 60, 160, mid + 4, y + 2); k.text('Bridge Q, close up', 600, 30, { align: 'center', bold: true }); strip(k, 470, 48, 260, s.Q);
  k.text(s.off ? 'The rider has jumped off' : s.dir ? 'Bridge Q is sliding' : 'The rider is on the wire', 290, 78, { align: 'center' });
};

const sound = s => 331.3 * Math.sqrt(1 + s.room / 273.15);
const loud = (s, n) => (sound(s) / s.fork) * 100 * (2 * n - 1) / 4 - 0.3 * s.width; // nth loud position in cm

export default [
  {
    id: 'p11b-1',
    aim: "Find Young's modulus of a wire with Searle's apparatus, and name the metal of the wire.",
    needs: ["Searle's apparatus with two wires of the same metal", 'Slotted 0.5 kg weights', 'Screw gauge reading 0.01 mm', 'Metre tape'],
    idea: "Young's modulus is stress divided by strain, so Y = MgL/(A × l), where A = πd²/4 is the area of the wire and l is its stretch. The graph of micrometer reading against load is a straight line, and its slope is the stretch for each kilogram. Accepted values in 10¹¹ Pa are steel 2.0, copper 1.2, brass 0.9 and aluminium 0.7.",
    steps: ['Choose a load for the test wire. The bubble moves because the wire stretches.', 'Turn the micrometer screw until the bubble is back in the middle, then read the micrometer.', 'Read the screw gauge for the diameter of the wire. It is measured at a new place each time.', 'Repeat for at least five loads.', 'Use the slope of the graph and the mean diameter to find Y.'],
    care: ['Wear safety goggles and keep your feet away from the weights, because a stretched wire can snap.', 'Do not load the wire past its elastic limit.', 'Turn the screw in one direction only, to avoid backlash error.', 'Measure the diameter carefully. It is squared, so its error counts twice.'],
    setup: r => ({ M: 0, metal: r(Object.keys(wires)), L: r(2.5, 3, 0.05), d: r(0.7, 0.9, 0.01), zero: r(1, 2.5, 0.01), turned: -0.2, on: false }),
    controls: [
      { key: 'M', label: 'Load on the test wire', min: 0, max: 4, step: 0.5, unit: 'kg' },
      { label: 'Turn the screw to level the bubble', act: s => { s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.on = false; },
    tick: (s, dt) => { if (!s.on) return; const gap = stretch(s) - s.turned, move = 0.9 * dt; if (Math.abs(gap) <= move) { s.turned = stretch(s); s.on = false; } else s.turned += Math.sign(gap) * move; },
    draw: (k, s) => {
      const gap = Math.max(-1, Math.min(1, stretch(s) - s.turned)), tip = gap * 9, a = Math.atan2(tip, 100) * 180 / Math.PI;
      k.rect(70, 18, 230, 18, { fill: k.C.wood }); k.line(130, 36, 130, 200); k.line(230, 36, 230, 200 + tip);
      k.label('Fixed wire', 106, 90, 129, 100); k.label('Test wire', 254, 90, 231, 100);
      k.rect(110, 200, 40, 90, { fill: k.C.metal }); k.rect(210, 200 + tip, 40, 90, { fill: k.C.metal });
      k.line(130, 226, 230, 226 + tip, { w: 14, color: k.C.brass }); k.ellipse(180, 224 + tip / 2, 34, 7, { fill: '#dff0c8', w: 1.5, angle: a }); k.ellipse(180 - gap * 26, 224 + tip / 2 - gap * 2, 8, 4, { fill: k.C.white, w: 1.5, angle: a });
      k.rect(225, 236 + tip, 10, 66, { fill: k.C.brass }); k.rect(216, 302 + tip, 28, 14, { fill: k.C.brass });
      k.label('Spirit level', 300, 180, 200, 219 + tip / 2); k.label('Micrometer screw', 280, 330, 245, 310 + tip);
      k.line(130, 290, 130, 340); k.weight(130, 340, 60, 34, '1 kg'); k.line(222, 290 + tip, 222, 340 + tip); k.weight(222, 340 + tip, 60, 12); for (let i = 0; i < s.M * 2; i++) k.weight(222, 352 + tip + i * 8, 52, 8);
      k.text('Micrometer on the frame', 440, 30, { bold: true }); k.screw(440, 112, s.zero + s.turned);
      k.text('Screw gauge on the wire', 440, 222, { bold: true }); k.screw(440, 304, across(s));
      k.text(`Length of the test wire by tape: ${s.L.toFixed(2)} m`, 440, 405);
    },
    columns: [
      { key: 'M', label: 'Load M', unit: 'kg', from: s => s.M },
      { key: 'L', label: 'Length L', unit: 'm', from: s => s.L },
      { key: 'd', label: 'Diameter d', unit: 'mm', read: across, tol: 0.01 },
      { key: 'R', label: 'Micrometer', unit: 'mm', read: s => to(s.zero + s.turned, 0.01), tol: 0.01, when: s => Math.abs(stretch(s) - s.turned) < 0.002 || 'Turn the screw until the bubble is in the middle.' },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'M', y: 'R', fit: 'line' },
    results: [
      { ask: "Young's modulus of the wire", unit: '× 10¹¹ Pa', from: (rows, line) => (G * rows[0].L) / (area(mean(rows.map(q => q.d))) * 1e-6 * line.m * 1e-3) / 1e11, true: s => wires[s.metal], tol: 0.06 },
      { ask: 'Metal of the wire', pick: Object.keys(wires), answer: s => s.metal },
    ],
    why: "Y tells how hard it is to stretch a material, whatever the size of the wire. The second wire hangs from the same beam, so a change in room temperature or a sagging beam moves both wires together and does not spoil the reading.",
    trials: [0, 1, 2, 3, 4].map(M => ({ set: { M }, do: ['Turn the screw to level the bubble'], wait: 6 })),
    viva: [
      ['Why are two wires used?', 'The fixed wire cancels the effect of temperature changes and of the support giving way a little.'],
      ['Which is more elastic, steel or rubber?', 'Steel. It needs a much larger stress for the same strain, so its Young\'s modulus is larger.'],
      ["Does Young's modulus change if the wire is made thicker?", 'No. A thicker wire stretches less, but Y depends only on the material and its temperature.'],
      ['Why is a long, thin wire chosen?', 'It stretches more for the same load, so the stretch can be measured with a smaller percentage error.'],
    ],
  },
  {
    id: 'p11b-2',
    aim: 'Find the force constant of a helical spring from a graph of load against pointer reading.',
    needs: ['Helical spring with a pointer', 'Rigid stand', 'Hanger and slotted 50 g weights', 'Vertical scale in millimetres'],
    idea: "Within the elastic limit a spring follows Hooke's law, F = kx, where x is the stretch. The graph of force against pointer reading is a straight line, and its slope is the force constant k. The line need not start at zero, because the pointer has a reading even with no load.",
    steps: ['Start with no load and read the pointer in the close-up.', 'Choose a load and wait until the spring stops bouncing.', 'Read the pointer again. Numbers increase downwards.', 'Repeat for at least five loads.', 'Find the slope of the graph in N/cm and change it to N/m.'],
    care: ['Do not overload the spring. It must go back to its first length when the load is removed.', 'Keep your eye level with the pointer to avoid parallax.', 'The pointer must be close to the scale but must not rub on it.'],
    setup: r => { const s = { m: 0, k: r(10, 20, 0.2), rest: r(6, 8, 0.1), t: 9 }; s.now = s.last = s.rest; return s; },
    controls: [{ key: 'm', label: 'Load', min: 0, max: 300, step: 50, unit: 'g' }],
    change: s => { s.last = s.now; s.t = 0; },
    tick: (s, dt) => { s.t += dt; s.now = pointer(s) + (s.t > 4 ? 0 : (s.last - pointer(s)) * Math.exp(-1.8 * s.t) * Math.cos(9 * s.t)); },
    draw: (k, s) => {
      k.bench(); k.stand(110, 24, 410, 270, 40);
      const at = k.scale(350, 50, 330, 40, 0, { vertical: true, step: 1, big: 5 }), y = at(s.now);
      k.line(250, 44, 250, 56); k.spring(250, 56, 250, y - 8, 12, 13); k.line(250, y - 8, 250, y + 14); k.line(250, y, 349, y, { color: k.C.red });
      for (let i = 0; i < s.m / 50; i++) k.weight(250, y + 14 + i * 5, 40, 5); k.line(232, y + 14, 268, y + 14, { w: 3 });
      k.label('Spring', 176, 66, 236, 74); k.label('Pointer', 176, y + 10, 249, y); k.text('cm', 367, 394, { align: 'center' });
      k.text('Pointer, close up', 600, 90, { align: 'center', bold: true }); k.eyepiece(600, 210, 95, s.now, { down: true });
      k.text(s.t < 4 ? 'The spring is bouncing' : 'The spring is at rest', 600, 330, { align: 'center' });
    },
    columns: [
      { key: 'm', label: 'Load', unit: 'g', from: s => s.m },
      { key: 'R', label: 'Pointer reading', unit: 'cm', read: s => to(s.now, 0.1), tol: 0.1, when: s => s.t >= 4 || 'Wait until the spring stops bouncing.' },
      { key: 'F', label: 'Force F', unit: 'N', calc: q => (q.m / 1000) * G, dp: 2 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'R', y: 'F', fit: 'line' },
    results: [
      { ask: 'Force constant of the spring', unit: 'N/m', from: (rows, line) => line.m * 100, true: s => s.k, tol: 0.03 },
      { ask: 'If the load is doubled, the stretch of the spring', pick: ['stays the same', 'becomes half', 'doubles', 'becomes four times'], answer: () => 'doubles' },
    ],
    why: 'A large k means a stiff spring. The straight line shows that stretch is proportional to force, which is why a spring balance has equally spaced marks.',
    trials: [0, 50, 100, 150, 200, 250, 300].map(m => ({ set: { m }, wait: 5 })),
    viva: [
      ['What happens to the force constant if the spring is cut into two equal parts?', 'Each half has twice the force constant, because the same force stretches half as many turns.'],
      ['Why is the graph not through zero here?', 'The pointer reading is a position on the scale, not a stretch. The reading at no load is the starting point.'],
      ['What are the units of the force constant?', 'Newton per metre.'],
      ['What happens past the elastic limit?', 'The spring stays longer after the load is removed, and force is no longer proportional to stretch.'],
    ],
  },
  {
    id: 'p11b-3',
    aim: "Study how the volume of a fixed amount of air changes with pressure at constant temperature, and check Boyle's law.",
    needs: ["Boyle's law apparatus with a closed tube, an open tube and mercury", 'Vertical scale in millimetres', 'Barometer', 'Set square to read the levels'],
    idea: "Boyle's law says PV is constant for a fixed amount of gas at constant temperature. Here P = H + (B − A), where H is the air pressure and B and A are the mercury levels in the open and closed tubes. So the graph of P against 1/V is a straight line through zero, and its slope is PV.",
    steps: ['Move the open tube up or down.', 'Read the mercury level A in the closed tube and the level B in the open tube.', 'The closed end is at 70.0 cm and the tube has an area of 1 cm², so V = 70.0 − A.', 'Repeat for at least six positions, some with B below A.', 'Find PV from the slope of the graph of P against 1/V.'],
    care: ['Mercury vapour is poisonous. Work over a tray, never touch mercury, and tell your teacher at once about a spill.', 'Move the tube slowly and wait a few minutes before reading, so the air returns to room temperature. This page skips the waiting.', 'Read the top of the curved mercury surface.', 'The trapped air must be dry.'],
    setup: r => ({ z: 0, H: r(74.5, 76, 0.1), K: r(1700, 2000, 10) }),
    controls: [{ key: 'z', label: 'Move the open tube up', min: -40, max: 50, step: 10, unit: 'cm' }],
    draw: (k, s) => {
      const { A, B } = mercury(s), hg = '#8f99a5', y = q => 370 - 3 * q;
      k.bench();
      k.poly([[110, y(20)], [110, 380], [130, 398], [210, 402], [250, Math.min(402, y(30 + s.z) + 14)], [250, y(30 + s.z)]], { w: 12, color: hg });
      k.rect(99, y(A), 22, y(20) - y(A), { fill: hg, color: null }); k.poly([[99, y(20)], [99, y(END)], [121, y(END)], [121, y(20)]], { w: 3 });
      k.rect(239, y(B), 22, y(30 + s.z) - y(B), { fill: hg, color: null }); k.line(239, y(30 + s.z), 239, y(62 + s.z)); k.line(261, y(30 + s.z), 261, y(62 + s.z));
      k.scale(160, 40, 330, 0, 110, { vertical: true, step: 2, big: 10 }); k.text('cm', 183, 383, { align: 'center', size: 15 });
      k.line(121, y(A), 159, y(A), { color: k.C.red, w: 1 }); k.line(207, y(B), 239, y(B), { color: k.C.red, w: 1 });
      k.label('Closed end', 90, 110, 108, y(END)); k.label('Air', 70, y((A + END) / 2), 108, y((A + END) / 2)); k.label('Mercury', 74, 330, 108, 330); k.text('Open tube', 278, Math.max(60, y(56 + s.z)), { color: k.C.soft });
      k.text('Level A, closed tube', 460, 40, { align: 'center', bold: true }); k.eyepiece(460, 150, 88, A, { liquid: hg });
      k.text('Level B, open tube', 680, 40, { align: 'center', bold: true }); k.eyepiece(680, 150, 88, B, { liquid: hg });
      k.text(`Barometer reading today: ${s.H.toFixed(1)} cm of mercury`, 570, 290, { align: 'center' }); k.text('Closed end of the tube: 70.0 cm', 570, 320, { align: 'center' });
    },
    columns: [
      { key: 'H', label: 'Air pressure H', unit: 'cm Hg', from: s => s.H },
      { key: 'A', label: 'Level A', unit: 'cm', read: s => to(mercury(s).A, 0.1), tol: 0.1 },
      { key: 'B', label: 'Level B', unit: 'cm', read: s => to(mercury(s).B, 0.1), tol: 0.1 },
      { key: 'P', label: 'Pressure P', unit: 'cm Hg', calc: q => q.H + q.B - q.A, dp: 1 },
      { key: 'V', label: 'Volume V', unit: 'cm³', calc: q => END - q.A, dp: 1 },
      { key: 'x', label: '1/V', unit: 'per cm³', calc: q => 1 / (END - q.A), dp: 4 },
    ],
    rows: 6,
    graph: { x: 'x', y: 'P', fit: 'origin' },
    results: [
      { ask: 'Value of PV for the trapped air', unit: 'cm Hg × cm³', from: (rows, line) => line.m, true: s => s.K, tol: 0.02 },
      { ask: 'If the volume of the air is made half, its pressure', pick: ['becomes half', 'stays the same', 'doubles', 'becomes four times'], answer: () => 'doubles' },
    ],
    why: 'When the air is squeezed into less space, its molecules hit the walls more often, so the pressure rises in the same ratio as the volume falls. A graph of P against V is a curve, but P against 1/V is a straight line, which is easier to check.',
    trials: [-40, -20, 0, 20, 30, 50].map(z => ({ set: { z } })),
    viva: [
      ['Why must the open tube be moved slowly?', 'Quick squeezing warms the air. The law holds only when the temperature stays the same.'],
      ['What is the pressure of the trapped air when both levels are equal?', 'It equals the pressure of the outside air, H.'],
      ["Why must the trapped air be dry?", "Water vapour can turn to liquid when squeezed, so it does not follow Boyle's law."],
      ['What is the shape of the P-V graph at constant temperature?', 'A rectangular hyperbola.'],
    ],
  },
  {
    id: 'p11b-4',
    aim: 'Find the surface tension of water by measuring how high it rises in fine glass tubes.',
    needs: ['Five clean capillary tubes of different bore', 'Dish of clean water', 'Travelling microscope', 'Needle fixed beside the tubes'],
    idea: 'Surface tension T pulls water up a narrow tube until the weight of the raised water balances it. For clean glass the angle of contact is nearly zero, so h = 2T/(rρg), where r is the radius of the bore. The graph of h against 1/r is a straight line through zero with slope 2T/(ρg).',
    steps: ['Choose a tube.', 'Read the first vernier. The microscope is level with the bottom of the curved water surface in the tube.', 'Read the second vernier. The microscope is level with the needle tip, which just touches the water in the dish.', 'Read the bore on the glass scale at the bottom of the page. The left edge is at zero.', 'Repeat for all five tubes and use the slope to find T.'],
    care: ['Clean the tubes well. A trace of grease changes the angle of contact and lowers the rise.', 'Wet the inside of the tube first, and keep it upright.', 'Handle the tubes gently. They snap easily and the broken ends are sharp.', 'The vernier here reads 0.01 cm. Most real travelling microscopes read 0.001 cm. The small r/3 correction for the curved surface is left out.'],
    setup: r => ({ tube: 1, temp: r(24, 32, 1), needle: r(1, 2, 0.01), bores: [0.8, 0.66, 0.54, 0.46, 0.38].map(b => +(b + r([-0.02, 0, 0.02])).toFixed(2)) }),
    controls: [{ key: 'tube', label: 'Tube', min: 1, max: 5, step: 1, unit: '' }],
    draw: (k, s) => {
      const top = 350, X = i => 52 + i * 38;
      k.rect(18, top, 250, 60, { fill: k.C.water, color: null, alpha: 0.85 }); k.poly([[18, 330], [18, 410], [268, 410], [268, 330]]); k.line(0, 412, 360, 412, { color: k.C.wood, w: 5 });
      s.bores.forEach((b, i) => { const x = X(i), h = rise({ ...s, tube: i + 1 }) * 24, w = 1.5 + b * 4, on = i + 1 === s.tube; k.rect(x - w, top - h, 2 * w, h + 35, { fill: k.C.water, color: null }); k.line(x - w, 110, x - w, 385, { w: on ? 3 : 1.5, color: on ? k.C.ink : k.C.soft }); k.line(x + w, 110, x + w, 385, { w: on ? 3 : 1.5, color: on ? k.C.ink : k.C.soft }); k.text(i + 1, x, 92, { align: 'center', bold: on, color: on ? k.C.ink : k.C.soft }); });
      const m = top - rise(s) * 24;
      k.line(240, 270, 240, top, { w: 3 }); k.poly([[237, 338], [240, top], [243, 338]], { close: true, fill: k.C.lead }); k.label('Needle', 286, 326, 242, 318);
      k.rect(284, m - 11, 62, 22, { fill: k.C.metal, r: 3 }); k.rect(346, m - 8, 14, 16, { fill: k.C.black }); k.line(X(s.tube - 1) + 6, m, 284, m, { color: k.C.red, w: 1, dash: [4, 4] });
      k.text('Capillary tubes', 128, 62, { align: 'center' }); k.text(`Water at ${s.temp} °C`, 128, 432, { align: 'center' });
      k.text('Microscope at the water in the tube', 390, 24, { bold: true }); k.vernier(402, 90, (s.needle + rise(s)) * 10, { px: 20 });
      k.text('Microscope at the needle tip', 390, 168, { bold: true }); k.vernier(402, 234, s.needle * 10, { px: 20 });
      k.text('Bore in mm, 1 small mark = 0.02 mm', 390, 310, { bold: true });
      const b = s.bores[s.tube - 1] * 320, x0 = 420;
      k.rect(390, 326, 386, 60, { fill: '#c9d6dd' }); k.inside(391, 327, 384, 58, () => k.circle(x0 + b / 2, 384, b / 2, { fill: k.C.white }));
      k.rect(390, 386, 386, 48, { fill: k.C.white }); for (let i = 0; i <= 50; i++) { k.line(x0 + i * 6.4, 386, x0 + i * 6.4, 386 + (i % 10 ? i % 5 ? 9 : 15 : 21), { w: 1 }); if (i % 10 === 0) k.text((i / 50).toFixed(1), x0 + i * 6.4, 419, { size: 15, align: 'center' }); }
    },
    columns: [
      { key: 'tube', label: 'Tube', from: s => s.tube },
      { key: 'd', label: 'Bore d', unit: 'mm', read: s => s.bores[s.tube - 1], tol: 0.02 },
      { key: 'm', label: 'Water in the tube', unit: 'cm', read: s => to(s.needle + rise(s), 0.01), tol: 0.01 },
      { key: 'n', label: 'Needle tip', unit: 'cm', read: s => to(s.needle, 0.01), tol: 0.01 },
      { key: 'h', label: 'Rise h', unit: 'cm', calc: q => q.m - q.n, dp: 2 },
      { key: 'x', label: '1/r', unit: 'per cm', calc: q => 20 / q.d, dp: 1 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'x', y: 'h', fit: 'origin' },
    results: [
      { ask: 'Surface tension of the water', unit: '× 10⁻³ N/m', from: (rows, line) => (line.m * 1e-4 * 1000 * G) / 2 * 1000, true: tension, tol: 0.03 },
      { ask: 'If the bore is made half as wide, the water rises', pick: ['half as high', 'to the same height', 'twice as high', 'four times as high'], answer: () => 'twice as high' },
    ],
    why: 'The pull of surface tension acts round the edge of the bore and grows with r, but the weight of the raised water grows with r². So a narrower tube lifts the water higher. Surface tension of water is about 72 × 10⁻³ N/m near room temperature and falls as water gets warmer.',
    trials: [1, 2, 3, 4, 5].map(tube => ({ set: { tube } })),
    viva: [
      ['What would mercury do in a glass tube?', 'It would go down below the outside level, because its angle of contact with glass is about 135° to 140°.'],
      ['What happens if the tube is shorter than the rise h?', 'Water does not overflow. It reaches the top and its surface becomes flatter.'],
      ['How does temperature change surface tension?', 'Surface tension falls as the temperature rises.'],
      ['Why should the tube be free of grease?', 'Grease stops water from wetting the glass, so the angle of contact is no longer zero.'],
    ],
  },
  {
    id: 'p11b-5',
    aim: 'Find the coefficient of viscosity of glycerine from the terminal velocity of small steel balls.',
    needs: ['Tall wide glass jar of glycerine with marks A and B', 'Five steel balls of different size', 'Screw gauge reading 0.01 mm', 'Stopwatch reading 0.1 s', 'Magnet to take the balls out'],
    idea: "A small ball falling in a thick liquid soon reaches a steady speed, its terminal velocity, when weight is balanced by upthrust and viscous drag. Stokes' law gives v = 2r²(ρ − σ)g/(9η), where ρ and σ are the densities of the ball and the liquid. So v against r² is a straight line through zero, and its slope gives η.",
    steps: ['Choose a ball and read its diameter on the screw gauge.', 'Drop the ball gently at the centre of the jar.', 'The stopwatch runs while the ball falls from mark A to mark B, 30 cm apart. Read it.', 'Repeat for all five balls.', 'Use the slope of v against r² to find η.'],
    care: ['Mark A must be well below the surface, so that the ball has already reached its steady speed.', 'Drop the ball along the middle of the jar, away from the walls.', 'Wipe up spilt glycerine at once, because it makes the floor slippery.', "This page uses plain Stokes' law. A real jar slows the ball a little because of its walls. The stopwatch here runs four times faster than real life."],
    setup: r => ({ ball: 1, eta: r(0.65, 0.85, 0.01), balls: [1.6, 2, 2.4, 2.8, 3.1].map(d => +(d + r(-0.1, 0.1, 0.01)).toFixed(2)), time: 0, on: false, done: false, slip: 0 }),
    controls: [
      { key: 'ball', label: 'Steel ball', min: 1, max: 5, step: 1, unit: '' },
      { label: 'Drop the ball', act: s => { s.time = 0; s.on = true; s.done = false; s.slip = s.r(-0.1, 0.1, 0.1); }, when: s => !s.on },
    ],
    change: s => { s.time = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; const end = 42 / fall(s); s.time += dt * 4; if (s.time >= end) { s.time = end; s.on = false; s.done = true; } },
    draw: (k, s) => {
      const y = s.on || s.done ? 60 + 8 * fall(s) * s.time : 42;
      k.bench(); k.rect(92, 60, 116, 346, { fill: '#f4ecc9', color: null }); k.poly([[86, 26], [90, 34], [90, 408], [210, 408], [210, 34], [214, 26]], { w: 3 });
      k.line(84, 120, 216, 120, { color: k.C.red }); k.line(84, 360, 216, 360, { color: k.C.red }); k.text('A', 70, 120, { align: 'center', bold: true }); k.text('B', 70, 360, { align: 'center', bold: true });
      k.circle(150, y, s.balls[s.ball - 1] * 2, { fill: k.C.metal, w: 1.5 });
      k.scale(224, 120, 240, 30, 0, { vertical: true, step: 1, big: 10 }); k.text('cm', 241, 376, { align: 'center', size: 15 }); k.label('Glycerine', 280, 84, 200, 84);
      k.clock(345, 210, watch(s)); k.text(s.done ? 'Ball has passed B' : s.on ? watch(s) > 0 ? 'Timing A to B' : 'Falling' : 'Ready', 345, 320, { align: 'center' });
      k.text(`Diameter of ball ${s.ball}`, 470, 60, { bold: true }); k.screw(470, 150, s.balls[s.ball - 1]);
      k.text(`Density of steel ρ = ${STEEL} kg/m³`, 470, 265); k.text(`Density of glycerine σ = ${GLYC} kg/m³`, 470, 295); k.text('Distance from A to B = 30.0 cm', 470, 325);
    },
    columns: [
      { key: 'ball', label: 'Ball', from: s => s.ball },
      { key: 'd', label: 'Diameter d', unit: 'mm', read: s => s.balls[s.ball - 1], tol: 0.01 },
      { key: 't', label: 'Time A to B', unit: 's', read: s => to(watch(s), 0.1), tol: 0.1, when: s => s.done || 'Drop the ball and wait until it passes mark B.' },
      { key: 'r2', label: 'r²', unit: 'mm²', calc: q => (q.d / 2) ** 2, dp: 2 },
      { key: 'v', label: 'Velocity v', unit: 'cm/s', calc: q => 30 / q.t, dp: 2 },
    ],
    rows: 5,
    graph: { x: 'r2', y: 'v', fit: 'origin' },
    results: [
      { ask: 'Viscosity η of the glycerine', unit: 'Pa s', from: (rows, line) => (2 * (STEEL - GLYC) * G) / (9 * line.m * 1e4), true: s => s.eta, tol: 0.04 },
      { ask: 'If the radius of the ball is doubled, its terminal velocity', pick: ['stays the same', 'doubles', 'becomes four times', 'becomes half'], answer: () => 'becomes four times' },
    ],
    why: 'The weight of the ball grows with r³ but the drag only with r, so bigger balls fall faster. Glycerine is hundreds of times more viscous than water. Its viscosity drops quickly when it is warmed, from about 0.95 Pa s at 25 °C to about 0.6 Pa s at 30 °C, so always note the temperature.',
    trials: [1, 2, 3, 4, 5].map(ball => ({ set: { ball }, do: ['Drop the ball'], wait: 14 })),
    viva: [
      ['What is terminal velocity?', 'The steady velocity of a falling body when the net force on it has become zero.'],
      ['Why is water not used in place of glycerine?', "Water has very low viscosity. The ball would fall fast and make eddies, so Stokes' law would not hold."],
      ['Why should the jar be wide?', 'Near a wall the liquid cannot move aside easily, so the ball falls slower than Stokes\' law says.'],
      ['What happens to viscosity when a liquid is heated?', 'It decreases. For a gas it increases.'],
    ],
  },
  {
    id: 'p11b-6',
    aim: 'Study how the temperature of a hot body falls with time, and draw its cooling curve.',
    needs: ['Copper calorimeter with a lid, stirrer and wooden box', 'Hot water at about 80 °C', 'Thermometer read to 0.5 °C', 'Stopwatch', 'Second thermometer for the room'],
    idea: "Newton's law of cooling says the rate of cooling is proportional to the difference between the temperature of the body θ and of the room θ₀. This gives θ − θ₀ = (difference at the start) × e^(−kt). So k = ln(first difference ÷ last difference) ÷ time between them.",
    steps: ['Read the thermometer at time zero and record it.', 'Choose how long to wait, then let the water cool. The stopwatch stops for you at the end of the wait.', 'Read the thermometer and record again.', 'Take at least eight readings, until the water is well below 50 °C.', 'Look at the shape of the curve, then use the first and last readings to find k.'],
    care: ['Hot water burns. Pour it slowly and hold the calorimeter with a cloth.', 'Stir gently all the time, so that the water has the same temperature everywhere.', 'Keep the bulb in the middle of the water, away from the walls.', 'Keep the fan off. A draught changes the rate of cooling. On this page a few minutes pass in a few seconds.'],
    setup: r => ({ gap: 4, t: 0, goal: 0, room: r(24, 31, 0.5), k: r(0.03, 0.05, 0.001) }),
    controls: [
      { key: 'gap', label: 'Wait between readings', min: 2, max: 6, step: 1, unit: 'min' },
      { label: 'Let it cool', act: s => { s.goal = s.t + s.gap; }, when: s => s.t >= s.goal },
      { label: 'Start again with hot water', act: s => { s.t = s.goal = 0; }, when: s => s.t >= s.goal && s.t > 0 },
    ],
    tick: (s, dt) => { s.t = Math.min(s.goal, s.t + dt * 2); },
    draw: (k, s) => {
      k.bench(); k.rect(80, 220, 240, 190, { fill: k.C.wood }); k.rect(104, 220, 192, 172, { fill: '#efe3cc', w: 1 });
      k.beaker(200, 385, 140, 150, { level: 0.8 }); k.rect(118, 226, 164, 9, { fill: k.C.wood });
      k.line(150, 170, 150, 368, { w: 3, color: k.C.copper }); k.line(136, 368, 184, 368, { w: 3, color: k.C.copper });
      k.thermometer(210, 40, 330, hot(s), 20, 90);
      k.label('Stirrer', 96, 170, 149, 184); k.label('Hot water', 346, 330, 262, 330); k.label('Wooden box', 346, 380, 321, 380); k.label('Lid', 346, 205, 280, 229);
      k.text('Thermometer, close up', 470, 34, { align: 'center', bold: true }); k.eyepiece(470, 140, 90, hot(s), { step: 0.5, big: 2, liquid: k.C.red });
      k.text('Stopwatch', 690, 70, { align: 'center', bold: true }); k.digital(690, 110, s.t.toFixed(1), 'min'); k.text(s.t < s.goal ? 'Cooling' : 'Take the reading now', 690, 150, { align: 'center' });
      k.text(`Room temperature: ${s.room.toFixed(1)} °C`, 690, 210, { align: 'center' });
    },
    columns: [
      { key: 't', label: 'Time t', unit: 'min', from: s => +s.t.toFixed(1) },
      { key: 'q', label: 'Temperature θ', unit: '°C', read: s => to(hot(s), 0.5), tol: 0.5, when: s => s.t >= s.goal || 'Wait until the stopwatch stops.' },
      { key: 'room', label: 'Room θ₀', unit: '°C', from: s => s.room },
      { key: 'x', label: 'θ − θ₀', unit: '°C', calc: q => q.q - q.room, dp: 1 },
      { key: 'ln', label: 'ln(θ − θ₀)', calc: q => Math.log(Math.max(0.1, q.q - q.room)), dp: 2 },
    ],
    rows: 8,
    unique: true,
    graph: { x: 't', y: 'q', fit: 'smooth' },
    results: [
      { ask: 'Cooling constant k', unit: 'per minute', from: rows => { const list = [...rows].sort((a, b) => a.t - b.t), a = list[0], b = list[list.length - 1]; return (a.ln - b.ln) / (b.t - a.t); }, true: s => s.k, tol: 0.05 },
      { ask: 'As the water gets close to room temperature, it cools', pick: ['faster and faster', 'at a steady rate', 'more and more slowly', 'until it is colder than the room'], answer: () => 'more and more slowly' },
    ],
    why: 'The curve is steep at first and then flattens, because heat is lost faster when the body is much hotter than its surroundings. The curve gets closer and closer to room temperature but never goes below it.',
    trials: [{}, ...Array(8).fill({ set: { gap: 4 }, do: ['Let it cool'], wait: 3 })],
    viva: [
      ["When does Newton's law of cooling hold well?", 'When the difference between the body and its surroundings is small, or when moving air carries the heat away.'],
      ['Will the hot water ever become colder than the room by itself?', 'No. Once both are at the same temperature there is no net flow of heat.'],
      ['Why is the graph of ln(θ − θ₀) against time a straight line?', 'Because θ − θ₀ falls by the same fraction in equal times. The slope of that line is −k.'],
      ['Why is the water stirred?', 'So the thermometer shows the temperature of all the water and not of one layer.'],
    ],
  },
  {
    id: 'p11b-7',
    aim: 'Find the specific heat capacity of a solid by the method of mixtures, and name the metal.',
    needs: ['Metal solid on a thread', 'Steam heater', 'Copper calorimeter with stirrer, in a wooden box', 'Thermometers read to 0.2 °C and 0.5 °C', 'Digital balance'],
    idea: 'Heat lost by the hot solid equals heat gained by the water and the calorimeter. So m c (T − θ) = (M × 4.186 + W × 0.39)(θ − t), with masses in grams. Here m is the solid, M the water, W the copper calorimeter with its stirrer, T the hot temperature, t the first water temperature and θ the final temperature. Accepted values in J/(kg K) are aluminium 900, iron 450, copper 390 and lead 130.',
    steps: ['Choose the mass of water and how you will carry the solid.', 'Read the temperature of the solid in steam and of the water before mixing.', 'Drop the solid into the water and wait until the temperature stops rising.', 'Read the final temperature.', 'Repeat with other amounts of water, take the mean, and name the metal.'],
    care: ['Steam and the hot solid can burn you. Lift the solid by its thread.', 'Move the solid quickly, so that it does not cool in the air.', 'Lower the solid gently. Splashed water carries heat away.', 'Stir gently until the temperature is steady. The small loss of heat to the box is left out on this page.'],
    setup: r => ({ water: 150, move: 'Quickly', metal: r(Object.keys(heats)), m: r(240, 280, 1), W: r(100, 130, 1), T: r(98, 99.5, 0.5), cold: r(25, 30, 0.2), t: 0, in: false }),
    controls: [
      { key: 'water', label: 'Water in the calorimeter', min: 100, max: 200, step: 25, unit: 'g' },
      { key: 'move', label: 'Carry the solid', options: ['Quickly', 'Slowly'] },
      { label: 'Drop the solid into the water', act: s => { s.in = true; s.t = 0; }, when: s => !s.in },
      { label: 'Start again with fresh water', act: s => { s.in = false; s.t = 0; }, when: s => s.in },
    ],
    change: s => { s.in = false; s.t = 0; },
    tick: (s, dt) => { if (s.in) s.t += dt; },
    draw: (k, s) => {
      const solid = (x, y) => { k.line(x, y - 90, x, y, { w: 1.5 }); k.rect(x - 11, y, 22, 40, { fill: k.C.metal, r: 3 }); };
      k.bench(); k.burner(85, 410, true); k.line(35, 318, 135, 318, { w: 4 }); k.line(42, 318, 34, 410, { w: 3 }); k.line(128, 318, 136, 410, { w: 3 });
      k.beaker(85, 316, 96, 100, { level: 0.55 }); k.tube(85, 304, 130, { r: 18 }); if (!s.in) solid(85, 246);
      k.rect(178, 270, 150, 140, { fill: k.C.wood }); k.beaker(253, 402, 110, 110, { level: 0.35 + s.water / 500, liquid: k.C.water }); if (s.in) solid(230, 352);
      k.line(205, 230, 205, 385, { w: 3, color: k.C.copper }); k.line(205, 385, 240, 385, { w: 3, color: k.C.copper }); k.thermometer(278, 150, 240, mixture(s), 20, 60);
      k.label('Steam', 30, 170, 72, 215); k.label('Stirrer', 180, 218, 204, 240); k.text('Heater', 85, 432, { align: 'center' }); k.text('Calorimeter in its box', 253, 432, { align: 'center' });
      k.text('Solid in steam', 440, 40, { align: 'center', bold: true }); k.eyepiece(440, 122, 64, s.T, { step: 0.5, big: 2, liquid: k.C.red });
      k.text('Water before', 580, 40, { align: 'center', bold: true }); k.eyepiece(580, 122, 64, s.cold, { step: 0.2, big: 1, liquid: k.C.red });
      k.text('Mixture', 720, 40, { align: 'center', bold: true });
      if (s.in) k.eyepiece(720, 122, 64, mixture(s), { step: 0.2, big: 1, liquid: k.C.red }); else { k.circle(720, 122, 64, { fill: k.C.white, w: 4, color: k.C.soft }); k.text('Not mixed', 720, 122, { align: 'center', color: k.C.soft }); }
      k.text(!s.in ? 'The solid is in the steam' : s.t < 8 ? 'The temperature is changing' : 'The temperature is steady', 580, 212, { align: 'center' });
      k.digital(480, 290, s.m, 'g'); k.text('Solid', 480, 326, { align: 'center' }); k.digital(670, 290, s.W, 'g'); k.text('Calorimeter and stirrer', 670, 326, { align: 'center' });
    },
    columns: [
      { key: 'move', label: 'Carried', from: s => s.move },
      { key: 'm', label: 'Solid m', unit: 'g', from: s => s.m },
      { key: 'M', label: 'Water M', unit: 'g', from: s => s.water },
      { key: 'W', label: 'Calorimeter W', unit: 'g', from: s => s.W },
      { key: 'T', label: 'Hot solid T', unit: '°C', read: s => s.T, tol: 0.5 },
      { key: 't', label: 'Water before t', unit: '°C', read: s => s.cold, tol: 0.2 },
      { key: 'q', label: 'Final θ', unit: '°C', read: s => to(mixture(s), 0.2), tol: 0.2, when: s => (s.in && s.t >= 8) || 'Drop the solid in and wait until the temperature is steady.' },
      { key: 'c', label: 'Heat capacity c', unit: 'J/(kg K)', calc: q => ((q.M * 4.186 + q.W * 0.39) * (q.q - q.t)) / (q.m * (q.T - q.q)) * 1000, dp: 0 },
    ],
    rows: 3,
    results: [
      { ask: 'Specific heat capacity of the solid (mean of the quick transfers)', unit: 'J/(kg K)', from: rows => { const quick = rows.filter(q => q.move === 'Quickly'); return mean((quick.length ? quick : rows).map(q => q.c)); }, true: s => heats[s.metal], tol: 0.04 },
      { ask: 'Metal of the solid', pick: Object.keys(heats), answer: s => s.metal },
    ],
    why: 'A metal with a small specific heat capacity warms the water only a little, even when it starts near 100 °C. If the solid is carried slowly, it loses heat to the air on the way, so the water warms less and the value of c comes out too low.',
    trials: [100, 125, 150, 200].map(water => ({ set: { water }, do: ['Drop the solid into the water'], wait: 9 })),
    viva: [
      ['What is the principle of the method of mixtures?', 'When no heat escapes, heat lost by the hot body equals heat gained by the cold body.'],
      ['Why is a calorimeter made of copper?', 'Copper conducts heat well and has a low specific heat capacity, so it warms quickly and takes little heat.'],
      ['Why is the calorimeter kept in a wooden box?', 'Wood and the air inside the box are poor conductors, so little heat is lost.'],
      ['What is water equivalent?', 'The mass of water that needs the same heat as the calorimeter for the same rise in temperature.'],
    ],
  },
  {
    id: 'p11b-8',
    aim: 'Find how the frequency of a stretched wire depends on its length when the tension stays the same.',
    needs: ['Sonometer with a steel wire', 'Eight tuning forks', '4 kg load', 'Rubber pad', 'Small paper rider'],
    idea: 'A wire fixed at both ends has a basic frequency f = (1/2l)√(T/μ), where l is the length between the bridges, T the tension and μ the mass of 1 m of wire. For a fixed tension f × l is constant, so f against 1/l is a straight line through zero. When the wire is in tune with the fork, it shakes strongly and throws off the paper rider.',
    steps: ['Choose a tuning fork. Its stem is pressed on the sonometer box.', 'Slide bridge Q until the paper rider jumps off. Think which way you must move it.', 'Read bridge Q in the close-up. Bridge P is at 10.0 cm.', 'Repeat for at least six forks.', 'Use the slope of f against 1/l.'],
    care: ['Strike the fork on a rubber pad, never on the table.', 'Put the rider midway between the bridges, where the wire moves most.', 'Take some readings while sliding outwards and some while sliding inwards.', 'Wear goggles and do not lean over the wire. It can snap.'],
    setup: r => ({ fork: 512, M: 4, mu: r(1.2, 1.8, 0.01), Q: 15, dir: 0, off: false, late: 0 }),
    controls: [{ key: 'fork', label: 'Tuning fork (Hz)', options: forks }, ...slides],
    change: s => { s.dir = 0; s.off = false; },
    tick: slide,
    draw: sonometer,
    columns: [
      { key: 'f', label: 'Frequency f', unit: 'Hz', from: s => s.fork },
      { key: 'Q', label: 'Bridge Q', unit: 'cm', read: s => to(s.Q, 0.1), tol: 0.1, when: s => s.off || 'Slide bridge Q until the paper rider jumps off.' },
      { key: 'l', label: 'Length l', unit: 'cm', calc: q => q.Q - 10, dp: 1 },
      { key: 'x', label: '1/l', unit: 'per m', calc: q => 100 / Math.max(0.1, q.Q - 10), dp: 2 },
      { key: 'fl', label: 'f × l', unit: 'Hz m', calc: q => q.f * (q.Q - 10) / 100, dp: 1 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'x', y: 'f', fit: 'origin' },
    results: [
      { ask: 'Value of f × l from the slope', unit: 'Hz m', from: (rows, line) => line.m, true: s => tuned(s) / 100 * s.fork, tol: 0.02 },
      { ask: 'Length that would be in tune with a 440 Hz fork', unit: 'cm', from: (rows, line) => line.m / 440 * 100, true: s => tuned({ ...s, fork: 440 }), tol: 0.02 },
    ],
    why: 'A shorter wire gives a higher note. That is why a sitar or guitar player presses a string to raise its pitch. Twice f × l is also the speed of the wave along the wire.',
    trials: forks.map(fork => ({ set: { fork }, do: ['Slide bridge Q outwards'], wait: 5 })),
    viva: [
      ['Why does the rider fall off?', 'At resonance the middle of the wire moves up and down so strongly that it throws the light paper off.'],
      ['What is resonance?', 'Large vibration of a body when it is driven at its own natural frequency.'],
      ['Would the rider jump at the middle if the wire were twice as long?', 'No. The wire would then shake in two halves, and its middle point would be a node that stays still.'],
      ['What does the hollow box do?', 'It makes the sound louder, because a large volume of air is made to vibrate.'],
    ],
  },
  {
    id: 'p11b-9',
    aim: 'Find how the length of a wire in tune with one fork depends on its tension, and find the mass per metre of the wire.',
    needs: ['Sonometer with a steel wire', 'Tuning fork of 256 Hz', 'Hanger and slotted 0.5 kg weights', 'Rubber pad', 'Small paper rider'],
    idea: 'For a wire, f = (1/2l)√(T/μ). If f is kept the same, l² = T/(4f²μ), so l² against tension is a straight line through zero. The tension is T = Mg, where M is the load with its hanger.',
    steps: ['Choose a load. More load means more tension.', 'Slide bridge Q until the paper rider jumps off. Think which way you must move it.', 'Read bridge Q in the close-up. Bridge P is at 10.0 cm.', 'Repeat for at least six loads.', 'Find the slope of l² against M in cm²/kg. Then μ = g/(4f² × slope), with the slope in m²/kg.'],
    care: ['Do not go over the safe load of the wire, and keep your feet away from the weights.', 'Count the mass of the hanger in the load.', 'The pulley must turn freely. Friction in it makes the tension less than Mg.', 'Put the rider midway between the bridges.'],
    setup: r => ({ fork: 256, M: 1, mu: r(1.2, 1.8, 0.01), Q: 15, dir: 0, off: false, late: 0 }),
    controls: [{ key: 'M', label: 'Load with hanger', min: 1, max: 6, step: 0.5, unit: 'kg' }, ...slides],
    change: s => { s.dir = 0; s.off = false; },
    tick: slide,
    draw: sonometer,
    columns: [
      { key: 'M', label: 'Load M', unit: 'kg', from: s => s.M },
      { key: 'T', label: 'Tension', unit: 'N', calc: q => q.M * G, dp: 1 },
      { key: 'Q', label: 'Bridge Q', unit: 'cm', read: s => to(s.Q, 0.1), tol: 0.1, when: s => s.off || 'Slide bridge Q until the paper rider jumps off.' },
      { key: 'l', label: 'Length l', unit: 'cm', calc: q => q.Q - 10, dp: 1 },
      { key: 'l2', label: 'l²', unit: 'cm²', calc: q => (q.Q - 10) ** 2, dp: 0 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'M', y: 'l2', fit: 'origin' },
    results: [
      { ask: 'Mass of 1 m of the wire', unit: 'g', from: (rows, line) => G / (4 * 256 ** 2 * line.m * 1e-4) * 1000, true: s => s.mu, tol: 0.03 },
      { ask: 'To keep the same note with four times the tension, the length must be', pick: ['the same', 'twice as long', 'half as long', 'four times as long'], answer: () => 'twice as long' },
    ],
    why: 'More tension makes waves travel faster along the wire, so a longer piece is needed for the same note. The length grows with the square root of the tension. Musicians use the same idea when they tighten a string to raise its pitch.',
    trials: [1, 2, 3, 4, 5, 6].map(M => ({ set: { M }, do: ['Slide bridge Q outwards'], wait: 5 })),
    viva: [
      ['How does the speed of a wave on a wire depend on tension?', 'It is proportional to the square root of the tension, v = √(T/μ).'],
      ['What would you change to get a lower note without changing length or tension?', 'Use a thicker or denser wire, which has more mass per metre.'],
      ['Are the waves on the sonometer wire travelling or stationary?', 'Stationary. They form when waves sent to the bridges and waves coming back from them overlap.'],
      ['What kind of waves are they?', 'Transverse. The wire moves at right angles to its length.'],
    ],
  },
  {
    id: 'p11b-10',
    aim: 'Find the speed of sound in air at room temperature with a resonance tube, using two resonance positions.',
    needs: ['Resonance tube with a movable water can', 'Tuning forks of known frequency', 'Rubber pad and rubber bands', 'Sound level meter', 'Thermometer'],
    idea: 'An air column closed by water resonates when its length plus a small end correction e is λ/4, and again at 3λ/4. Subtracting the two gives l₂ − l₁ = λ/2, so e cancels and v = 2f(l₂ − l₁). The end correction itself is e = (l₂ − 3l₁)/2.',
    steps: ['Choose a fork and hold it over the tube.', 'Lower the water until the sound is loudest. A rubber band marks the level.', 'Lower the water again to find the second loud position.', 'Read both rubber bands. The zero of the scale is at the top of the tube.', 'Repeat for at least four forks, then use the slope of l₂ − l₁ against the period 1/f. Speed is twice the slope.'],
    care: ['Hold the vibrating prongs above the tube without touching the glass, which would crack.', 'Strike the fork on a rubber pad.', 'Lower the water slowly near the loud position. In a real room, find each position twice and take the mean.', 'Read the bottom of the curved water surface.'],
    setup: r => ({ fork: 512, room: r(22, 33, 1), width: r(3, 5, 0.5), l: 4, on: false, bands: [] }),
    controls: [
      { key: 'fork', label: 'Tuning fork (Hz)', options: forks.slice(0, 6) },
      { label: 'Lower the water to the next loud sound', act: s => { s.on = true; }, when: s => !s.on && s.bands.length < 2 },
      { label: 'Raise the water to the top', act: s => { s.on = false; s.l = 4; s.bands = []; }, when: s => s.l > 4 },
    ],
    change: s => { s.on = false; s.l = 4; s.bands = []; },
    tick: (s, dt) => { if (!s.on) return; const stop = loud(s, s.bands.length + 1); s.l += dt * 10; if (s.l >= stop) { s.l = stop; s.on = false; s.bands = [...s.bands, stop]; } },
    draw: (k, s) => {
      const y = q => 60 + 3.4 * q, near = Math.max(...[1, 2].map(n => 1 / (1 + (s.l - loud(s, n)) ** 2))), can = y(s.l) + 45;
      k.bench(); k.line(150, 402, 300, 402, { w: 8, color: '#9fb0bb' }); k.line(300, 402, 300, can, { w: 8, color: '#9fb0bb' });
      k.rect(130, y(s.l), 40, 400 - y(s.l), { fill: k.C.water, color: null }); k.line(130, 60, 130, 400, { w: 3 }); k.line(170, 60, 170, 400, { w: 3 }); k.line(130, 400, 170, 400, { w: 3 });
      k.scale(180, 60, 340, 100, 0, { vertical: true, step: 1, big: 10 }); k.text('cm', 203, 46, { align: 'center', size: 15 });
      k.beaker(300, can, 80, 75, { level: 0.67 }); k.label('Water can', 372, can - 12, 341, can - 20);
      k.poly([[182, 24], [112, 24], [106, 31], [112, 38], [182, 38]], { w: 5, color: k.C.metal }); k.line(56, 31, 106, 31, { w: 5, color: k.C.metal }); k.text(`${s.fork} Hz`, 48, 31, { align: 'right', size: 15 });
      if (near > 0.2) for (const r of [10, 18, 26]) k.arc(150, 62, r, 215, 325, { color: k.C.blue, w: 1 + 2 * near });
      s.bands.forEach((q, i) => { k.rect(125, y(q) - 3, 50, 6, { fill: k.C.red, color: null }); k.label(`Band ${i + 1}`, 72, y(q) - 16, 124, y(q)); });
      [500, 690].forEach((x, i) => { k.text(`Band ${i + 1}, close up`, x, 36, { align: 'center', bold: true }); if (s.bands[i] !== undefined) k.eyepiece(x, 132, 80, s.bands[i], { down: true }); else { k.circle(x, 132, 80, { fill: k.C.white, w: 4, color: k.C.soft }); k.text('No band yet', x, 132, { align: 'center', color: k.C.soft }); } });
      k.meter(680, 330, 45 + 38 * near, 90, 'dB', { min: 40 }); k.text('Sound level meter', 680, 258, { align: 'center' });
      k.text(`Room: ${s.room} °C`, 440, 300); k.text(`Inside width: ${s.width.toFixed(1)} cm`, 440, 330); k.text(s.on ? 'Water is going down' : s.bands.length ? 'Loud sound' : 'Water is near the top', 440, 360);
    },
    columns: [
      { key: 'f', label: 'Frequency f', unit: 'Hz', from: s => s.fork },
      { key: 'l1', label: 'First position l₁', unit: 'cm', read: s => to(s.bands[0], 0.1), tol: 0.1, when: s => s.bands.length > 0 || 'Lower the water to find the first loud sound.' },
      { key: 'l2', label: 'Second position l₂', unit: 'cm', read: s => to(s.bands[1], 0.1), tol: 0.1, when: s => s.bands.length > 1 || 'Lower the water again to find the second loud sound.' },
      { key: 'p', label: 'Period 1/f', unit: 'ms', calc: q => 1000 / q.f, dp: 3 },
      { key: 'gap', label: 'l₂ − l₁', unit: 'cm', calc: q => q.l2 - q.l1, dp: 1 },
      { key: 'v', label: 'v = 2f(l₂ − l₁)', unit: 'm/s', calc: q => 2 * q.f * (q.l2 - q.l1) / 100, dp: 1 },
    ],
    rows: 4,
    graph: { x: 'p', y: 'gap', fit: 'origin' },
    results: [
      { ask: 'Speed of sound in the room', unit: 'm/s', from: (rows, line) => 2 * line.m * 10, true: sound, tol: 0.01 },
      { ask: 'End correction of the tube (mean)', unit: 'cm', from: rows => mean(rows.map(q => (q.l2 - 3 * q.l1) / 2)), true: s => 0.3 * s.width, tol: 0.15 },
    ],
    why: 'Sound travels at about 331 m/s at 0 °C and gains about 0.6 m/s for each degree, so it is near 347 m/s at 27 °C. The air just outside the open end also vibrates, which makes the tube act as if it were longer by about 0.3 times its inside width.',
    trials: forks.slice(0, 6).map(fork => ({ set: { fork }, do: ['Lower the water to the next loud sound', 'Lower the water to the next loud sound'], wait: 8 })),
    viva: [
      ['Why are two resonance positions used?', 'Their difference is exactly half a wavelength, so the end correction cancels out.'],
      ['Is there a node or an antinode at the water surface?', 'A node of displacement. The air there cannot move into the water. The open end is an antinode.'],
      ['Does the speed of sound depend on the fork?', 'No. A fork of higher frequency gives a shorter wavelength, but the speed is the same.'],
      ['Does air pressure change the speed of sound?', 'Not at constant temperature, because pressure and density change in the same ratio.'],
    ],
  },
];
