const one = v => +v.toFixed(1), sin = d => Math.sin((d * Math.PI) / 180), asin = v => (Math.asin(v) * 180) / Math.PI;
const mean = (rows, key) => rows.reduce((t, r) => t + r[key], 0) / rows.length;

// The student in play. Only trials use it: the right pin position depends on that student's hidden values.
let me;
// Where the sliding pin really is. It starts at a hidden place, so the sliders don't give the reading away.
const at = s => one(s.i0 + s.move + s.fine / 10);
const hunt = to => { const d = to - me.i0, move = Math.round(d); return { move, fine: Math.round((d - move) * 10) }; };
const slide = (label, max) => [{ key: 'move', label, min: 0, max, step: 1, unit: 'cm' }, { key: 'fine', label: 'Fine adjustment', min: -10, max: 10, step: 1, unit: 'mm' }];
const EYE = { key: 'eye', label: 'Move your eye left or right', min: -5, max: 5, step: 1, unit: 'cm' };
const STILL = 'The tips still slide apart when you move your eye. Move the pin until they stay together.';
const parallax = 'Remove parallax with your eye well to one side. With the eye in the middle the tips always seem to touch.';

// The eye's view. gap is how much nearer to the eye the real pin is than the image, in cm. The nearer one moves against the eye.
const view = (k, x, y, eye, gap, image, pin, upright) => {
  const a = x - eye * 5, b = a - (eye / 5) * 52 * Math.tanh(gap / 3), side = eye === 0 ? 'Eye in the middle' : `Eye ${Math.abs(eye)} cm to the ${eye < 0 ? 'left' : 'right'}`;
  k.zoom(x, y, 84, 1, x, y, () => {
    k.poly(upright ? [[a - 8, y], [a + 8, y], [a, y - 60]] : [[a - 8, y - 90], [a + 8, y - 90], [a, y]], { close: true, fill: k.C.violet, color: null });
    k.poly([[b - 8, y + 90], [b + 8, y + 90], [b, y]], { close: true, fill: k.C.red, color: null });
  });
  k.text('What your eye sees', x + 100, y - 50, { bold: true }); k.text(image, x + 100, y - 20, { color: k.C.violet }); k.text(pin, x + 100, y + 8, { color: k.C.red }); k.text(side, x + 100, y + 38);
};

// The optical bench: 100 cm, with uprights standing on it and close-ups of its scale below.
const X = cm => 30 + cm * 7.4;
const bench = k => { k.scale(30, 290, 740, 0, 100, { step: 1, big: 10 }); k.text('Close-ups of the bench scale, in cm', 400, 432, { align: 'center', color: k.C.soft }); };
const pin = (k, cm, name, y, color) => { k.rect(X(cm) - 3, 256, 6, 34, { fill: k.C.metal }); k.poly([[X(cm) - 3, 256], [X(cm) + 3, 256], [X(cm), 222]], { close: true, fill: color, color: null }); k.text(name, X(cm), y, { align: 'center', bold: true, color }); };
const holder = (k, cm, name, draw) => { k.rect(X(cm) - 3, 258, 6, 32, { fill: k.C.metal }); draw(X(cm)); k.text(name, X(cm), 170, { align: 'center', bold: true }); };
const peek = (k, x, cm, name) => {
  k.text(name, x, 342, { align: 'center' }); k.rect(x - 78, 356, 156, 56, { fill: '#f5e7c8' });
  k.inside(x - 78, 356, 156, 56, () => { for (let i = Math.ceil((cm - 1) * 10); i <= (cm + 1) * 10; i++) { const p = x + (i - cm * 10) * 8; k.line(p, 356, p, 356 + (i % 10 ? (i % 5 ? 12 : 19) : 27), { w: 1.5 }); if (i % 10 === 0) k.text(i / 10, p, 397, { align: 'center', bold: true }); } });
  k.line(x, 351, x, 384, { color: k.C.red, w: 1.5 });
};

// A pin above a lens or mirror lying flat. Light goes through twice, so power is that of the whole path.
const above = (h, power) => 1 / (power - 1 / h);
const tower = (k, s, power, base, name, draw) => {
  const Y = q => 410 - q * 6.8, y = Y(at(s)), h = at(s) - base, image = above(h, power);
  k.bench(); k.scale(50, 70, 340, 0, 50, { vertical: true, step: 1, big: 10 }); draw(190, Y(base));
  k.stand(330, 50, 410, 236, y); k.poly([[236, y - 4], [236, y + 4], [190, y]], { close: true, fill: k.C.red, color: null });
  k.line(186, y, 88, y, { color: k.C.red, w: 1, dash: [4, 4] }); k.line(136, Y(base), 88, Y(base), { color: k.C.soft, w: 1, dash: [4, 4] });
  view(k, 470, 104, s.eye, h - image, 'Image of the pin', 'The pin itself', image < 0);
  for (const [x, q, t] of [[480, at(s), 'Pin'], [660, base, name]]) { k.text(t, x, 238, { align: 'center' }); k.eyepiece(x, 322, 64, q, { step: 0.1, big: 1 }); }
  k.text('Close-ups of the scale, in cm', 570, 430, { align: 'center' });
};
const liquids = ['None', 'Water', 'Liquid X'], index = s => ({ None: 1, Water: 1.33, 'Liquid X': s.n })[s.liquid];
const drops = { None: null, Water: '#8cc8e8', 'Liquid X': '#e8c86a' };
const row = (rows, liquid) => rows.find(r => r.liquid === liquid)?.h;

// Convex mirror lab: where the light comes back to a pin after lens, mirror and lens again.
const LENS = 15, beyond = (u, f) => (u * f) / (u - f);
const back = s => { const d = s.L + beyond(s.u, LENS) - (s.m0 + s.m), x = s.m0 + s.m + 1 / (2 / s.R - 1 / d); return s.L - 1 / (1 / LENS - 1 / (x - s.L)); };
const right2 = s => { const I = s.L + beyond(s.u, LENS); return { I, M: I - s.R }; };

// Concave lens lab.
const spread = s => { const u = s.I1 - s.c; return s.c + (u * s.F) / (s.F - u); };

// Prism of angle 60°.
const path = (i, n) => { const r = asin(sin(i) / n), e = asin(n * sin(60 - r)); return { r, e, D: i + e - 60 }; };

// Diode: I in mA forward through 100 Ω from a 0 to 2.2 V supply, in µA in reverse.
const kinds = { Silicon: { at5: 0.7, leak: 0.02 }, Germanium: { at5: 0.3, leak: 7 } };
const forward = (V, kind) => 5 * Math.exp((V - kinds[kind].at5) / 0.045) - 5 * Math.exp(-kinds[kind].at5 / 0.045);
const diode = s => {
  if (s.bias === 'Reverse') { const V = s.knob / 5; return { V, I: kinds[s.kind].leak * (1 - Math.exp(-V / 0.05)) * (1 + V / 100) }; }
  const E = s.knob * 0.022; let a = 0, b = 1;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (m + forward(m, s.kind) * 0.1 < E) a = m; else b = m; }
  return { V: a, I: forward(a, s.kind) };
};
const at5 = rows => { const f = rows.filter(r => r.bias === 'Forward').sort((a, b) => a.V - b.V || a.I - b.I), i = f.findIndex(r => r.I >= 5); return i < 1 ? f.at(-1)?.V : f[i - 1].V + ((f[i].V - f[i - 1].V) * (5 - f[i - 1].I)) / (f[i].I - f[i - 1].I); };

const focusOn = { 'Cross without the slab': s => s.low, 'Cross through the slab': s => s.low + s.t * (1 - 1 / s.n), 'Powder on top of the slab': s => s.low + s.t };
const height = s => one(s.i0 + s.move + s.fine), grains = [[-50, -20], [-30, 32], [-22, -45], [-8, 10], [6, -24], [14, 44], [28, 4], [40, -38], [52, 24], [-58, 14], [-12, 58], [30, -62]];
const seen = (rows, look) => rows.find(r => r.look === look)?.R;

export default [
  {
    id: 'p12b-1',
    aim: 'Find the image distance v for different object distances u with a concave mirror, and get its focal length from a graph.',
    needs: ['Optical bench with three uprights', 'Concave mirror in a holder', 'Two pins', 'Metre scale'],
    idea: 'For a mirror 1/v + 1/u = 1/f. We use the New Cartesian sign convention: distances are measured from the pole, and those against the incoming light are negative. Here light travels to the right and both pins are on the left, so u, v and f are all negative. A graph of 1/v against 1/u is a straight line of slope −1 that cuts the 1/v axis at 1/f.',
    steps: ['Set the distance of the object pin O from the mirror.', 'Slide the image pin I until its tip meets the tip of the upside-down image.', 'Move your eye to one side. If the tips separate, slide the pin. The one that moves against your eye is nearer to you.', 'When the tips stay together, read the pole P and the pin I on the bench scale.', 'Repeat for at least six object distances, then use the graph.'],
    care: [parallax, 'Keep the tips of the pins and the pole of the mirror at the same height.', 'Keep the object farther than f, or there is no real image to catch.', 'The side shift is drawn larger than in real life, so that 1 mm can be seen.'],
    setup: r => (me = { u: 40, eye: 0, move: 0, fine: 0, f: r(10, 15, 0.1), M: r(92, 96, 0.1), i0: r(20, 22, 0.1) }),
    controls: [{ key: 'u', label: 'Object pin to mirror', min: 20, max: 60, step: 1, unit: 'cm' }, ...slide('Slide the image pin', 66), EYE],
    draw: (k, s) => {
      bench(k); holder(k, s.M, 'P', x => k.mirror(x, 222, 74)); pin(k, s.M - s.u, 'O', 206, k.C.blue); pin(k, at(s), 'I', 188, k.C.red);
      view(k, 230, 90, s.eye, s.M - at(s) - beyond(s.u, s.f), 'Image of pin O', 'Image pin I');
      k.arrow(520, 90, 600, 90, { color: k.C.orange }); k.text('Incoming light', 560, 66, { align: 'center' }); k.text('is the + direction', 560, 114, { align: 'center' });
      peek(k, 260, at(s), 'Image pin I'); peek(k, 540, s.M, 'Pole P');
    },
    columns: [
      { key: 'u', label: 'u', unit: 'cm', from: s => -s.u },
      { key: 'P', label: 'Pole P at', unit: 'cm', read: s => s.M, tol: 0.1 },
      { key: 'I', label: 'Image pin I at', unit: 'cm', read: at, tol: 0.1, when: s => Math.abs(s.M - at(s) - beyond(s.u, s.f)) <= 0.5 || STILL },
      { key: 'v', label: 'v = I − P', unit: 'cm', calc: r => r.I - r.P, dp: 1 },
      { key: 'iu', label: '1/u', unit: '1/cm', calc: r => 1 / r.u, dp: 4 },
      { key: 'iv', label: '1/v', unit: '1/cm', calc: r => 1 / (r.I - r.P), dp: 4 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'iu', y: 'iv', fit: 'line' },
    results: [{ ask: 'Focal length f of the mirror, with its sign', unit: 'cm', from: (rows, line) => 1 / line.c, true: s => -s.f, tol: 0.03 }],
    why: 'When the object comes closer the image moves away, but 1/u + 1/v stays the same. That fixed sum is 1/f. The focal length is negative because the focus is in front of the mirror, against the incoming light.',
    trials: [20, 23, 26, 32, 42, 60].map(u => ({ get set() { return { u, ...hunt(me.M - beyond(u, me.f)) }; } })),
    viva: [
      ['What is parallax?', 'Two things at different distances seem to shift against each other when the eye moves sideways. If they do not shift, they are at the same place.'],
      ['Where do the object and image pins meet?', 'At the centre of curvature, where u and v are both 2f.'],
      ['Can you find the image pin position when the object is inside the focus?', 'No. The image is then virtual and behind the mirror, so no real image forms in front.'],
    ],
  },
  {
    id: 'p12b-2',
    aim: 'Find the focal length of a convex mirror with the help of a convex lens.',
    needs: ['Optical bench with four uprights', 'Convex mirror', 'Convex lens of focal length about 15 cm', 'Two pins'],
    idea: 'A convex mirror gives only virtual images, so a convex lens helps. The lens sends light towards a point I. If the mirror stands so that I is its centre of curvature, light hits it straight on and goes back the same way, and the image falls on the object pin O itself. Then the distance from the mirror to I is R, and f = R/2. In the New Cartesian convention I lies along the incoming light, so R and f are positive.',
    steps: ['Set the object pin O and put the mirror in place.', 'Slide the mirror until the image of O stays with O when you move your eye.', 'Take the mirror off. Its mark M stays on the bench.', 'Slide pin I until it stays with the image that the lens makes.', 'Read M and I on the bench scale. Repeat for three object distances.'],
    care: [parallax, 'Start with the mirror near the lens. The image also falls on O when the mirror stands at I, and that is not the position you want.', 'Do not move the lens between the two parts.'],
    setup: r => (me = { u: 24, mirror: 'In place', m: 0, n: 0, eye: 0, R: r(20, 28, 0.2), L: r(29, 31, 0.1), m0: r(34, 35, 0.1), n0: r(60, 62, 0.1) }),
    controls: [
      { key: 'u', label: 'Object pin to lens', min: 21, max: 26, step: 1, unit: 'cm' }, { key: 'mirror', label: 'Convex mirror', options: ['In place', 'Taken off'] },
      { key: 'm', label: 'Slide the mirror', min: 0, max: 31, step: 0.1, unit: 'cm' }, { key: 'n', label: 'Slide pin I', min: 0, max: 24, step: 0.1, unit: 'cm' }, EYE,
    ],
    draw: (k, s) => {
      const on = s.mirror === 'In place', M = one(s.m0 + s.m), I = one(s.n0 + s.n);
      bench(k); pin(k, s.L - s.u, 'O', 206, k.C.blue); holder(k, s.L, 'Lens', x => k.lens(x, 222, 74));
      if (on) holder(k, M, 'M', x => k.mirror(x, 222, 74, 'convex')); else { k.line(X(M), 274, X(M), 290, { color: k.C.lead, w: 3 }); k.text('M', X(M), 262, { align: 'center', bold: true }); }
      pin(k, I, 'I', 206, k.C.red);
      if (on) view(k, 230, 86, s.eye, back(s) - (s.L - s.u), 'Image of pin O', 'Pin O itself'); else view(k, 230, 86, s.eye, I - right2(s).I, 'Image of O by the lens', 'Pin I');
      k.text(on ? 'You look from the left end' : 'You look from the right end', 670, 86, { align: 'center' });
      peek(k, 260, M, 'Mirror M'); peek(k, 540, I, 'Pin I');
    },
    columns: [
      { key: 'u', label: 'u of the lens', unit: 'cm', from: s => -s.u },
      { key: 'M', label: 'Mirror M at', unit: 'cm', read: s => one(s.m0 + s.m), tol: 0.1, when: s => Math.abs(s.m0 + s.m - right2(s).M) <= 0.5 || 'With the mirror in place, slide it until the image of O stays with O. Start with the mirror near the lens.' },
      { key: 'I', label: 'Pin I at', unit: 'cm', read: s => one(s.n0 + s.n), tol: 0.1, when: s => Math.abs(s.n0 + s.n - right2(s).I) <= 0.5 || 'Take the mirror off and slide pin I until it stays with the image made by the lens.' },
      { key: 'R', label: 'R = I − M', unit: 'cm', calc: r => r.I - r.M, dp: 1 },
      { key: 'f', label: 'f = R/2', unit: 'cm', calc: r => (r.I - r.M) / 2, dp: 2 },
    ],
    rows: 3,
    unique: true,
    results: [{ ask: 'Mean focal length of the convex mirror, with its sign', unit: 'cm', from: rows => mean(rows, 'f'), true: s => s.R / 2, tol: 0.04 }],
    why: 'Whatever object distance you choose, the gap between M and I stays the same, because it is the radius of curvature of the mirror. The focal length is positive, as it is for every convex mirror.',
    trials: [22, 24, 26].map(u => ({ get set() { const t = right2({ ...me, u }); return { u, m: one(t.M - me.m0), n: one(t.I - me.n0) }; } })),
    viva: [
      ['Why is a convex lens needed?', 'A convex mirror alone gives a virtual image of a real object, and a pin cannot be placed on a virtual image behind the mirror.'],
      ['Why does the light retrace its path?', 'It meets the mirror along the normal, because it was heading for the centre of curvature.'],
      ['Where are convex mirrors used?', 'As rear-view mirrors, because they give an upright image and a wide view.'],
    ],
  },
  {
    id: 'p12b-3',
    aim: 'Find the image distance for different object distances with a convex lens, draw the graph of v against u and find the focal length.',
    needs: ['Optical bench with three uprights', 'Convex lens in a holder', 'Two pins', 'Metre scale'],
    idea: 'For a thin lens 1/v − 1/u = 1/f. In the New Cartesian convention distances are measured from the lens and are positive along the light. The object is on the left, so u is negative. The real image is on the right, so v and f are positive. The graph of v against u is a curve, and the point on it where v = −u gives v = 2f.',
    steps: ['Set the distance of the object pin O from the lens.', 'Look from the right end and slide the image pin I until it stays with the upside-down image as your eye moves.', 'Read the lens L and the pin I on the bench scale.', 'Repeat for six distances on both sides of the point where u and v are equal in size.', 'Find f from the table, and v at the point of the curve where v = −u.'],
    care: [parallax, 'Keep the tips of the pins level with the centre of the lens.', 'Keep O farther from the lens than f.'],
    setup: r => (me = { u: 30, eye: 0, move: 0, fine: 0, f: r(10, 13, 0.1), L: r(38, 40, 0.1), i0: r(44, 46, 0.1) }),
    controls: [{ key: 'u', label: 'Object pin to lens', min: 18, max: 36, step: 1, unit: 'cm' }, ...slide('Slide the image pin', 48), EYE],
    draw: (k, s) => {
      bench(k); holder(k, s.L, 'L', x => k.lens(x, 222, 74)); pin(k, s.L - s.u, 'O', 206, k.C.blue); pin(k, at(s), 'I', 206, k.C.red);
      view(k, 230, 86, s.eye, at(s) - s.L - beyond(s.u, s.f), 'Image of pin O', 'Image pin I'); k.text('You look from the right end', 670, 86, { align: 'center' });
      peek(k, 260, s.L, 'Lens L'); peek(k, 540, at(s), 'Image pin I');
    },
    columns: [
      { key: 'u', label: 'u', unit: 'cm', from: s => -s.u },
      { key: 'L', label: 'Lens L at', unit: 'cm', read: s => s.L, tol: 0.1 },
      { key: 'I', label: 'Image pin I at', unit: 'cm', read: at, tol: 0.1, when: s => Math.abs(at(s) - s.L - beyond(s.u, s.f)) <= 0.5 || STILL },
      { key: 'v', label: 'v = I − L', unit: 'cm', calc: r => r.I - r.L, dp: 1 },
      { key: 'pow', label: '1/v − 1/u', unit: '1/cm', calc: r => 1 / (r.I - r.L) - 1 / r.u, dp: 4 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'u', y: 'v', fit: 'smooth' },
    results: [
      { ask: 'Focal length f from the mean of 1/v − 1/u', unit: 'cm', from: rows => 1 / mean(rows, 'pow'), true: s => s.f, tol: 0.03 },
      { ask: 'On your graph, the value of v at the point where v = −u', unit: 'cm', from: rows => 2 / mean(rows, 'pow'), true: s => 2 * s.f, tol: 0.05 },
    ],
    why: 'u and v both change, but 1/v − 1/u stays the same and equals 1/f. A graph of 1/v against 1/u would be a straight line of slope 1 that cuts the 1/v axis at 1/f.',
    trials: [18, 20, 22, 25, 30, 36].map(u => ({ get set() { return { u, ...hunt(me.L + beyond(u, me.f)) }; } })),
    viva: [
      ['What is the least distance between an object and its real image for this lens?', '4f, when the object and the image are both 2f from the lens.'],
      ['What happens to the image if half of the lens is covered?', 'The whole image is still there, but it is dimmer because less light reaches it.'],
      ['Why is u negative and v positive here?', 'Distances along the incoming light are positive. The object is on the side the light comes from and the image is on the other side.'],
    ],
  },
  {
    id: 'p12b-4',
    aim: 'Find the focal length of a concave lens with the help of a convex lens.',
    needs: ['Optical bench with uprights', 'Concave lens', 'Convex lens of shorter focal length', 'Object pin and two image pins'],
    idea: 'A concave lens alone gives no real image. A convex lens first makes a real image at A. A concave lens placed before A spreads the light a little, so the image moves farther, to B. For the concave lens A is a virtual object. Measured from the concave lens at C, u = CA and v = CB, both positive in the New Cartesian convention because they lie along the light. Then 1/f = 1/v − 1/u, so f = uv/(u − v), which is negative.',
    steps: ['Take the concave lens off. Slide pin A until it stays with the image made by the convex lens alone.', 'Put the concave lens in place and choose its position C.', 'Slide pin B until it stays with the new image, farther away.', 'Read pins A and B on the bench scale.', 'Leave pin A alone, move the concave lens and find B again. Do this for five positions.'],
    care: [parallax, 'Do not move the object pin or the convex lens after you set pin A.', 'If the new image runs off the bench, bring the concave lens closer to A.'],
    setup: r => (me = { lens: 'Taken off', c: 50, a: 0, eye: 0, move: 0, fine: 0, F: r(18, 24, 0.2), I1: r(58, 60, 0.1), a0: r(55, 56, 0.1), i0: r(55, 57, 0.1) }),
    controls: [
      { key: 'lens', label: 'Concave lens', options: ['Taken off', 'In place'] }, { key: 'c', label: 'Concave lens at', min: 46, max: 53, step: 1, unit: 'cm' },
      { key: 'a', label: 'Slide pin A', min: 0, max: 8, step: 0.1, unit: 'cm' }, ...slide('Slide pin B', 40), EYE,
    ],
    draw: (k, s) => {
      const on = s.lens === 'In place', A = one(s.a0 + s.a);
      bench(k); pin(k, 3, 'O', 206, k.C.blue); holder(k, 28, 'Convex lens', x => k.lens(x, 222, 74)); if (on) holder(k, s.c, 'C', x => k.lens(x, 222, 64, 'concave'));
      pin(k, A, 'A', 206, k.C.green); pin(k, at(s), 'B', 188, k.C.red);
      view(k, 230, 84, s.eye, on ? at(s) - spread(s) : A - s.I1, on ? 'Image by both lenses' : 'Image by the convex lens', on ? 'Pin B' : 'Pin A'); k.text('You look from the right end', 675, 84, { align: 'center' });
      peek(k, 260, A, 'Pin A'); peek(k, 540, at(s), 'Pin B');
    },
    columns: [
      { key: 'C', label: 'Concave lens C at', unit: 'cm', from: s => s.c },
      { key: 'A', label: 'Pin A at', unit: 'cm', read: s => one(s.a0 + s.a), tol: 0.1, when: s => Math.abs(s.a0 + s.a - s.I1) <= 0.5 || 'Take the concave lens off and slide pin A until it stays with the image.' },
      { key: 'B', label: 'Pin B at', unit: 'cm', read: at, tol: 0.1, when: s => s.lens === 'Taken off' ? 'Put the concave lens in place and find the new image with pin B.' : Math.abs(at(s) - spread(s)) <= 0.5 || STILL },
      { key: 'u', label: 'u = A − C', unit: 'cm', calc: r => r.A - r.C, dp: 1 },
      { key: 'v', label: 'v = B − C', unit: 'cm', calc: r => r.B - r.C, dp: 1 },
      { key: 'f', label: 'f = uv/(u − v)', unit: 'cm', calc: r => ((r.A - r.C) * (r.B - r.C)) / (r.A - r.B), dp: 1 },
    ],
    rows: 5,
    unique: true,
    results: [{ ask: 'Mean focal length of the concave lens, with its sign', unit: 'cm', from: rows => mean(rows, 'f'), true: s => -s.F, tol: 0.05 }],
    why: 'The concave lens takes away some of the bending done by the convex lens, so the image always moves farther. The negative sign shows that the lens spreads light.',
    trials: [47, 48, 49, 50, 51].map(c => ({ get set() { return { lens: 'In place', c, a: one(me.I1 - me.a0), ...hunt(spread({ ...me, c })) }; } })),
    viva: [
      ['Why is A called a virtual object for the concave lens?', 'The light is heading towards A but meets the concave lens before it gets there.'],
      ['What happens if C is farther from A than the focal length?', 'The light leaves the concave lens spreading out, so no real image forms.'],
      ['Which defect of the eye is corrected with a concave lens?', 'Short sight, or myopia.'],
    ],
  },
  {
    id: 'p12b-5',
    aim: 'Find the angle of minimum deviation of a glass prism from a graph, and use it to find the refractive index of the glass.',
    needs: ['Glass prism with three 60° angles', 'Drawing board and white paper', 'Four pins', 'Protractor'],
    idea: 'A prism turns light through an angle of deviation D = i + e − A. As the angle of incidence i grows, D first falls, reaches a least value Dm and then rises again. At the least value light passes evenly through the prism, with i = e, and n = sin((A + Dm)/2) / sin(A/2).',
    steps: ['Set the angle of incidence i.', 'The dashed line shows where the light would go without the prism. The solid line goes through the pins you see in line on the far side.', 'Read the deviation D on the protractor to the nearest half degree. Its zero lies on the dashed line.', 'Repeat from 35° to 60° in steps of 5°.', 'Find the lowest point of the curve and work out n.'],
    care: ['Use thin upright pins at least 5 cm apart.', 'Do not start below 35°. Light may then be totally reflected inside the prism.', 'Draw a smooth curve through the points, not straight pieces.'],
    setup: r => ({ i: 40, n: r(1.48, 1.56, 0.01) }),
    controls: [{ key: 'i', label: 'Angle of incidence i', min: 35, max: 65, step: 1, unit: '°' }],
    draw: (k, s) => {
      const { r, e, D } = path(s.i, s.n), dir = a => [Math.cos(k.rad(a)), Math.sin(k.rad(a))], P = [180, 210], q = [dir(30 - s.i), dir(30 - r), dir(e - 30)], go = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t];
      const t = (Math.sqrt(3) * (240 - P[0]) + (P[1] - 106.1)) / (Math.sqrt(3) * q[1][0] - q[1][1]), Q = go(P, q[1], t);
      // Where the incoming and outgoing lines cross: the centre of the protractor.
      const w = ((Q[0] - P[0]) * q[2][1] - (Q[1] - P[1]) * q[2][0]) / (q[0][0] * q[2][1] - q[0][1] * q[2][0]), O = go(P, q[0], w);
      k.rect(16, 16, 480, 418, { fill: k.C.white, color: k.C.faint });
      k.poly([[240, 106], [125, 305], [355, 305]], { close: true, fill: k.C.glass }); k.text('A = 60°', 240, 86, { align: 'center' }); k.text('Prism', 240, 286, { align: 'center' });
      k.arc(...O, 150, 30 - s.i - 4, 94 - s.i, { color: k.C.soft, w: 1 });
      for (let a = 0; a <= 60; a++) { const d = dir(30 - s.i + a), n = a % 10 ? (a % 5 ? 6 : 10) : 15; k.line(...go(O, d, 150), ...go(O, d, 150 + n), { w: 1 }); if (a % 10 === 0) k.text(a, ...go(O, d, 180), { size: 14, align: 'center' }); }
      k.line(...P, ...go(P, dir(210), 60), { color: k.C.soft, w: 1, dash: [3, 4] }); k.text('i', ...go(P, dir(210 - s.i / 2), 40), { align: 'center' });
      k.line(...P, ...go(O, q[0], 200), { color: k.C.soft, dash: [7, 5] }); k.ray([go(P, q[0], -150), P, Q, go(Q, q[2], 230)]);
      for (const p of [go(P, q[0], -70), go(P, q[0], -140), go(Q, q[2], 130), go(Q, q[2], 215)]) k.circle(...p, 5, { fill: k.C.ink, color: null });
      k.text('Protractor where the solid', 645, 46, { align: 'center' }); k.text('line crosses it, in degrees', 645, 68, { align: 'center' }); k.eyepiece(645, 185, 96, D, { step: 1, big: 10, span: 8, min: 0, down: true });
      k.circle(550, 320, 5, { fill: k.C.ink, color: null }); k.text('Pins on the light path', 566, 320); k.line(536, 350, 560, 350, { color: k.C.soft, dash: [7, 5] }); k.text('Path without the prism', 566, 350);
    },
    columns: [
      { key: 'i', label: 'Angle of incidence i', unit: '°', from: s => s.i },
      { key: 'D', label: 'Deviation D', unit: '°', read: s => Math.round(path(s.i, s.n).D * 2) / 2, tol: 0.5 },
    ],
    rows: 6,
    unique: true,
    graph: { x: 'i', y: 'D', fit: 'smooth' },
    results: [
      { ask: 'Angle of minimum deviation Dm', unit: '°', from: rows => Math.min(...rows.map(r => r.D)), true: s => 2 * asin(s.n / 2) - 60, tol: 0.03 },
      { ask: 'Refractive index n of the glass', unit: '', from: rows => 2 * sin((60 + Math.min(...rows.map(r => r.D))) / 2), true: s => s.n, tol: 0.015 },
    ],
    why: 'Every other deviation happens at two angles of incidence, because light can go through the prism either way round. Only the least deviation happens at one angle, where the path is the same both ways.',
    trials: [35, 40, 45, 50, 55, 60].map(i => ({ set: { i } })),
    viva: [
      ['How does light pass through the prism at minimum deviation?', 'The angles of incidence and emergence are equal, and in a prism with equal sides the ray inside is parallel to the base.'],
      ['Does the deviation depend on colour?', 'Yes. Glass has a larger refractive index for violet than for red, so violet bends more.'],
      ['Why does the curve not have equal slopes on its two sides?', 'The deviation rises faster at small angles of incidence, where the light leaves the prism close to grazing.'],
    ],
  },
  {
    id: 'p12b-6',
    aim: 'Find the refractive index of a glass slab with a travelling microscope.',
    needs: ['Travelling microscope with a vernier', 'Glass slab', 'Paper with a small cross', 'Lycopodium powder'],
    idea: 'A mark under a glass slab looks raised. If the microscope is focused on the mark without the slab (R1), on the mark through the slab (R2) and on powder on top of the slab (R3), then the real depth is R3 − R1 and the apparent depth is R3 − R2. Refractive index n = real depth / apparent depth.',
    steps: ['Choose what to look at. Start with the cross without the slab.', 'Move the microscope up or down until the picture is sharp.', 'Read the main scale and the vernier. The vernier line that meets a main scale line gives the hundredths of a centimetre.', 'Do the same for the cross through the slab and for the powder on top.', 'Work out the two depths and n.'],
    care: ['Turn the screw in one direction only, to avoid backlash.', 'Do not change the focus of the microscope tube itself. Move the whole microscope.', 'Spread only a little powder.', 'The vernier here reads 0.01 cm. A real travelling microscope reads 0.001 cm.'],
    setup: r => (me = { look: 'Cross without the slab', move: 4, fine: 0, i0: r(30, 32, 0.1), low: r(40, 46, 0.1), t: r(16, 22, 0.1), n: r(1.48, 1.56, 0.01) }),
    controls: [{ key: 'look', label: 'Look at', options: Object.keys(focusOn) }, { key: 'move', label: 'Raise the microscope', min: 0, max: 40, step: 1, unit: 'mm' }, { key: 'fine', label: 'Fine screw', min: -1, max: 1, step: 0.1, unit: 'mm' }],
    draw: (k, s) => {
      const y = 262 - (height(s) - 29) * 2, slab = s.look !== 'Cross without the slab', b = Math.min(38, Math.abs(height(s) - focusOn[s.look](s)) * 9);
      k.bench(); k.stand(50, 34, 410, 122, y - 60); k.rect(122, y - 116, 36, 96, { fill: k.C.lead }); k.rect(130, y - 20, 20, 20, { fill: k.C.metal }); k.rect(132, y - 130, 16, 14, { fill: k.C.black });
      k.rect(80, 400, 130, 10, { fill: k.C.wood }); if (slab) { k.rect(92, 400 - s.t * 2.5, 100, s.t * 2.5, { fill: k.C.glass }); k.label('Glass slab', 226, 330, 190, 375); }
      k.label('Microscope', 190, 28, 154, y - 100);
      k.text('In the microscope', 380, 26, { align: 'center' });
      k.zoom(380, 140, 96, 1, 380, 140, () => {
        for (let i = 0; i < 24; i++) {
          const w = (b * (1 + (i % 3))) / 3, x = 380 + w * Math.cos(i * 0.785), z = 140 + w * Math.sin(i * 0.785), o = { fill: k.C.ink, color: null, alpha: 0.12 };
          if (s.look === 'Powder on top of the slab') grains.forEach(([p, q]) => k.circle(x + p, z + q, 3.5, { ...o, fill: '#8a6a1c' })); else { k.rect(x - 50, z - 2.5, 100, 5, o); k.rect(x - 2.5, z - 50, 5, 100, o); }
        }
      });
      k.text('Vertical scale of the microscope,', 510, 120); k.text('turned on its side and enlarged,', 510, 144); k.text('is below.', 510, 168);
      k.vernier(350, 330, height(s), { count: (Math.floor(height(s)) + 15) % 10 < 2 ? 16 : 18 }); k.text('Vernier: 10 divisions = 9 mm', 555, 430, { align: 'center' });
    },
    columns: [
      { key: 'look', label: 'Focused on', from: s => s.look },
      { key: 'R', label: 'Microscope reading', unit: 'cm', read: s => +(height(s) / 10).toFixed(2), tol: 0.01, when: s => Math.abs(height(s) - focusOn[s.look](s)) <= 0.3 || 'The picture is still blurred. Move the microscope until it is sharp.' },
    ],
    rows: 3,
    unique: true,
    results: [
      { ask: 'Real depth of the cross, R3 − R1', unit: 'cm', from: rows => seen(rows, 'Powder on top of the slab') - seen(rows, 'Cross without the slab'), true: s => s.t / 10, tol: 0.025 },
      { ask: 'Apparent depth of the cross, R3 − R2', unit: 'cm', from: rows => seen(rows, 'Powder on top of the slab') - seen(rows, 'Cross through the slab'), true: s => s.t / s.n / 10, tol: 0.03 },
      { ask: 'Refractive index n of the glass', unit: '', from: rows => (seen(rows, 'Powder on top of the slab') - seen(rows, 'Cross without the slab')) / (seen(rows, 'Powder on top of the slab') - seen(rows, 'Cross through the slab')), true: s => s.n, tol: 0.03 },
    ],
    why: 'Light from the cross bends away from the normal as it leaves the glass, so it seems to come from a higher point. The slab looks only about two thirds as thick as it is.',
    trials: Object.keys(focusOn).map(look => ({ get set() { const h = hunt(focusOn[look](me)); return { look, move: h.move, fine: h.fine / 10 }; } })),
    viva: [
      ['Why is powder put on the slab?', 'Clear glass has nothing to focus on. The powder marks the top surface.'],
      ['Does n depend on the thickness of the slab?', 'No. A thicker slab raises the mark more, but the ratio of the depths stays the same.'],
      ['What is backlash?', 'When a screw is turned back, it moves a little before the microscope does. Turning one way only avoids this error.'],
    ],
  },
  {
    id: 'p12b-7',
    aim: 'Find the refractive index of a liquid with a convex lens and a plane mirror.',
    needs: ['Convex lens with equal faces', 'Plane mirror', 'Pin in a clamp stand', 'Metre scale', 'Spherometer', 'Water, another clear liquid and a dropper'],
    idea: 'A pin at the focus of a lens lying on a plane mirror falls on its own image, because the light leaves the lens parallel and the mirror sends it back. That gives f1 for the lens alone and F with a few drops of liquid under it. The liquid is a thin lens, flat below and hollow above, with 1/f2 = 1/F − 1/f1, which is negative. If R is the size of the radius of the lens face touching the liquid, 1/f2 = −(n − 1)/R, so n = 1 − R/f2.',
    steps: ['With no liquid, raise the pin until it stays with its upside-down image as your eye moves.', 'Read the pin and the middle of the lens on the scale. The distance is f1.', 'Put a few drops of water between the lens and the mirror and find the new position F.', 'Wipe the lens and repeat with liquid X.', 'Use R, already measured with the spherometer, to work out n.'],
    care: [parallax, 'Use only a few drops, with no air bubbles.', 'Clean and dry the lens and the mirror before you change the liquid.', 'The lens and the liquid are treated as thin, so distances are taken from the middle of the lens.'],
    setup: r => { const f1 = r(14, 17, 0.1); return (me = { liquid: 'None', eye: 0, move: 0, fine: 0, f1, R: one(1.04 * f1), n: r(1.37, 1.47, 0.01), base: r(3, 4.5, 0.1), i0: r(12, 14, 0.1) }); },
    controls: [{ key: 'liquid', label: 'Liquid under the lens', options: liquids }, ...slide('Raise the pin', 34), EYE],
    draw: (k, s) => {
      tower(k, s, 2 * (1 / s.f1 - (index(s) - 1) / s.R), s.base, 'Middle of lens', (x, y) => {
        k.rect(x - 40, y + 13, 80, 397 - y, { fill: k.C.wood }); k.rect(x - 54, y + 8, 108, 5, { fill: k.C.metal }); if (s.liquid !== 'None') k.rect(x - 38, y, 76, 8, { fill: drops[s.liquid], color: null }); k.ellipse(x, y, 46, 8, { fill: k.C.glass });
      });
      k.text(`Spherometer gave R = ${s.R} cm`, 570, 206, { align: 'center' });
    },
    columns: [
      { key: 'liquid', label: 'Liquid', from: s => s.liquid },
      { key: 'L', label: 'Lens at', unit: 'cm', read: s => s.base, tol: 0.1 },
      { key: 'P', label: 'Pin at', unit: 'cm', read: at, tol: 0.1, when: s => Math.abs(at(s) - s.base - 1 / (1 / s.f1 - (index(s) - 1) / s.R)) <= 0.5 || STILL },
      { key: 'h', label: 'Focal length', unit: 'cm', calc: r => r.P - r.L, dp: 1 },
    ],
    rows: 3,
    unique: true,
    results: [
      { ask: 'Refractive index of water', unit: '', from: (rows, _, s) => 1 + s.R * (1 / row(rows, 'None') - 1 / row(rows, 'Water')), true: () => 1.33, tol: 0.02 },
      { ask: 'Focal length f2 of the lens made by liquid X, with its sign', unit: 'cm', from: rows => 1 / (1 / row(rows, 'Liquid X') - 1 / row(rows, 'None')), true: s => -s.R / (s.n - 1), tol: 0.05 },
      { ask: 'Refractive index of liquid X', unit: '', from: (rows, _, s) => 1 + s.R * (1 / row(rows, 'None') - 1 / row(rows, 'Liquid X')), true: s => s.n, tol: 0.02 },
    ],
    why: 'The liquid makes a weak concave lens that cancels part of the power of the glass lens, so the pin must go higher. A liquid with a larger refractive index cancels more, and the pin goes higher still.',
    trials: liquids.map(liquid => ({ get set() { return { liquid, ...hunt(me.base + 1 / (1 / me.f1 - (index({ ...me, liquid }) - 1) / me.R)) }; } })),
    viva: [
      ['What does the plane mirror do?', 'It sends the parallel light back through the lens, so the image forms at the same place as the pin.'],
      ['Does the height of the lens above the mirror matter?', 'No. The light between them is parallel, so the image stays at the focus.'],
      ['What kind of lens does the liquid make?', 'A plano-concave lens. Its top follows the convex face of the glass and its bottom is flat on the mirror.'],
    ],
  },
  {
    id: 'p12b-8',
    aim: 'Find the refractive index of a liquid with a concave mirror, using a plane mirror strip to read the scale.',
    needs: ['Concave mirror of large radius', 'Plane mirror strip', 'Pin in a clamp stand', 'Metre scale', 'Water, another clear liquid and a dropper'],
    idea: 'A pin at the centre of curvature C of a concave mirror falls on its own image, because light from C meets the mirror along the normal. With a little liquid in the mirror, light bends at the flat surface, and the pin meets its image at a lower point C′. Light from C′ then travels in the liquid as if it came from C. So n = PC / PC′, where P is the pole of the mirror.',
    steps: ['Lay the concave mirror face up. With no liquid, raise the pin until it stays with its image as your eye moves.', 'Read the pin and the pole P on the scale. For each reading, keep your eye level by making the pin hide its own image in the plane mirror strip beside the scale.', 'Pour in a little water and lower the pin until it stays with its image again.', 'Dry the mirror and repeat with liquid X.', 'Divide PC by PC′ to get n for each liquid.'],
    care: [parallax, 'Use just enough liquid to cover the mirror. The method takes the depth of the liquid as very small.', 'Do not disturb the mirror while you add the liquid.', 'Keep the pin horizontal, with its tip above the pole.'],
    setup: r => (me = { liquid: 'None', eye: 0, move: 0, fine: 0, R: r(28, 36, 0.1), n: r(1.37, 1.47, 0.01), base: r(3, 4.5, 0.1), i0: r(12, 14, 0.1) }),
    controls: [{ key: 'liquid', label: 'Liquid in the mirror', options: liquids }, ...slide('Raise the pin', 34), EYE],
    draw: (k, s) => {
      tower(k, s, (2 * index(s)) / s.R, s.base, 'Pole P', (x, y) => {
        const bowl = w => Array.from({ length: 21 }, (_, i) => { const q = (i / 10 - 1) * w; return [x + q, y - 12 * (q / 50) ** 2]; });
        k.rect(x - 30, y + 5, 60, 405 - y, { fill: k.C.wood }); if (s.liquid !== 'None') k.poly(bowl(40), { close: true, fill: drops[s.liquid], color: null }); k.poly(bowl(50).map(([a, b]) => [a, b + 3]), { color: k.C.soft, w: 5 }); k.poly(bowl(50), { w: 2 });
      });
      k.rect(34, 70, 12, 340, { fill: '#dfe8ee' }); k.text('Plane mirror strip', 30, 50);
    },
    columns: [
      { key: 'liquid', label: 'Liquid', from: s => s.liquid },
      { key: 'L', label: 'Pole P at', unit: 'cm', read: s => s.base, tol: 0.1 },
      { key: 'P', label: 'Pin at', unit: 'cm', read: at, tol: 0.1, when: s => Math.abs(at(s) - s.base - s.R / index(s)) <= 0.5 || STILL },
      { key: 'h', label: 'Height of the pin above P', unit: 'cm', calc: r => r.P - r.L, dp: 1 },
    ],
    rows: 3,
    unique: true,
    results: [
      { ask: 'Radius of curvature of the mirror (size only)', unit: 'cm', from: rows => row(rows, 'None'), true: s => s.R, tol: 0.02 },
      { ask: 'Refractive index of water', unit: '', from: rows => row(rows, 'None') / row(rows, 'Water'), true: () => 1.33, tol: 0.02 },
      { ask: 'Refractive index of liquid X', unit: '', from: rows => row(rows, 'None') / row(rows, 'Liquid X'), true: s => s.n, tol: 0.02 },
    ],
    why: 'The liquid makes the mirror act as if it were more curved. Its radius seems to shrink from R to R/n, so the drop in the pin height tells you n.',
    trials: liquids.map(liquid => ({ get set() { return { liquid, ...hunt(me.base + me.R / index({ ...me, liquid })) }; } })),
    viva: [
      ['Why does light from C return to C?', 'Every line from the centre of a sphere meets the surface at right angles, so the light goes back the same way.'],
      ['Why should the liquid layer be thin?', 'The formula takes the liquid surface and the pole as the same point. A deep layer makes that untrue.'],
      ['What is the focal length of the mirror?', 'Half of the radius of curvature.'],
    ],
  },
  {
    id: 'p12b-9',
    aim: 'Draw the current-voltage curve of a p-n junction diode in forward and reverse bias, and find out what it is made of.',
    needs: ['p-n junction diode', 'Supplies of 0 to 2.2 V and 0 to 20 V', 'Voltmeters of 1 V and 20 V', 'Milliammeter', 'Microammeter', '100 Ω resistor'],
    idea: 'In forward bias almost no current flows until the voltage reaches the knee, about 0.3 V for germanium and 0.7 V for silicon. After that the current rises steeply. In reverse bias only a tiny current flows, a few microamperes in germanium and far less in silicon, and it hardly changes with voltage.',
    steps: ['Choose forward bias. Turn up the supply in small steps and read the voltmeter and the milliammeter.', 'Take more readings where the current starts to rise.', 'Set the supply to zero, choose reverse bias and read the 20 V voltmeter and the microammeter.', 'The two halves of the graph have different scales. On the reverse side the volts are divided by 10 and the current is in µA.', 'From the graph, find the voltage at which the forward current is 5 mA.'],
    care: ['Keep the resistor in the circuit. Without it the current can grow until the diode is destroyed.', 'Stay well below the breakdown voltage in reverse bias.', 'Check the range of each meter when you change the bias.'],
    setup: r => ({ bias: 'Forward', knob: 0, kind: r(['Silicon', 'Germanium']) }),
    controls: [{ key: 'bias', label: 'Bias', options: ['Forward', 'Reverse'] }, { key: 'knob', label: 'Supply knob', min: 0, max: 100, step: 5, unit: '%' }],
    draw: (k, s) => {
      const { V, I } = diode(s), f = s.bias === 'Forward', d = f ? 1 : -1;
      k.wire([[60, 380], [60, 230], [546, 230], [546, 250]]); k.wire([[734, 250], [766, 250], [766, 380], [60, 380]]); k.wire([[156, 100], [120, 100], [120, 230]]); k.wire([[344, 100], [380, 100], [380, 230]]);
      k.meter(250, 100, V, f ? 1 : 20, 'V', { r: 80, div: f ? 5 : 4, sub: f ? 10 : 5 }); k.meter(640, 250, I, 20, f ? 'mA' : 'µA', { r: 80, div: 4, sub: 10 });
      k.poly([[250 - 16 * d, 214], [250 - 16 * d, 246], [250 + 16 * d, 230]], { close: true, fill: k.C.lead }); k.line(250 + 16 * d, 212, 250 + 16 * d, 248, { w: 4 }); k.text('Diode', 250, 266, { align: 'center' });
      for (const x of [120, 380]) k.circle(x, 230, 4, { fill: k.C.lead });
      k.resistor(460, 230, '100 Ω'); k.cell(200, 380); k.rect(170, 350, 340, 60, { color: k.C.soft, dash: [6, 5] }); k.resistor(400, 380, '', { width: 160 }); k.arrow(320 + 1.6 * s.knob, 356, 320 + 1.6 * s.knob, 370, { color: k.C.red });
      k.text(f ? 'Supply, 0 to 2.2 V' : 'Supply, 0 to 20 V', 340, 428, { align: 'center' }); k.text(f ? 'Forward bias: p side to +' : 'Reverse bias: n side to +', 480, 60);
    },
    columns: [
      { key: 'bias', label: 'Bias', from: s => s.bias },
      { key: 'V', label: 'Voltmeter', unit: 'V', read: s => (s.bias === 'Forward' ? +(Math.round(diode(s).V * 50) / 50).toFixed(2) : diode(s).V), tol: 0.02 },
      { key: 'I', label: 'Current, mA forward or µA reverse', unit: '', read: s => Math.round(diode(s).I * 2) / 2, tol: 0.5 },
      { key: 'x', label: 'Voltage on the graph', unit: 'V, or −V/10 in reverse', calc: r => (r.bias === 'Forward' ? r.V : -r.V / 10), dp: 2 },
      { key: 'y', label: 'Current on the graph', unit: 'mA, or −µA in reverse', calc: r => (r.bias === 'Forward' ? r.I : -r.I), dp: 1 },
    ],
    rows: 9,
    graph: { x: 'x', y: 'y', fit: 'smooth' },
    results: [
      { ask: 'Forward voltage at 5 mA, just above the knee', unit: 'V', from: at5, true: s => kinds[s.kind].at5, tol: 0.1 },
      { ask: 'The diode is made of', pick: ['Silicon', 'Germanium'], answer: s => s.kind },
    ],
    why: 'Forward bias lowers the barrier at the junction, so current grows very fast once the voltage is near the barrier. Reverse bias raises the barrier, and only a few carriers made by heat can cross.',
    trials: [...[10, 20, 30, 40, 60, 80, 100].map(knob => ({ set: { bias: 'Forward', knob } })), ...[25, 50, 100].map(knob => ({ set: { bias: 'Reverse', knob } }))],
    viva: [
      ['Why does silicon have a higher knee voltage than germanium?', 'Silicon has a wider energy gap, so the barrier at its junction is higher.'],
      ['Why is a microammeter needed in reverse bias?', 'The reverse current is carried only by a few minority carriers, so it is too small for a milliammeter.'],
      ['Does a diode obey Ohm\'s law?', 'No. Its current-voltage graph is not a straight line through zero.'],
      ['Name one use of a diode.', 'It changes alternating current into direct current. This is called rectification.'],
    ],
  },
];
