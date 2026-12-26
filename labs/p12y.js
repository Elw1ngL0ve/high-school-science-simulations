const one = v => +v.toFixed(1), sin = d => Math.sin((d * Math.PI) / 180), asin = v => (Math.asin(v) * 180) / Math.PI;
const mean = (rows, key) => rows.reduce((t, r) => t + r[key], 0) / rows.length;
const shuffle = (r, list) => { const left = [...list], out = []; while (left.length) out.push(...left.splice(left.indexOf(r(left)), 1)); return out; };

// Four sealed boxes in a 3 V test circuit with 150 Ω. Current in mA, t seconds after touching the leads.
const boxes = ['Box 1', 'Box 2', 'Box 3', 'Box 4'], leads = ['+ lead on leg A', '+ lead on leg B'];
const inside = s => { const i = boxes.indexOf(s.box); return { part: s.parts[i], open: s.leads === s.ways[i] }; };
const flow = s => { const { part, open } = inside(s); if (!s.on) return 0; return part === 'Resistor' ? 10 : part === 'Capacitor' ? 20 * Math.exp(-s.t / 1.2) : !open ? 0 : part === 'LED' ? 8 : 15.3; };
const needle = ['No current', 'Steady current, no glow', 'Steady current and a glow', 'A kick, then no current'];
const sawIn = s => { const { part, open } = inside(s); return part === 'Capacitor' ? needle[3] : part === 'Resistor' ? needle[1] : !open ? needle[0] : part === 'LED' ? needle[2] : needle[1]; };

// Digital multimeter on the diode range. It shows the forward voltage, or OL when no current can flow.
const parts = ['Diode 1', 'Diode 2', 'Diode 3', 'LED'], probes = ['Red on A, black on B', 'Red on B, black on A'];
const shows = ['OL', 'About 0 V', '0.4 to 0.8 V', '1.5 to 2.5 V'];
const tested = s => { const i = parts.indexOf(s.part), state = s.state[i]; return state === 'Shorted' ? 0 : state === 'Open' || s.probes !== s.ways[i] ? null : i === 3 ? s.led : s.drop; };

const lux = d => 100000 / (d * d);
const ldr = s => s.dark * (10 / (lux(s.d) + (s.room === 'On' ? 300 : 0))) ** s.g;
const twice = rows => { const [a, b] = [20, 40].map(d => rows.find(r => r.d === d && r.room === 'Off')); if (a && b) return b.R / a.R; const q = [...rows].sort((x, y) => x.d - y.d), [p, z] = [q[0], q.at(-1)]; return 2 ** (Math.log(z.R / p.R) / Math.log(z.d / p.d)); };

const inGlass = s => asin(sin(s.i) / s.n), shift = s => (s.w * sin(s.i - inGlass(s))) / Math.cos((inGlass(s) * Math.PI) / 180);

// The student in play. Only trials use it: the right screen position depends on that student's hidden values.
let me;
// The screen starts at a hidden place, so its slider does not give the reading away.
const at = s => one(s.i0 + s.move + (s.fine ?? 0) / 10);
// 24 faint copies spread over a disc of radius b look like an image out of focus.
const blur = (b, paint) => { for (let i = 0; i < 24; i++) { const w = (b * (1 + (i % 3))) / 3; paint(w * Math.cos(i * 0.785), w * Math.sin(i * 0.785)); } };
const peek = (k, x, y, cm, dir = 1) => {
  k.rect(x - 90, y, 180, 60, { fill: '#f5e7c8' });
  k.inside(x - 90, y, 180, 60, () => { for (let i = Math.ceil((cm - 1.2) * 10); i <= (cm + 1.2) * 10; i++) { const p = x + dir * (i - cm * 10) * 8; k.line(p, y, p, y + (i % 10 ? (i % 5 ? 12 : 19) : 27), { w: 1.5 }); if (i % 10 === 0) k.text(i / 10, p, y + 42, { align: 'center', bold: true }); } });
  k.line(x, y - 6, x, y + 28, { color: k.C.red, w: 1.5 });
};

// Candle, lens or mirror, and screen. All distances in cm from the lens or mirror, without signs.
const FLAME = 2, sharp = s => 1 / (1 / s.f - 1 / s.u), spot = s => 5 * Math.abs(1 - at(s) * (1 / s.f - 1 / s.u)), tall = s => (FLAME * at(s)) / s.u;

// Marked power of each lens in dioptre.
const D = { None: 0, '+4 D': 4, '+8 D': 8, '+12 D': 12, '+1.5 D': 1.5, '+1 D': 1, '−1 D': -1, '−2 D': -2 };
const firsts = ['+4 D', '+8 D', '+12 D'], seconds = ['None', '+1.5 D', '+1 D', '−1 D', '−2 D'];
const pairs = firsts.slice(0, 2).flatMap(a => seconds.slice(1).map(b => `${a} with ${b}`)), focal = s => 100 / (D[s.a] + D[s.b]);

export default [
  {
    id: 'p12y-1',
    aim: 'Find out which box holds a diode, an LED, a resistor and a capacitor.',
    needs: ['Four sealed boxes, each with two legs A and B and a small window', '3 V battery', 'Milliammeter', '150 Ω resistor', 'Two test leads'],
    idea: 'Each part behaves in its own way in a test circuit. A resistor passes current both ways. A diode passes it one way only. An LED also passes it one way only, and gives out light. A capacitor takes a short rush of current while it charges, and then the current stops.',
    steps: ['Choose a box and choose which leg gets the + lead.', 'Touch the leads and watch the needle and the window for five seconds.', 'Write what you see.', 'Change the leads over and test the same box again.', 'Do this for all four boxes, then decide what each one holds.'],
    care: ['Keep the 150 Ω resistor in the circuit, so that a diode or an LED does not get too much current.', 'Join the two legs of the box together before each test, so that a capacitor starts empty.', 'The capacitor here is a very large one, so the kick is slow enough to see.'],
    setup: r => ({ box: 'Box 1', leads: leads[0], on: false, t: 0, parts: shuffle(r, ['Diode', 'LED', 'Resistor', 'Capacitor']), ways: boxes.map(() => r(leads)) }),
    controls: [{ key: 'box', label: 'Box', options: boxes }, { key: 'leads', label: 'Leads', options: leads }, { label: 'Touch the leads', act: s => { s.on = true; s.t = 0; } }],
    change: s => { s.on = false; s.t = 0; },
    tick: (s, dt) => { if (s.on) s.t = Math.min(10, s.t + dt); },
    draw: (k, s) => {
      const glow = s.on && sawIn(s) === needle[2], a = s.leads === leads[0], end = s.on ? 300 : 262;
      k.wire([[150, 80], [150, 200], [a ? 300 : 500, 200], [a ? 300 : 500, end]], { color: k.C.red, w: 3 }); k.wire([[650, 170], [650, 225], [a ? 500 : 300, 225], [a ? 500 : 300, end]], { w: 3 });
      k.wire([[150, 80], [330, 80], [546, 80]]); k.wire([[734, 80], [760, 80], [760, 170], [650, 170]]);
      k.cell(210, 80, '3 V'); k.resistor(400, 80, '150 Ω'); k.meter(640, 85, flow(s), 20, 'mA', { r: 80, div: 4, sub: 5 });
      k.bench(); for (const [x, t] of [[300, 'A'], [500, 'B']]) { k.line(x, 296, x, 325, { w: 5, color: k.C.metal }); k.text(t, x - 20, 308, { align: 'center', bold: true }); }
      k.rect(260, 325, 280, 85, { fill: k.C.wood, r: 6 }); if (glow) k.circle(400, 362, 34, { fill: k.C.red, color: null, alpha: 0.3 }); k.circle(400, 362, 20, { fill: glow ? '#ff6a55' : '#5b4a30' });
      k.text(s.box, 315, 390, { align: 'center', bold: true }); k.label('Window', 610, 380, 421, 364); k.text('+ lead', 140, 200, { align: 'right', color: k.C.red });
      k.text(s.on ? `${Math.floor(s.t)} s after touching` : 'Leads not touching yet', 90, 300, { align: 'left', size: 15 });
    },
    columns: [
      { key: 'box', label: 'Box', from: s => s.box }, { key: 'leads', label: 'Leads', from: s => s.leads },
      { key: 'seen', label: 'What you see', pick: needle, read: sawIn, when: s => (s.on && s.t >= 5) || 'Touch the leads and watch for five seconds.' },
    ],
    rows: 8,
    unique: true,
    results: ['Diode', 'LED', 'Resistor', 'Capacitor'].map(p => ({ ask: `The ${p === 'LED' ? 'LED' : p.toLowerCase()} is in`, pick: boxes, answer: s => boxes[s.parts.indexOf(p)] })),
    why: 'Two tests with the leads changed over are enough to tell the four parts apart. Outside a box you can also tell by looking: a resistor has coloured bands, a diode has one band at its cathode end, an LED has a clear or coloured dome, and a capacitor is often a can or disc marked in microfarads.',
    trials: boxes.flatMap(box => leads.map(l => ({ set: { box, leads: l }, do: ['Touch the leads'], wait: 6 }))),
    viva: [
      ['Why does the current in a capacitor circuit stop?', 'The capacitor charges until its voltage equals that of the battery. Then nothing is left to push more charge.'],
      ['Which leg of a new LED is the anode?', 'The longer one. The flat side of the rim marks the cathode.'],
      ['Why must each box be tested with the leads both ways?', 'A diode the wrong way round passes no current, so one test could make it look broken.'],
    ],
  },
  {
    id: 'p12y-2',
    aim: 'Use a multimeter to see that a diode and an LED pass current one way only, and find out which ones work.',
    needs: ['Digital multimeter with a diode range', 'Three diodes whose bands have worn off', 'An LED'],
    idea: 'On the diode range the red lead is positive. The meter sends a small current and shows the voltage across the part. A good diode shows about 0.6 V one way and OL, which means no current, the other way. An LED needs more voltage. A burnt-out part shows OL both ways, and a shorted one shows about 0 V both ways.',
    steps: ['Choose a part and choose where the red and black leads go.', 'Read the display and pick the group it falls in. Look for a glow too.', 'Change the leads over and test again.', 'Test all four parts both ways.', 'Decide which parts work, and which leg of the good diode is the cathode.'],
    care: ['Hold only the plastic part of the probes, so that your body does not join the circuit.', 'Test parts out of their circuit, with no other supply connected.', 'An LED glows only faintly on a multimeter, so look at it in the shade.'],
    setup: r => ({ part: 'Diode 1', probes: probes[0], drop: r(0.55, 0.68, 0.01), led: r(1.72, 1.9, 0.01), state: [...shuffle(r, ['Good', 'Open', 'Shorted']), r(['Good', 'Open'])], ways: parts.map(() => r(probes)) }),
    controls: [{ key: 'part', label: 'Part', options: parts }, { key: 'probes', label: 'Leads', options: probes }],
    draw: (k, s) => {
      const v = tested(s), led = s.part === 'LED', glow = led && v !== null, redA = s.probes === probes[0];
      k.bench(); k.rect(560, 40, 190, 300, { fill: '#e8c33c', r: 16 }); k.digital(655, 90, v === null ? 'OL' : v.toFixed(2), 'V', { width: 150 });
      k.circle(655, 200, 48, { fill: k.C.lead }); k.line(655, 200, 655, 160, { color: k.C.white, w: 5 }); k.text('Diode range', 655, 138, { align: 'center', size: 15 }); k.text('−', 615, 288, { align: 'center', bold: true }); k.text('+', 695, 288, { align: 'center', bold: true });
      k.circle(615, 312, 8, { fill: k.C.black }); k.circle(695, 312, 8, { fill: k.C.red });
      k.wire([[695, 312], [695, 385], [redA ? 60 : 480, 385], [redA ? 60 : 480, 200], [redA ? 118 : 422, 200]], { color: k.C.red, w: 4 }); k.wire([[615, 312], [615, 362], [redA ? 480 : 60, 362], [redA ? 480 : 60, 200], [redA ? 422 : 118, 200]], { color: k.C.black, w: 4 });
      k.line(118, 200, 422, 200, { color: k.C.metal, w: 5 });
      if (glow) k.circle(270, 200, 60, { fill: k.C.red, color: null, alpha: 0.25 });
      if (led) { k.circle(270, 200, 34, { fill: glow ? '#ff5a48' : '#c98f8a' }); } else k.rect(215, 178, 110, 44, { fill: k.C.lead, r: 6 });
      k.text('A', 130, 176, { align: 'center', bold: true }); k.text('B', 410, 176, { align: 'center', bold: true }); k.text(s.part, 270, 120, { align: 'center', bold: true }); k.text('Digital multimeter', 655, 20, { align: 'center' });
      k.text('Red lead', redA ? 72 : 468, 300, { align: redA ? 'left' : 'right', color: k.C.red }); k.text('Black lead', redA ? 468 : 72, 300, { align: redA ? 'right' : 'left' });
    },
    columns: [
      { key: 'part', label: 'Part', from: s => s.part }, { key: 'probes', label: 'Leads', from: s => s.probes },
      { key: 'show', label: 'Display shows', pick: shows, read: s => { const v = tested(s); return v === null ? shows[0] : v < 0.1 ? shows[1] : v < 1 ? shows[2] : shows[3]; } },
      { key: 'glow', label: 'Light', pick: ['Glows', 'Dark'], read: s => (s.part === 'LED' && tested(s) !== null ? 'Glows' : 'Dark') },
    ],
    rows: 8,
    unique: true,
    results: [
      { ask: 'The diode that works', pick: parts.slice(0, 3), answer: s => parts[s.state.indexOf('Good')] },
      { ask: 'The diode that is shorted', pick: parts.slice(0, 3), answer: s => parts[s.state.indexOf('Shorted')] },
      { ask: 'The cathode of the good diode is leg', pick: ['A', 'B'], answer: s => (s.ways[s.state.indexOf('Good')] === probes[0] ? 'B' : 'A') },
      { ask: 'The LED is', pick: ['Working', 'Not working'], answer: s => (s.state[3] === 'Good' ? 'Working' : 'Not working') },
    ],
    why: 'A diode conducts when its p side, the anode, is positive. So when the meter shows about 0.6 V, the black lead is on the cathode. A part that behaves the same both ways is no longer a diode.',
    trials: parts.flatMap(part => probes.map(p => ({ set: { part, probes: p } }))),
    viva: [
      ['What does OL on the display mean?', 'The meter cannot push its test current through, so the part is open or is connected in reverse.'],
      ['Why does an LED show a higher voltage than a silicon diode?', 'It is made from a material with a wider energy gap, which is also why it can give out visible light.'],
      ['What happens inside a diode that is shorted?', 'Its junction has been destroyed, usually by too much current or voltage, so it conducts both ways like a wire.'],
    ],
  },
  {
    id: 'p12y-3',
    aim: 'See how the resistance of an LDR changes when the light falling on it changes with the distance of a lamp.',
    needs: ['Light dependent resistor (LDR)', 'Small lamp of 10 candela', 'Digital multimeter', 'Metre scale', 'Dark room'],
    idea: 'An LDR is made of a semiconductor such as cadmium sulphide. Light frees more charge carriers in it, so its resistance falls. The light from a small lamp spreads out, so the illuminance falls as 1/d². For a lamp of 10 candela it is 10/d² lux with d in metres.',
    steps: ['Turn off the room lights.', 'Set the distance d from the lamp to the LDR.', 'Read the resistance on the multimeter.', 'Repeat for at least six distances from 10 cm to 60 cm, including 20 cm and 40 cm.', 'Look at the graph of resistance against light.'],
    care: ['Turn off the room lights. Stray light lowers the resistance and hides the effect of the lamp.', 'Keep the face of the LDR square to the light.', 'Wait a few seconds after each change, because an LDR is slow to respond.'],
    setup: r => ({ d: 30, room: 'On', dark: r(12, 20, 0.5), g: r(0.6, 0.8, 0.02) }),
    controls: [{ key: 'd', label: 'Lamp to LDR', min: 10, max: 60, step: 5, unit: 'cm' }, { key: 'room', label: 'Room lights', options: ['On', 'Off'] }],
    draw: (k, s) => {
      const on = s.room === 'On', x = 130 + s.d * 9;
      if (!on) k.rect(-4, -4, 808, 458, { fill: '#cfd5de', color: null }); k.bench();
      k.scale(130, 340, 630, 0, 70, { step: 1, big: 10 }); k.text('Distance in cm', 445, 394, { align: 'center' });
      k.rect(126, 262, 8, 78, { fill: k.C.metal }); k.bulb(130, 240, 1); k.text('Lamp', 130, 196, { align: 'center' });
      for (const a of [-9, 0, 9]) k.arrow(160, 240 + a, 200, 240 + a * 2.2, { color: k.C.orange });
      k.rect(x - 3, 262, 6, 78, { fill: k.C.metal }); k.circle(x, 240, 24, { fill: '#f3e3b0' }); k.poly([[x - 14, 252], [x - 14, 230], [x - 5, 230], [x - 5, 250], [x + 5, 250], [x + 5, 230], [x + 14, 230], [x + 14, 252]], { color: k.C.red });
      k.wire([[x - 8, 217], [x - 8, 150], [520, 150], [520, 118]]); k.wire([[x + 8, 217], [x + 8, 170], [580, 170], [580, 118]], { color: k.C.red });
      k.text('LDR', x + 32, 214); k.rect(460, 24, 180, 94, { fill: '#e8c33c', r: 10 }); k.digital(550, 62, ldr(s).toFixed(2), 'kΩ', { width: 140 }); k.text('Multimeter', 550, 100, { align: 'center', size: 15 });
      k.text(on ? 'Room lights are on' : 'Room lights are off', 40, 40, { bold: true });
    },
    columns: [
      { key: 'd', label: 'Distance d', unit: 'cm', from: s => s.d }, { key: 'room', label: 'Room lights', from: s => s.room },
      { key: 'E', label: 'Light from the lamp', unit: 'lux', calc: r => lux(r.d), dp: 0 },
      { key: 'R', label: 'Resistance', unit: 'kΩ', read: s => +ldr(s).toFixed(2), tol: 0.01 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'E', y: 'R', fit: 'smooth' },
    results: [
      { ask: 'With the room lights off, R at 40 cm divided by R at 20 cm', unit: 'times', from: twice, true: s => 4 ** s.g, tol: 0.03 },
      { ask: 'When more light falls on an LDR, its resistance', pick: ['Falls', 'Rises', 'Stays the same'], answer: () => 'Falls' },
    ],
    why: 'Doubling the distance cuts the light to a quarter, but the resistance grows by less than four times. The graph is a falling curve, not a straight line. This change with light is used to switch on street lamps at dusk.',
    trials: [10, 20, 30, 40, 50, 60].map(d => ({ set: { d, room: 'Off' } })),
    viva: [
      ['Why does light lower the resistance of an LDR?', 'Light gives energy to electrons in the semiconductor and frees them, so there are more carriers to carry the current.'],
      ['Name a use of an LDR.', 'Automatic street lights, light meters and alarms that notice when a beam is cut.'],
      ['Does an LDR care which way the current flows?', 'No. It has no junction, so it acts the same both ways.'],
    ],
  },
  {
    id: 'p12y-4',
    aim: 'Watch a ray of light pass through a glass slab at an angle, and measure how far it is shifted sideways.',
    needs: ['Rectangular glass slab', 'Drawing board and white paper', 'Pins', 'Protractor', 'Ruler'],
    idea: 'Light bends towards the normal when it enters glass and away from it when it leaves. The two faces are parallel, so the ray comes out parallel to its old path but shifted sideways. If the slab is t wide, the lateral shift is d = t sin(i − r) / cos r, and the refractive index is n = sin i / sin r.',
    steps: ['Set the angle of incidence i.', 'Read the angle of refraction r on the protractor, to the nearest half degree.', 'Read the gap between the old path and the ray that comes out, to the nearest half millimetre. The ruler lies square across both lines.', 'Repeat for at least five angles.', 'See how the shift changes with i.'],
    care: ['Measure the shift at right angles to the rays, not along the face of the slab.', 'Use pins with sharp points, at least 5 cm apart, and mark their tips.', 'Draw the edges of the slab with a sharp pencil before you start.'],
    setup: r => ({ i: 40, n: r(1.48, 1.56, 0.01), w: r([50, 60, 70]) }),
    controls: [{ key: 'i', label: 'Angle of incidence i', min: 20, max: 70, step: 5, unit: '°' }],
    draw: (k, s) => {
      const p = 2.2, r = inGlass(s), h = s.w * p, E = [170, 140], d = [Math.sin(k.rad(s.i)), Math.cos(k.rad(s.i))], Q = [170 + h * Math.tan(k.rad(r)), 140 + h], L = Math.min(330, (h + 100) / d[1]), go = (a, t) => [a[0] + d[0] * t, a[1] + d[1] * t], x = q => 430 + q * 7;
      k.rect(16, 16, 384, 418, { fill: k.C.white, color: k.C.faint }); k.rect(50, 140, 320, h, { fill: k.C.glass }); k.text('Glass slab', 356, 140 + h - 16, { align: 'right' }); k.text(`t = ${s.w} mm`, 356, 158, { align: 'right' });
      k.line(170, 50, 170, 140 + h, { color: k.C.soft, w: 1, dash: [4, 4] }); k.text('Normal', 170, 36, { align: 'center' });
      k.inside(17, 17, 382, 416, () => { k.line(...E, ...go(E, L), { color: k.C.soft, dash: [7, 5] }); k.ray([go(E, -118), E, Q, go(Q, 105)]); for (const q of [go(E, -50), go(E, -105), go(Q, 40), go(Q, 95)]) k.circle(...q, 4, { fill: k.C.ink, color: null }); });
      k.text('Angle r on the protractor,', 610, 36, { align: 'center' }); k.text('measured from the normal, in degrees', 610, 58, { align: 'center' }); k.eyepiece(610, 160, 84, r, { step: 1, big: 10, span: 8, min: 0 });
      k.text('Ruler across the two lines, in mm', 605, 296, { align: 'center' }); k.scale(430, 376, 350, 0, 50, { step: 1, big: 10 });
      k.line(x(0), 336, x(0), 376, { color: k.C.soft, dash: [7, 5] }); k.line(x(shift(s)), 336, x(shift(s)), 382, { color: k.C.red }); k.text('Old path', 436, 322); if (shift(s) < 12) k.text('Ray that comes out', x(shift(s)) + 10, 346, { color: k.C.red }); else k.text('Ray out', x(shift(s)) + 10, 346, { color: k.C.red, ...(shift(s) > 40 ? { align: 'right' } : {}) });
    },
    columns: [
      { key: 'i', label: 'Angle of incidence i', unit: '°', from: s => s.i },
      { key: 'r', label: 'Angle of refraction r', unit: '°', read: s => Math.round(inGlass(s) * 2) / 2, tol: 0.5 },
      { key: 'd', label: 'Lateral shift d', unit: 'mm', read: s => Math.round(shift(s) * 2) / 2, tol: 0.5 },
      { key: 'n', label: 'n = sin i / sin r', unit: '', calc: r => sin(r.i) / sin(r.r), dp: 2 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'i', y: 'd', fit: 'smooth' },
    results: [
      { ask: 'Mean refractive index of the glass', unit: '', from: rows => mean(rows, 'n'), true: s => s.n, tol: 0.02 },
      { ask: 'When i grows, the lateral shift', pick: ['Grows', 'Falls', 'Stays the same'], answer: () => 'Grows' },
      { ask: 'The ray that comes out is', pick: ['Parallel to the old path and shifted', 'On the old path', 'Bent away for good'], answer: () => 'Parallel to the old path and shifted' },
    ],
    why: 'The bending at the second face undoes the bending at the first, so only the sideways shift is left. It grows with the angle of incidence, with the width of the slab and with the refractive index. At i = 0 there is no shift.',
    trials: [20, 30, 40, 50, 60, 70].map(i => ({ set: { i } })),
    viva: [
      ['What is the lateral shift when light falls straight on the slab?', 'Zero. The ray meets both faces along the normal and does not bend.'],
      ['What is the largest shift you could get?', 'Close to the width t of the slab, as i comes near 90°.'],
      ['What would change if the slab were placed in water?', 'The bending and the shift would both be smaller, because the refractive index of glass compared with water is smaller.'],
    ],
  },
  {
    id: 'p12y-5',
    aim: 'See the pattern that light makes after a thin slit, and use the width of its central band to find the wavelength of the laser.',
    needs: ['Low-power laser pointer in a clamp', 'Two razor blades that form a slit of adjustable width', 'White screen with a millimetre scale', 'Measuring tape'],
    idea: 'Light spreads out when it passes through a slit about as narrow as a few hundred wavelengths. On the screen there is a wide bright band in the centre with narrower, fainter bands beside it. The first dark places on the two sides are 2λD/a apart, where a is the width of the slit and D is the distance to the screen.',
    steps: ['Set the slit width a and the distance D to the screen.', 'Read the positions of the first dark places to the left and to the right of the central band.', 'Repeat with other slit widths and distances.', 'Look at how the width w of the central band changes with D/a.', 'The slope of the graph of w against D/a is 2λ. With w in mm and D/a in m/mm, λ in nm is 500 times the slope.'],
    care: ['Never look into a laser beam or let it reach anyone\'s eyes. Look only at the screen.', 'Handle razor blades with care, by the blunt edge.', 'Measure between the dark places, not between the edges where the light starts to fade.', 'Work in a dark room to see the faint side bands.'],
    setup: r => ({ a: 0.2, D: 1.5, nm: r([532, 635, 650]), x0: r(38, 42, 0.5) }),
    controls: [{ key: 'a', label: 'Slit width a', min: 0.1, max: 0.3, step: 0.05, unit: 'mm' }, { key: 'D', label: 'Slit to screen D', min: 1, max: 2, step: 0.25, unit: 'm' }],
    draw: (k, s) => {
      const beam = s.nm < 600 ? '#2fd45a' : '#ff3b30', far = 330 + s.D * 190, g = s.a * 30;
      k.rect(40, 70, 90, 30, { fill: k.C.lead, r: 5 }); k.text('Laser', 85, 50, { align: 'center' }); k.line(130, 85, 300, 85, { color: beam, w: 3 });
      k.poly([[300, 85], [far, 62], [far, 108]], { close: true, fill: beam, color: null, alpha: 0.35 }); k.rect(296, 38, 8, 47 - g / 2, { fill: k.C.metal }); k.rect(296, 85 + g / 2, 8, 47 - g / 2, { fill: k.C.metal }); k.text('Slit', 300, 22, { align: 'center' });
      k.line(far, 36, far, 134, { w: 5 }); k.text('Screen', far, 20, { align: 'center' }); k.arrow(330, 148, far, 148, { color: k.C.soft }); k.arrow(330, 148, 302, 148, { color: k.C.soft }); k.text('D', (300 + far) / 2, 166, { align: 'center', bold: true });
      k.text('Front of the screen, enlarged. Scale in mm.', 40, 208); k.rect(40, 226, 720, 110, { fill: '#0c0f14', color: null });
      for (let i = 0; i < 240; i++) { const q = (Math.PI * s.a * ((i * 3 + 1.5) / 9 - s.x0)) / (s.nm * s.D * 1e-3), I = Math.abs(q) < 1e-6 ? 1 : (Math.sin(q) / q) ** 2; k.rect(40 + i * 3, 240, 3.4, 82, { fill: beam, color: null, alpha: I ** 0.42 }); }
      k.scale(40, 336, 720, 0, 80, { step: 1, big: 10 });
    },
    columns: [
      { key: 'a', label: 'Slit width a', unit: 'mm', from: s => s.a }, { key: 'D', label: 'Distance D', unit: 'm', from: s => s.D },
      { key: 'x', label: 'D/a', unit: 'm/mm', calc: r => r.D / r.a, dp: 2 },
      { key: 'l', label: 'First dark place on the left', unit: 'mm', read: s => Math.round((s.x0 - (s.nm * s.D * 1e-3) / s.a) * 2) / 2, tol: 0.5 },
      { key: 'r', label: 'First dark place on the right', unit: 'mm', read: s => Math.round((s.x0 + (s.nm * s.D * 1e-3) / s.a) * 2) / 2, tol: 0.5 },
      { key: 'w', label: 'Central width w', unit: 'mm', calc: r => r.r - r.l, dp: 1 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'x', y: 'w', fit: 'origin' },
    results: [
      { ask: 'Wavelength λ of the laser', unit: 'nm', from: (rows, line) => 500 * line.m, true: s => s.nm, tol: 0.04 },
      { ask: 'When the slit is made narrower, the central band', pick: ['Gets wider', 'Gets narrower', 'Stays the same'], answer: () => 'Gets wider' },
    ],
    why: 'A narrower slit spreads the light more, which straight rays could never explain. This is a sign that light is a wave. The faint side bands are drawn brighter than they really are, because the first one has only about 5% of the brightness of the centre.',
    trials: [[0.1, 2], [0.1, 1.5], [0.15, 2], [0.1, 1], [0.2, 2], [0.3, 1.5]].map(([a, D]) => ({ set: { a, D } })),
    viva: [
      ['How is a diffraction pattern different from a pattern of two slits?', 'With one slit the central band is twice as wide as the others and much brighter. With two slits the bright bands are equally wide.'],
      ['What happens if red light is replaced by violet light?', 'The wavelength is shorter, so the whole pattern gets narrower.'],
      ['Why is diffraction of light hard to see in daily life?', 'The wavelength of light is very small compared with most openings, so the spreading is tiny.'],
    ],
  },
  {
    id: 'p12y-6',
    aim: 'Study the size and nature of the image of a candle made on a screen by a convex lens or a concave mirror.',
    needs: ['Convex lens and concave mirror of the same focal length', 'Candle', 'Screen with a scale', 'Bench with a scale that starts at the lens or mirror'],
    idea: 'A convex lens or a concave mirror makes a real, upside-down image when the candle is beyond the focus. In the New Cartesian convention u is negative. The image is on the far side of the lens, so v is positive, and in front of the mirror, so v is negative. The lens follows 1/v − 1/u = 1/f and the mirror 1/v + 1/u = 1/f. The magnification is m = v/u for the lens and m = −v/u for the mirror.',
    steps: ['Choose the lens or the mirror and set the distance of the candle.', 'Move the screen until the flame on it is sharp.', 'Read the distance of the screen on the bench scale and the height of the image on the screen. The flame is 2.0 cm tall.', 'Repeat for six positions, some with the lens and some with the mirror.', 'Bring the candle very close and look for an image again.'],
    care: ['Work in a dark corner, away from the wind.', 'Keep hair, sleeves and paper away from the flame.', 'With the mirror, keep the screen a little to one side so that it does not block the light.', 'Never look at the sun through a lens or a mirror.'],
    setup: r => (me = { kind: 'Convex lens', u: 40, move: 6, f: r(12, 16, 0.5), i0: r(10, 12, 0.1) }),
    controls: [{ key: 'kind', label: 'Use', options: ['Convex lens', 'Concave mirror'] }, { key: 'u', label: 'Candle distance', min: 8, max: 60, step: 1, unit: 'cm' }, { key: 'move', label: 'Move the screen', min: 0, max: 72, step: 0.5, unit: 'cm' }],
    draw: (k, s) => {
      const lens = s.kind === 'Convex lens', O = lens ? 330 : 762, from = lens ? -62 : -86, to = lens ? 85 : 0, c = O - 5 * s.u, p = O + (lens ? 5 : -5) * at(s), b = Math.min(70, spot(s) * 16), h = tall(s) * 32;
      k.rect(O + from * 5, 118, (to - from) * 5, 34, { fill: '#f5e7c8', w: 1 }); for (let q = from; q <= to; q++) { k.line(O + q * 5, 118, O + q * 5, 118 + (q % 10 ? (q % 5 ? 6 : 10) : 14), { w: 1 }); if (q % 10 === 0) k.text(Math.abs(q), O + q * 5, 142, { size: 14, align: 'center' }); }
      k.rect(c - 4, 84, 8, 34, { fill: k.C.white }); k.flame(c, 84, 24); k.text('Candle', c, 16, { align: 'center' }); if (lens) k.lens(O, 74, 76); else k.mirror(O, 74, 76); k.text(lens ? 'Lens' : 'Mirror', O, 168, { align: lens ? 'center' : 'right' });
      k.line(p, 50, p, 118, { w: 4 }); k.text('Screen', p, 38, { align: 'center' });
      k.text('The screen, seen from the front', 210, 190, { align: 'center' }); k.rect(60, 204, 300, 236, { fill: k.C.white }); k.scale(66, 210, 224, 0, 7, { vertical: true, step: 0.1, big: 1 });
      // An upside-down flame: tip at 0, wide end at the top.
      const flame = [...Array(17).keys()].map(i => { const q = i / 16; return [h * 0.2 * Math.sin(Math.PI * q ** 1.6), 434 - q * h]; }), edge = [...flame, ...flame.map(([x, y]) => [-x, y]).reverse()];
      k.inside(114, 205, 245, 234, () => blur(b, (x, y) => k.poly(edge.map(([a, z]) => [235 + a + x, z + y]), { close: true, fill: k.C.orange, color: null, alpha: 0.12 })));
      k.text('cm', 124, 218, { size: 14 }); k.text('Close-up of the bench scale at the screen, in cm', 580, 250, { align: 'center' }); peek(k, 580, 280, at(s), lens ? 1 : -1);
    },
    columns: [
      { key: 'kind', label: 'Used', from: s => s.kind }, { key: 'u', label: 'u', unit: 'cm', from: s => -s.u },
      { key: 'd', label: 'Screen at', unit: 'cm', read: at, tol: 0.1, when: s => (s.u <= s.f ? 'No sharp image forms anywhere on the screen. Move the candle farther away.' : spot(s) <= 0.15 || 'The flame on the screen is still blurred. Move the screen.') },
      { key: 'v', label: 'v', unit: 'cm', calc: r => (r.kind === 'Convex lens' ? r.d : -r.d), dp: 1 },
      { key: 'h', label: 'Image height', unit: 'cm', read: s => one(tall(s)), tol: 0.1 },
      { key: 'way', label: 'The image is', pick: ['Upside down', 'Upright'], read: () => 'Upside down' },
      { key: 'm', label: 'm = −height/2.0', unit: '', calc: r => -r.h / FLAME, dp: 2 },
    ],
    rows: 6,
    unique: true,
    results: [
      { ask: 'Focal length of the lens and of the mirror (size only)', unit: 'cm', from: rows => mean(rows.map(r => ({ f: (r.d * -r.u) / (r.d - r.u) })), 'f'), true: s => s.f, tol: 0.04 },
      { ask: 'When the candle is between f and 2f, the image on the screen is', pick: ['Larger than the flame', 'Smaller than the flame', 'The same size as the flame'], answer: () => 'Larger than the flame' },
      { ask: 'When the candle is nearer than f, on the screen you get', pick: ['No sharp image at any place', 'A large sharp image', 'A small sharp image'], answer: () => 'No sharp image at any place' },
    ],
    why: 'As the candle comes closer, the image moves away and grows. At 2f the image is the same size as the flame. Inside f the image is virtual and upright, and you can see it by looking into the lens or mirror, but a screen cannot catch it.',
    trials: [['Convex lens', 22], ['Convex lens', 28], ['Convex lens', 40], ['Convex lens', 60], ['Concave mirror', 24], ['Concave mirror', 35], ['Concave mirror', 50]].map(([kind, u]) => ({ get set() { return { kind, u, move: Math.round((sharp({ ...me, u }) - me.i0) * 2) / 2 }; } })),
    viva: [
      ['How do you know that the image is real?', 'It forms on a screen, so light really meets there.'],
      ['Where must the candle be for an image of the same size?', 'At 2f, which is the centre of curvature for a mirror.'],
      ['How can the same lens be used as a magnifying glass?', 'Hold it nearer to the object than its focal length. Then you see a large, upright, virtual image.'],
    ],
  },
  {
    id: 'p12y-7',
    aim: 'Choose two lenses from a set that together give a wanted focal length, and test the rule P = P1 + P2.',
    needs: ['Set of thin lenses marked with their powers', 'Lens holder', 'Screen', 'Bench scale', 'View of a distant tree'],
    idea: 'The power of a lens is P = 1/f with f in metres, or 100/f with f in centimetres. It is measured in dioptre (D). It is positive for a convex lens and negative for a concave lens. When two thin lenses touch, their powers add: P = P1 + P2. Light from a distant tree forms a sharp image at the focus, so the distance from the lenses to the screen is F.',
    steps: ['Work out the power you need for the wanted focal length.', 'Choose two lenses and place them touching each other.', 'Move the screen until the distant tree is sharp, and read F on the scale.', 'Test at least five combinations and compare 100/F with P1 + P2.', 'Name the pair that gives the wanted focal length.'],
    care: ['Hold the lenses by the edge and keep them clean.', 'Keep the lenses touching. A gap between them changes the power.', 'Use a tree or building far away, never the sun.', 'The lenses are treated as thin, so F is measured from the middle of the pair.'],
    setup: r => (me = { a: '+4 D', b: 'None', move: 6, fine: 0, i0: r(5, 6, 0.1), want: r(pairs) }),
    controls: [{ key: 'a', label: 'First lens', options: firsts }, { key: 'b', label: 'Second lens', options: seconds }, { key: 'move', label: 'Move the screen', min: 0, max: 48, step: 1, unit: 'cm' }, { key: 'fine', label: 'Fine adjustment', min: -10, max: 10, step: 1, unit: 'mm' }],
    draw: (k, s) => {
      const x = 130 + at(s) * 11, h = at(s) * 2.6, b = Math.min(60, Math.abs(1 - at(s) / focal(s)) * 90), [p, q] = s.want.split(' with ');
      k.text(`Wanted: F = ${(100 / (D[p] + D[q])).toFixed(1)} cm`, 580, 232, { align: 'center', bold: true });
      for (const y of [70, 90, 110]) k.arrow(20, y, 86, y, { color: k.C.orange }); k.text('From a distant tree', 20, 24);
      k.lens(s.b === 'None' ? 130 : 117, 90, 96); if (s.b !== 'None') k.lens(D[s.b] > 0 ? 143 : 147, 90, 96, D[s.b] > 0 ? 'convex' : 'concave'); k.rect(127, 142, 6, 28, { fill: k.C.metal });
      k.line(x, 46, x, 170, { w: 5 }); k.text('Screen', x, 32, { align: 'center' });
      k.scale(130, 170, 605, 0, 55, { step: 1, big: 5 }); k.text('Lenses', 118, 188, { align: 'right' });
      k.text('Picture on the screen', 250, 228, { align: 'center' });
      k.zoom(250, 342, 98, 1, 250, 342, () => blur(b, (u, v) => { k.rect(250 - h * 0.06 + u, 342 - h * 0.5 + v, h * 0.12, h * 0.5, { fill: '#7a5230', color: null, alpha: 0.12 }); k.circle(250 + u, 342 + h * 0.18 + v, h * 0.32, { fill: k.C.green, color: null, alpha: 0.12 }); }));
      k.text('Close-up of the scale at the screen, in cm', 580, 280, { align: 'center' }); peek(k, 580, 310, at(s));
    },
    columns: [
      { key: 'a', label: 'First lens', from: s => s.a }, { key: 'b', label: 'Second lens', from: s => s.b },
      { key: 'sum', label: 'P1 + P2', unit: 'D', calc: r => D[r.a] + D[r.b], dp: 1 },
      { key: 'F', label: 'Screen at F', unit: 'cm', read: at, tol: 0.1, when: s => Math.abs(1 - at(s) / focal(s)) <= 0.03 || 'The tree is still blurred. Move the screen until it is sharp.' },
      { key: 'P', label: 'P = 100/F', unit: 'D', calc: r => 100 / r.F, dp: 2 },
    ],
    rows: 5,
    unique: true,
    graph: { x: 'sum', y: 'P', fit: 'origin' },
    results: [
      { ask: 'Slope of the graph of P against P1 + P2', unit: '', from: (rows, line) => line.m, true: () => 1, tol: 0.03 },
      { ask: 'The pair that gives the wanted focal length', pick: pairs, answer: s => s.want },
    ],
    why: 'The slope is 1, so the measured power equals the sum of the two powers. A concave lens takes power away and makes the focal length longer. Opticians use the same rule when they stack trial lenses to test your eyes.',
    trials: [['+4 D', 'None'], ['+4 D', '−2 D'], ['+4 D', '+1 D'], ['+8 D', '+1.5 D'], ['+8 D', '−1 D'], ['+12 D', '+1 D']].map(([a, b]) => ({ get set() { const d = focal({ a, b }) - me.i0, move = Math.round(d); return { a, b, move, fine: Math.round((d - move) * 10) }; } })),
    viva: [
      ['What is the power of a lens of focal length 25 cm?', '100/25 = 4 D, positive if the lens is convex.'],
      ['What do you get if a +4 D lens touches a −4 D lens?', 'Zero power. The pair acts like a flat sheet of glass.'],
      ['Why is a distant object used?', 'Its light is almost parallel, so the image forms at the focus and the image distance equals the focal length.'],
    ],
  },
];
