// JEE Main physics, units 1 to 10.
import { fit, round } from '../src/engine.js';

const G = 9.8, RAD = Math.PI / 180;
const avg = list => list.reduce((t, v) => t + v, 0) / list.length;
// Shortens a number for the worked solutions. Answers themselves are never rounded.
const n = (v, digits = 4) => String(+v.toPrecision(digits));
// Enough millimetre marks to show the vernier, ending where the last number can't touch the word "cm".
const marks = v => { let c = 15; while ([0, 1, 9].includes((Math.max(0, Math.floor(v) - 3) + c) % 10)) c++; return c; };

// Unit 1: a stack of N equal discs.
const metals = { Aluminium: 2.7, Zinc: 7.14, Iron: 7.87, Copper: 8.96 };
const stack = (s, N) => ({ m: round(metals[s.metal] * (Math.PI / 4) * s.d * s.d * s.t * N / 1000), h: round(s.t * N, 1), d: round(s.d) });
const worst = v => 100 * (0.01 / v.m + 0.1 / v.h + 0.02 / v.d);

// Unit 2: distance up the slope in metres. th is measured from the horizontal.
const uphill = s => (2 * s.u ** 2 * Math.cos(s.th * RAD) * Math.sin((s.th - s.a) * RAD)) / (G * Math.cos(s.a * RAD) ** 2);
const airTime = s => (2 * s.u * Math.sin((s.th - s.a) * RAD)) / (G * Math.cos(s.a * RAD));

// Unit 3: 1 kg block on a 2 kg plank on a smooth table. Accelerations of [block, plank].
const pair = s => {
  if (s.pull === 'Plank') return s.F <= s.mu * 3 * G ? [s.F / 3, s.F / 3] : [s.mu * G, (s.F - s.mu * G) / 2];
  return s.F <= s.mu * 1.5 * G ? [s.F / 3, s.F / 3] : [s.F - s.mu * G, (s.mu * G) / 2];
};
const FLASH = 0.3, moved = s => pair(s).map(a => 50 * a * s.t * s.t);
const muFrom = rows => avg(rows.filter(q => q.pull === 'Plank' && q.a2 > q.a1 * 1.05).map(q => q.a1)) / G;

// Unit 4: k is I/(mr²), zero for a body that slides. Lengths in cm.
const spin = s => (s.body === 'Sliding block' ? 0 : s.k);
const topForce = s => 0.98 * ((2 * (s.h - 2 * s.R)) / ((1 + spin(s)) * s.R) - 1);
const track = (s, p) => {
  const ramp = s.h * Math.hypot(1, 75 / 110), x0 = 75 * (1 - s.h / 110);
  if (p < ramp) return { x: x0 + ((75 - x0) * p) / ramp, y: s.h * (1 - p / ramp) };
  if (p < ramp + 35) return { x: 75 + p - ramp, y: 0 };
  const a = (p - ramp - 35) / s.R;
  return a < 2 * Math.PI ? { x: 110 + s.R * Math.sin(a), y: s.R * (1 - Math.cos(a)), a } : { x: 110 + (a - 2 * Math.PI) * s.R, y: 0, out: true };
};
const lowest = (rows, body) => { const own = rows.filter(q => q.body === body), l = fit(own.map(q => [q.h, q.N])); return l ? -l.c / l.m / (own[0].D / 2) : NaN; };

// Unit 5: I/(mr²) for each shape.
const shapes = { 'Solid sphere': 0.4, 'Solid cylinder': 0.5, 'Hollow sphere': 2 / 3, 'Thin pipe': 1 };
const inertia = s => ({ 'Thin ring': 1, 'Solid disc': 0.5, 'Solid sphere': 0.4 })[s.body] ?? shapes[s.shape];
const rollTime = s => Math.sqrt((4 * (1 + inertia(s))) / (G * (s.blocks * s.thick) / 200));

// Unit 6: lengths in 1000 km, time in hours, mass in 10²⁴ kg. GM = GRAV × mass, launch distance 10, planet radius 6.
const GRAV = 6.674 * 129.6;
const orbit = s => { const q = (10 * (3.6 * s.v) ** 2) / (GRAV * s.M), a = 10 / (2 - q); return { e: q - 1, a, T: 2 * Math.PI * Math.sqrt(a ** 3 / (GRAV * s.M)) }; };
const reach = (s, th) => { const { e } = orbit(s); return (10 * (1 + e)) / (1 + e * Math.cos(th)); };

// Unit 7: where the jet lands, in cm.
const landing = s => 2 * s.cv * Math.sqrt(s.h * (s.H - s.h));

// Unit 8: P in kPa, V in cm³. Corners A, B, C, D of the cycle, and the state part of the way along a stroke.
const gases = { Monatomic: 5 / 3, Diatomic: 7 / 5, Polyatomic: 4 / 3 };
const corners = s => { const g = gases[s.gas], c = s.ratio ** g, V = s.V / s.ratio, PC = 100 * c + (1000 * s.heat * (g - 1)) / V; return [[100, s.V], [100 * c, V], [PC, V], [PC / c, s.V]]; };
const stroke = (s, i, u) => {
  const all = corners(s), [P1, V1] = all[i % 4], [P2, V2] = all[(i + 1) % 4], V = V1 + (V2 - V1) * u;
  return V1 === V2 ? [P1 + (P2 - P1) * u, V1] : [P1 * (V1 / V) ** gases[s.gas], V];
};
const corner = (rows, c) => rows.find(q => q.at === c) ?? {};
const gammaOf = rows => Math.log(corner(rows, 'B').P / corner(rows, 'A').P) / Math.log(corner(rows, 'A').V / corner(rows, 'B').V);
const wasted = rows => (corner(rows, 'B').V / corner(rows, 'A').V) ** (gammaOf(rows) - 1);

// Unit 9: 1 litre bulb with a hole of 0.10 mm². Mean speed × half time = LEAK.
const molar = { Helium: 4, Methane: 16, Neon: 20.2, Nitrogen: 28, Oxygen: 32, Argon: 40, 'Carbon dioxide': 44 };
const LEAK = (4 * 1e-3 * Math.LN2) / 1e-7;
const halfTime = s => LEAK / Math.sqrt((8 * 8.314 * (s.T + 273)) / (Math.PI * molar[s.gas] / 1000));

// Unit 10: beats per second between fork X and the 256 Hz fork.
const beats = s => Math.abs(s.up * s.b + (s.on === 'Fork X' ? -1 : 1) * s.wax * s.w);
const waxed = rows => { const zero = rows.find(q => q.wax === 0), one = rows.filter(q => q.on === 'Fork X' && q.wax > 0).sort((a, b) => a.wax - b.wax)[0]; return zero && one ? { b: zero.b, sign: one.b < zero.b ? 1 : -1, each: Math.abs(one.b - zero.b) / one.wax } : { b: NaN, sign: NaN, each: NaN }; };

export default [
  {
    id: 'jp1-1',
    aim: 'Find the density of a metal disc, and find how many discs to stack so that the error stays below 1%.',
    needs: ['Ten equal painted metal discs', 'Vernier callipers, least count 0.1 mm', 'Screw gauge, least count 0.01 mm', 'Digital balance, least count 0.01 g'],
    idea: 'The density of a stack is ρ = 4m/(πd²h). In the worst case the fractional errors add up: Δρ/ρ = Δm/m + 2Δd/d + Δh/h. The diameter counts twice because it is squared. Take the least count as the error of each reading.',
    steps: ['Put one disc on the balance. Read its mass, its thickness and its diameter.', 'Look at the error in the last column. Work out which of the three terms makes most of it.', 'Before you go on, calculate how many discs you need to bring the error below 1%.', 'Change the number of discs and test your answer. Take at least five rows.'],
    care: ['The least count of the callipers stays 0.1 mm for a stack of any height. That is why stacking helps.', 'Check both instruments for zero error first. The ones here have none.'],
    setup: r => ({ N: 1, metal: r(Object.keys(metals)), d: r(18, 22, 0.01), t: r(1.6, 2.4, 0.01) }),
    controls: [{ key: 'N', label: 'Discs in the stack', min: 1, max: 10, step: 1 }],
    draw: (k, s) => {
      const v = stack(s, s.N), h = s.t * 6;
      k.text('Vernier callipers across the stack', 40, 22); k.vernier(52, 86, v.h, { count: marks(v.h) });
      k.text('Screw gauge across one disc', 40, 172); k.screw(40, 256, v.d);
      k.bench(); k.rect(530, 330, 220, 80, { fill: k.C.metal, r: 8 }); k.rect(550, 322, 180, 8, { fill: k.C.white });
      for (let i = 0; i < s.N; i++) k.rect(585, 322 - (i + 1) * h, 110, h, { fill: '#5f7f8c', r: 2, w: 1.5 });
      k.digital(640, 370, v.m.toFixed(2), 'g'); k.label('Painted discs', 560, 130, 600, 320 - s.N * h);
    },
    columns: [
      { key: 'N', label: 'Discs', from: s => s.N },
      { key: 'm', label: 'Mass m', unit: 'g', read: s => stack(s, s.N).m, tol: 0.01 },
      { key: 'h', label: 'Height h', unit: 'mm', read: s => stack(s, s.N).h, tol: 0.1 },
      { key: 'd', label: 'Diameter d', unit: 'mm', read: s => stack(s, s.N).d, tol: 0.01 },
      { key: 'rho', label: 'Density', unit: 'g/cm³', calc: q => (4000 * q.m) / (Math.PI * q.d ** 2 * q.h), dp: 2 },
      { key: 'err', label: 'Largest error', unit: '%', calc: worst, dp: 2 },
    ],
    unique: true,
    rows: 5,
    results: [
      { ask: 'Density of the metal, from your tallest stack', unit: 'g/cm³', from: rows => rows.reduce((a, b) => (b.N > a.N ? b : a)).rho, true: s => metals[s.metal], tol: 0.02 },
      { ask: 'Which metal is it?', pick: Object.keys(metals), answer: s => s.metal },
      { ask: 'With one disc, which reading gives most of the error?', pick: ['Mass', 'Thickness', 'Diameter'], answer: () => 'Thickness' },
      { ask: 'Fewest discs that keep the error below 1%', pick: ['4', '5', '6', '7', '8', '9', '10'], answer: s => String([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(N => worst(stack(s, N)) < 1)) },
    ],
    why: 'A better balance would not help here, because the thickness makes almost all the error. Stacking N discs divides that term by N. Always improve the reading with the largest fractional error first.',
    trials: [1, 3, 5, 8, 10].map(N => ({ set: { N } })),
    viva: [
      ['Why is the error in d multiplied by 2?', 'The volume depends on d², so a 1% error in d changes the volume by about 2%.'],
      ['Do fractional errors ever cancel?', 'They can, but we don\'t know their signs. For the largest possible error we add them all.'],
      ['Why add the errors when we divide by the volume?', 'A volume that is too small makes the density too large. The worst case has the mass too large and the volume too small, so the sizes add.'],
    ],
    problems: [
      r => {
        const L = r(80, 120, 5), t = round(20 * 2 * Math.PI * Math.sqrt(L / 980), 1);
        return { q: `A pendulum ${L} cm long, measured to 0.1 cm, takes ${t} s for 20 swings on a watch that reads 0.1 s. Find the largest percentage error in g.`, a: 100 * (0.1 / L + 0.2 / t), unit: '%', tol: 0.02, how: `g = 4π²L/T², so Δg/g = ΔL/L + 2ΔT/T. The period is T = t/20, so ΔT/T = Δt/t = 0.1/${t}. Then Δg/g = 0.1/${L} + 2 × 0.1/${t} = ${n(0.1 / L)} + ${n(0.2 / t)}. The error is ${n(100 * (0.1 / L + 0.2 / t), 3)}%.` };
      },
      r => {
        const a = r([2, 4, 5, 10]), b = r([2, 5, 10]), c = r([10, 20, 60]);
        return { q: `In a new system the unit of mass is ${a} kg, the unit of length is ${b} m and the unit of time is ${c} s. What is the value of 1 joule in this system?`, a: c ** 2 / (a * b ** 2), unit: 'new units', tol: 0.01, how: `1 J = 1 kg m² s⁻². One kg is 1/${a} of the new mass unit. One m² is 1/${b}² of the new area unit. One second is 1/${c} of the new time unit, so s⁻² becomes ${c}². The value is ${c}²/(${a} × ${b}²) = ${n(c ** 2 / (a * b ** 2))}.` };
      },
      r => {
        const f = r(0.5, 2, 0.5), p = r(1, 3, 0.5), R = r(0.5, 2, 0.5), a = 2 * f + p + 3 * R;
        return { q: `A small liquid drop wobbles at a frequency f that depends only on its surface tension S, density ρ and radius R. A student measures f within ${f}%, ρ within ${p}% and R within ${R}%, and calculates S. Find the largest percentage error in S.`, a, unit: '%', tol: 0.01, how: `Let f = k Sˣ ρʸ Rᶻ. The dimensions are S: M T⁻², ρ: M L⁻³, R: L. Time gives −2x = −1, so x = 1/2. Mass gives x + y = 0, so y = −1/2. Length gives −3y + z = 0, so z = −3/2. So S = constant × f²ρR³. The error is 2 × ${f} + ${p} + 3 × ${R} = ${n(a)}%.` };
      },
    ],
  },
  {
    id: 'jp1-2',
    aim: 'Find the angle of a hidden slope and the speed of a launcher, then predict the angle that throws a ball farthest up the slope.',
    needs: ['Spring launcher with an angle scale', 'Smooth slope with a tape along it', 'Ball', 'Magnifier for the tape'],
    idea: 'A ball thrown at θ above the horizontal lands a distance R up a slope of angle α. Then R/cos²θ = (2u²/(g cos α))(tan θ − tan α). A graph of R/cos²θ against tan θ is a straight line that cuts the axis at tan α. The longest throw needs θ = 45° + α/2.',
    steps: ['Set the launch angle, measured from the horizontal, and throw the ball.', 'Read the tape through the magnifier where the ball lands.', 'Repeat for at least six angles.', 'Use the line to find α and the launch speed u.', 'Work out the best angle. Then throw at that angle and a few degrees to each side to test it.'],
    care: ['The launch angle is measured from the horizontal, not from the slope.', 'Air resistance is left out, which is fair for a small heavy ball at this speed.'],
    setup: r => ({ th: 40, u: r(15, 19, 0.5), a: r(10, 30, 1), t: 0, on: false, done: false }),
    controls: [
      { key: 'th', label: 'Launch angle θ', min: 35, max: 85, step: 1, unit: '°' },
      { label: 'Throw the ball', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; s.t += dt; if (s.t >= airTime(s)) { s.t = airTime(s); s.on = false; s.done = true; } },
    draw: (k, s) => {
      const px = 14, c = Math.cos(s.a * RAD), z = Math.sin(s.a * RAD), on = (d, off = 0) => [70 + d * px * c + off * z, 400 - d * px * z + off * c];
      const at = t => [70 + s.u * Math.cos(s.th * RAD) * t * px, 400 - (s.u * Math.sin(s.th * RAD) * t - (G * t * t) / 2) * px];
      k.poly([[70, 400], on(36), [on(36)[0], 400]], { close: true, fill: '#e4ddd0' }); k.line(0, 400, 800, 400);
      for (let d = 1; d <= 35; d++) { k.line(...on(d), ...on(d, d % 5 ? 7 : 13), { w: 1 }); if (d % 5 === 0) k.text(d, ...on(d, 25), { size: 14, align: 'center' }); }
      k.line(70, 400, 70 + 46 * Math.cos(s.th * RAD), 400 - 46 * Math.sin(s.th * RAD), { w: 12, color: k.C.metal });
      if (s.t) k.poly(Array.from({ length: 61 }, (_, i) => at((s.t * i) / 60)), { color: k.C.blue, dash: [5, 5] });
      k.circle(...at(s.t), 7, { fill: k.C.red });
      k.text('Tape along the slope, in metres', 70, 432);
      if (s.done) { k.eyepiece(690, 120, 78, uphill(s), { step: 0.1 }); k.text('Tape at the landing mark', 690, 216, { align: 'center' }); }
    },
    columns: [
      { key: 'th', label: 'Angle θ', unit: '°', from: s => s.th },
      { key: 'R', label: 'Distance R', unit: 'm', read: s => round(uphill(s), 1), tol: 0.1, when: s => s.done || 'Throw the ball and wait until it lands.' },
      { key: 'x', label: 'tan θ', calc: q => Math.tan(q.th * RAD), dp: 3 },
      { key: 'y', label: 'R/cos²θ', unit: 'm', calc: q => q.R / Math.cos(q.th * RAD) ** 2, dp: 1 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'x', y: 'y', fit: 'line' },
    results: [
      { ask: 'Angle α of the slope', unit: '°', from: (rows, line) => Math.atan(-line.c / line.m) / RAD, true: s => s.a, tol: 0.05 },
      { ask: 'Launch speed u', unit: 'm/s', from: (rows, line) => Math.sqrt((line.m * G * Math.cos(Math.atan(-line.c / line.m))) / 2), true: s => s.u, tol: 0.02 },
      { ask: 'Launch angle for the longest throw', unit: '°', from: (rows, line) => 45 + Math.atan(-line.c / line.m) / RAD / 2, true: s => 45 + s.a / 2, tol: 0.015 },
    ],
    why: 'The best direction cuts the angle between the slope and the vertical into two equal parts. On flat ground α = 0, so you get the usual 45°. Two angles that are equally far above and below the best one give the same distance.',
    trials: [40, 45, 50, 55, 60, 65, 70].map(th => ({ set: { th }, do: ['Throw the ball'], wait: 4 })),
    viva: [
      ['Why is 45° not the best angle here?', 'The ground rises to meet the ball. A steeper throw stays in the air longer before it touches the slope.'],
      ['What is the best angle for throwing down a slope of angle α?', 'It is 45° − α/2 above the horizontal.'],
      ['How do you find the best angle without calculus?', 'Write R in terms of sin(2θ − α) − sin α. It is greatest when 2θ − α = 90°.'],
    ],
    problems: [
      r => {
        const t0 = r(3, 6, 0.5), D = round(4.9 * (2 * t0 - 1), 1), a = 4.9 * t0 * t0;
        return { q: `A stone dropped from the top of a tower falls ${D} m in its last second. Find the height of the tower. Take g = 9.8 m/s².`, a, unit: 'm', tol: 0.01, how: `Let the fall take t seconds. The last second covers ½g t² − ½g(t − 1)² = 4.9(2t − 1). So 4.9(2t − 1) = ${D}, which gives t = ${n(t0)} s. The height is 4.9 × ${n(t0)}² = ${n(a)} m.` };
      },
      r => {
        const v = r(2, 3.5, 0.5), u = r(4, 6, 0.5), d = r(100, 300, 20), a = (d * Math.sqrt(u * u - v * v)) / v;
        return { q: `A river ${d} m wide flows at ${u} m/s. A boat can move at ${v} m/s in still water. Find the smallest distance the boat is carried downstream while it crosses.`, a, unit: 'm', tol: 0.01, how: `The boat is slower than the river, so it can't go straight across. Point it at θ upstream of the straight line across. Drift = d(u − v sin θ)/(v cos θ). This is least when sin θ = v/u = ${n(v / u)}, because then the path is at right angles to the boat's own velocity. The least drift is d√(u² − v²)/v = ${d} × ${n(Math.sqrt(u * u - v * v))}/${v} = ${n(a)} m.` };
      },
      r => {
        const al = r([30, 37, 45]), u = r(10, 25, 1), z = Math.sin(al * RAD), a = (2 * u * u * z) / (G * (1 + 3 * z * z)), ph = Math.atan(1 / (2 * Math.tan(al * RAD))) / RAD;
        return { q: `A ball is thrown at ${u} m/s from the foot of a ${al}° slope, towards the slope. It hits the slope at right angles. How far up the slope does it land? Take g = 9.8 m/s².`, a, unit: 'm', tol: 0.01, how: `Take axes along the slope and at right angles to it, and let the throw make φ with the slope. Time of flight T = 2u sin φ/(g cos α). To hit at right angles, the velocity along the slope must be zero at T: u cos φ = g sin α × T. Together tan φ = 1/(2 tan α), so φ = ${n(ph)}°. Along the slope the ball slows from u cos φ to 0, so R = u² cos²φ/(2g sin α) = ${u}² × ${n(Math.cos(ph * RAD) ** 2)}/(2 × 9.8 × ${n(z)}) = ${n(a)} m.` };
      },
    ],
  },
  {
    id: 'jp1-3',
    aim: 'Find the friction between two stacked blocks, and predict the largest pull on each one before they slip.',
    needs: ['Plank of mass 2.0 kg on a smooth air table', 'Block of mass 1.0 kg on the plank', 'Thread with a force meter', 'Camera with a flash at 0.30 s', 'Two magnifiers on the distance scale'],
    idea: 'Friction is the only force that joins the two bodies. While it is below μN they move together with a = F/(m + M). Beyond that they slip, and friction stays at μN. If you pull the plank and it slips, the block moves with a = μg.',
    steps: ['Choose which body to pull and set the force.', 'Release them. The flash shows both bodies 0.30 s later.', 'Read how far each one has moved.', 'Pull the plank with small and large forces. Find μ from a row in which they slip.', 'Now work out the largest pull on the upper block that causes no slipping. Test it with a force just below and just above.'],
    care: ['The table has no friction. On a rough floor you must also subtract the floor\'s friction.', 'Static and sliding friction are taken as equal here. In real life the static limit is a little higher.'],
    setup: r => ({ pull: 'Plank', F: 4, mu: r(0.25, 0.4, 0.01), t: 0, on: false, done: false }),
    controls: [
      { key: 'pull', label: 'Pull the', options: ['Plank', 'Upper block'] },
      { key: 'F', label: 'Force F', min: 0.5, max: 16, step: 0.5, unit: 'N' },
      { label: 'Release', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    // Slowed down 8 times so that the slipping can be seen.
    tick: (s, dt) => { if (!s.on) return; s.t += dt / 8; if (s.t >= FLASH) { s.t = FLASH; s.on = false; s.done = true; } },
    draw: (k, s) => {
      const [d1, d2] = moved(s), px = 5, x2 = 60 + d2 * px, x1 = (s.pull === 'Plank' ? 380 : 75) + d1 * px, low = s.pull === 'Plank';
      k.bench(340); k.scale(60, 346, 650, 0, 130, { step: 5, big: 10 });
      k.rect(x2, 312, 400, 28, { fill: k.C.wood }); k.text('2.0 kg', x2 + 200, 326, { align: 'center' });
      k.rect(x1, 266, 64, 46, { fill: k.C.brass }); k.text('1.0 kg', x1 + 32, 289, { align: 'center' });
      const y = low ? 326 : 289, x = low ? x2 + 400 : x1 + 64; k.arrow(x, y, x + 24 + s.F * 4, y); k.text('F', x + 40 + s.F * 4, y, { bold: true, color: k.C.ink });
      if (s.done) { k.eyepiece(150, 118, 72, d1, { min: 0 }); k.eyepiece(400, 118, 72, d2, { min: 0 }); }
      k.text('Upper block moved (cm)', 150, 24, { align: 'center' }); k.text('Plank moved (cm)', 400, 24, { align: 'center' });
      k.digital(660, 110, s.t.toFixed(2), 's'); k.text(s.done ? 'Flash' : s.on ? 'Moving' : 'Held at rest', 660, 150, { align: 'center' });
    },
    columns: [
      { key: 'pull', label: 'Pulled', from: s => s.pull },
      { key: 'F', label: 'Force F', unit: 'N', from: s => s.F },
      { key: 'x1', label: 'Block moved', unit: 'cm', read: s => round(moved(s)[0], 1), tol: 0.1, when: s => s.done || 'Release the blocks and wait for the flash.' },
      { key: 'x2', label: 'Plank moved', unit: 'cm', read: s => round(moved(s)[1], 1), tol: 0.1 },
      { key: 'a1', label: 'Block a₁', unit: 'm/s²', calc: q => (2 * q.x1) / 100 / FLASH ** 2, dp: 2 },
      { key: 'a2', label: 'Plank a₂', unit: 'm/s²', calc: q => (2 * q.x2) / 100 / FLASH ** 2, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Coefficient of friction μ between the bodies', unit: '', from: muFrom, true: s => s.mu, tol: 0.03 },
      { ask: 'Largest pull on the plank with no slipping', unit: 'N', from: rows => muFrom(rows) * 3 * G, true: s => s.mu * 3 * G, tol: 0.03 },
      { ask: 'Largest pull on the upper block with no slipping', unit: 'N', from: rows => muFrom(rows) * 1.5 * G, true: s => s.mu * 1.5 * G, tol: 0.03 },
      { ask: 'When the plank is pulled forward, friction on the upper block acts', pick: ['Forward', 'Backward', 'Not at all'], answer: () => 'Forward' },
    ],
    why: 'When you pull the plank, friction must move only the 1 kg block, so a can rise to μg and F to μ(m + M)g. When you pull the block, the same friction must move the 2 kg plank, so a can only rise to μmg/M. That is why the block slips at half the force.',
    trials: [['Plank', 4], ['Plank', 13], ['Plank', 16], ['Upper block', 3], ['Upper block', 8], ['Upper block', 12]].map(([pull, F]) => ({ set: { pull, F }, do: ['Release'], wait: 3 })),
    viva: [
      ['Can friction make a body speed up?', 'Yes. Here it is the only force along the table on the upper block when the plank is pulled.'],
      ['Why does the block\'s acceleration stop rising once it slips?', 'Sliding friction is μmg whatever the pull is, so a = μg.'],
      ['Which way does friction act on the plank when you pull the plank?', 'Backward. It is the partner of the forward friction on the block.'],
    ],
    problems: [
      r => {
        const m = r(2, 6, 1), mu = r([0.3, 0.4, 0.5]), F = m * r([2, 3, 4, 8, 9]), drive = 6 * m - F, lim = 8 * mu * m, holds = Math.abs(drive) <= lim + 1e-9, a = holds ? Math.abs(drive) : lim;
        return { q: `A ${m} kg block starts at rest on a slope with sin θ = 0.6. A push of ${F} N acts on it, up along the slope. The coefficient of friction (static and sliding) is ${mu}. Find the size of the friction force. Take g = 10 m/s².`, a, unit: 'N', tol: 0.01, how: `Weight along the slope = ${m} × 10 × 0.6 = ${6 * m} N. Without friction the net force is ${Math.abs(drive)} N ${drive > 0 ? 'down' : 'up'} the slope, so friction acts ${drive > 0 ? 'up' : 'down'} the slope. The largest friction is μmg cos θ = ${mu} × ${m} × 10 × 0.8 = ${n(lim)} N. ${holds ? `This is enough to hold the block, so friction is only as large as needed: ${n(a)} N.` : `This is not enough, so the block slides and friction is at its limit: ${n(a)} N.`}` };
      },
      r => {
        const p = r(1, 3, 0.5), q = p + r(0.5, 2, 0.5), c = r(1, 4, 0.5), a = (2 * p * q * (G + c)) / (p + q);
        return { q: `Masses of ${p} kg and ${q} kg hang from a light string over a light smooth pulley. The pulley is fixed to the roof of a lift that accelerates upward at ${c} m/s². Find the tension in the string. Take g = 9.8 m/s².`, a, unit: 'N', tol: 0.01, how: `Work in the frame of the lift, where gravity acts as g' = 9.8 + ${c} = ${n(G + c)} m/s². In that frame the masses have a = (m₂ − m₁)g'/(m₁ + m₂). The tension is T = 2m₁m₂g'/(m₁ + m₂) = 2 × ${p} × ${q} × ${n(G + c)}/${n(p + q)} = ${n(a)} N.` };
      },
      r => {
        const m = r(1, 3, 1), M = m + r(1, 4, 1), mu = r([0.2, 0.3, 0.4]), c = r([2, 4, 5]), t0 = (mu * (m + M) * 10) / c, t1 = Math.ceil(t0) + 2, a = 10 * mu * (t1 - t0 / 2);
        return { q: `A ${m} kg block lies on a long ${M} kg plank on a smooth floor, both at rest. The coefficient of friction between them is ${mu}. From t = 0 a horizontal force F = ${c}t (in N, t in s) pulls the plank. Find the speed of the block at t = ${t1} s. Take g = 10 m/s².`, a, unit: 'm/s', tol: 0.01, how: `Friction can give the block at most a = μg = ${n(10 * mu)} m/s². They move together until ${c}t/${m + M} = ${n(10 * mu)}, that is until t₀ = ${n(t0)} s. Up to then v = ∫ (${c}t/${m + M}) dt = ${c}t₀²/(2 × ${m + M}) = ${n(5 * mu * t0)} m/s. After that they slip, and the block has the constant acceleration ${n(10 * mu)} m/s² for ${n(t1 - t0)} s. So v = ${n(5 * mu * t0)} + ${n(10 * mu)} × ${n(t1 - t0)} = ${n(a)} m/s.` };
      },
    ],
  },
  {
    id: 'jp1-4',
    aim: 'Predict the lowest height from which a body goes all the way round a vertical loop, and decide if a rolling ball is solid or hollow.',
    needs: ['Track with a ramp and a vertical loop', 'Block that slides without friction, mass 100 g', 'Small ball X that rolls, mass 100 g', 'Force sensor at the top of the loop', 'Vertical scale in cm'],
    idea: 'At the top of a loop of radius R the track pushes down with N = mv²/R − mg. The body just gets round when N = 0, so v² = gR. Energy gives mg(h − 2R) = ½mv²(1 + k), where k = I/(mr²) is zero for sliding. So N rises in a straight line with h, and N = 0 gives the lowest start.',
    steps: ['Choose the body and the starting height, then release it.', 'Read the height of the top of the loop on the scale. This is 2R.', 'Read the force sensor at the top of the loop.', 'Take three heights for the block and three for ball X.', 'Extend each line of N against h down to N = 0. This is your lowest start. Release from just above and just below to test it.'],
    care: ['Heights are measured from the lowest point of the loop.', 'The ball is taken as very small compared with the loop, and it rolls without slipping all the way.'],
    setup: r => ({ body: 'Sliding block', h: 80, R: r(14, 20, 1), k: r([0.4, 2 / 3]), p: 0, x: 0, y: 0, vx: 0, vy: 0, mode: '', N: 0, say: 'Ready' }),
    controls: [
      { key: 'body', label: 'Body', options: ['Sliding block', 'Ball X'] },
      { key: 'h', label: 'Starting height h', min: 40, max: 110, step: 1, unit: 'cm' },
      { label: 'Release', act: s => { s.p = s.N = 0; s.mode = 'run'; s.say = 'Moving'; }, when: s => !s.mode },
    ],
    change: s => { s.p = s.N = 0; s.mode = ''; s.say = 'Ready'; },
    // Shown at half the real speed. Speed comes from energy at every point, so no error builds up.
    tick: (s, dt) => {
      for (let i = 0, d = dt / 20; i < 10 && s.mode; i++) {
        if (s.mode === 'fly') { s.x += s.vx * d; s.y += s.vy * d; s.vy -= 980 * d; if (s.y <= 0) { s.y = 0; s.mode = 'off'; } continue; }
        if (s.mode === 'off') { s.mode = ''; s.say = 'It left the track'; continue; }
        const q = track(s, s.p), v = Math.sqrt((1960 * Math.max(0, s.h - q.y)) / (1 + spin(s)));
        if (q.a && (v * v) / s.R + 980 * Math.cos(q.a) < 0) { s.mode = 'fly'; s.x = q.x; s.y = q.y; s.vx = v * Math.cos(q.a); s.vy = v * Math.sin(q.a); continue; }
        if (q.a > Math.PI) s.N = topForce(s);
        if (q.out && q.x > 165) { s.mode = ''; s.say = 'It went all the way round'; continue; }
        s.p += (v + 5) * d;
      }
    },
    draw: (k, s) => {
      const px = 3.3, X = x => 40 + x * px, Y = y => 405 - y * px, off = s.mode === 'fly' || s.mode === 'off' || s.say === 'It left the track', q = off ? { x: s.x, y: s.y } : track(s, s.p);
      k.line(0, 412, 800, 412, { color: k.C.soft }); k.poly([[X(0), Y(110)], [X(75), Y(0)], [X(170), Y(0)]], { w: 4 }); k.circle(X(110), Y(s.R), s.R * px, { w: 4 });
      k.scale(500, Y(120), 120 * px, 0, 120, { vertical: true, step: 2, big: 10 });
      k.line(X(110), Y(2 * s.R), 500, Y(2 * s.R), { color: k.C.soft, w: 1, dash: [4, 5] }); k.line(X(75 * (1 - s.h / 110)), Y(s.h), 500, Y(s.h), { color: k.C.faint, w: 1, dash: [4, 5] });
      s.body === 'Sliding block' ? k.rect(X(q.x) - 7, Y(q.y) - 7, 14, 14, { fill: k.C.brass }) : k.circle(X(q.x), Y(q.y), 8, { fill: k.C.red });
      k.text('Force at the top', 675, 90, { align: 'center' }); k.digital(675, 126, s.N > 0 ? s.N.toFixed(2) : '----', 'N'); k.text(s.say, 675, 175, { align: 'center' });
      k.text('Scale in cm', 545, 430, { size: 15 }); k.label('Loop', X(110) - 100, Y(30), X(110) - s.R * px, Y(s.R));
    },
    columns: [
      { key: 'body', label: 'Body', from: s => s.body },
      { key: 'h', label: 'Start h', unit: 'cm', from: s => s.h },
      { key: 'D', label: 'Top of loop', unit: 'cm', read: s => 2 * s.R, tol: 1 },
      { key: 'N', label: 'Force at top', unit: 'N', read: s => round(s.N), tol: 0.01, when: s => (s.N > 0 && !s.mode) || 'The body must go all the way round. Release it, or start higher.' },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'h', y: 'N', fit: 'none' },
    results: [
      { ask: 'Lowest start for the sliding block, divided by R', unit: '', from: rows => lowest(rows, 'Sliding block'), true: () => 2.5, tol: 0.02 },
      { ask: 'Lowest start for ball X, divided by R', unit: '', from: rows => lowest(rows, 'Ball X'), true: s => 2.5 + s.k / 2, tol: 0.015 },
      { ask: 'Ball X is', pick: ['A solid sphere', 'A thin hollow sphere'], answer: s => (s.k < 0.5 ? 'A solid sphere' : 'A thin hollow sphere') },
    ],
    why: 'The sliding block needs h = 2.5R. A rolling ball also puts energy into spinning, so it needs more height: 2.7R if it is solid and 2.83R if it is hollow. The mass does not matter, but how the mass is spread does.',
    trials: ['Sliding block', 'Ball X'].flatMap(body => [70, 90, 110].map(h => ({ set: { body, h }, do: ['Release'], wait: 7 }))),
    viva: [
      ['Why is it not enough to start from 2R?', 'The body would have no speed left at the top. It needs v² = gR there, or it leaves the track before the top.'],
      ['Where does a body that starts too low leave the track?', 'Somewhere on the upper half of the loop, where the push of the track falls to zero. Then it moves like a projectile.'],
      ['Does friction waste energy when a ball rolls without slipping?', 'No. The point of contact is at rest, so static friction does no work. It only turns some energy into spin.'],
    ],
    problems: [
      r => {
        const m = r(1, 4, 1), v = r(3, 8, 1), mu = r([0.2, 0.3, 0.4, 0.5]), c = r([200, 400, 500, 800]), F = 10 * mu * m, a = (100 * (-F + Math.sqrt(F * F + c * m * v * v))) / c;
        return { q: `A ${m} kg block slides at ${v} m/s on a rough floor (μ = ${mu}) and touches a free spring of stiffness ${c} N/m. Find the greatest compression of the spring. Take g = 10 m/s².`, a, unit: 'cm', tol: 0.01, how: `The kinetic energy goes into the spring and into friction: ½mv² = ½kx² + μmgx. So ${n(0.5 * m * v * v)} = ${c / 2}x² + ${n(F)}x. Take the positive root: x = (−${n(F)} + √(${n(F)}² + ${c} × ${m} × ${v}²))/${c} = ${n(a / 100)} m, which is ${n(a)} cm.` };
      },
      r => {
        const R = r(0.4, 1.2, 0.1), p = r(2, 5, 1), q = r(1, 3, 1), a = 2.5 * R * ((p + q) / p) ** 2;
        return { q: `A ${p} kg block slides from rest down a smooth track. At the lowest point it hits a ${q} kg block at rest and sticks to it. Together they enter a smooth vertical loop of radius ${R} m. From what least height must the first block start so that they complete the loop?`, a, unit: 'm', tol: 0.01, how: `To complete the loop the joined blocks need V = √(5gR) at the bottom. Momentum is kept in the collision: ${p}v = ${p + q}V, so v = ${n((p + q) / p)}V. Energy is not kept in the collision, but it is kept on the way down: gh = ½v². So h = ½ × ${n((p + q) / p)}² × 5R = 2.5 × ${R} × ${n(((p + q) / p) ** 2)} = ${n(a)} m.` };
      },
      r => {
        const L = r(0.5, 2, 0.1), c = r([2.5, 3, 3.5, 4, 4.5]), z = (c - 2) / 3, a = L * (1 + z + (z * (1 - z * z)) / 2);
        return { q: `A small ball hangs on a light string of length ${L} m. It is hit so that it starts with speed √(${c}gL) along the horizontal. Find the greatest height it reaches above its lowest point.`, a, unit: 'm', tol: 0.01, how: `Because 2 < ${c} < 5, the string goes slack above the level of the centre. Let it be at α above the horizontal then. Tension is zero, so v² = gL sin α. Energy: ${c}gL = v² + 2gL(1 + sin α). So sin α = (${c} − 2)/3 = ${n(z)}. The ball is then at height L(1 + sin α) = ${n(L * (1 + z))} m and becomes a projectile. Its velocity is at right angles to the string, so the upward part is v cos α. It rises a further v² cos²α/(2g) = ½L sin α cos²α = ${n((L * z * (1 - z * z)) / 2)} m. The total is ${n(a)} m.` };
      },
    ],
  },
  {
    id: 'jp1-5',
    aim: 'Predict the order in which rolling bodies reach the foot of a ramp, and find the shape hidden inside body X.',
    needs: ['Ramp 2.00 m long', 'Equal wooden blocks to raise one end', 'Thin ring, solid disc, solid sphere and wrapped body X, each in two sizes', 'Light gates with a timer reading 0.001 s'],
    idea: 'A rolling body has energy of motion and energy of spin. With k = I/(mr²), its acceleration down a slope is a = g sin θ/(1 + k). k is 1 for a thin ring or pipe, 1/2 for a disc or solid cylinder, 2/5 for a solid sphere and 2/3 for a thin hollow sphere.',
    steps: ['Write down the order in which you expect the ring, the disc and the sphere to finish.', 'Choose a body, its size and the number of blocks under the ramp.', 'Read the height of the raised end, then release the body and read the timer.', 'Time all four bodies. Use at least one body in both sizes.', 'Compare k for body X with the values in the theory.'],
    care: ['Release the body without a push, just as the first gate starts the timer.', 'The slope must be gentle. On a steep one the ring starts to slip and the formula fails.'],
    setup: r => ({ body: 'Thin ring', size: 'Small', blocks: 3, thick: r(8, 11, 0.1), shape: r(Object.keys(shapes)), t: 0, on: false, done: false }),
    controls: [
      { key: 'body', label: 'Body', options: ['Thin ring', 'Solid disc', 'Solid sphere', 'Body X'] },
      { key: 'size', label: 'Size', options: ['Small', 'Large'] },
      { key: 'blocks', label: 'Blocks under the ramp', min: 1, max: 5, step: 1 },
      { label: 'Release', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; s.t += dt; if (s.t >= rollTime(s)) { s.t = rollTime(s); s.on = false; s.done = true; } },
    draw: (k, s) => {
      const H = s.blocks * s.thick, z = H / 200, c = Math.sqrt(1 - z * z), px = 2.6, x0 = 610 - 520 * c, y0 = 390 - H * px, rad = s.size === 'Small' ? 13 : 22, d = 520 * (s.t / rollTime(s)) ** 2;
      const x = x0 + d * c + rad * z, y = y0 + d * z - rad * c, turn = d / rad;
      k.bench(390); for (let i = 0; i < s.blocks; i++) k.rect(x0 - 26, 390 - (i + 1) * s.thick * px, 70, s.thick * px, { fill: k.C.wood, w: 1.5 });
      k.poly([[x0, y0], [610, 390], [640, 390], [x0, y0 + 9]], { close: true, fill: k.C.metal });
      k.circle(x, y, rad, { fill: { 'Thin ring': k.C.paper, 'Solid disc': k.C.brass, 'Solid sphere': k.C.copper, 'Body X': '#8d7fb0' }[s.body], w: s.body === 'Thin ring' ? 5 : 2 });
      k.line(x, y, x + rad * Math.cos(turn), y + rad * Math.sin(turn), { w: 2 });
      k.text(s.body, x0 + 60, Math.min(y0 - 60, 250), {}); k.label('Light gate', 540, 330, 604, 372);
      k.eyepiece(700, 110, 72, H); k.text('Height scale (cm)', 700, 24, { align: 'center' });
      k.digital(700, 240, s.t.toFixed(3), 's'); k.text('Timer', 700, 276, { align: 'center' });
    },
    columns: [
      { key: 'body', label: 'Body', from: s => s.body },
      { key: 'size', label: 'Size', from: s => s.size },
      { key: 'blocks', label: 'Blocks', from: s => s.blocks },
      { key: 'H', label: 'Height', unit: 'cm', read: s => round(s.blocks * s.thick, 1), tol: 0.1 },
      { key: 't', label: 'Time', unit: 's', read: s => round(s.t, 3), tol: 0.002, when: s => s.done || 'Release the body and wait until it reaches the second gate.' },
      { key: 'a', label: 'a = 2L/t²', unit: 'm/s²', calc: q => 4 / q.t ** 2, dp: 3 },
      { key: 'k', label: 'k = g sin θ/a − 1', calc: q => (G * q.H) / 200 / (4 / q.t ** 2) - 1, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'k = I/(mr²) for body X', unit: '', from: rows => avg(rows.filter(q => q.body === 'Body X').map(q => q.k)), true: s => shapes[s.shape], tol: 0.05 },
      { ask: 'Body X is a', pick: Object.keys(shapes), answer: s => s.shape },
      { ask: 'Order at the foot of the ramp, fastest first', pick: ['Sphere, disc, ring', 'Ring, disc, sphere', 'Disc, sphere, ring', 'All together'], answer: () => 'Sphere, disc, ring' },
      { ask: 'A larger ring of the same shape takes', pick: ['Longer', 'Less time', 'The same time'], answer: () => 'The same time' },
    ],
    why: 'Mass and radius cancel, so only the shape decides the race. The more mass lies near the rim, the more energy goes into spin and the slower the body is. That is why timing a wrapped body tells you how its mass is spread inside.',
    trials: [['Thin ring', 'Small', 3], ['Solid disc', 'Small', 3], ['Solid sphere', 'Large', 3], ['Body X', 'Small', 3], ['Body X', 'Large', 5], ['Thin ring', 'Large', 5]].map(([body, size, blocks]) => ({ set: { body, size, blocks }, do: ['Release'], wait: 6 })),
    viva: [
      ['Which has more kinetic energy at the foot of the ramp, a ring or a sphere of the same mass?', 'The same, mgh each. They only share it differently between moving and spinning.'],
      ['Why does a body slip on a steep ramp?', 'Rolling needs friction f = mg sin θ × k/(1 + k). If this is more than μmg cos θ, the body slips.'],
      ['How would a block sliding without friction do in this race?', 'It would win, because it has no spin. Its acceleration is g sin θ.'],
    ],
    problems: [
      r => {
        const M = r(80, 160, 20), m = r(30, 60, 10), w = r(6, 20, 2), b = r([0, 0.5]), a = (w * (M / 2 + m)) / (M / 2 + m * b * b);
        return { q: `A child of mass ${m} kg stands at the rim of a disc-shaped platform of mass ${M} kg that turns freely at ${w} turns per minute. The child walks ${b ? 'halfway to the centre' : 'to the centre'}. Find the new rate of turning.`, a, unit: 'turns per minute', tol: 0.01, how: `No outside torque acts, so Iω stays the same. At first I₁ = ½ × ${M}R² + ${m}R² = ${M / 2 + m}R². Later I₂ = ½ × ${M}R² + ${m} × (${b}R)² = ${n(M / 2 + m * b * b)}R². The new rate is ${w} × ${M / 2 + m}/${n(M / 2 + m * b * b)} = ${n(a)} turns per minute.` };
      },
      r => {
        const th = r([30, 45, 60]), mu = r([0.2, 0.25, 0.3, 0.5]), z = Math.sin(th * RAD), c = Math.cos(th * RAD), rolls = z / c <= 3 * mu, a = rolls ? (20 * z) / 3 : 10 * (z - mu * c);
        return { q: `A solid cylinder is released from rest on a ${th}° slope. The coefficient of friction is ${mu}. Find the acceleration of its centre. Take g = 10 m/s².`, a, unit: 'm/s²', tol: 0.01, how: `Check for slipping first. Pure rolling needs friction f = (mg sin θ)/3. The limit is μmg cos θ. So it rolls only if tan θ ≤ 3μ. Here tan θ = ${n(z / c)} and 3μ = ${n(3 * mu)}. ${rolls ? `It rolls, so a = g sin θ/(1 + ½) = (2/3) × 10 × ${n(z)} = ${n(a)} m/s².` : `It slips, so friction is at its limit and a = g(sin θ − μ cos θ) = 10 × (${n(z)} − ${mu} × ${n(c)}) = ${n(a)} m/s².`}` };
      },
      r => {
        const v = r(4, 8, 1), w = r(10, 30, 5), mu = r([0.1, 0.2, 0.25, 0.4]), R = 0.1, t = (2 * (v + R * w)) / (70 * mu), a = v * t - 5 * mu * t * t;
        return { q: `A solid ball of radius 10 cm is thrown along a rough floor (μ = ${mu}) at ${v} m/s with a backspin of ${w} rad/s. How far does it go before it starts to roll without slipping? Take g = 10 m/s².`, a, unit: 'm', tol: 0.01, how: `Friction acts backward on the ball: v = ${v} − μgt. It also turns the ball forward: α = μmgR/(2mR²/5) = 5μg/(2R). Take forward spin as positive: Rω = −${n(R * w)} + 2.5μgt. Rolling starts when v = Rω, so ${v} + ${n(R * w)} = 3.5μgt and t = ${n(t)} s. The distance is ${v}t − ½μgt² = ${n(v * t)} − ${n(5 * mu * t * t)} = ${n(a)} m.` };
      },
    ],
  },
  {
    id: 'jp1-6',
    aim: 'Check Kepler\'s third law for oval orbits, weigh the planet, and predict the speed needed to escape from it.',
    needs: ['Satellite launcher 10 000 km from the centre of the planet', 'Distance scale from the centre of the planet, in 1000 km', 'Magnifier for the scale', 'Mission clock in hours'],
    idea: 'A satellite moves in an ellipse with the planet at one focus. If its nearest and farthest distances are r₁ and r₂, then a = (r₁ + r₂)/2 and T² = 4π²a³/(GM). A satellite launched at r₁ escapes if v ≥ √(2GM/r₁).',
    steps: ['Set the launch speed and launch the satellite at right angles to the line from the planet.', 'When it has gone round once, read its distance r₂ at the far side and the time.', 'Repeat for at least five speeds that give closed orbits.', 'Use the slope of T² against a³ to find the mass of the planet.', 'Work out the escape speed, then launch just below and just above it.'],
    care: ['Measure distances from the centre of the planet, not from its surface.', 'A satellite that is too slow hits the planet, which has a radius of 6000 km.'],
    setup: r => ({ v: 6.5, M: r(5, 6.2, 0.1), th: 0, t: 0, on: false, say: 'Ready' }),
    controls: [
      { key: 'v', label: 'Launch speed', min: 5, max: 9.5, step: 0.1, unit: 'km/s' },
      { label: 'Launch', act: s => { s.th = s.t = 0; s.on = true; s.say = 'In orbit'; }, when: s => !s.on },
    ],
    change: s => { s.th = s.t = 0; s.on = false; s.say = 'Ready'; },
    // Three hours pass in each second. The path is exact and the angle follows from equal areas in equal times.
    tick: (s, dt) => {
      for (let i = 0; i < 40 && s.on; i++) {
        const h = (3 * dt) / 40, d = reach(s, s.th); s.th += ((36 * s.v) / d ** 2) * h; s.t += h;
        const now = reach(s, s.th);
        if (now < 6) { s.on = false; s.say = 'Hit the planet'; } else if (now > 46 || now < 0) { s.on = false; s.say = 'Gone out of range'; } else if (s.th >= 2 * Math.PI) { s.th = 2 * Math.PI; s.t = orbit(s).T; s.on = false; s.say = 'One orbit done'; }
      }
    },
    draw: (k, s) => {
      const cx = 215, cy = 225, px = 9.3, at = th => { const d = reach(s, th) * px; return [cx - d * Math.cos(th), cy - d * Math.sin(th)]; };
      k.scale(cx, cy, 46 * px, 0, 46, { step: 1, big: 10, body: null }); k.circle(cx, cy, 6 * px, { fill: '#7fa7c9' }); k.text('Planet', cx, cy, { align: 'center' });
      k.inside(0, 0, 650, 450, () => k.poly(Array.from({ length: 101 }, (_, i) => at((s.th * i) / 100)), { color: k.C.blue, dash: [5, 5] }));
      if (s.say !== 'Gone out of range') k.circle(...at(s.th), 7, { fill: k.C.red }); k.label('Launch point', 100, 420, cx - 10 * px - 2, cy + 10, { align: 'left' });
      k.text('Distance scale, 1000 km', 632, cy - 16, { size: 15, align: 'right' });
      k.digital(720, 90, s.t.toFixed(2), 'h', { width: 130 }); k.text(s.say, 720, 130, { align: 'center' });
      if (s.say === 'One orbit done') { k.eyepiece(722, 330, 66, reach(s, Math.PI)); k.text('Far side', 722, 246, { align: 'center' }); }
    },
    columns: [
      { key: 'v', label: 'Launch speed', unit: 'km/s', from: s => s.v },
      { key: 'r2', label: 'Far side r₂', unit: '10³ km', read: s => round(reach(s, Math.PI), 1), tol: 0.1, when: s => s.say === 'One orbit done' || 'Launch the satellite and let it complete one orbit. Change the speed if it hits the planet or goes out of range.' },
      { key: 'T', label: 'Period T', unit: 'h', read: s => round(s.t), tol: 0.01 },
      { key: 'a', label: 'a = (10 + r₂)/2', unit: '10³ km', calc: q => (10 + q.r2) / 2, dp: 2 },
      { key: 'a3', label: 'a³', unit: '10⁹ km³', calc: q => ((10 + q.r2) / 2) ** 3, dp: 0 },
      { key: 'T2', label: 'T²', unit: 'h²', calc: q => q.T ** 2, dp: 2 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'a3', y: 'T2', fit: 'origin' },
    results: [
      { ask: 'Mass of the planet', unit: '10²⁴ kg', from: (rows, line) => (4 * Math.PI ** 2) / line.m / GRAV, true: s => s.M, tol: 0.03 },
      { ask: 'Escape speed from the launch point', unit: 'km/s', from: (rows, line) => Math.sqrt((8 * Math.PI ** 2) / line.m / 10) / 3.6, true: s => Math.sqrt((2 * GRAV * s.M) / 10) / 3.6, tol: 0.02 },
      { ask: 'If r₂ is twice r₁, the speed at the far side is', pick: ['Half the launch speed', 'The same', '1/√2 of the launch speed', 'Twice the launch speed'], answer: () => 'Half the launch speed' },
    ],
    why: 'T² depends only on a, not on how stretched the orbit is. The slope 4π²/(GM) gives the mass of the planet, and in the same way we know the mass of the Sun. At the escape speed the total energy is zero, so the orbit never closes.',
    trials: [6.5, 6.7, 6.9, 7.1, 7.3].map(v => ({ set: { v }, do: ['Launch'], wait: 6 })),
    viva: [
      ['Why does the satellite move slowest at the far side?', 'Its angular momentum mvr stays the same, so v is least where r is greatest.'],
      ['Does the mass of the satellite change the period?', 'No. It cancels, because gravity and inertia are both proportional to it.'],
      ['How is the escape speed related to the speed in a circular orbit at the same distance?', 'It is √2 times as large.'],
    ],
    problems: [
      r => {
        const c = r([2, 3, 4, 5, 8]), R = 6400, a = R * (1 - (c / (c + 1)) ** 2);
        return { q: `At a height of R/${c} above the ground a body has a certain weight. At what depth below the ground does it have the same weight? Take the Earth as a uniform sphere of radius R = 6400 km.`, a, unit: 'km', tol: 0.01, how: `At height h, g' = g/(1 + h/R)² = g × (${c}/${c + 1})² = ${n((c / (c + 1)) ** 2)}g. At depth d, g' = g(1 − d/R). So d = R(1 − ${n((c / (c + 1)) ** 2)}) = ${n(a)} km. The formula g(1 − 2h/R) must not be used here, because h is not small.` };
      },
      r => {
        const m = r(200, 800, 100), p = r([2, 2.5]), q = r([3, 4, 6]), a = (m * G * 6.4e6 * (1 / p - 1 / q)) / 2e9;
        return { q: `A ${m} kg satellite moves in a circle of radius ${p}R round the Earth. How much energy is needed to move it to a circle of radius ${q}R? Take R = 6400 km and g = 9.8 m/s² at the surface.`, a, unit: 'GJ', tol: 0.01, how: `In a circular orbit the total energy is −GMm/(2r), and GM = gR². The energy needed is (mgR/2)(1/${p} − 1/${q}). Here mgR/2 = ${n((m * G * 6.4e6) / 2e9)} GJ and the bracket is ${n(1 / p - 1 / q)}, so the energy is ${n(a)} GJ.` };
      },
      r => {
        const R = r(3000, 7000, 500), [deg, c, z] = r([[60, '0.5', '3/4'], [53, '0.6', '0.64'], [37, '0.8', '0.36']]), a = R * +c;
        return { q: `A shell is fired from the surface of an airless planet of radius ${R} km with speed √(gR), at ${deg}° to the vertical (cos ${deg}° = ${c}). Here g is the value at the surface. Find the greatest height it reaches. The planet does not turn.`, a, unit: 'km', tol: 0.01, how: `Gravity gets weaker with height, so use energy and angular momentum. At the highest point, at distance r from the centre, the velocity u is at right angles to r. Angular momentum: ur = √(gR) × R sin θ. Energy: ½gR − gR = ½u² − gR²/r. Put u in and multiply by 2r²/(gR): r² − 2Rr + R² sin²θ = 0, with sin²θ = ${z}. The larger root is r = R(1 + cos θ). The height is R cos θ = ${R} × ${c} = ${n(a)} km.` };
      },
    ],
  },
  {
    id: 'jp1-7',
    aim: 'Predict the depth of the hole that sends a water jet farthest from a tank on a stand, and find how much slower a real jet is than the ideal one.',
    needs: ['Tall tank with a row of holes in its side', 'Stand', 'Tap and overflow that keep the water level fixed', 'Floor scale in cm with a magnifier'],
    idea: 'An ideal jet at depth h leaves with v = √(2gh). A real jet has v = C√(2gh), where C is a little less than 1. If the water surface is H above the floor, the jet lands at x = 2C√(h(H − h)). So x²/h = 4C²(H − h), which is a straight line in h.',
    steps: ['Open a hole and note its depth h below the water surface.', 'Read where the jet lands, using the magnifier.', 'Repeat for at least six depths.', 'From the graph find H and C. The line reaches zero at h = H.', 'Predict the depth that gives the longest jet, then test that depth and the ones next to it.'],
    care: ['H is measured from the floor to the water surface, so it includes the stand.', 'Keep the level steady with the tap. If it falls, every jet changes.'],
    setup: r => ({ h: 10, H: 60 + r(10, 30, 1), cv: r(0.9, 0.98, 0.01) }),
    controls: [{ key: 'h', label: 'Depth of the hole', min: 5, max: 60, step: 1, unit: 'cm' }],
    draw: (k, s) => {
      const px = 3.9, Y = q => 400 - q * px, x = landing(s), yh = Y(s.H - s.h);
      k.line(0, 400, 800, 400); k.rect(60, Y(s.H - 60) + 6, 140, (s.H - 60) * px - 6, { fill: k.C.wood }); k.rect(60, Y(s.H), 140, 60 * px, { fill: k.C.water, color: null });
      k.poly([[60, Y(s.H) - 18], [60, Y(s.H - 60)], [200, Y(s.H - 60)], [200, Y(s.H) - 18]], { w: 4 });
      for (let d = 5; d <= 60; d += 5) k.circle(200, Y(s.H - d), 2.5, { fill: k.C.lead, color: null });
      k.poly(Array.from({ length: 41 }, (_, i) => [200 + (x * px * i) / 40, yh + (400 - yh) * (i / 40) ** 2]), { color: k.C.blue, w: 4 });
      k.line(52, Y(s.H), 52, yh, { color: k.C.red }); k.text('h', 38, (Y(s.H) + yh) / 2, { color: k.C.red, align: 'center' });
      k.scale(200, 402, 100 * px, 0, 100, { step: 1, big: 10 }); k.label('Stand', 32, 380, 62, 396, { align: 'center' }); k.label('Water kept at this level', 260, 26, 190, Y(s.H));
      k.eyepiece(700, 150, 78, x); k.text('Floor scale (cm)', 700, 246, { align: 'center' });
    },
    columns: [
      { key: 'h', label: 'Depth h', unit: 'cm', from: s => s.h },
      { key: 'x', label: 'Jet lands at x', unit: 'cm', read: s => round(landing(s), 1), tol: 0.1 },
      { key: 'y', label: 'x²/h', unit: 'cm', calc: q => q.x ** 2 / q.h, dp: 1 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'h', y: 'y', fit: 'line' },
    results: [
      { ask: 'Height H of the water surface above the floor', unit: 'cm', from: (rows, line) => -line.c / line.m, true: s => s.H, tol: 0.02 },
      { ask: 'C, the real speed divided by √(2gh)', unit: '', from: (rows, line) => Math.sqrt(-line.m) / 2, true: s => s.cv, tol: 0.02 },
      { ask: 'Depth of the hole for the longest jet', unit: 'cm', from: (rows, line) => -line.c / line.m / 2, true: s => s.H / 2, tol: 0.02 },
      { ask: 'If C were smaller, the best depth would be', pick: ['Larger', 'Smaller', 'The same'], answer: () => 'The same' },
    ],
    why: 'A deep hole gives a fast jet but little time to fall. A shallow hole gives time but little speed. The product h(H − h) is greatest at h = H/2, half the height from the floor to the surface and not half the depth of the tank. Holes at depths h and H − h reach the same point.',
    trials: [10, 20, 30, 40, 50, 60].map(h => ({ set: { h } })),
    viva: [
      ['Why is the real jet slower than √(2gh)?', 'Friction inside the water and at the edge of the hole turns a little energy into heat.'],
      ['Why does the speed not depend on the density of the liquid?', 'A denser liquid has more pressure, but it also has more mass to move. The density cancels.'],
      ['When is the lowest hole of the tank the best one?', 'When the stand is as high as the water is deep, or higher. Then H/2 is at or below the bottom of the tank.'],
    ],
    problems: [
      r => {
        const p = r(1, 3, 0.5), q = r(1, 3, 0.5), A = r([0.5, 1, 2]), W = r(40, 120, 10), a = (W * (p / 200 + q / 120)) / A;
        return { q: `A steel wire ${p} m long (Y = 200 GPa) is joined end to end with a copper wire ${q} m long (Y = 120 GPa). Both have a cross-section of ${A} mm². They hang from a hook and carry a load of ${W} N. Find the total extension.`, a, unit: 'mm', tol: 0.01, how: `Both wires carry the same force ${W} N, and ΔL = FL/(AY). Steel: ${W} × ${p}/(${A} × 10⁻⁶ × 200 × 10⁹) = ${n((W * p) / 200 / A)} mm. Copper: ${W} × ${q}/(${A} × 10⁻⁶ × 120 × 10⁹) = ${n((W * q) / 120 / A)} mm. The total is ${n(a)} mm.` };
      },
      r => {
        const N = r([8, 27, 64, 125]), d = r(0.5, 2, 0.5), S = 0.48, c = Math.round(Math.cbrt(N)), a = 4 * Math.PI * d * d * S * (N - c * c);
        return { q: `${N} mercury drops, each of radius ${d} mm, join to form one drop. The surface tension of mercury is ${S} N/m. How much energy is released?`, a, unit: 'μJ', tol: 0.01, how: `The volume stays the same, so the large radius is ∛${N} × ${d} = ${c * d} mm. The surface area falls from ${N} × 4πr² to ${c * c} × 4πr². The energy released is S × 4πr²(${N} − ${c * c}) = ${S} × ${n(4 * Math.PI * d * d)} mm² × ${N - c * c} = ${n(a)} μJ.` };
      },
      r => {
        const o = r(0.3, 0.8, 0.1), w = r(0.4, 1, 0.1), A = r(20, 50, 5), m = 20 + 200 * w + 160 * o, h = w + 0.8 * o, a = (0.2 * A * h) / m;
        return { q: `A 20 kg tank with a base of 0.20 m² stands on a rough floor. It holds ${w} m of water with ${o} m of oil (density 800 kg/m³) on top. A small hole of ${A} cm² is opened in the side, at the bottom. Find the least coefficient of friction that keeps the tank from sliding just after the hole is opened.`, a, unit: '', tol: 0.02, how: `Bernoulli's equation from the top of the oil to the jet: ½ρv² = ρg × ${w} + 800g × ${o}, so v² = 2g × ${n(h)} with ρ = 1000 kg/m³. The jet carries away momentum ρAv² each second, so it pushes the tank back with F = 2ρAg × ${n(h)}. The total mass is 20 + 0.2 × (1000 × ${w} + 800 × ${o}) = ${n(m)} kg. The tank stays if F ≤ μmg, so μ = 2 × 1000 × ${n(A / 1e4)} × ${n(h)}/${n(m)} = ${n(a)}.` };
      },
    ],
  },
  {
    id: 'jp1-8',
    aim: 'Take a gas engine round its cycle, find out what kind of gas is inside, and predict the efficiency.',
    needs: ['Cylinder with a piston, a volume scale and a pressure sensor', 'Removable insulation', 'Electric heater with a known energy', 'Cold block', 'P-V screen'],
    idea: 'The cycle has four strokes. A to B: squeeze with no heat flow. B to C: heat at fixed volume. C to D: expand with no heat flow. D to A: cool at fixed volume. With no heat flow PVᵞ stays the same, so γ = ln(P_B/P_A)/ln(V_A/V_B). The efficiency is 1 − 1/r^(γ−1), where r = V_A/V_B.',
    steps: ['Set the compression ratio and the heat, and leave them fixed for one whole cycle.', 'At corner A read the volume and the pressure.', 'Press Next stroke and read both again at B, C and D.', 'Use A and B to find γ. Compare it with 5/3, 7/5 and 4/3.', 'Work out the efficiency and the heat thrown out. Check that the area of the loop agrees with your work.'],
    care: ['Pressures are total pressures, not pressures above the atmosphere.', 'The strokes are taken as smooth and free of friction. A real engine does much worse than this.', 'The hot cylinder can burn you. Let it cool before you touch it.'],
    setup: r => ({ ratio: 5, heat: 200, V: r(480, 560, 10), gas: r(Object.keys(gases)), i: 0, u: 0, on: false }),
    controls: [
      { key: 'ratio', label: 'Compression ratio r', min: 4, max: 8, step: 1 },
      { key: 'heat', label: 'Heat given from B to C', min: 100, max: 300, step: 20, unit: 'J' },
      { label: 'Next stroke', act: s => { s.on = true; s.u = 0; }, when: s => !s.on },
    ],
    change: s => { s.i = s.u = 0; s.on = false; },
    tick: (s, dt) => { if (!s.on) return; s.u += dt / 1.5; if (s.u >= 1) { s.u = 0; s.i++; s.on = false; } },
    draw: (k, s) => {
      const [P, V] = stroke(s, s.i, s.u), px = 0.62, x = 50 + V * px, most = corners(s)[2][0] * 1.08, ten = 10 ** Math.floor(Math.log10(most)), ymax = (Math.ceil((most / ten) * 2) / 2) * ten;
      const heating = s.on && s.i % 4 === 1, cooling = s.on && s.i % 4 === 3;
      k.rect(50, 262, V * px, 70, { fill: heating ? '#f3c6a5' : '#dbe8ef', color: null }); k.poly([[430, 260], [50, 260], [50, 334], [430, 334]], { w: 4 });
      k.rect(x, 262, 14, 70, { fill: k.C.metal }); k.rect(x + 14, 291, 440 - x, 12, { fill: k.C.metal });
      k.scale(50, 340, 600 * px, 0, 600, { step: 20, big: 100 }); k.text('Volume scale (cm³)', 236, 392, { align: 'center', size: 15 });
      k.eyepiece(120, 120, 72, V, { step: 1 }); k.text('Volume (cm³)', 120, 24, { align: 'center' });
      k.digital(310, 100, P.toFixed(0), 'kPa', { width: 140 }); k.text('Pressure', 310, 62, { align: 'center' });
      k.text(s.on ? ['Squeezing, insulated', 'Heating, piston locked', 'Expanding, insulated', 'Cooling, piston locked'][s.i % 4] : `At corner ${'ABCD'[s.i % 4]}`, 310, 160, { align: 'center', bold: true });
      if (heating) k.flame(30, 340, 50); if (cooling) k.rect(18, 262, 24, 70, { fill: '#9fd3ee' });
      const g = k.graph(530, 60, 240, 300, { xmin: 0, xmax: 600, ymin: 0, ymax, nx: 3, xlabel: 'V (cm³)', ylabel: 'P (kPa)' }), path = [];
      for (let j = Math.max(0, s.i - 4); j <= s.i; j++) for (let q = 0, end = j < s.i ? 20 : Math.round(20 * s.u); q <= end; q++) { const [a, b] = stroke(s, j, q / 20); path.push([b, a]); }
      g.line(path); g.dot(V, P);
    },
    columns: [
      { key: 'at', label: 'Corner', from: s => 'ABCD'[s.i % 4] },
      { key: 'heat', label: 'Heat B to C', unit: 'J', from: s => s.heat },
      { key: 'V', label: 'Volume V', unit: 'cm³', read: s => round(corners(s)[s.i % 4][1], 0), tol: 1, when: s => !s.on || 'Wait until the stroke is finished.' },
      { key: 'P', label: 'Pressure P', unit: 'kPa', read: s => round(corners(s)[s.i % 4][0], 0), tol: 1 },
      { key: 'PV', label: 'PV', unit: 'J', calc: q => (q.P * q.V) / 1000, dp: 1 },
    ],
    rows: 4,
    results: [
      { ask: 'γ of the gas', unit: '', from: gammaOf, true: s => gases[s.gas], tol: 0.02 },
      { ask: 'The gas is', pick: Object.keys(gases), answer: s => s.gas },
      { ask: 'Efficiency of the cycle', unit: '%', from: rows => 100 * (1 - wasted(rows)), true: s => 100 * (1 - s.ratio ** (1 - gases[s.gas])), tol: 0.03 },
      { ask: 'Heat thrown out from D to A', unit: 'J', from: rows => corner(rows, 'A').heat * wasted(rows), true: s => s.heat * s.ratio ** (1 - gases[s.gas]), tol: 0.03 },
    ],
    why: 'The area inside the loop is the work done in one cycle, and it equals the heat taken in minus the heat thrown out. The efficiency depends on the compression ratio and on γ, but not on how much heat you give. A gas with simple molecules has a larger γ and wastes less.',
    trials: [{ set: { ratio: 5, heat: 200 } }, ...[1, 2, 3].map(() => ({ do: ['Next stroke'], wait: 2 }))],
    viva: [
      ['Why does the pressure rise more than r times when you squeeze the gas?', 'No heat can leave, so the work done on the gas makes it hotter. The rise in temperature adds to the rise in pressure.'],
      ['How do you find the work from the P-V graph?', 'It is the area inside the loop. It is positive when the loop runs clockwise.'],
      ['Can this engine beat a Carnot engine working between the same highest and lowest temperatures?', 'No. No engine can, because here heat is taken in and given out over a range of temperatures.'],
    ],
    problems: [
      r => {
        const V = r(1, 4, 0.5), a1 = r([2, 3]), b = r([2, 3, 4]), W = 50 * V * (a1 + 1) * (b - 1), U = 150 * V * (a1 * b - 1), a = W + U;
        return { q: `A monatomic gas at 100 kPa and ${V} L goes along a straight line on the P-V graph to ${100 * a1} kPa and ${n(V * b)} L. How much heat does it take in?`, a, unit: 'J', tol: 0.01, how: `The work is the area under the line: ½(100 + ${100 * a1}) × ${n(V * (b - 1))} = ${n(W)} J, because 1 kPa × 1 L = 1 J. The change in internal energy is (3/2)(P₂V₂ − P₁V₁) = 1.5 × (${n(100 * a1 * V * b)} − ${n(100 * V)}) = ${n(U)} J. The heat is Q = ΔU + W = ${n(a)} J.` };
      },
      r => {
        const m = r(0.5, 2, 0.5), Tc = r([250, 255, 260, 265]), P = r([100, 150, 200]), Q = m * 334, W = (Q * (300 - Tc)) / Tc, a = (W * 1000) / P;
        return { q: `An ideal (Carnot) freezer keeps its inside at ${Tc} K in a room at 300 K. It turns ${m} kg of water at 0 °C into ice at 0 °C. Its motor supplies ${P} W. How long does this take? The latent heat of ice is 334 kJ/kg.`, a, unit: 's', tol: 0.01, how: `Heat to remove: Q = ${m} × 334 = ${n(Q)} kJ. For a Carnot freezer Q/W = T₂/(T₁ − T₂) = ${Tc}/${300 - Tc} = ${n(Tc / (300 - Tc))}. So W = ${n(W)} kJ. The time is ${n(W * 1000)}/${P} = ${n(a)} s.` };
      },
      r => {
        const c = r([2, 3, 4, 6]), [name, g, gs] = r([['monatomic', 5 / 3, '5/3'], ['diatomic', 7 / 5, '7/5']]), v = c ** (-1 / g), a = 300 * c * (2 - v);
        return { q: `A closed insulated cylinder is split into two equal parts by a piston that moves freely and lets no heat through. Each part holds the same amount of ${name} gas (γ = ${gs}) at 300 K and pressure P₀. The gas on the left is slowly heated until the pressure is ${c}P₀. Find the temperature on the left.`, a, unit: 'K', tol: 0.01, how: `The piston moves freely, so both sides end at ${c}P₀. The right side gets no heat, so PVᵞ stays the same there: V_right = V₀ × ${c}^(−1/γ) = ${n(v)}V₀. The total volume is fixed at 2V₀, so V_left = ${n(2 - v)}V₀. For the left side PV/T stays the same: T = 300 × ${c} × ${n(2 - v)} = ${n(a)} K.` };
      },
    ],
  },
  {
    id: 'jp1-9',
    aim: 'Measure the mean speed of gas molecules at different temperatures from the time they take to leak through a tiny hole, and name the gas.',
    needs: ['Bulb of volume 1.00 L filled with an unknown gas at 4 Pa', 'Hole of area 0.10 mm² that opens to a vacuum', 'Temperature bath', 'Pressure gauge', 'Stopwatch that stops when the pressure has halved'],
    idea: 'Molecules hit each unit of wall area at a rate of n v̄/4. At very low pressure each one that meets the hole goes straight out. So the pressure halves in t = 4V ln 2/(A v̄), which gives the mean speed v̄. Theory says v̄² = 8RT/(πM), so v̄² against T in kelvin is a straight line through zero.',
    steps: ['Set the temperature of the bath.', 'Open the hole. The stopwatch stops when the gauge has fallen from 4 Pa to 2 Pa.', 'Read the time. The table works out v̄.', 'Repeat for at least five temperatures.', 'Find the molar mass from the slope and name the gas. Then predict the rms speed at 127 °C.'],
    care: ['Use kelvin, not °C. The line passes through zero only in kelvin.', 'The method works only at low pressure, when molecules hit the hole one at a time and don\'t flow like a stream.'],
    setup: r => ({ T: 27, gas: r(Object.keys(molar)), t: 0, on: false, done: false, a: 0 }),
    controls: [
      { key: 'T', label: 'Bath temperature', min: -73, max: 327, step: 20, unit: '°C' },
      { label: 'Open the hole', act: s => { s.t = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.t = 0; s.on = s.done = false; },
    // The clock runs 20 times faster than real life.
    tick: (s, dt) => { s.a += dt * Math.sqrt((s.T + 273) / 300); if (!s.on) return; s.t += dt * 20; if (s.t >= halfTime(s)) { s.t = halfTime(s); s.on = false; s.done = true; } },
    draw: (k, s) => {
      const P = 4 * 0.5 ** (s.t / halfTime(s)), hot = (s.T + 73) / 400;
      k.bench(); k.rect(70, 110, 290, 290, { fill: hot > 0.5 ? '#f4d9c4' : '#d5e6f2', r: 6 }); k.circle(215, 250, 105, { fill: k.C.white, w: 3 });
      k.rect(318, 240, 150, 20, { fill: k.C.white }); k.line(319, 241, 319, s.on ? 246 : 259, { w: 5 }); if (s.on) k.line(319, 254, 319, 259, { w: 5 });
      for (let i = 0; i < Math.round(P * 10); i++) { const d = 92 * Math.sin(s.a * 2 + i * 1.7), q = i * 2.4; k.circle(215 + d * Math.cos(q), 250 + d * Math.sin(q), 3.5, { fill: k.C.blue, color: null }); }
      k.label('Tiny hole', 400, 200, 322, 238); k.text('To vacuum pump', 400, 282); k.text('Bath', 84, 130); k.text('Gas X', 100, 380);
      k.meter(480, 110, P, 5, 'Pa', { r: 72 }); k.clock(690, 100, s.t); k.text(s.done ? 'Pressure has halved' : s.on ? 'Leaking' : 'Hole closed', 690, 206, { align: 'center' });
    },
    columns: [
      { key: 'T', label: 'Bath', unit: '°C', from: s => s.T },
      { key: 't', label: 'Time to halve', unit: 's', read: s => round(s.t, 1), tol: 0.1, when: s => s.done || 'Open the hole and wait until the pressure has halved.' },
      { key: 'K', label: 'T', unit: 'K', calc: q => q.T + 273, dp: 0 },
      { key: 'v', label: 'Mean speed v̄', unit: 'm/s', calc: q => LEAK / q.t, dp: 0 },
      { key: 'v2', label: 'v̄²', unit: '10³ m²/s²', calc: q => (LEAK / q.t) ** 2 / 1000, dp: 1 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'K', y: 'v2', fit: 'origin' },
    results: [
      { ask: 'Molar mass of the gas', unit: 'g/mol', from: (rows, line) => (8 * 8.314) / (Math.PI * line.m), true: s => molar[s.gas], tol: 0.03 },
      { ask: 'The gas is', pick: Object.keys(molar), answer: s => s.gas },
      { ask: 'Rms speed of its molecules at 127 °C', unit: 'm/s', from: (rows, line) => Math.sqrt(((3 * Math.PI) / 8) * line.m * 1000 * 400), true: s => Math.sqrt((3 * 8.314 * 400) / (molar[s.gas] / 1000)), tol: 0.02 },
    ],
    why: 'The mean energy of a molecule depends only on temperature, so light molecules move faster. To double the speed you need four times the kelvin temperature. The rms speed √(3RT/M) is about 8.5% more than the mean speed √(8RT/(πM)), because fast molecules count more when you square.',
    trials: [-73, 27, 127, 227, 327].map(T => ({ set: { T }, do: ['Open the hole'], wait: 6 })),
    viva: [
      ['Why does a smell cross a room slowly if molecules move at hundreds of metres per second?', 'At normal pressure they collide billions of times a second, so they move along a zigzag path.'],
      ['Which of the three speeds is the smallest: most probable, mean or rms?', 'The most probable speed, √(2RT/M).'],
      ['Would a second gas in the bulb leak at the same rate?', 'Not unless it had the same molar mass. The rate goes as 1/√M, and this is used to separate gases.'],
    ],
    problems: [
      r => {
        const p = r(1, 4, 1), q = r(1, 4, 1), cv = (1.5 * p + 2.5 * q) / (p + q), a = 1 + 1 / cv;
        return { q: `${p} mol of helium is mixed with ${q} mol of oxygen. Find γ for the mixture. Oxygen molecules don't vibrate at this temperature.`, a, unit: '', tol: 0.005, how: `Add the energies, not the values of γ. Cv of the mixture = (${p} × 3/2 + ${q} × 5/2)R/${p + q} = ${n(cv)}R. Cp = Cv + R = ${n(cv + 1)}R. So γ = ${n(cv + 1)}/${n(cv)} = ${n(a)}.` };
      },
      r => {
        const T = r(280, 400, 20), P = r([1, 2, 5, 10]), d = r(0.25, 0.4, 0.05), a = (1.38e-23 * T * 1e6) / (Math.SQRT2 * Math.PI * (d * 1e-9) ** 2 * P * 1000);
        return { q: `Find the mean free path of molecules of diameter ${d} nm in a gas at ${T} K and ${P} kPa. Take k = 1.38 × 10⁻²³ J/K.`, a, unit: 'μm', tol: 0.02, how: `The number of molecules in a cubic metre is N = P/(kT) = ${n((P * 1000) / (1.38e-23 * T) / 1e23)} × 10²³. The mean free path is 1/(√2 π d² N). Here √2 π d² = ${n(Math.SQRT2 * Math.PI * d * d)} × 10⁻¹⁸ m². The path is ${n(a)} μm.` };
      },
      r => {
        const c = r([4, 8, 16, 32]), [name, g, gs] = r([['monatomic', 5 / 3, '5/3'], ['diatomic', 7 / 5, '7/5']]), a = c ** ((g + 1) / (2 * g));
        return { q: `A ${name} gas (γ = ${gs}) expands with no heat flow until its pressure is 1/${c} of the first value. By what factor does the mean time between collisions of a molecule grow?`, a, unit: 'times', tol: 0.01, how: `The mean free path is proportional to 1/N, that is to V. The speed is proportional to √T. So the time between collisions goes as V/√T. With no heat flow TV^(γ−1) stays the same, so √T goes as V^(−(γ−1)/2) and the time goes as V^((γ+1)/2). Also PVᵞ stays the same, so V grows ${c}^(1/γ) = ${n(c ** (1 / g))} times. The time grows ${n(c ** (1 / g))}^${n((g + 1) / 2)} = ${n(a)} times.` };
      },
    ],
  },
  {
    id: 'jp1-10',
    aim: 'Find the frequency of tuning fork X from beats, and predict how much wax will stop the beats.',
    needs: ['Tuning fork marked 256 Hz', 'Tuning fork X', 'Equal small pieces of wax', 'Microphone and screen that show loudness for 4 seconds'],
    idea: 'Two forks sounded together get loud and soft |f₁ − f₂| times each second. The number of beats alone gives two answers, 256 + b and 256 − b. Wax makes a fork heavier, so its frequency falls. The way the beats change tells you which answer is right.',
    steps: ['Strike both forks with no wax. Count the loud swells on the screen in 4 seconds.', 'Write down the two possible frequencies of fork X.', 'Put a few pieces of wax on fork X, strike again and count.', 'Do the same with wax on the 256 Hz fork.', 'Decide which answer is right. Then work out how many pieces will stop the beats, and on which fork. Test it.'],
    care: ['Count every loud swell, not the quiet gaps.', 'Add only a little wax at a time. With too much, the frequency passes the other fork and the beats grow again.', 'Each piece lowers either fork by the same amount. This is true only for small amounts of wax.'],
    setup: r => { const w = r([0.5, 0.25]); return { on: 'Fork X', wax: 0, w, b: w === 0.5 ? r([3, 4, 5]) : r([2, 3]), up: r([1, -1]), t: 0, go: false }; },
    controls: [
      { key: 'on', label: 'Wax goes on', options: ['Fork X', '256 Hz fork'] },
      { key: 'wax', label: 'Pieces of wax', min: 0, max: 12, step: 1 },
      { label: 'Strike both forks', act: s => { s.t = 0; s.go = true; }, when: s => !s.go },
    ],
    change: s => { s.t = 0; s.go = false; },
    tick: (s, dt) => { if (!s.go) return; s.t = Math.min(4, s.t + dt * 1.5); if (s.t === 4) s.go = false; },
    draw: (k, s) => {
      const fork = (x, name, wax) => {
        k.poly([[x - 20, 40], [x - 20, 120]], { w: 9, color: k.C.metal }); k.poly([[x + 20, 40], [x + 20, 120]], { w: 9, color: k.C.metal }); k.arc(x, 120, 20, 0, 180, { w: 9, color: k.C.metal }); k.line(x, 142, x, 190, { w: 9, color: k.C.metal });
        for (let i = 0; i < wax; i++) k.circle(x + (i % 2 ? 20 : -20), 44 + Math.floor(i / 2) * 12, 6, { fill: k.C.yellow, w: 1 });
        k.text(name, x + 44, 100);
      };
      fork(190, 'Fork X', s.on === 'Fork X' ? s.wax : 0); fork(480, '256 Hz', s.on === 'Fork X' ? 0 : s.wax);
      const b = beats(s), X = t => 60 + t * 170, loud = t => (b ? Math.abs(Math.sin(Math.PI * b * t)) : 1) * 62, last = Math.round(X(s.t) - 60), top = Array.from({ length: last + 1 }, (_, i) => [60 + i, 312 - loud(i / 170)]);
      k.rect(60, 240, 680, 144, { fill: k.C.white }); if (last > 0) k.poly([...top, ...top.map(([x, y]) => [x, 624 - y]).reverse()], { close: true, fill: '#9cc0e8', color: k.C.ink, w: 1 });
      for (let t = 0; t <= 4; t++) { k.line(X(t), 384, X(t), 392); k.text(t, X(t), 404, { align: 'center' }); }
      k.text('Time (s)', 400, 430, { align: 'center' }); k.text('Loudness', 60, 224);
    },
    columns: [
      { key: 'on', label: 'Wax on', from: s => s.on },
      { key: 'wax', label: 'Pieces', from: s => s.wax },
      { key: 'N', label: 'Loud swells in 4 s', read: s => Math.round(beats(s) * 4), tol: 0.4, when: s => s.t === 4 || 'Strike both forks and wait 4 seconds.' },
      { key: 'b', label: 'Beats per second', unit: 'Hz', calc: q => q.N / 4, dp: 2 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'wax', y: 'b', fit: 'none' },
    results: [
      { ask: 'Frequency of fork X without wax, minus 256 Hz (use a minus sign if X is lower)', unit: 'Hz', from: rows => { const q = waxed(rows); return q.sign * q.b; }, true: s => s.up * s.b, tol: 0.03 },
      { ask: 'To stop the beats, put wax on', pick: ['Fork X', '256 Hz fork'], answer: s => (s.up > 0 ? 'Fork X' : '256 Hz fork') },
      { ask: 'Pieces of wax that stop the beats', unit: 'pieces', from: rows => { const q = waxed(rows); return q.b / q.each; }, true: s => s.b / s.w, tol: 0.05 },
    ],
    why: 'If wax on fork X makes the beats slower, X was the higher fork. If the beats get faster, X was the lower one. When both frequencies are equal the sound is steady. Musicians tune strings by listening for the beats to disappear.',
    trials: [['Fork X', 0], ['Fork X', 2], ['Fork X', 4], ['256 Hz fork', 2], ['256 Hz fork', 4]].map(([on, wax]) => ({ set: { on, wax }, do: ['Strike both forks'], wait: 4 })),
    viva: [
      ['What would filing the prongs of fork X do?', 'It makes them lighter, so the frequency rises. That is the opposite of wax.'],
      ['Why can we not hear beats between 256 Hz and 300 Hz?', 'The loudness would change 44 times a second. The ear can\'t follow more than about 10 changes a second.'],
      ['Fork X is higher and you add a lot of wax. The beats are the same as before. How can that be?', 'The wax has taken X from b above the other fork to b below it. The number of beats does not show the sign.'],
    ],
    problems: [
      r => {
        const M = r(0.5, 2, 0.25), m = r(0.25, 1, 0.25), A = r(4, 12, 1), a = A * Math.sqrt(M / (M + m));
        return { q: `A ${M} kg block on a smooth table swings on a spring with an amplitude of ${A} cm. As it passes the middle, a ${m} kg lump of clay falls straight down on it and sticks. Find the new amplitude.`, a, unit: 'cm', tol: 0.01, how: `Momentum along the table is kept: ${M}v = ${n(M + m)}V. At the middle all the energy is kinetic, so ½kA² = ½Mv² before and ½kA'² = ½(M + m)V² after. Then A'/A = √(M/(M + m)) = √(${M}/${n(M + m)}) = ${n(a / A)}. So A' = ${n(a)} cm.` };
      },
      r => {
        const f = r(400, 800, 50), u = r(5, 20, 1), a = (2 * f * u) / (340 - u);
        return { q: `A car moves at ${u} m/s straight towards a cliff and sounds a ${f} Hz horn. How many beats does the driver hear each second between the horn and its echo? The speed of sound is 340 m/s.`, a, unit: 'beats per second', tol: 0.01, how: `The cliff receives f₁ = ${f} × 340/(340 − ${u}) = ${n((f * 340) / (340 - u), 5)} Hz. The driver moves towards the echo, so hears f₂ = f₁ × (340 + ${u})/340 = ${n((f * (340 + u)) / (340 - u), 5)} Hz. The beats are f₂ − ${f} = 2 × ${f} × ${u}/(340 − ${u}) = ${n(a)} each second.` };
      },
      r => {
        const Lp = r(0.3, 0.5, 0.05), Ls = r(0.3, 0.5, 0.05), mu = r([0.4, 0.5, 0.8]), b = r(3, 8, 1), up = r([1, -1]), fp = 255 / Lp, fs = fp - up * b, a = (mu / 1000) * (2 * Ls * fs) ** 2;
        return { q: `A pipe ${Lp} m long, closed at one end, sounds its first overtone. A string ${Ls} m long with a mass of ${mu} g per metre sounds its fundamental. Together they give ${b} beats per second. When the tension is raised slightly, the beats become ${up > 0 ? 'slower' : 'faster'}. Find the first tension. The speed of sound is 340 m/s. Leave out the end correction.`, a, unit: 'N', tol: 0.01, how: `A closed pipe has only odd harmonics, so its first overtone is 3v/(4L) = ${n(fp, 5)} Hz. More tension raises the string's frequency. The beats became ${up > 0 ? 'slower, so the string was below the pipe' : 'faster, so the string was above the pipe'}: f = ${n(fp, 5)} ${up > 0 ? '−' : '+'} ${b} = ${n(fs, 5)} Hz. For a string f = √(T/μ)/(2L), so T = μ(2Lf)² = ${n(mu / 1000)} × (${n(2 * Ls * fs, 5)})² = ${n(a)} N.` };
      },
    ],
  },
];
