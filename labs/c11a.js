const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const near = (v, step) => +(Math.round(v / step) * step).toFixed(3);
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// Glass techniques. Glass is ready to work after about 50 s in the flame and runs after about 130 s. The page clock is 10 times fast.
const warm = (s, dt) => { if (s.hot) s.heat = Math.min(200, s.heat + dt * 10); };
const overFlame = (k, s, x, wide) => {
  const half = wide ? 46 : 16, glow = Math.min(1, s.heat / 95);
  k.bench(); k.burner(x, 410, false);
  if (wide) k.rect(x - 42, 358, 84, 7, { fill: k.C.metal });
  if (s.hot) for (const d of wide ? [-32, -16, 0, 16, 32] : [0]) k.flame(x + d, wide ? 358 : 364, 50, s.heat);
  k.rect(x - 130, 292, 260, 18, { fill: k.C.glass });
  k.rect(x - half, 292, 2 * half, s.heat > 130 ? 28 : 18, { fill: mix(k.C.glass, '#f08a2c', glow), color: null });
};

// c11a-1
const newGlass = s => { s.stage = 0; s.heat = 0; s.hot = false; };
const crack = s => (s.scratch === 'No scratch' || s.thumbs === 'On the scratch' ? 'wild' : s.scratch === 'Sawing to and fro' ? 'chipped' : 'clean');
const cutAt = s => s.mark + { clean: 0, chipped: 0.2 * Math.sign(s.off), wild: s.off }[crack(s)];
const edge = s => (s.heat > 30 ? 'Melted out of shape' : crack(s) !== 'clean' ? 'Uneven' : s.heat < 10 ? 'Flat and sharp' : 'Flat and smooth');
const edgeLine = (kind, x, a, b) => ({
  'Flat and sharp': [[x, a], [x, b]],
  'Flat and smooth': [[x - 4, a], [x, a + 4], [x, b - 4], [x - 4, b]],
  Uneven: [[x + 4, a], [x - 3, a + (b - a) * 0.25], [x + 3, a + (b - a) * 0.5], [x - 4, a + (b - a) * 0.75], [x + 2, b]],
  'Melted out of shape': [[x - 12, a], [x - 9, a - 3], [x - 1, a + 6], [x, (a + b) / 2], [x - 1, b - 6], [x - 9, b + 3], [x - 12, b]],
})[kind];

// c11a-2
const bendLook = s => (s.heat > 130 || s.where === 'While in the flame' || s.turn === 'Hold it still' ? 'Narrowed at the bend' : s.flame === 'Narrow flame' ? 'Kinked' : 'Smooth and round');

// c11a-3: the hot part of the tube, h cm long, keeps its volume when it is pulled out by P cm.
const TUBE = 6, bore = s => TUBE * Math.sqrt(s.h / (s.h + s.pull));
const jetFault = s => (s.heat > 130 || s.where === 'While in the flame' ? 'The glass ran together and closed the tip, so there is no hole to measure. Take a new tube.' : s.turn === 'Hold it still' ? 'One side was softer, so the jet is bent and lopsided. Take a new tube and keep turning it.' : '');

// c11a-4: the cork springs back a little, so the hole is 0.2 mm narrower than the borer.
const borers = { 'No. 1': 4, 'No. 2': 5, 'No. 3': 6, 'No. 4': 7, 'No. 5': 8, 'No. 6': 9 };
const hole = no => borers[no] - 0.2;
const torn = s => s.push === 'Push hard without turning' || s.from === 'Straight through from one end';
const corkFit = (s, no = s.borer) => (s.D - hole(no) > 1.2 ? 'Tube will not go in' : s.D - hole(no) < 0.2 ? 'Loose, air leaks' : 'Tight fit');

// Heating in a paraffin bath. Rates are in °C per minute, and the sample follows the bath with a delay, so fast heating gives a reading that is too high.
const flames = { Strong: 20, Medium: 8, Small: 2 };
const follow = (s, minutes, delay) => { s.Ts += (s.T - s.Ts) * (1 - Math.exp((-minutes * 60) / delay)); };
const solids = { 'p-Dichlorobenzene (53 °C)': 53, 'Naphthalene (80 °C)': 80, 'Acetanilide (114 °C)': 114, 'Benzoic acid (122 °C)': 122, 'Urea (133 °C)': 133 };
const liquids = { 'Acetone (56 °C)': 56, 'Methanol (65 °C)': 65, 'Ethanol (78 °C)': 78, 'Propan-1-ol (97 °C)': 97, 'Butan-1-ol (118 °C)': 118 };
const bath = (k, s, on) => {
  k.bench(); k.stand(60, 30, 410, 224, 44); k.burner(190, 410, on, s.T);
  k.line(110, 318, 270, 318, { w: 4 }); k.line(118, 318, 100, 410); k.line(262, 318, 280, 410);
  k.beaker(190, 316, 140, 120, { level: 0.82, liquid: '#f3ecc8' }); k.thermometer(224, 50, 240, s.T, 20, 160, { step: 5, big: 20 });
  k.text('Thermometer scale', 640, 40, { align: 'center' }); k.eyepiece(640, 150, 92, s.T, { step: 1, big: 10 }); k.text('°C', 640, 262, { align: 'center' });
  k.label('Paraffin bath', 316, 372, 252, 300); k.text('The clock runs 30 times fast', 640, 430, { align: 'center', color: k.C.soft });
};

// c11a-7: solubility in g of crystals per 100 mL of water, hot, at 27 °C and in ice.
const salts = {
  Alum: { full: 'Potash alum', crude: 20, hot: 57.4, cold: 15, ice: 6.6, at: 60, color: '#eef3f6', crystal: '#ffffff' },
  Blue: { full: 'Copper sulphate', crude: 30, hot: 83.8, cold: 36, ice: 25, at: 80, color: '#5fb0e4', crystal: '#2f7fd0' },
  Benzoic: { full: 'Benzoic acid', crude: 2, hot: 4.8, cold: 0.37, ice: 0.19, at: 95, color: '#eef3f6', crystal: '#ffffff' },
};
const inHot = (s, water = s.water) => Math.min(salts[s.salt].crude * s.pure, (salts[s.salt].hot * water) / 100);
const crystals = (s, water = s.water, slow = s.cool === 'Slowly, left still') => { const q = salts[s.salt]; return Math.max(0, inHot(s, water) - ((slow ? q.cold : q.ice) * water) / 100) * (slow ? 1 : 1.03); };
const percent = (s, water) => (crystals(s, water, true) / salts[s.salt].crude) * 100;
const again = s => { s.stage = 0; s.prog = 0; };

// c11a-8 to c11a-11: pH. Colours of universal indicator for pH 0 to 14.
const shades = ['#c4141c', '#d7191c', '#e5461f', '#ee7a22', '#f4a12c', '#f7c63a', '#dfd845', '#7cc142', '#3aa066', '#1f8f8a', '#1d78a4', '#2b5bb0', '#4049a6', '#553695', '#3f2070'];
const dye = q => { const a = Math.max(0, Math.min(13.999, q)), i = Math.floor(a); return mix(shades[i], shades[i + 1], a - i); };
const chart = (k, y) => shades.forEach((color, q) => { k.rect(24 + q * 50, y, 44, 34, { fill: color, w: 1 }); k.text(q, 46 + q * 50, y - 13, { align: 'center' }); });
// pH meter: the glass electrode stands in the beaker at (x, 408). The display settles to one or two decimals like a real one.
export const probe = (k, x, value, color, dp = 1) => {
  k.bench(); k.beaker(x, 406, 150, 130, { level: 0.65, liquid: color }); k.poly([[x + 30, 270], [x + 30, 100], [560, 100]], { w: 3 });
  k.rect(x + 22, 250, 16, 110, { fill: k.C.glass, r: 6 }); k.circle(x + 30, 364, 11, { fill: k.C.glass }); k.rect(560, 60, 200, 130, { fill: '#e7ebef', r: 8 }); k.digital(660, 118, value === null ? '- - -' : value.toFixed(dp), 'pH', { width: 150 }); k.text('pH meter', 660, 166, { align: 'center' });
};
const settle = { act: s => { s.on = true; s.t = 0; }, when: s => !s.on }, away = s => { s.on = false; s.t = 0; }, timer = (s, dt) => { if (s.on) s.t = Math.min(3, s.t + dt); };
const steady = s => (s.on && s.t >= 2) || 'Take the reading only after it has settled.';
// Weak acid of concentration c with its salt at concentration a, solved exactly: h² + (Ka + a) h − Ka c = 0.
const weak = (Ka, c, a = 0) => { const b = Ka + a; return -Math.log10((-b + Math.sqrt(b * b + 4 * Ka * c)) / 2); };

const juices = { 'Lemon juice': 2.3, 'Orange juice': 3.6, 'Tomato juice': 4.3, 'Hydrochloric acid, 0.1 M': 1, 'Hydrochloric acid, 0.001 M': 3, 'Sodium hydroxide, 0.01 M': 12, 'Sodium chloride': 7, 'Ammonium chloride': 5.1, 'Sodium carbonate': 11.4, 'Sodium acetate': 8.9 };
const kindOf = q => (q < 6.5 ? 'Acidic' : q > 7.5 ? 'Basic' : 'Neutral');

const acids = { 'Hydrochloric acid': null, 'Acetic acid': 1.8e-5, 'Methanoic acid': 1.8e-4 };
const strengths = ['0.1 M', '0.01 M', '0.001 M'], acidPH = s => { const c = parseFloat(s.c), Ka = acids[s.acid]; return Ka ? weak(Ka, c) : -Math.log10(c); };

// The state on the page, so the trials can add acid like a careful student.
let basePage;
// Volume at which the pH passes 7, between the two readings on either side of it.
const steep = rows => { const v = [...rows].sort((a, b) => a.v - b.v), i = v.findIndex(r => r.q <= 7); return i < 1 ? NaN : v[i - 1].v + ((v[i - 1].q - 7) / (v[i - 1].q - v[i].q)) * (v[i].v - v[i - 1].v); };
// 25.0 mL of sodium hydroxide of strength s.M, with 0.100 M hydrochloric acid from the burette.
const mixPH = s => { const x = (25 * s.M - 0.1 * s.v) / (25 + s.v); return x > 1e-7 ? 14 + Math.log10(x) : x < -1e-7 ? -Math.log10(-x) : 7; };

const pairs = { 'Acetic acid and sodium acetate': { Ka: 1.8e-5, acid: true, salt: 'sodium acetate' }, 'Ammonia and ammonium chloride': { Ka: 1.8e-5, acid: false, salt: 'ammonium chloride' } };
const buffer = s => { const q = pairs[s.pair], v = weak(q.Ka, 0.1, s.grams * s.per); return q.acid ? v : 14 - v; };

export default [
  {
    id: 'c11a-1',
    aim: 'Cut a glass tube and a glass rod to a measured length, and make the cut ends safe to handle.',
    needs: ['Glass tube and glass rod', 'Triangular file', 'Centimetre scale', 'Bunsen burner', 'Thick cloth', 'Wire gauze'],
    idea: 'Glass breaks where its surface is weakest. One clear scratch gives the crack a place to start, and bending the glass away from the scratch pulls the scratch open. A short time in the flame lets the sharp edge melt just enough to become round.',
    steps: ['Choose the tube or the rod, and set the file at a mark on the scale. The left end of the glass is not at zero.', 'Make the scratch, place your thumbs and press.', 'Hold the cut end in the flame. Watch the clock and take it out when you think it is ready.', 'Read both ends of the piece on the scale through the lenses, and describe the cut end.', 'Try other ways to scratch, press and heat, and compare the ends.'],
    care: ['Wear eye protection, and hold the glass in a thick cloth while you press.', 'Hot glass looks the same as cold glass. Leave it on wire gauze, never on paper or in water.', 'Never press hard on glass that has no scratch. It can break into your hand.', 'Put broken glass in the glass bin, not in the dustbin.'],
    setup: r => ({ piece: 'Tube', mark: 12, scratch: 'One firm stroke', thumbs: 'Opposite the scratch', end: r(0.4, 1.8, 0.1), off: r([-1, 1]) * r(0.6, 1.4, 0.1), stage: 0, heat: 0, hot: false }),
    controls: [
      { key: 'piece', label: 'Glass', options: ['Tube', 'Rod'] },
      { key: 'mark', label: 'File at the mark', min: 6, max: 16, step: 1, unit: 'cm' },
      { key: 'scratch', label: 'Scratch', options: ['One firm stroke', 'Sawing to and fro', 'No scratch'] },
      { key: 'thumbs', label: 'Thumbs', options: ['Opposite the scratch', 'On the scratch'] },
      { label: 'Make the scratch', act: s => { s.stage = 1; }, when: s => s.stage === 0 && s.scratch !== 'No scratch' },
      { label: 'Press and pull', act: s => { s.stage = 2; }, when: s => s.stage === 1 || (s.stage === 0 && s.scratch === 'No scratch') },
      { label: 'Hold the end in the flame', act: s => { s.hot = true; }, when: s => s.stage === 2 && !s.hot },
      { label: 'Take it out', act: s => { s.hot = false; }, when: s => s.hot },
      { label: 'Take a new piece', act: newGlass, when: s => s.stage > 0 },
    ],
    change: newGlass,
    // The clock runs 4 times faster than real life.
    tick: (s, dt) => { if (s.hot) s.heat = Math.min(60, s.heat + dt * 4); },
    draw: (k, s) => {
      const x0 = 60, px = 34, X = q => x0 + q * px, tube = s.piece === 'Tube', a = tube ? 306 : 314, b = 330, broken = s.stage === 2, end = broken ? cutAt(s) : 19.4;
      const body = (pts, more = {}) => { k.poly(pts, { close: true, fill: k.C.glass, ...more }); };
      const scene = () => {
        k.scale(x0, b, 20 * px, 0, 20, { step: 0.1, big: 1 });
        const cut = broken ? edgeLine(edge(s), X(end), a, b) : [[X(end), a], [X(end), b]];
        body([[X(s.end), b], [X(s.end), a], ...cut]);
        if (tube) for (const y of [a + 6, b - 6]) k.line(X(s.end), y, X(end) - (broken && edge(s) === 'Melted out of shape' ? 9 : 4), y, { color: k.C.soft, w: 1 });
        if (broken) body([[X(end) + 40, a], ...edgeLine('Uneven', X(end) + 40, a, b).slice(1, 4), [X(end) + 40, b], [Math.max(X(end) + 60, 772), b], [Math.max(X(end) + 60, 772), a]]);
        if (s.stage === 1) k.line(X(s.mark), a, X(s.mark), a + 7, { w: 2 });
      };
      scene(); k.text('cm', 762, 374, { size: 15 });
      if (!broken) {
        if (s.stage === 0 && s.scratch !== 'No scratch') { k.poly([[X(s.mark), a - 1], [X(s.mark) + 52, a - 44], [X(s.mark) + 64, a - 34]], { close: true, fill: k.C.metal }); k.text('File', X(s.mark) + 72, a - 48); }
        else for (const d of [-24, 24]) k.ellipse(X(s.mark) + d, s.thumbs === 'On the scratch' ? a - 4 : b + 5, 20, 10, { fill: '#e6b596' });
        if (s.stage === 1) k.label('Thumbs', X(s.mark) + 130, 258, X(s.mark) + 40, s.thumbs === 'On the scratch' ? a - 8 : b + 4);
      }
      k.zoom(120, 118, 78, 3, X(s.end) + 12, b + 7, scene); k.text('Left end', 120, 214, { align: 'center' });
      if (broken) { k.zoom(320, 118, 78, 3, X(end), b + 7, scene); k.text('Cut end', 320, 214, { align: 'center' }); }
      k.line(440, 226, 600, 226, { w: 4, color: k.C.wood }); k.burner(520, 226, s.hot, s.heat); if (s.hot) { k.rect(430, 134, 92, 14, { fill: k.C.glass }); k.rect(500, 134, 22, 14, { fill: mix('#e6f1f6', '#f08a2c', Math.min(1, s.heat / 30)), color: null }); }
      k.clock(690, 90, s.heat); k.text('Time in the flame', 690, 188, { align: 'center' });
      k.text(s.piece === 'Tube' ? 'Glass tube on the scale' : 'Glass rod on the scale', 400, 412, { align: 'center' });
    },
    columns: [
      { key: 'piece', label: 'Glass', from: s => s.piece },
      { key: 'way', label: 'Scratch and thumbs', from: s => `${s.scratch}, thumbs ${s.thumbs === 'On the scratch' ? 'on the scratch' : 'opposite'}` },
      { key: 'heat', label: 'Time in the flame', unit: 's', read: s => near(s.heat, 1), tol: 1, when: s => (s.stage === 2 && !s.hot) || (s.hot ? 'Take the end out of the flame first.' : 'Break the glass first.') },
      { key: 'a', label: 'Left end', unit: 'cm', read: s => near(s.end, 0.1), tol: 0.1 },
      { key: 'b', label: 'Cut end', unit: 'cm', read: s => near(cutAt(s), 0.1), tol: 0.15 },
      { key: 'L', label: 'Length', unit: 'cm', calc: r => r.b - r.a, dp: 1 },
      { key: 'edge', label: 'Cut end looks', pick: ['Flat and sharp', 'Flat and smooth', 'Uneven', 'Melted out of shape'], read: edge },
    ],
    rows: 4,
    results: [
      { ask: 'Best way to cut the glass', pick: ['One firm stroke, thumbs opposite the scratch', 'Many strokes, thumbs on the scratch', 'No scratch, just press hard'], answer: () => 'One firm stroke, thumbs opposite the scratch' },
      { ask: 'Best time in the flame for a safe end', pick: ['Less than 10 s', '10 to 30 s', 'More than 30 s'], answer: () => '10 to 30 s' },
    ],
    why: 'A single scratch opened by thumbs on the other side gives a flat break exactly at the mark. Without it the crack runs anywhere. A short heating rounds the edge, but too long lets the soft glass flow and begin to close the tube.',
    trials: [
      { set: { piece: 'Tube', mark: 12 }, do: ['Make the scratch', 'Press and pull', 'Hold the end in the flame', 'Take it out'], wait: 5 },
      { set: { piece: 'Rod', mark: 9 }, do: ['Make the scratch', 'Press and pull', 'Hold the end in the flame', 'Take it out'], wait: 5 },
      { set: { thumbs: 'On the scratch' }, do: ['Make the scratch', 'Press and pull'], wait: 1 },
      { set: { scratch: 'No scratch' }, do: ['Press and pull'], wait: 1 },
      { set: { piece: 'Tube', thumbs: 'Opposite the scratch', scratch: 'One firm stroke' }, do: ['Make the scratch', 'Press and pull', 'Hold the end in the flame', 'Take it out'], wait: 11 },
    ],
    viva: [
      ['Why is one stroke of the file better than many?', 'One stroke makes a single narrow scratch. Many strokes make several weak lines, so the break is not clean.'],
      ['Why are the thumbs placed on the side away from the scratch?', 'Pressing there bends the glass so that the scratch is stretched open, and glass breaks easily when stretched.'],
      ['Why is the cut end held in the flame?', 'The edge melts slightly and becomes round, so it does not cut your hand or a rubber tube.'],
      ['Why must hot glass not be cooled in water?', 'The outside shrinks faster than the inside, and the strain cracks the glass.'],
    ],
  },
  {
    id: 'c11a-2',
    aim: 'Bend a glass tube to a chosen angle without making it narrow at the bend.',
    needs: ['Soft glass tube', 'Bunsen burner with a fish-tail top', 'Protractor', 'Wire gauze', 'Stopwatch'],
    idea: 'Glass has no fixed melting point. It slowly becomes soft as it gets hotter. If a wide part of the tube is equally soft on all sides, it bends in a smooth curve and the hole inside stays open.',
    steps: ['Choose the flame, whether you turn the tube, and where you will bend it.', 'Heat the tube. Watch the clock and the colour of the glass, then bend it when you think it is soft.', 'Read the angle between the two arms on the protractor, from the centre lines, and look at the shape of the bend.', 'Change one thing at a time and find what spoils a bend.'],
    care: ['The tube stays hot long after the glow is gone. Hold it far from the bend and cool it on wire gauze.', 'Wear eye protection and tie back long hair and loose sleeves.', 'Real glass sets as it cools, so the bend must be made in one smooth movement.', 'The heating times on this page are typical for a thin soda-glass tube. A thick or borosilicate tube needs more heat.'],
    setup: r => ({ flame: 'Wide flame', turn: 'Keep turning it', where: 'After taking it out', bend: 90, slip: r(-4, 4, 1), heat: 0, hot: false, bent: false }),
    controls: [
      { key: 'flame', label: 'Flame', options: ['Wide flame', 'Narrow flame'] },
      { key: 'turn', label: 'While heating', options: ['Keep turning it', 'Hold it still'] },
      { key: 'where', label: 'Bend it', options: ['After taking it out', 'While in the flame'] },
      { key: 'bend', label: 'Try to bend it by', min: 30, max: 120, step: 15, unit: '°' },
      { label: 'Heat the tube', act: s => { s.hot = true; }, when: s => !s.hot && !s.bent },
      { label: 'Bend the tube', act: s => { s.hot = false; s.bent = true; s.slip = s.r(-4, 4, 1); }, when: s => s.hot },
      { label: 'Take a new tube', act: s => { s.heat = 0; s.hot = s.bent = false; }, when: s => s.hot || s.bent },
    ],
    change: s => { s.heat = 0; s.hot = s.bent = false; },
    tick: warm,
    draw: (k, s) => {
      const cx = 570, cy = 340, R = 178, A = 180 - s.bend + s.slip, P = (d, r) => [cx + r * Math.cos(k.rad(d)), cy - r * Math.sin(k.rad(d))], look = bendLook(s);
      if (!s.bent) overFlame(k, s, 180, s.flame === 'Wide flame'); else { k.bench(); k.burner(180, 410, false); }
      k.clock(110, 70, s.heat); k.text('Time in the flame', 110, 180, { align: 'center' });
      k.arc(cx, cy, R, 180, 360, { fill: '#fdf6e0' }); k.line(cx - R, cy, cx + R, cy);
      for (let d = 0; d <= 180; d += 2) { k.line(...P(d, R), ...P(d, R - (d % 10 ? 7 : 14)), { w: 1 }); if (d % 20 === 0) k.text(d, ...P(d, R + 16), { size: 15, align: 'center' }); }
      if (!s.bent) k.text('The bent tube goes here', cx, 366, { align: 'center' });
      else if (s.heat < 50) { k.poly([P(0, 140), P(0, 20), P(20, 12)], { w: 10, color: k.C.metal }); k.poly([P(150, 140), P(150, 24), P(130, 16)], { w: 10, color: k.C.metal }); k.text('It cracked. The glass was still hard.', cx, 366, { align: 'center' }); }
      else {
        const f = look === 'Kinked' ? 0 : 52, inner = look === 'Narrowed at the bend' ? 0.4 : 1, curve = [];
        for (let i = 0; i <= 20; i++) { const t = i / 20, [ax, ay] = P(0, f), [bx, by] = P(A, f); curve.push([(1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by]); }
        for (const [w, color] of [[20, k.C.lead], [16, k.C.glass]]) { k.line(...P(0, 140), ...P(0, f), { w, color }); k.line(...P(A, 140), ...P(A, f), { w, color }); k.poly(curve, { w: w * inner, color }); }
        if (look === 'Kinked') k.line(...P(A / 2, 12), ...P(A / 2 + 180, 10), { w: 2 });
        k.line(cx, cy, ...P(A, R), { color: k.C.red, w: 1, dash: [5, 4] }); k.line(cx, cy, ...P(0, R), { color: k.C.red, w: 1, dash: [5, 4] });
        k.text('Bent tube on the protractor', cx, 372, { align: 'center' });
      }
      if (!s.bent) k.text(s.flame === 'Wide flame' ? 'Fish-tail top' : 'Plain burner', 180, 430, { align: 'center' });
    },
    columns: [
      { key: 'flame', label: 'Flame', from: s => s.flame },
      { key: 'turn', label: 'While heating', from: s => s.turn },
      { key: 'where', label: 'Bent', from: s => s.where },
      { key: 'heat', label: 'Heated for', unit: 's', read: s => near(s.heat, 1), tol: 1, when: s => (s.bent ? s.heat >= 50 || 'The tube cracked because it was not soft. Take a new tube and heat it longer.' : 'Heat the tube and bend it first.') },
      { key: 'A', label: 'Angle between the arms', unit: '°', read: s => 180 - s.bend + s.slip, tol: 2 },
      { key: 'look', label: 'Shape of the bend', pick: ['Smooth and round', 'Narrowed at the bend', 'Kinked'], read: bendLook },
    ],
    rows: 4,
    results: [
      { ask: 'Which method gives a smooth bend?', pick: ['Wide flame, keep turning, bend after taking it out', 'Narrow flame, keep turning, bend after taking it out', 'Wide flame, hold still, bend in the flame'], answer: () => 'Wide flame, keep turning, bend after taking it out' },
      { ask: 'Why does a narrow flame give a kink?', pick: ['Only a short length is soft, so all the bending happens there', 'The narrow flame is not hot at all', 'The tube becomes longer'], answer: () => 'Only a short length is soft, so all the bending happens there' },
    ],
    why: 'A wide soft zone shares the bending, so the curve is round. Turning heats every side equally. In the flame, or after too much heating, the glass is so soft that its walls fall in and the hole becomes narrow, and gas or liquid cannot pass freely.',
    trials: [
      { set: { bend: 90 }, do: ['Heat the tube', 'Bend the tube'], wait: 8 },
      { set: { bend: 60 }, do: ['Heat the tube', 'Bend the tube'], wait: 9 },
      { set: { flame: 'Narrow flame', bend: 120 }, do: ['Heat the tube', 'Bend the tube'], wait: 8 },
      { set: { flame: 'Wide flame', turn: 'Hold it still' }, do: ['Heat the tube', 'Bend the tube'], wait: 8 },
      { set: { turn: 'Keep turning it', where: 'While in the flame', bend: 30 }, do: ['Heat the tube', 'Bend the tube'], wait: 8 },
    ],
    viva: [
      ['Why is a fish-tail top used?', 'It spreads the flame, so a longer part of the tube becomes soft and the bend is round.'],
      ['Why is the tube turned all the time?', 'Every side gets the same heat, so the tube bends evenly and does not become flat.'],
      ['How do you know the glass is soft?', 'The flame above it turns yellow, the glass glows and the tube begins to sag.'],
      ['Why does glass have no sharp melting point?', 'Its particles are not in a regular order as in a crystal, so the bonds do not all give way at one temperature.'],
    ],
  },
  {
    id: 'c11a-3',
    aim: 'Draw out a glass tube to make a jet, and find how far to pull for a jet 1.5 mm wide inside.',
    needs: ['Glass tube, 6 mm wide inside', 'Bunsen burner', 'Triangular file', 'Stopwatch', 'Microscope with a millimetre scale'],
    idea: 'When soft glass is pulled, the hot part becomes longer and thinner but its volume stays the same. If a hot length h is pulled out by P, the hole changes from D to d, where 1/d² = (1 + P/h)/D². So 1/d² against P is a straight line.',
    steps: ['Heat the middle of the tube, and pull it when you think the glass is soft.', 'Cut the thin part in the middle to get a jet.', 'Read the width of the hole on the millimetre scale in the microscope. The left side of the hole is set at zero.', 'If the jet is closed or lopsided, find out why and make a new one.', 'Pull at least five tubes by different amounts and use the graph to find the pull for a 1.5 mm jet.'],
    care: ['Pull slowly and in a straight line. A sudden pull makes a hair-thin thread that breaks.', 'The thin part stays hot and is very sharp when cut. Round it in the flame for a moment.', 'Wear eye protection, and cool hot glass on wire gauze.', 'The page takes the hot part as evenly soft. In a real jet the middle is a little thinner than this.'],
    setup: r => ({ turn: 'Keep turning it', where: 'After taking it out', pull: 10, h: r(1.2, 1.8, 0.1), heat: 0, hot: false, stage: 0 }),
    controls: [
      { key: 'turn', label: 'While heating', options: ['Keep turning it', 'Hold it still'] },
      { key: 'where', label: 'Pull it', options: ['After taking it out', 'While in the flame'] },
      { key: 'pull', label: 'Pull by', min: 4, max: 24, step: 1, unit: 'cm' },
      { label: 'Heat the tube', act: s => { s.hot = true; }, when: s => !s.hot && s.stage === 0 },
      { label: 'Pull the ends apart', act: s => { s.hot = false; s.stage = 1; }, when: s => s.hot },
      { label: 'Cut in the middle', act: s => { s.stage = 2; }, when: s => s.stage === 1 && s.heat >= 50 },
      { label: 'Take a new tube', act: newGlass, when: s => s.hot || s.stage > 0 },
    ],
    change: newGlass,
    tick: warm,
    draw: (k, s) => {
      const fault = jetFault(s), closed = fault.startsWith('The glass ran'), d = bore(s), hard = s.stage > 0 && s.heat < 50;
      k.clock(110, 70, s.heat); k.text('Time in the flame', 110, 180, { align: 'center' });
      if (s.stage === 0) { overFlame(k, s, 230, false); k.text('Glass tube', 60, 270); }
      else {
        k.bench(); k.burner(230, 410, false);
        if (hard) { k.rect(60, 292, 160, 18, { fill: k.C.glass }); k.rect(244, 286, 160, 18, { fill: k.C.glass }); k.text('It snapped. The glass was still hard.', 230, 250, { align: 'center' }); }
        else {
          const L = 40 + s.pull * 5, t = closed ? 1 : 10 * d / TUBE, sag = fault && !closed ? 16 : 0, gap = s.stage === 2 ? 14 : 0;
          for (const side of [-1, 1]) {
            const x = q => 230 + side * q, top = [], low = [];
            for (let i = 0; i <= 20; i++) { const q = i / 20, w = t + (10 - t) * Math.min(1, q * q * 1.2), y = 300 + sag * (1 - q) ** 2; top.push([x(gap + q * L / 2), y - w]); low.unshift([x(gap + q * L / 2), y + w]); }
            k.poly([...top, [x(gap + L / 2 + 70), 290], [x(gap + L / 2 + 70), 310], ...low], { fill: k.C.glass, close: s.stage === 2 });
          }
          k.text(s.stage === 2 ? 'Two jets after the cut' : 'Drawn-out tube', 230, 250, { align: 'center' });
        }
      }
      k.rect(462, 60, 316, 300, { fill: k.C.white, r: 10 }); k.text('End of the jet in the microscope', 620, 40, { align: 'center' });
      if (s.stage === 2) {
        const x = 510, px = 62, r = d / 2 * px, tilt = fault && !closed;
        k.inside(464, 62, 312, 296, () => {
          if (closed) k.circle(x + 60, 200, 40, { fill: k.C.glass });
          else { k.ellipse(x + r, 200, r * 1.5, r * (tilt ? 1.15 : 1.5), { fill: k.C.glass }); k.ellipse(x + r, 200, r, r * (tilt ? 0.6 : 1), { fill: k.C.white }); }
        });
        k.scale(x, 200, 4 * px, 0, 4, { step: 0.1, big: 1, body: null }); k.line(x, 200, x + 4 * px, 200, { w: 1 }); k.text('mm', 738, 246, { size: 15 });
        if (fault) k.text(closed ? 'No hole' : 'Lopsided hole', 620, 334, { align: 'center' });
      } else k.text('Cut the tube to look at its end', 620, 210, { align: 'center', color: k.C.soft });
    },
    columns: [
      { key: 'P', label: 'Pull P', unit: 'cm', from: s => s.pull },
      { key: 'heat', label: 'Heated for', unit: 's', read: s => near(s.heat, 1), tol: 1, when: s => (s.stage === 2 ? jetFault(s) || true : s.stage === 1 && s.heat < 50 ? 'The glass snapped because it was not soft. Take a new tube and heat it longer.' : 'Heat, pull and cut the tube first.') },
      { key: 'd', label: 'Width of the hole d', unit: 'mm', read: s => near(bore(s), 0.05), tol: 0.05 },
      { key: 'inv', label: '1/d²', unit: 'mm⁻²', calc: r => 1 / r.d ** 2, dp: 3 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'P', y: 'inv', fit: 'line' },
    results: [
      { ask: 'Pull needed for a jet 1.5 mm wide inside', unit: 'cm', from: (rows, line) => (1 / 2.25 - line.c) / line.m, true: s => s.h * (TUBE ** 2 / 2.25 - 1), tol: 0.06 },
      { ask: 'Why is the tube taken out of the flame before it is pulled?', pick: ['In the flame the glass is too soft and the hole closes', 'Glass cannot be pulled inside a flame', 'The flame makes the glass hard'], answer: () => 'In the flame the glass is too soft and the hole closes' },
    ],
    why: 'The further you pull, the thinner the jet, but each extra centimetre changes it less. Because the volume of glass stays the same, the area of the hole shrinks in step with the new length.',
    trials: [5, 10, 14, 19, 24].map(pull => ({ set: { pull }, do: ['Heat the tube', 'Pull the ends apart', 'Cut in the middle'], wait: 8 })),
    viva: [
      ['What is a glass jet used for?', 'It gives a thin stream of liquid or gas, as in a wash bottle or a dropper.'],
      ['Why is the tube turned while it is heated?', 'So that all sides are equally soft and the thin part stays in the centre.'],
      ['What happens if you pull suddenly?', 'The glass becomes a very thin thread and the tip is too fine to use.'],
      ['Why is the tip held in the flame for only a moment?', 'A moment rounds the sharp edge. Longer heating would close the small hole.'],
    ],
  },
  {
    id: 'c11a-4',
    aim: 'Choose the right cork borer for a glass tube and bore a hole that holds the tube tightly.',
    needs: ['Cork pressed soft in a cork press', 'Set of cork borers numbered 1 to 6', 'Vernier callipers, least count 0.1 mm', 'Glass tube', 'Glycerine'],
    idea: 'A cork gives way a little, so it grips a tube that is slightly wider than the hole. If the hole is much narrower the tube will not go in, and if it is wider air leaks past it.',
    steps: ['Read the outside width of the glass tube on the first vernier.', 'Choose a borer, how to push it and where to start, then bore the hole.', 'Read the width of the hole on the second vernier and try the tube in it.', 'Bore at least four corks and decide which borer suits your tube.'],
    care: ['Never push a glass tube with your bare hand. Wrap it in cloth, hold it close to the cork, wet it with glycerine and turn it in slowly. A broken tube can cut deep into the palm.', 'Rest the cork on a wooden board, not on your hand, while you bore.', 'Keep the borer straight, or the hole comes out slanted.'],
    setup: r => ({ D: r(6.5, 8.3, 0.2), borer: 'No. 2', push: 'Turn with light pressure', from: 'Half way from each end', depth: 0, on: false }),
    controls: [
      { key: 'borer', label: 'Cork borer', options: Object.keys(borers) },
      { key: 'push', label: 'How you bore', options: ['Turn with light pressure', 'Push hard without turning'] },
      { key: 'from', label: 'Where you bore', options: ['Half way from each end', 'Straight through from one end'] },
      { label: 'Bore a new cork', act: s => { s.depth = 0; s.on = true; }, when: s => !s.on },
    ],
    change: s => { s.depth = 0; s.on = false; },
    tick: (s, dt) => { if (s.on) { s.depth = Math.min(1, s.depth + dt / 2); if (s.depth === 1) s.on = false; } },
    draw: (k, s) => {
      const cx = 170, top = 180, bot = 340, w = borers[s.borer] * 7, done = s.depth === 1, both = s.from === 'Half way from each end', back = both && s.depth > 0.5;
      const deep = (bot - top) * (both && !done ? (back ? s.depth - 0.5 : s.depth) : s.depth), h = hole(s.borer) * 7 / 2;
      k.bench(); k.rect(60, 390, 220, 20, { fill: k.C.wood }); k.text('Wooden board', 170, 430, { align: 'center' });
      const a = back ? 72 : 56, b = back ? 56 : 72;
      k.poly([[cx - a, top + 48], [cx + a, top + 48], [cx + b, bot + 48], [cx - b, bot + 48]], { close: true, fill: '#d9a869' });
      if (done) {
        const jag = torn(s) ? 9 : 0, left = [], right = [];
        for (let i = 0; i <= 8; i++) { const y = top + 48 + i * 20, j = i % 2 ? jag * (i / 8) : 0; left.push([cx - h - j, y]); right.unshift([cx + h + j, y]); }
        k.poly([...left, ...right], { close: true, fill: k.C.paper }); k.text('Cork cut open', cx, 200, { align: 'center' });
        k.rect(330, 180, s.D * 7, 208, { fill: k.C.glass }); k.text('Glass tube', 330 + s.D * 3.5, 160, { align: 'center' });
      } else {
        k.rect(cx - w / 2, top + 48 + deep - 150, w, 150, { fill: k.C.brass, alpha: 0.8 }); k.line(cx - 46, top + 48 + deep - 142, cx + 46, top + 48 + deep - 142, { w: 7, color: k.C.brass });
        k.label('Cork borer', 330, top + 20 + deep - 130, cx + w / 2, top + 40 + deep - 110); k.label('Cork', 320, 330, cx + 66, 330);
      }
      k.text('Vernier on the glass tube', 640, 30, { align: 'center' }); k.vernier(520, 100, s.D, { px: 17, count: 14 });
      k.text('Vernier in the hole', 640, 214, { align: 'center' });
      if (done) k.vernier(520, 284, hole(s.borer), { px: 17, count: 14 }); else k.text('Bore the cork first', 640, 270, { align: 'center', color: k.C.soft });
      if (done) k.text(torn(s) ? 'The hole has rough, torn sides' : `Trying the tube: ${{ 'Tight fit': 'it turns in and stays', 'Loose, air leaks': 'it slides out', 'Tube will not go in': 'it stops at the edge' }[corkFit(s)]}`, 600, 360, { align: 'center' });
    },
    columns: [
      { key: 'no', label: 'Borer', from: s => s.borer },
      { key: 'way', label: 'Method', from: s => `${s.push}, ${s.from.toLowerCase()}` },
      { key: 'D', label: 'Width of the tube', unit: 'mm', read: s => near(s.D, 0.1), tol: 0.1, when: s => s.depth === 1 || 'Bore the cork first.' },
      { key: 'h', label: 'Width of the hole', unit: 'mm', read: s => near(hole(s.borer), 0.1), tol: 0.1 },
      { key: 'gap', label: 'Tube − hole', unit: 'mm', calc: r => r.D - r.h, dp: 1 },
      { key: 'fit', label: 'What you find', pick: ['Tight fit', 'Loose, air leaks', 'Tube will not go in', 'Hole is torn'], read: s => (torn(s) ? 'Hole is torn' : corkFit(s)) },
    ],
    rows: 4,
    results: [
      { ask: 'Outside width of your glass tube', unit: 'mm', from: rows => mean(rows.map(r => r.D)), true: s => s.D, tol: 0.015 },
      { ask: 'Borer that suits your tube', pick: Object.keys(borers), answer: s => Object.keys(borers).find(no => corkFit(s, no) === 'Tight fit') },
    ],
    why: 'The right borer is just narrower than the tube, here by up to about 1 mm. Turning cuts the cork cleanly, while pushing tears it. Boring from both ends keeps both faces of the cork smooth.',
    trials: [...['No. 2', 'No. 3', 'No. 4', 'No. 5'].map(borer => ({ set: { borer }, do: ['Bore a new cork'], wait: 3 })), { set: { borer: 'No. 3', push: 'Push hard without turning' }, do: ['Bore a new cork'], wait: 3 }],
    viva: [
      ['Why is the cork pressed before boring?', 'Pressing makes it soft, so it does not crack when the borer goes through.'],
      ['Why should the borer be a little narrower than the tube?', 'The cork is squeezed by the tube and grips it, so no gas leaks out.'],
      ['Why do you bore from both ends?', 'The borer tears the cork where it comes out. Meeting in the middle keeps both faces clean.'],
      ['What is used on a rubber stopper instead of a dry borer?', 'A little glycerine or dilute sodium hydroxide solution makes the borer slip through rubber.'],
    ],
  },
  {
    id: 'c11a-5',
    aim: 'Find the melting point of an unknown organic solid and use it to name the solid.',
    needs: ['Dry powder of the unknown solid', 'Capillary tube closed at one end', 'Thermometer reading 1 °C', 'Beaker of liquid paraffin and a stirrer', 'Burner, tripod and wire gauze'],
    idea: 'A pure solid melts at one sharp temperature. The thermometer shows the temperature of the bath, and heat takes time to pass through the capillary to the solid. So the two agree only when the bath warms slowly and is stirred.',
    steps: ['Choose the flame and heat a fresh capillary quickly to get a rough value. The clock stops when the solid melts.', 'Read the thermometer in the lens.', 'Take a fresh capillary. Heat it again, and change to the small flame at least 15 °C before the rough value.', 'Repeat until two slow readings agree, then name the solid.'],
    care: ['Hot paraffin burns the skin and can catch fire. Keep it well below 200 °C, never let water drop into it, and never leave it alone.', 'Some of these solids are harmful. Do not touch, smell or taste the sample.', 'Pack the powder tightly to about 3 mm, and keep the sample next to the thermometer bulb.', 'Use a new capillary each time, because a solid that has melted once may not melt at the same temperature.'],
    setup: r => ({ solid: r(Object.keys(solids)), flame: 'Medium', stir: 'All the time', T: 27, Ts: 27, on: false, done: false }),
    controls: [
      { key: 'flame', label: 'Flame', options: Object.keys(flames) },
      { key: 'stir', label: 'Stir the bath', options: ['All the time', 'Never'] },
      { label: 'Heat a fresh capillary', act: s => { s.T = s.Ts = 27; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { if (s.done) { s.T = s.Ts = 27; s.done = false; } },
    tick: (s, dt) => {
      if (!s.on) return;
      s.T += flames[s.flame] * dt / 2; follow(s, dt / 2, s.stir === 'Never' ? 50 : 20);
      if (s.Ts >= solids[s.solid]) { s.on = false; s.done = true; }
    },
    draw: (k, s) => {
      bath(k, s, s.on);
      k.rect(203, 190, 7, 104, { fill: k.C.white, w: 1 }); k.rect(204, 280, 5, 13, { fill: s.done ? k.C.water : k.C.soft, color: null });
      k.line(150, 170, 150, 296, { w: 3, color: k.C.soft }); k.line(136, 296, 172, 296, { w: 3, color: k.C.soft });
      k.label('Stirrer', 90, 150, 148, 185); k.label('Capillary with the solid', 330, 330, 210, 288);
      k.text('Inside the capillary', 430, 40, { align: 'center' }); k.circle(430, 150, 72, { fill: k.C.white, w: 4, color: k.C.soft });
      k.poly([[402, 88], [402, 180], [410, 196], [430, 202], [450, 196], [458, 180], [458, 88]]);
      if (s.done) k.poly([[403, 140], [430, 146], [457, 140], [457, 180], [449, 195], [430, 201], [411, 195], [403, 180]], { close: true, fill: k.C.water });
      else for (let i = 0; i < 40; i++) k.circle(409 + (i % 8) * 6 + (i % 3), 128 + Math.floor(i / 8) * 13 + (i % 2) * 5, 4.5, { fill: '#f7f7f4', w: 1, color: k.C.soft });
      k.text(s.done ? 'The solid has just turned clear' : s.on ? 'White powder' : 'Fresh capillary, not heated', 430, 244, { align: 'center' });
    },
    columns: [
      { key: 'flame', label: 'Flame near the end', from: s => s.flame },
      { key: 'stir', label: 'Stirring', from: s => s.stir },
      { key: 'T', label: 'Thermometer when the solid melts', unit: '°C', read: s => near(s.T, 1), tol: 1, when: s => s.done || 'Heat a fresh capillary and wait until the solid melts.' },
    ],
    rows: 3,
    results: [
      { ask: 'Melting point of the solid', unit: '°C', from: rows => { const slow = rows.filter(r => r.flame === 'Small' && r.stir === 'All the time'); return mean((slow.length ? slow : rows).map(r => r.T)); }, true: s => solids[s.solid], tol: 0.025 },
      { ask: 'The solid is', pick: Object.keys(solids), answer: s => s.solid },
    ],
    why: 'With a strong flame the bath runs ahead of the solid, so the thermometer already shows several degrees too much when the solid melts. With a small flame and stirring they stay within 1 °C. An impure or damp solid would melt lower and over a wider range.',
    trials: [
      { set: { flame: 'Strong' }, do: ['Heat a fresh capillary'], wait: 16 },
      { set: { flame: 'Small' }, do: ['Heat a fresh capillary'], wait: 112 },
      { set: { flame: 'Small' }, do: ['Heat a fresh capillary'], wait: 112 },
    ],
    viva: [
      ['Why must heating be slow near the melting point?', 'Heat needs time to pass from the bath to the solid. If heating is fast, the thermometer reads higher than the solid.'],
      ['How does an impurity change the melting point?', 'It lowers the melting point and makes the solid melt over a range of temperature.'],
      ['Why is paraffin used and not water?', 'Water boils at 100 °C, but many solids melt above that. Paraffin stays liquid to a much higher temperature.'],
      ['Why is the sample kept close to the thermometer bulb?', 'So that both are at the same temperature.'],
    ],
  },
  {
    id: 'c11a-6',
    aim: 'Find the boiling point of an unknown organic liquid with a small tube and an upside-down capillary.',
    needs: ['A few drops of the unknown liquid in a small tube', 'Capillary tube closed at the top', 'Thermometer reading 1 °C', 'Beaker of liquid paraffin and a stirrer', 'Burner, tripod and wire gauze'],
    idea: 'A liquid boils when its vapour pressure equals the air pressure. Above the boiling point vapour streams out of the capillary. When the bath cools to the boiling point, the vapour can no longer push the air back, the bubbles stop and liquid rises into the capillary.',
    steps: ['Choose a flame and heat a fresh tube. The clock stops when a fast stream of bubbles starts.', 'Read the thermometer, then turn the flame off and press Go on.', 'The clock stops again when the bubbles stop and liquid enters the capillary. Read the thermometer.', 'Do this with a strong and with a small flame. Use the second kind of reading for the boiling point.'],
    care: ['These liquids catch fire easily. Keep the bottle away from the burner and heat the small tube only in the bath.', 'Work near an open window or in a fume cupboard. Methanol is poisonous.', 'Hot paraffin burns the skin. Let it cool before you change the tube.', 'Boiling points here are for normal air pressure, 1.013 bar. On a hill they are lower.'],
    setup: r => ({ liquid: r(Object.keys(liquids)), flame: 'Strong', used: 'Strong', T: 27, Ts: 27, on: false, phase: 'ready', lost: 0 }),
    controls: [
      { key: 'flame', label: 'Flame', options: ['Strong', 'Small', 'Off'] },
      { label: 'Heat a fresh tube', act: s => { s.T = s.Ts = 27; s.lost = 0; s.phase = 'heat'; s.on = true; }, when: s => s.flame !== 'Off' },
      { label: 'Go on', act: s => { s.phase = 'after'; s.on = true; }, when: s => s.phase === 'start' },
    ],
    tick: (s, dt) => {
      if (!s.on) return;
      const bp = liquids[s.liquid], minutes = dt / 2;
      s.T += (s.flame === 'Off' ? -(s.T - 27) / 25 : flames[s.flame]) * minutes; follow(s, minutes, 20);
      if (s.phase === 'heat' && s.Ts >= bp) { s.phase = 'start'; s.used = s.flame; s.on = false; }
      if (s.phase === 'after') {
        s.lost += Math.max(0, s.Ts - bp) * minutes;
        if (s.lost > 25) { s.phase = 'gone'; s.on = false; } else if (s.T < s.Ts && s.Ts <= bp) { s.phase = 'stop'; s.on = false; }
      }
    },
    draw: (k, s) => {
      const fast = s.phase === 'start' || s.phase === 'after', level = s.phase === 'gone' ? 0 : 1;
      bath(k, s, s.flame !== 'Off' && s.phase !== 'ready');
      k.rect(196, 160, 14, 132, { fill: k.C.white, w: 1 }); if (level) k.rect(197, 262, 12, 29, { fill: k.C.water, color: null }); k.line(203, 232, 203, 288, { w: 2 });
      k.label('Tube with the liquid', 330, 330, 208, 280);
      k.text('Inside the small tube', 430, 40, { align: 'center' }); k.circle(430, 150, 78, { fill: k.C.white, w: 4, color: k.C.soft });
      k.inside(352, 72, 156, 156, () => {
        if (level) k.rect(391, 132, 78, 76, { fill: k.C.water, color: null });
        k.poly([[390, 84], [390, 208], [470, 208], [470, 84]]);
        k.poly([[424, 196], [424, 98], [430, 92], [436, 98], [436, 196]], { fill: k.C.white }); if (s.phase === 'stop') k.rect(425, 112, 10, 84, { fill: k.C.water, color: null });
        const n = fast ? 16 : s.phase === 'heat' && s.T > 45 ? 2 : 0;
        for (let i = 0; i < n; i++) k.circle(442 + (i % 4) * 7, 200 - ((i * 17 + s.T * 40) % 64), fast ? 4 : 3, { fill: k.C.white, w: 1 });
      });
      k.text({ ready: 'Fresh tube, not heated', heat: 'A bubble now and then', start: 'A fast stream of bubbles has started', after: 'Bubbles are streaming out', stop: 'Bubbles stopped, liquid went up', gone: 'All the liquid has boiled away' }[s.phase], 430, 250, { align: 'center' });
    },
    columns: [
      { key: 'flame', label: 'Flame while heating', from: s => (s.phase === 'heat' || s.phase === 'ready' ? s.flame : s.used) },
      { key: 'when', label: 'Reading taken when', from: s => (s.phase === 'stop' ? 'Bubbles stop' : 'Fast bubbles start') },
      { key: 'T', label: 'Thermometer', unit: '°C', read: s => near(s.T, 1), tol: 1, when: s => s.phase === 'start' || s.phase === 'stop' || (s.phase === 'gone' ? 'The liquid has boiled away. Take a fresh tube and turn the flame off sooner.' : s.phase === 'after' ? 'Turn the flame off and wait until the bubbles stop.' : 'Heat a fresh tube and wait for the fast bubbles.') },
    ],
    rows: 4,
    results: [
      { ask: 'Boiling point of the liquid', unit: '°C', from: rows => { const stop = rows.filter(r => r.when === 'Bubbles stop'); return mean((stop.length ? stop : rows).map(r => r.T)); }, true: s => liquids[s.liquid], tol: 0.025 },
      { ask: 'The liquid is', pick: Object.keys(liquids), answer: s => s.liquid },
    ],
    why: 'While the bath is heated it is hotter than the liquid, so the first reading is too high, most of all with a strong flame. When the bath cools slowly the two are almost equal, so the temperature at which the bubbles stop is the boiling point.',
    trials: [
      { set: { flame: 'Strong' }, do: ['Heat a fresh tube'], wait: 14 },
      { set: { flame: 'Off' }, do: ['Go on'], wait: 40 },
      { set: { flame: 'Small' }, do: ['Heat a fresh tube'], wait: 98 },
      { set: { flame: 'Off' }, do: ['Go on'], wait: 40 },
    ],
    viva: [
      ['Why does liquid enter the capillary when the bath cools?', 'Below the boiling point the vapour pressure inside is less than the air pressure outside, so the liquid is pushed in.'],
      ['How does air pressure change the boiling point?', 'Lower pressure means a lower boiling point, so water boils below 100 °C on a mountain.'],
      ['Why is the liquid not heated directly on the flame?', 'It would heat unevenly, and most organic liquids catch fire easily.'],
      ['Why does ethanol boil higher than acetone?', 'Ethanol molecules hold each other by hydrogen bonds, which need more energy to break.'],
    ],
  },
  {
    id: 'c11a-7',
    aim: 'Purify an impure solid by crystallisation, and find how much water gives the most pure crystals.',
    needs: ['Impure potash alum, copper sulphate or benzoic acid', 'Beaker, measuring cylinder and glass rod', 'Funnel and filter paper', 'China dish', 'Electronic balance'],
    idea: 'A hot solution can hold more solid than a cold one. When a hot, nearly full solution cools, the extra solid comes out as crystals, while small amounts of impurity stay in the water. Yield (%) = mass of pure crystals ÷ mass of impure solid × 100.',
    steps: ['Choose how much water to use and how to cool the solution. This page gives you one of the three solids.', 'Dissolve the solid in hot water and filter it hot to remove dirt.', 'Cool the clear solution, then filter, dry and weigh the crystals.', 'Read the balance, look at the crystals and repeat with other amounts of water.', 'Find the highest yield you can get with slow cooling.'],
    care: ['Hot solutions and steam burn the skin. Lift the beaker with tongs or a cloth.', 'Copper sulphate is harmful if swallowed and harms water life. Collect it for the next class and wash your hands.', 'Do not boil the solution of a hydrated salt for long, or it can lose its water of crystallisation.', 'The page takes the solid as fully dissolved up to its solubility, with no crystals lost on the filter paper. A real yield is a little lower.'],
    setup: r => ({ salt: r(Object.keys(salts)), pure: r(0.9, 0.96, 0.01), water: 60, cool: 'Slowly, left still', stage: 0, prog: 0 }),
    controls: [
      { key: 'water', label: 'Water', min: 20, max: 100, step: 10, unit: 'mL' },
      { key: 'cool', label: 'Cooling', options: ['Slowly, left still', 'Fast, stirred in ice'] },
      { label: 'Dissolve and filter hot', act: s => { s.stage = 1; }, when: s => s.stage === 0 },
      { label: 'Cool the solution', act: s => { s.stage = 2; s.prog = 0; }, when: s => s.stage === 1 },
      { label: 'Filter, dry and weigh', act: s => { s.stage = 3; }, when: s => s.stage === 2 && s.prog === 1 },
      { label: 'Take a fresh sample', act: again, when: s => s.stage > 0 },
    ],
    change: again,
    tick: (s, dt) => { if (s.stage === 2) s.prog = Math.min(1, s.prog + dt / (s.cool === 'Slowly, left still' ? 4 : 1.5)); },
    draw: (k, s) => {
      const q = salts[s.salt], slow = s.cool === 'Slowly, left still', left = q.crude * s.pure - inHot(s), mass = crystals(s), grown = s.stage === 2 ? s.prog : s.stage === 3 ? 1 : 0;
      const heap = (x, y, share) => {
        const n = Math.min(slow ? 14 : 60, Math.ceil(share * (slow ? 18 : 80)));
        for (let i = 0; i < n; i++) { const a = slow ? 11 : 3.5, row = slow ? 5 : 15, u = x + ((i % row) - (row - 1) / 2) * (slow ? 21 : 7) + (Math.floor(i / row) % 2) * a * 0.8, v = y - Math.floor(i / row) * a * 1.3; k.poly([[u - a, v], [u - a * 0.5, v - a], [u + a * 0.6, v - a], [u + a, v], [u + a * 0.4, v + a * 0.6], [u - a * 0.6, v + a * 0.6]], { close: true, fill: q.crystal, w: 1 }); }
      };
      k.bench(); k.text(`${q.full}, impure`, 400, 26, { align: 'center', bold: true });
      k.burner(130, 410, s.stage < 2, s.prog); k.line(70, 318, 190, 318, { w: 4 }); k.line(76, 318, 62, 410); k.line(184, 318, 198, 410);
      k.beaker(130, 316, 120, 130, { level: s.stage === 0 ? 0.15 + s.water / 130 : 0, liquid: q.color });
      if (s.stage === 0) for (let i = 0; i < 24; i++) k.circle(84 + (i % 12) * 8.3, 311 - Math.floor(i / 12) * 6, 4, { fill: i % 5 ? q.crystal : '#8a7560', w: 1 });
      k.text(`Water at ${q.at} °C`, 130, 168, { align: 'center' });
      k.poly([[300, 90], [340, 150], [340, 196], [350, 196], [350, 150], [390, 90]], { fill: k.C.glass }); k.stand(270, 60, 410, 322, 118); k.label('Funnel and paper', 412, 82, 376, 108);
      if (s.stage > 0) { for (let i = 0; i < 7; i++) k.circle(334 + (i % 4) * 7, 140 - Math.floor(i / 4) * 6, 3, { fill: '#8a7560', w: 1 }); if (left > 0.02 * q.crude) { for (let i = 0; i < 9 + 20 * left / q.crude; i++) k.circle(328 + (i % 6) * 7, 128 - Math.floor(i / 6) * 6, 4, { fill: q.crystal, w: 1 }); k.text('Undissolved solid', 412, 136); } }
      k.poly([[410, 300], [424, 340], [450, 356], [500, 356], [526, 340], [540, 300]], { fill: s.stage === 1 || s.stage === 2 ? q.color : k.C.white });
      if (s.stage === 2) heap(475, 344, (grown * mass) / (q.crude * 0.9));
      k.text(s.stage === 2 ? (s.prog < 1 ? 'Cooling' : 'Cold solution') : 'China dish', 475, 380, { align: 'center' }); if (!slow) { k.rect(396, 352, 158, 8, { fill: '#cfe6f2' }); k.text('Ice', 572, 358); }
      k.rect(620, 330, 150, 76, { fill: k.C.metal, r: 8 }); k.ellipse(695, 326, 70, 8, { fill: k.C.white }); k.text('Balance', 695, 196, { align: 'center' });
      if (s.stage === 3) heap(695, 316, mass / (q.crude * 0.9)); k.digital(695, 368, s.stage === 3 ? mass.toFixed(2) : '0.00', 'g');
      if (s.stage === 3 && mass === 0) k.text('No crystals came out', 695, 296, { align: 'center' });
    },
    columns: [
      { key: 'crude', label: 'Impure solid taken', unit: 'g', from: s => salts[s.salt].crude },
      { key: 'W', label: 'Water', unit: 'mL', from: s => s.water },
      { key: 'cool', label: 'Cooling', from: s => s.cool },
      { key: 'm', label: 'Mass of crystals', unit: 'g', read: s => near(crystals(s), 0.01), tol: 0.01, when: s => s.stage === 3 || 'Dissolve, cool, filter and weigh first.' },
      { key: 'y', label: 'Yield', unit: '%', calc: r => (r.m / r.crude) * 100, dp: 1 },
      { key: 'look', label: 'Crystals look', pick: ['Large and well shaped', 'Small and powdery', 'No crystals'], read: s => (crystals(s) === 0 ? 'No crystals' : s.cool === 'Slowly, left still' ? 'Large and well shaped' : 'Small and powdery') },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'W', y: 'y', fit: 'none' },
    results: [
      { ask: 'Highest yield with slow cooling', unit: '%', from: rows => Math.max(...rows.filter(r => r.cool === 'Slowly, left still').map(r => r.y)), true: s => Math.max(...[20, 30, 40, 50, 60, 70, 80, 90, 100].map(w => percent(s, w))), tol: 0.02 },
      { ask: 'Why does too much water lower the yield?', pick: ['More of the solid stays dissolved in the cold water', 'The solid does not dissolve', 'The impurity turns into crystals'], answer: () => 'More of the solid stays dissolved in the cold water' },
    ],
    why: 'With too little water some solid never dissolves and stays on the filter paper. With too much, a lot stays behind in the cold solution. The best amount is just enough to dissolve everything while hot. Ice brings out a little more solid, but the small crystals trap impurity.',
    trials: [...[20, 30, 40, 50, 60, 80].map(water => ({ set: { water }, do: ['Dissolve and filter hot', 'Cool the solution', 'Filter, dry and weigh'], wait: 5 })), { set: { water: 40, cool: 'Fast, stirred in ice' }, do: ['Dissolve and filter hot', 'Cool the solution', 'Filter, dry and weigh'], wait: 5 }],
    viva: [
      ['Why is the solution filtered while it is hot?', 'Dirt that does not dissolve is removed, and the solid you want stays dissolved because the solution is hot.'],
      ['Why does slow cooling give better crystals?', 'The particles have time to join in a regular order, so the crystals are large and take in less impurity.'],
      ['What is the liquid left after crystals form called?', 'The mother liquor. It holds the soluble impurities and some of the solid.'],
      ['What is water of crystallisation?', 'A fixed number of water molecules held in the crystal, for example five in each unit of blue copper sulphate.'],
    ],
  },
  {
    id: 'c11a-8',
    aim: 'Find the pH of fruit juices and of solutions of acids, bases and salts with universal indicator.',
    needs: ['Universal indicator and its colour chart', 'Test tubes and dropper', 'Fresh juices of lemon, orange and tomato', 'Hydrochloric acid of two strengths, sodium hydroxide', 'Solutions of four salts'],
    idea: 'pH = −log[H⁺]. An acid has a pH below 7 and a base above 7. A salt can be neutral, acidic or basic. It depends on whether its ions react with water, which is called hydrolysis.',
    steps: ['Choose a sample and add two drops of universal indicator.', 'Wait for the colour and compare it with the chart.', 'Write the pH to the nearest half, and the nature of the sample.', 'Test at least eight samples, with all four salts among them.'],
    care: ['Use the same amount of indicator each time.', 'Strain the juices first. Their own colour can hide the indicator.', 'Do not taste anything in the laboratory.'],
    setup: () => ({ sample: 'Lemon juice', on: false, t: 0 }),
    controls: [{ key: 'sample', label: 'Sample', options: Object.keys(juices) }, { label: 'Add two drops of indicator', ...settle }],
    change: away, tick: timer,
    draw: (k, s) => {
      chart(k, 40); k.text('Colour chart of universal indicator', 400, 96, { align: 'center' }); k.bench();
      const q = juices[s.sample], fill = mix('#e8eff2', dye(q), s.on ? Math.min(1, s.t / 2) : 0); k.tube(300, 404, 210, { r: 34, level: 0.6, liquid: fill });
      k.text(s.sample, 300, 428, { align: 'center' }); k.circle(560, 270, 82, { fill, w: 4, color: k.C.soft }); k.text('Colour seen against white', 560, 372, { align: 'center' }); k.poly([[334, 300], [478, 270]], { color: k.C.soft, w: 1, dash: [5, 5] });
    },
    columns: [
      { key: 'sample', label: 'Sample', from: s => s.sample },
      { key: 'q', label: 'pH from the chart', read: s => near(juices[s.sample], 0.5), tol: 1, when: steady },
      { key: 'kind', label: 'Nature', pick: ['Acidic', 'Neutral', 'Basic'], read: s => kindOf(juices[s.sample]) },
    ],
    unique: true, rows: 8,
    results: [
      { ask: 'Which salt solution is acidic?', pick: ['Sodium chloride', 'Ammonium chloride', 'Sodium carbonate', 'Sodium acetate'], answer: () => 'Ammonium chloride' },
      { ask: 'Sodium carbonate solution is basic because', pick: ['It has OH in its formula', 'Carbonate ions take H⁺ from water', 'Sodium ions react with water'], answer: () => 'Carbonate ions take H⁺ from water' },
    ],
    why: 'Fruit juices hold weak acids such as citric acid. Salts of a strong acid and a strong base are neutral. A salt of a weak base, like ammonium chloride, is acidic, and a salt of a weak acid, like sodium acetate or sodium carbonate, is basic. The 0.1 M acid and the 0.001 M acid differ by 2 on the scale, which is 100 times in [H⁺].',
    trials: Object.keys(juices).map(sample => ({ set: { sample }, do: ['Add two drops of indicator'], wait: 3 })),
    viva: [
      ['What is hydrolysis of a salt?', 'The reaction of its ions with water, which leaves extra H⁺ or OH⁻ ions.'],
      ['What is in universal indicator?', 'A mixture of indicators that change colour at different pH values.'],
      ['By how much does the pH change if an acid is diluted 10 times?', 'It rises by 1 for a strong acid, and by about 0.5 for a weak acid.'],
    ],
  },
  {
    id: 'c11a-9',
    aim: 'Compare the pH of strong and weak acids of the same concentration, and find the ionisation constant of acetic acid.',
    needs: ['Hydrochloric, acetic and methanoic acid, 0.1 M each', 'Measuring flasks and pipettes for dilution', 'pH meter with glass electrode', 'Beakers and distilled water'],
    idea: 'A strong acid breaks up completely, so [H⁺] = c. A weak acid breaks up only a little: Ka = [H⁺]²/(c − [H⁺]). So at the same concentration a weak acid has a higher pH.',
    steps: ['Choose an acid and its concentration.', 'Dip the electrode and wait until the reading is steady.', 'Read the pH meter. Repeat for all three acids at all three concentrations.', 'Work out [H⁺] and the percentage that is ionised.', 'Find Ka of acetic acid from its readings.'],
    care: ['Rinse the electrode with distilled water and dry it with tissue between samples.', 'Set the meter first with buffers of pH 4 and 7.', 'Acids hurt skin and eyes. Methanoic acid gives painful burns.'],
    setup: () => ({ acid: 'Hydrochloric acid', c: '0.1 M', on: false, t: 0 }),
    controls: [{ key: 'acid', label: 'Acid', options: Object.keys(acids) }, { key: 'c', label: 'Concentration', options: strengths }, { label: 'Dip the electrode', ...settle }],
    change: away, tick: timer,
    draw: (k, s) => { probe(k, 250, s.on ? 7 + (acidPH(s) - 7) * Math.min(1, s.t / 2) : null, '#dcebf2', 2); k.text(`${s.c} ${s.acid.toLowerCase()}`, 250, 428, { align: 'center' }); k.label('Glass electrode', 160, 230, 270, 300); k.text('27 °C', 660, 220, { align: 'center' }); },
    columns: [
      { key: 'acid', label: 'Acid', from: s => s.acid }, { key: 'c', label: 'Concentration', from: s => s.c },
      { key: 'q', label: 'pH', read: s => +acidPH(s).toFixed(2), tol: 0.02, when: steady },
      { key: 'h', label: '[H⁺] in 10⁻³ M', calc: r => 1000 * 10 ** -r.q, dp: 2 },
      { key: 'p', label: 'Ionised', unit: '%', calc: r => (100 * 10 ** -r.q) / parseFloat(r.c), dp: 1 },
    ],
    unique: true, rows: 9,
    results: [
      { ask: 'Ka of acetic acid, in 10⁻⁵ M', from: rows => mean(rows.filter(r => r.acid === 'Acetic acid').map(r => { const h = 10 ** -r.q; return (1e5 * h * h) / (parseFloat(r.c) - h); })), true: () => 1.8, tol: 0.06 },
      { ask: 'When a weak acid is diluted, the percentage that is ionised', pick: ['Falls', 'Grows', 'Stays the same'], answer: () => 'Grows' },
      { ask: 'Which acid is the strongest?', pick: Object.keys(acids), answer: () => 'Hydrochloric acid' },
    ],
    why: 'Hydrochloric acid gives pH 1, 2 and 3, as expected for complete ionisation. The two weak acids have higher pH, and methanoic acid is stronger than acetic acid. On dilution the percentage ionised grows, but Ka stays the same. This page uses concentrations in place of activities.',
    trials: Object.keys(acids).flatMap(acid => strengths.map(c => ({ set: { acid, c }, do: ['Dip the electrode'], wait: 3 }))),
    viva: [
      ['Is a strong acid the same as a concentrated acid?', 'No. Strong means fully ionised. Concentrated means that there is a lot of acid in each litre.'],
      ['Do equal volumes of 0.1 M HCl and 0.1 M acetic acid need the same amount of NaOH?', 'Yes. The base takes up all the acid, ionised or not.'],
      ['Why is methanoic acid stronger than acetic acid?', 'The CH₃ group of acetic acid pushes electrons towards COO⁻ and makes that ion less stable.'],
    ],
  },
  {
    id: 'c11a-10',
    aim: 'Follow the pH while a strong base is titrated with a strong acid, and find the end point from the curve.',
    needs: ['Sodium hydroxide solution of unknown strength', '0.100 M hydrochloric acid', 'Burette, 25 mL pipette and beaker', 'pH meter with glass electrode', 'Magnetic stirrer'],
    idea: 'H⁺ + OH⁻ → H₂O. The pH changes slowly at first. Near the equivalence point one drop changes the OH⁻ or H⁺ concentration many times over, so the pH falls suddenly through 7. The middle of this steep part marks the end point.',
    steps: ['Start with 25.0 mL of the base and read the pH.', 'Add acid in steps of 5 mL, and read the pH each time.', 'When the pH begins to fall faster, add 1 mL or 0.2 mL at a time.', 'Go on for about 5 mL after the steep part.', 'Find the volume at the middle of the steep part and work out the strength of the base.'],
    care: ['Do not let the stirrer hit the electrode. Its glass bulb is thin.', 'Take readings close together near the steep part.', 'Sodium hydroxide burns skin and eyes.'],
    setup: r => (basePage = { M: r(0.085, 0.115, 0.005), v: 0 }),
    controls: [...[5, 1, 0.2].map(q => ({ label: `Add ${q} mL of acid`, act: s => { s.v = +(s.v + q).toFixed(1); }, when: s => s.v + q <= 40 })), { label: 'Fresh 25.0 mL of base', act: s => { s.v = 0; } }],
    draw: (k, s) => {
      probe(k, 250, mixPH(s), '#e3eef3', 1); k.stand(70, 20, 410, 200, 34); k.burette(205, 12, 262, s.v, {}); k.text('0.100 M HCl', 246, 44); k.text('25.0 mL of NaOH', 250, 428, { align: 'center' });
      k.text('Burette (mL)', 470, 226, { align: 'center' }); k.eyepiece(470, 316, 72, s.v, { step: 0.1, big: 1, down: true, liquid: k.C.water, min: 0 });
    },
    columns: [
      { key: 'v', label: 'Acid added', unit: 'mL', read: s => near(s.v, 0.1), tol: 0.1 },
      { key: 'q', label: 'pH', read: s => +mixPH(s).toFixed(1), tol: 0.1 },
    ],
    rows: 12, graph: { x: 'v', y: 'q', fit: 'smooth' },
    results: [
      { ask: 'Volume of acid at the end point', unit: 'mL', from: rows => steep(rows), true: s => 250 * s.M, tol: 0.02 },
      { ask: 'Molarity of the sodium hydroxide', unit: 'M', from: rows => (0.1 * steep(rows)) / 25, true: s => s.M, tol: 0.02 },
      { ask: 'Which indicator would also show this end point?', pick: ['Only phenolphthalein', 'Only methyl orange', 'Either of the two'], answer: () => 'Either of the two' },
    ],
    why: 'The pH falls slowly until almost all the base has gone, then drops from about 10 to 4 within half a millilitre. Phenolphthalein (8 to 10) and methyl orange (3.1 to 4.4) both change in this part, so both work for a strong acid and a strong base.',
    get trials() {
      const jobs = [{ do: ['Fresh 25.0 mL of base'] }, ...Array(3).fill({ do: ['Add 5 mL of acid'] })];
      return [...jobs, ...Array.from({ length: 24 }, () => ({ get do() { const left = 250 * basePage.M - basePage.v; return [left > 1.6 || left < -1.2 ? 'Add 1 mL of acid' : 'Add 0.2 mL of acid']; } }))];
    },
    viva: [
      ['What is the pH at the end point here?', '7, because sodium chloride does not react with water.'],
      ['How would the curve differ for a weak acid with a strong base?', 'It would start at a higher pH, the steep part would be shorter, and the end point would be above 7.'],
      ['Why does the pH change so fast near the end point?', 'Hardly any H⁺ or OH⁻ is left, so one drop changes its concentration many times over.'],
    ],
  },
  {
    id: 'c11a-11',
    aim: 'Study how a common ion changes the pH of a weak acid and of a weak base.',
    needs: ['0.10 M acetic acid and 0.10 M ammonia, 50 mL each', 'Solid sodium acetate and ammonium chloride', 'Balance and spatula', 'pH meter', 'Glass rod'],
    idea: 'CH₃COOH ⇌ CH₃COO⁻ + H⁺. Sodium acetate adds more CH₃COO⁻, so the equilibrium moves to the left and [H⁺] falls. In the same way NH₄Cl adds NH₄⁺ to ammonia and lowers [OH⁻]. This is the common-ion effect.',
    steps: ['Choose a pair and read the pH before any salt is added.', 'Add the salt gram by gram, stir and read the pH.', 'Take five readings, then do the same with the other pair.', 'Look at the direction and the size of each change.'],
    care: ['Let each portion dissolve before you read.', 'Ammonia has a sharp smell and hurts the eyes. Keep the room aired.', 'The salts are weighed on dry paper. The change in volume is left out here.'],
    setup: () => ({ pair: Object.keys(pairs)[0], grams: 0, per: 20 / 82, on: false, t: 0 }),
    controls: [{ key: 'pair', label: 'Solution and salt', options: Object.keys(pairs) }, { key: 'grams', label: 'Salt added', min: 0, max: 5, step: 0.5, unit: 'g' }, { label: 'Stir and dip the electrode', ...settle }],
    change: (s, key) => { away(s); if (key === 'pair') { s.grams = 0; s.per = 20 / (pairs[s.pair].acid ? 82 : 53.5); } }, tick: timer,
    draw: (k, s) => {
      const q = pairs[s.pair]; probe(k, 250, s.on ? 7 + (buffer(s) - 7) * Math.min(1, s.t / 2) : null, '#e3eef3', 2); k.text(q.acid ? '50 mL of 0.10 M acetic acid' : '50 mL of 0.10 M ammonia', 250, 428, { align: 'center' });
      k.rect(500, 364, 160, 46, { fill: k.C.metal, r: 6 }); k.digital(580, 387, s.grams.toFixed(1), 'g'); if (s.grams) k.poly([[580 - 14 - s.grams * 5, 362], [580, 350 - s.grams * 6], [594 + s.grams * 5, 362]], { close: true, fill: k.C.white }); k.text(q.salt, 580, 300, { align: 'center' });
    },
    columns: [
      { key: 'pair', label: 'Pair', from: s => s.pair }, { key: 'm', label: 'Salt added', unit: 'g', from: s => s.grams },
      { key: 'q', label: 'pH', read: s => +buffer(s).toFixed(2), tol: 0.02, when: steady },
    ],
    unique: true, rows: 10,
    results: [
      { ask: 'When sodium acetate is added, the pH of acetic acid', pick: ['Rises', 'Falls', 'Stays the same'], answer: () => 'Rises' },
      { ask: 'When ammonium chloride is added, the pH of ammonia', pick: ['Rises', 'Falls', 'Stays the same'], answer: () => 'Falls' },
      { ask: 'By how many times does 2 g of sodium acetate reduce [H⁺] of the acetic acid?', from: rows => { const at = m => rows.find(r => r.pair.startsWith('Acetic') && r.m === m)?.q; return 10 ** (at(2) - at(0)); }, true: () => 10 ** (weak(1.8e-5, 0.1, 40 / 82) - weak(1.8e-5, 0.1)), tol: 0.06 },
    ],
    why: 'The salt gives the same ion as the weak acid or base, so ionisation is pushed back. Acetic acid becomes less acidic and ammonia less basic. The first gram has the greatest effect. Each mixture is now a buffer, which resists a change of pH. Group III of salt analysis uses this effect.',
    trials: Object.keys(pairs).flatMap(pair => [0, 1, 2, 3, 5].map((grams, i) => ({ set: i ? { grams } : { pair, grams }, do: ['Stir and dip the electrode'], wait: 3 }))),
    viva: [
      ['Why is NH₄Cl added before NH₄OH in group III of salt analysis?', 'It lowers [OH⁻], so that only the least soluble hydroxides, of Fe³⁺, Al³⁺ and Cr³⁺, are precipitated.'],
      ["Which principle explains the common-ion effect?", "Le Chatelier's principle: the equilibrium moves so as to use up the added ion."],
      ['What is a buffer solution?', 'A mixture of a weak acid and its salt, or a weak base and its salt, whose pH changes very little when some acid or base is added.'],
    ],
  },
];
