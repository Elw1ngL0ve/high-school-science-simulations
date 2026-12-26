// JEE Main physics, units 11 to 20.
import { round } from '../src/engine.js';

const RAD = Math.PI / 180;
const avg = list => list.reduce((t, v) => t + v, 0) / list.length;
// Shortens a number for the worked solutions. Answers themselves are never rounded.
const n = (v, digits = 4) => String(+v.toPrecision(digits));

// Unit 11: field in N/C at x cm from A, positive to the right. A is +4 nC at 0, B is q nC at 100 cm.
const part = (q, d) => (9e4 * q * Math.sign(d)) / d ** 2;
const field = s => part(4, s.x) + part(s.q, s.x - 100);
const near = s => Math.min(Math.abs(s.x), Math.abs(s.x - 100)) < 8;
const zeroAt = q => 100 / (1 + Math.sign(q) * Math.sqrt(Math.abs(q) / 4));
const chargeB = rows => rows.reduce((a, b) => (Math.abs(b.EB) > Math.abs(a.EB) ? b : a)).q;

// Unit 12: voltage across R3 and the current that cell 2 gives. Cell 1 is 10 V with 4 Ω.
const volts = s => (2.5 + s.E / s.R) / (0.25 + 1 / s.R + 1 / s.R3);
const give = s => (s.E - volts(s)) / s.R;

// Unit 13: B = 0.40 mT, plates 4 cm long and 1 cm apart, screen 20 cm beyond them. Spot height in mm.
const EM = 1.76, REACH = 0.04 * 0.22, STOP = 0.01 * 4e-4;
const spot = s => (EM * 1e11 * REACH * (s.V / 0.01 - s.v * 1e7 * 4e-4) * 1000) / (s.v * 1e7) ** 2;
const beam = line => -line.c / line.m / STOP;

// Unit 14: L in H, C in μF, R in Ω, supply 10 V rms. Reactances and current in A.
const ohms = s => { const w = 2 * Math.PI * s.f, XL = w * s.L, XC = 1e6 / (w * s.C); return { XL, XC, I: 10 / Math.hypot(s.R, XL - XC) }; };
const peak = line => 1000 / Math.sqrt(line.m);
const best = rows => rows.reduce((a, b) => (b.I > a.I ? b : a));
const loss = rows => { const q = best(rows); return (1000 * Math.sqrt(100 - (q.VL - q.VC) ** 2)) / q.I; };
const coil = rows => avg(rows.map(q => q.VL / (q.I / 1000) / (2 * Math.PI * q.f)));

// Unit 15: lengths in cm, f in GHz. The plate is at s.plate. A minimum forms there and then every half wavelength.
const wave = s => 29.98 / s.f / (s.medium === 'Air' ? 1 : s.n);
const pointer = (s, i) => s.plate + ((1 + i * s.N) * wave(s)) / 2;
const speed = (rows, air) => avg(rows.filter(q => (q.medium === 'Air') === air).map(q => q.v));

// Unit 16: slits 0.50 mm apart, film 8.0 μm thick. Places on the screen in mm.
const fringe = s => (s.nm * 1e-6 * s.D * 10) / 0.5;
const centre = s => s.zero + (s.film === 'None' ? 0 : ((s.n - 1) * 0.008 * s.D * 10) / 0.5);
const tint = nm => (nm < 565 ? '#3fd06a' : nm < 590 ? '#f0dc3a' : nm < 620 ? '#f59a2e' : '#ee4035');
const index = rows => { const zero = avg(rows.filter(q => q.film === 'None').map(q => q.x0)); return 1 + avg(rows.filter(q => q.film !== 'None').map(q => ((q.x0 - zero) * 0.5) / (0.008 * q.D * 10))); };

// Unit 17: photon energy is 1239.84/λ in eV with λ in nm.
const works = { Caesium: 2.14, Potassium: 2.3, Sodium: 2.75 };
const lamps = { '254 nm': '#8a5fd0', '313 nm': '#8a5fd0', '365 nm': '#8a5fd0', '405 nm': '#6a35c9', '436 nm': '#2f55d0', '546 nm': '#2fae4f', '633 nm': '#d8322f' };
const stopping = s => Math.max(0, 1239.84 / parseInt(s.lamp) - works[s.metal]);
const current = s => { const V = stopping(s); return V && s.V < V ? (s.light === 'Bright' ? 42 : 18) * (1 - s.V / V) ** 2 : 0; };

// Unit 18: a fresh sample gives 3000 net counts in its first 10 s. Real counts scatter, so each one is a little off.
const scatter = (s, mean) => Math.round(mean + Math.sqrt(mean) * s.r(-1, 1));

// Unit 19: inputs and outputs are 0 or 1. NANDS is how many NAND gates are needed to build each gate.
const gates = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b) };
const NANDS = { AND: 2, OR: 3, NAND: 1, NOR: 4, XOR: 4, XNOR: 5 };
const middle = s => gates[s.X](+s.A, +s.B), last = s => gates[s.Y](middle(s), +s.C);
const firstGate = rows => Object.keys(gates).find(g => rows.every(q => gates[g](+q.A, +q.B) === q.P));

// Unit 20: readings in mm. Place 0 is closed jaws, so it shows the zero error alone.
const places = ['Nothing, jaws closed', 'Pin, place 1', 'Pin, place 2', 'Pin, place 3'];
const callipers = s => round((s.place === places[0] ? 0 : s.L) + s.vz, 1);
const gauge = s => round([0, s.d, s.d + 0.02, s.d - 0.02][places.indexOf(s.place)] + s.sz);
const fixed = (rows, key) => avg(rows.filter(q => q.place !== places[0]).map(q => q[key])) - (rows.find(q => q.place === places[0])?.[key] ?? NaN);
// Enough millimetre marks to show the vernier, ending where the last number can't touch the word "cm".
const marks = v => { let c = 15; while ([0, 1, 9].includes((Math.max(0, Math.floor(v) - 3) + c) % 10)) c++; return c; };

export default [
  {
    id: 'jp2-1',
    aim: 'Find a hidden charge from field readings, then predict the point where the field of two charges is zero.',
    needs: ['Ball A with a charge of +4.0 nC', 'Ball B with a hidden charge', 'Rail with a scale in cm, A at 0 and B at 100', 'Field meter that slides along the rail'],
    idea: 'The field of a point charge is E = kq/r², with k = 9 × 10⁹ N m²/C². Fields add with their directions, so along the rail we use plus for right and minus for left. Subtract the field of A from the reading and you have the field of B alone. At the null point the two fields are equal and opposite.',
    steps: ['Move the field meter along the rail and read the field, with its sign.', 'Take readings on both sides of ball B. The table takes away the field of A.', 'Find the charge on B, with its sign.', 'Decide in which region the null point must lie. Then calculate its place.', 'Move the meter there to test it. The reading should be close to zero.'],
    care: ['Do not bring the meter within 8 cm of a ball. The field is too strong for it.', 'The balls are treated as point charges, and the rail and the bench are assumed not to disturb the field.'],
    setup: r => ({ x: 50, q: r([1, 2, 6, 9, 16, -0.5, -1, -16, -25]) }),
    controls: [{ key: 'x', label: 'Position of the meter', min: -140, max: 240, step: 1, unit: 'cm' }],
    draw: (k, s) => {
      const X = q => 300 + q * 2, E = field(s), size = near(s) ? 0 : Math.min(70, 16 + 12 * Math.log10(1 + Math.abs(E)));
      k.bench(); k.scale(20, 300, 760, -140, 240, { step: 10, big: 20 }); k.text('Rail scale (cm)', 400, 356, { align: 'center' });
      for (const [x, name, fill] of [[0, 'A  +4.0 nC', '#f0b9a8'], [100, 'B  charge ?', '#c9c3e6']]) { k.rect(X(x) - 3, 266, 6, 34, { fill: k.C.metal }); k.circle(X(x), 250, 17, { fill }); k.text(name, X(x), 176, { align: 'center' }); k.line(X(x), 188, X(x), 230, { w: 1, color: k.C.soft }); }
      k.rect(X(s.x) - 6, 240, 12, 60, { fill: k.C.green, w: 1.5 });
      if (size && Math.abs(E) > 0.5) k.arrow(X(s.x), 220, X(s.x) + Math.sign(E) * size, 220, { color: k.C.red, w: 3 });
      k.digital(400, 80, near(s) ? 'Too close' : (E > 0 ? '+' : '') + E.toFixed(1), near(s) ? '' : 'N/C', { width: 190 }); k.text('Field meter, plus is to the right', 400, 34, { align: 'center' });
    },
    columns: [
      { key: 'x', label: 'Position x', unit: 'cm', from: s => s.x },
      { key: 'E', label: 'Field E', unit: 'N/C', read: s => round(field(s), 1), tol: 0.1, when: s => !near(s) || 'The meter is too close to a ball. Move it away.' },
      { key: 'EA', label: 'Field of A', unit: 'N/C', calc: q => part(4, q.x), dp: 1 },
      { key: 'EB', label: 'Field of B', unit: 'N/C', calc: q => q.E - part(4, q.x), dp: 1 },
      { key: 'q', label: 'Charge of B', unit: 'nC', calc: q => (q.E - part(4, q.x)) / part(1, q.x - 100), dp: 2 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Charge on B, with its sign', unit: 'nC', from: chargeB, true: s => s.q, tol: 0.03 },
      { ask: 'Position of the null point on the rail', unit: 'cm', from: rows => zeroAt(chargeB(rows)), true: s => zeroAt(s.q), tol: 0.03 },
      { ask: 'Is the potential also zero at the null point?', pick: ['Yes', 'No'], answer: () => 'No' },
    ],
    why: 'With like charges the null point lies between them, nearer the smaller one. With opposite charges the fields between them point the same way, so the null point lies outside, on the side of the smaller charge. Zero field does not mean zero potential: E is the slope of V, not its value.',
    trials: [50, 75, 130, 160].map(x => ({ set: { x } })),
    viva: [
      ['Why can there be no null point between a positive and a negative charge?', 'Between them both fields point from the positive charge to the negative one, so they add.'],
      ['Is a charge placed at the null point in stable equilibrium?', 'No. If it is stable along the line, it is unstable across the line. No arrangement of fixed charges alone can hold a charge in place.'],
      ['Where is the null point if the charges are equal and opposite?', 'There is none on the line at any finite distance.'],
    ],
    problems: [
      r => {
        const N = r([8, 27, 64, 125]), V = r(2, 12, 1), c = Math.round(Math.cbrt(N)), a = V * c * c;
        return { q: `${N} equal charged drops, each at a potential of ${V} V, join to make one drop. Find the potential of the large drop.`, a, unit: 'V', tol: 0.01, how: `The volume adds up, so the large radius is R = ∛${N} r = ${c}r. The charge adds up too: Q = ${N}q. The potential is kQ/R = (${N}/${c}) × kq/r = ${c * c} × ${V} = ${a} V.` };
      },
      r => {
        const C = r(2, 10, 1), V = r(100, 400, 50), D = r(2, 6, 1), K = r([2, 3, 4, 5]), F = K * D, a = (0.5e-3 * C * F * V * V) / (C + F);
        return { q: `A ${C} μF capacitor is charged to ${V} V and taken off the battery. It is then joined to an uncharged capacitor that would be ${D} μF with air, but is filled with a material of dielectric constant ${K}. How much energy is lost as heat and sparks?`, a, unit: 'mJ', tol: 0.01, how: `The second capacitor is ${K} × ${D} = ${F} μF. The charge is shared, so the common voltage is ${C} × ${V}/(${C} + ${F}) = ${n((C * V) / (C + F))} V. Energy before: ½ × ${C} × 10⁻⁶ × ${V}² = ${n(0.5e-3 * C * V * V)} mJ. Energy after: ½ × ${C + F} × 10⁻⁶ × ${n((C * V) / (C + F))}² = ${n((0.5e-3 * C * C * V * V) / (C + F))} mJ. The loss is ${n(a)} mJ.` };
      },
      r => {
        const Q = r(1, 5, 1), q = r(1, 4, 1), d = r(10, 40, 5), m = r(1, 5, 1), U = (18 * Q * q) / d / Math.sqrt(1.5) / 10, a = Math.sqrt((2 * U) / (m / 1000));
        return { q: `Two fixed charges of +${Q} μC each are ${2 * d} cm apart. A particle of mass ${m} g and charge +${q} μC is let go from rest on the line that cuts the space between them into equal halves at right angles, at the point where the force on it is greatest. Find its speed when it is very far away. Leave out gravity.`, a, unit: 'm/s', tol: 0.01, how: `Let each charge be a = ${d} cm from the middle, and let the particle be at x from the middle. The force is F = 2kQqx/(x² + a²)^(3/2). It is greatest when dF/dx = 0, which gives x² + a² = 3x², so x = a/√2. The distance to each charge is then a√(3/2) = ${n(d * Math.sqrt(1.5))} cm. The potential energy is 2kQq/r = 2 × 9 × 10⁹ × ${Q} × ${q} × 10⁻¹²/${n((d * Math.sqrt(1.5)) / 100)} = ${n(U)} J. All of it becomes ½mv², so v = √(2 × ${n(U)}/${m / 1000}) = ${n(a)} m/s.` };
      },
    ],
  },
  {
    id: 'jp2-2',
    aim: 'Find the emf and resistance of a hidden cell from one graph, and predict the load at which it gives no current.',
    needs: ['Cell 1 of emf 10 V with a 4 Ω resistor R₁', 'Cell 2 of hidden emf E₂ with a hidden resistor R₂', 'Resistance box R₃ shared by both cells', 'Dial voltmeter across R₃', 'Digital ammeter in the branch of cell 2'],
    idea: 'By the junction rule I₃ = I₁ + I₂. By the loop rule the voltage across R₃ is V = 10 − 4I₁ and also V = E₂ − I₂R₂. So a graph of V against I₂ is a straight line of slope −R₂ that cuts the axis at E₂.',
    steps: ['Set R₃ on the resistance box.', 'Read the voltmeter and the ammeter. A minus sign means current is pushed backward through cell 2.', 'Repeat for at least six values of R₃, from small to large.', 'Find E₂ and R₂ from the graph.', 'Work out the R₃ at which cell 2 gives no current. Set the box to the nearest value and test it.'],
    care: ['The voltmeter is ideal and takes no current. The hidden R₂ includes the inside resistance of cell 2.', 'Do not leave R₃ small for long. The resistors get warm and their resistance changes.'],
    setup: r => ({ R3: 10, E: r(4, 7.5, 0.5), R: r(2, 6, 0.5) }),
    controls: [{ key: 'R3', label: 'Resistance box R₃', min: 1, max: 40, step: 1, unit: 'Ω' }],
    draw: (k, s) => {
      k.wire([[60, 300], [60, 70], [520, 70], [520, 300], [60, 300]]); k.wire([[270, 70], [270, 300]]);
      k.wire([[270, 70], [270, 18], [794, 18], [794, 330], [788, 330]]); k.wire([[270, 300], [270, 350], [540, 350], [540, 330], [562, 330]]);
      k.circle(270, 70, 5, { fill: k.C.lead }); k.circle(270, 300, 5, { fill: k.C.lead });
      k.cell(165, 300, '10 V'); k.resistor(165, 70, 'R₁ = 4 Ω'); k.cell(350, 70, 'E₂'); k.resistor(450, 70, 'R₂');
      k.rect(255, 140, 30, 90, { fill: k.C.wood }); k.text('R₃', 298, 185); k.text('Resistance box', 238, 185, { align: 'right' });
      k.digital(520, 185, give(s).toFixed(2), 'A', { width: 118 }); k.text('I₂', 440, 185); k.text('Plus means cell 2 gives current', 420, 270, { align: 'center', size: 15 });
      k.meter(675, 330, volts(s), 10, 'V', { r: 99, sub: 10 }); k.text('Voltmeter across R₃', 675, 226, { align: 'center' });
    },
    columns: [
      { key: 'R3', label: 'R₃', unit: 'Ω', from: s => s.R3 },
      { key: 'V', label: 'Voltage V', unit: 'V', read: s => round(volts(s), 1), tol: 0.1 },
      { key: 'I2', label: 'Current I₂', unit: 'A', read: s => round(give(s)), tol: 0.01 },
      { key: 'I1', label: 'I₁ = (10 − V)/4', unit: 'A', calc: q => (10 - q.V) / 4, dp: 2 },
      { key: 'I3', label: 'I₃ = I₁ + I₂', unit: 'A', calc: q => (10 - q.V) / 4 + q.I2, dp: 2 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'I2', y: 'V', fit: 'line' },
    results: [
      { ask: 'Emf E₂ of cell 2', unit: 'V', from: (rows, line) => line.c, true: s => s.E, tol: 0.03 },
      { ask: 'Resistance R₂', unit: 'Ω', from: (rows, line) => -line.m, true: s => s.R, tol: 0.05 },
      { ask: 'R₃ at which cell 2 gives no current', unit: 'Ω', from: (rows, line) => (4 * line.c) / (10 - line.c), true: s => (4 * s.E) / (10 - s.E), tol: 0.06 },
      { ask: 'With R₃ larger than that, cell 2 is', pick: ['Charged by cell 1', 'Giving current', 'Doing nothing'], answer: () => 'Charged by cell 1' },
    ],
    why: 'When V equals E₂ there is no voltage left across R₂, so I₂ is zero and cell 1 feeds R₃ alone. This does not depend on R₂ at all. A potentiometer uses the same idea to measure an emf without taking any current from the cell.',
    trials: [1, 2, 4, 8, 16, 40].map(R3 => ({ set: { R3 } })),
    viva: [
      ['Which law of nature is behind the junction rule?', 'Charge is conserved. As much charge leaves a junction each second as enters it.'],
      ['What stays conserved in the loop rule?', 'Energy. A charge that goes once round a loop comes back to the same potential.'],
      ['How can you check your table with V, I₃ and R₃?', 'V should equal I₃R₃ in every row.'],
    ],
    problems: [
      r => {
        const Gm = r(20, 100, 10), i = r([1, 2, 5]), V = r([5, 10, 20]), a = (1000 * V) / i - Gm;
        return { q: `A galvanometer of resistance ${Gm} Ω reads full scale at ${i} mA. What resistance in series turns it into a voltmeter that reads up to ${V} V?`, a, unit: 'Ω', tol: 0.001, how: `At full scale ${i} mA must flow when ${V} V is applied. The total resistance is ${V}/${i / 1000} = ${n((1000 * V) / i, 6)} Ω. The coil already has ${Gm} Ω, so add ${n(a, 6)} Ω.` };
      },
      r => {
        const p = r([25, 40, 60]), q = r([75, 100, 150]), a = p * (q / (p + q)) ** 2;
        return { q: `Two bulbs marked ${p} W, 220 V and ${q} W, 220 V are joined in series to a 220 V supply. What power does the ${p} W bulb use? Take the resistances as fixed.`, a, unit: 'W', tol: 0.01, how: `R = V²/P, so the ${p} W bulb has the larger resistance. The voltage divides in the ratio of the resistances, so the ${p} W bulb gets ${q}/(${p} + ${q}) = ${n(q / (p + q))} of 220 V. Power goes as V², so it uses ${p} × ${n(q / (p + q))}² = ${n(a)} W. It glows brighter than the ${q} W bulb, which uses only ${n(q * (p / (p + q)) ** 2)} W.` };
      },
      r => {
        const E1 = r(10, 14, 1), E2 = r(3, 5, 1), a1 = r([1, 2, 3]), b = r([2, 4, 6]), same = r([true, false]), Rq = (a1 * b) / (a1 + b), Eq = (E1 / a1 + ((same ? 1 : -1) * E2) / b) * Rq, a = Eq ** 2 / (4 * Rq);
        return { q: `A cell of emf ${E1} V and internal resistance ${a1} Ω is joined in parallel with a cell of emf ${E2} V and internal resistance ${b} Ω, with ${same ? 'like' : 'unlike'} terminals together. A variable resistor is joined across them. Find the greatest power it can receive.`, a, unit: 'W', tol: 0.01, how: `Replace both cells by one. Its resistance is ${a1} × ${b}/(${a1} + ${b}) = ${n(Rq)} Ω. Its emf is (E₁/r₁ ${same ? '+' : '−'} E₂/r₂) × ${n(Rq)} = (${n(E1 / a1)} ${same ? '+' : '−'} ${n(E2 / b)}) × ${n(Rq)} = ${n(Eq)} V. The power in the resistor is greatest when it equals the internal resistance, ${n(Rq)} Ω. That power is E²/(4r) = ${n(Eq)}²/(4 × ${n(Rq)}) = ${n(a)} W.` };
      },
    ],
  },
  {
    id: 'jp2-3',
    aim: 'Predict the voltage that lets an electron beam go straight through crossed fields, and find its speed and e/m.',
    needs: ['Electron tube with a fixed beam speed', 'Plates 4.0 cm long and 1.0 cm apart', 'Magnet coils that give B = 0.40 mT into the page', 'Screen 20 cm beyond the plates with a scale in mm', 'Magnifier'],
    idea: 'The electric force eE bends the beam up and the magnetic force evB bends it down. The beam goes straight when E = vB, so v = V/(dB). For a small bend the spot is at y = (e/m)L(D + L/2)(E − vB)/v². So y against V is a straight line. Its zero gives v and its slope gives e/m.',
    steps: ['Set the plate voltage and read the height of the spot on the screen. Below the middle is minus.', 'Take a second voltage. From these two rows predict the voltage for a straight beam.', 'Test your voltage.', 'Take at least five rows and draw the line.', 'Find v from the zero of the line, then e/m from its slope: e/m = slope × v²d/(L(D + L/2)).'],
    care: ['The tube works at thousands of volts. Never touch its terminals.', 'The formula for y is for small bends only. Here the bend stays below about 12°, so it is good to a few percent, and the page uses the same formula.'],
    setup: r => ({ V: 0, v: r(2, 3, 0.05) }),
    controls: [{ key: 'V', label: 'Plate voltage V', min: 0, max: 200, step: 5, unit: 'V' }],
    draw: (k, s) => {
      const y = spot(s), turn = y / 220, px = 1.6, Y = q => 215 - 3.5 * q, path = [[70, 215], [200, 215]];
      for (let z = 4; z <= 40; z += 4) path.push([200 + z * px, Y((turn * z * z) / 80)]);
      k.rect(40, 200, 40, 30, { fill: k.C.metal }); k.text('Electron gun', 34, 180);
      k.rect(200, 193, 64, 5, { fill: k.C.copper }); k.rect(200, 232, 64, 5, { fill: k.C.copper }); k.text('+', 232, 180, { align: 'center', bold: true }); k.text('−', 232, 250, { align: 'center', bold: true });
      for (const x of [206, 258]) for (const h of [160, 272]) { k.line(x - 5, h - 5, x + 5, h + 5, { color: k.C.violet }); k.line(x - 5, h + 5, x + 5, h - 5, { color: k.C.violet }); }
      k.poly([...path, [584, Y(y)]], { color: k.C.green, w: 3 }); k.line(270, 215, 584, 215, { w: 1, dash: [4, 6], color: k.C.soft });
      k.scale(584, 40, 350, -50, 50, { vertical: true, step: 2, big: 10 }); k.circle(584, Y(y), 5, { fill: k.C.green, color: null });
      k.eyepiece(714, 120, 72, y, { step: 0.5, big: 5 }); k.text('Spot on the screen (mm)', 714, 212, { align: 'center', size: 15 });
      ['Crosses: B = 0.40 mT into the page', 'Plates: L = 4.0 cm, d = 1.0 cm', 'Plates to screen: D = 20 cm'].forEach((t, i) => k.text(t, 34, 330 + i * 26));
      k.text('Drawn wider than real', 34, 420, { size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'V', label: 'Plate voltage', unit: 'V', from: s => s.V },
      { key: 'y', label: 'Spot height y', unit: 'mm', read: s => Math.round(spot(s) * 2) / 2, tol: 0.5 },
      { key: 'E', label: 'Field E = V/d', unit: 'kV/m', calc: q => q.V / 10, dp: 1 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'V', y: 'y', fit: 'line' },
    results: [
      { ask: 'Plate voltage for a straight beam', unit: 'V', from: (rows, line) => -line.c / line.m, true: s => s.v * 1e7 * STOP, tol: 0.03 },
      { ask: 'Speed of the electrons', unit: '10⁷ m/s', from: (rows, line) => beam(line) / 1e7, true: s => s.v, tol: 0.03 },
      { ask: 'e/m of the electron', unit: '10¹¹ C/kg', from: (rows, line) => ((line.m / 1000) * beam(line) ** 2 * 0.01) / REACH / 1e11, true: () => EM, tol: 0.05 },
      { ask: 'If faster electrons enter the balanced fields, they bend towards the', pick: ['Positive plate', 'Negative plate', 'Neither plate'], answer: () => 'Negative plate' },
    ],
    why: 'Only the speed v = E/B passes straight through, whatever the charge or the mass. That is why crossed fields work as a velocity selector. J. J. Thomson used this method in 1897 to show that every metal gives off the same light particle, the electron.',
    trials: [0, 40, 80, 120, 160, 200].map(V => ({ set: { V } })),
    viva: [
      ['Does the magnetic force change the speed of the electrons?', 'No. It is always at right angles to the velocity, so it does no work.'],
      ['Would protons of the same speed go straight through the same fields?', 'Yes. Both forces turn round together, and v = E/B has no charge or mass in it.'],
      ['Why must the tube be empty of air?', 'Electrons would hit the molecules of the air and be scattered.'],
    ],
    problems: [
      r => {
        const I = r(50, 100, 10), i = r(5, 25, 5), w = r([0.4, 0.5, 0.8, 1]), a = (2e-2 * I * i) / (w * 9.8);
        return { q: `A long wire is fixed on a table and carries ${I} A. A light wire above it, parallel to it, carries ${i} A in the opposite direction and has a mass of ${w} g per metre. At what height does it float? Take g = 9.8 m/s².`, a, unit: 'cm', tol: 0.01, how: `Opposite currents repel. For each metre the force is μ₀I₁I₂/(2πh) = 2 × 10⁻⁷ × ${I} × ${i}/h. The weight of each metre is ${w} × 10⁻³ × 9.8 = ${n((w * 9.8) / 1000)} N. Setting them equal gives h = ${n(2e-7 * I * i)}/${n((w * 9.8) / 1000)} = ${n(a / 100)} m = ${n(a)} cm.` };
      },
      r => {
        const v = r(1, 5, 0.5), B = r([10, 20, 25, 50]), [deg, z, c] = r([[30, '0.5', 'cos 30°'], [60, '√3/2', 'cos 60°']]), a = (100 * 2 * Math.PI * 1.67e-27 * v * 1e5 * Math.cos(deg * RAD)) / (1.6e-19 * B * 1e-3);
        return { q: `A proton enters a uniform field of ${B} mT at ${v} × 10⁵ m/s, at ${deg}° to the field. How far does it move along the field in one turn? Take m = 1.67 × 10⁻²⁷ kg and e = 1.6 × 10⁻¹⁹ C.`, a, unit: 'cm', tol: 0.01, how: `The part of the velocity across the field (v × ${z}) makes the circle, and the part along the field carries the proton forward. One turn takes T = 2πm/(eB) = ${n((2 * Math.PI * 1.67e-27) / (1.6e-19 * B * 1e-3) / 1e-6)} μs, whatever the speed. The distance is v ${c} × T = ${n(v * Math.cos(deg * RAD))} × 10⁵ × ${n((2 * Math.PI * 1.67e-27) / (1.6e-19 * B * 1e-3) / 1e-6)} × 10⁻⁶ m = ${n(a)} cm.` };
      },
      r => {
        const V = r(1, 10, 1), w = r(5, 20, 1), deg = r([30, 37, 45, 53]), a = (2 * V * Math.sin(deg * RAD)) / (w / 100);
        return { q: `Charged particles start from rest, pass through ${V} kV and enter a region ${w} cm wide with a uniform magnetic field, at right angles to its edge. They come out turned by ${deg}°. What electric field, added in the same region, would make them go straight?`, a, unit: 'kV/m', tol: 0.01, how: `Speed: qV = ½mv², so v = √(2qV/m). In the field the path is a circle of radius r = mv/(qB). The turn θ fits sin θ = w/r, so B = mv sin θ/(qw). To go straight, E = vB = mv² sin θ/(qw). But mv² = 2qV, so E = 2V sin θ/w = 2 × ${V} × ${n(Math.sin(deg * RAD))}/${w / 100} = ${n(a)} kV/m. The charge and mass are not needed.` };
      },
    ],
  },
  {
    id: 'jp2-4',
    aim: 'Predict the resonant frequency of an LCR circuit from readings taken away from resonance, then test it.',
    needs: ['Signal generator, 10.0 V rms at any frequency', 'Coil, capacitor and resistor with hidden values, in series', 'Three digital multimeters', 'Oscilloscope with two traces'],
    idea: 'In series the same current flows everywhere, V_L = I × 2πfL and V_C = I/(2πfC). So V_L/V_C = 4π²f²LC = (f/f₀)², where f₀ is the resonant frequency. V_L/V_C against f² is a straight line through zero. The supply voltage obeys V² = V_R² + (V_L − V_C)², because V_L and V_C are opposite in phase.',
    steps: ['Set a frequency. Read the current I and the voltages V_L and V_C.', 'Look at the screen. See whether the current comes before or after the voltage.', 'Repeat for at least six frequencies.', 'Find f₀ from the slope. Then set the generator to f₀ and check that the current is greatest and V_L = V_C.', 'Find R from the row with the largest current, and then Q = 2πf₀L/R.'],
    care: ['Near resonance V_L and V_C can be many times the supply voltage. Switch off before you touch the circuit.', 'The resistance of the coil is counted as part of the resistor, and the voltmeters take no current.'],
    setup: r => ({ f: 400, L: r(0.1, 0.3, 0.02), C: r(0.1, 0.3, 0.02), R: r(100, 300, 20) }),
    controls: [{ key: 'f', label: 'Frequency f', min: 200, max: 2000, step: 10, unit: 'Hz' }],
    draw: (k, s) => {
      const { XL, XC, I } = ohms(s), lag = Math.atan2(XL - XC, s.R) / (2 * Math.PI);
      k.wire([[70, 90], [70, 250], [700, 250], [700, 90], [70, 90]]);
      k.resistor(170, 90, 'R', { width: 80 }); k.rect(300, 78, 100, 24, { fill: k.C.paper, color: null }); k.spring(300, 90, 400, 90, 8, 11, { color: k.C.copper, w: 3 }); k.text('Coil L', 350, 62, { align: 'center' });
      k.rect(543, 70, 14, 40, { fill: k.C.paper, color: null }); k.line(543, 68, 543, 112, { w: 4 }); k.line(557, 68, 557, 112, { w: 4 }); k.text('Capacitor C', 550, 48, { align: 'center' });
      k.wire([[285, 90], [285, 165], [415, 165], [415, 90]]); k.digital(350, 165, (I * XL).toFixed(2), 'V'); k.wire([[485, 90], [485, 165], [615, 165], [615, 90]]); k.digital(550, 165, (I * XC).toFixed(2), 'V');
      k.text('V_L', 350, 130, { align: 'center' }); k.text('V_C', 550, 130, { align: 'center' });
      k.circle(180, 250, 24, { fill: k.C.white }); k.text('~', 180, 250, { align: 'center', size: 26 }); k.text('10.0 V rms', 214, 232);
      k.digital(440, 250, (I * 1000).toFixed(2), 'mA', { width: 140 });
      const g = k.graph(80, 300, 420, 100, { xmin: 0, xmax: 2, ymin: -1.1, ymax: 1.1, numbers: false, nx: 8, ny: 2, xlabel: 'Time, two cycles shown' });
      g.plot(t => Math.sin(2 * Math.PI * t)); g.plot(t => Math.max(0.15, (I * s.R) / 10) * 0.9 * Math.sin(2 * Math.PI * (t - lag)), { color: k.C.red });
      k.text('Blue: supply voltage', 530, 330, { color: k.C.ink }); k.text('Red: current', 530, 360, { color: k.C.red });
    },
    columns: [
      { key: 'f', label: 'Frequency f', unit: 'Hz', from: s => s.f },
      { key: 'I', label: 'Current I', unit: 'mA', read: s => round(ohms(s).I * 1000), tol: 0.01 },
      { key: 'VL', label: 'V_L', unit: 'V', read: s => round(ohms(s).I * ohms(s).XL), tol: 0.01 },
      { key: 'VC', label: 'V_C', unit: 'V', read: s => round(ohms(s).I * ohms(s).XC), tol: 0.01 },
      { key: 'f2', label: 'f²', unit: 'kHz²', calc: q => (q.f / 1000) ** 2, dp: 3 },
      { key: 'y', label: 'V_L/V_C', calc: q => q.VL / q.VC, dp: 3 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'f2', y: 'y', fit: 'origin' },
    results: [
      { ask: 'Resonant frequency f₀', unit: 'Hz', from: (rows, line) => peak(line), true: s => 1000 / (2 * Math.PI * Math.sqrt(s.L * s.C)), tol: 0.02 },
      { ask: 'Resistance R', unit: 'Ω', from: loss, true: s => s.R, tol: 0.04 },
      { ask: 'Quality factor Q', unit: '', from: (rows, line) => (2 * Math.PI * peak(line) * coil(rows)) / loss(rows), true: s => (1000 * Math.sqrt(s.L / s.C)) / s.R, tol: 0.05 },
      { ask: 'Below resonance the current', pick: ['Leads the supply voltage', 'Lags behind the supply voltage', 'Is in step with it'], answer: () => 'Leads the supply voltage' },
    ],
    why: 'At f₀ the coil and the capacitor cancel each other, so only R limits the current and I = V/R. Below f₀ the capacitor is stronger and the current leads. Above f₀ the coil is stronger and the current lags. A large Q means a sharp peak, which is what a radio needs to pick one station.',
    trials: [400, 600, 800, 1000, 1300, 1600].map(f => ({ set: { f } })),
    viva: [
      ['How can V_L be larger than the supply voltage?', 'V_L and V_C are opposite in phase, so they cancel. Energy moves back and forth between the coil and the capacitor.'],
      ['Which part of the circuit uses power?', 'Only the resistance. An ideal coil and capacitor give back all the energy they take in.'],
      ['Does changing R change the resonant frequency?', 'No. It changes only how high and how sharp the peak is.'],
    ],
    problems: [
      r => {
        const m = r(10, 50, 10), R = r(0.5, 2, 0.5), B = r(0.5, 1.5, 0.25), L = r(0.2, 0.5, 0.1), a = (m * 9.8e-3 * R) / (B * L) ** 2;
        return { q: `A rod of mass ${m} g and length ${L} m slides down two smooth upright rails joined at the top by a ${R} Ω resistor. A horizontal field of ${B} T is at right angles to the plane of the rails. Find the steady speed of the rod. Take g = 9.8 m/s².`, a, unit: 'm/s', tol: 0.01, how: `The emf is BLv and the current is BLv/R. The magnetic force B²L²v/R acts upward, against the motion. At steady speed it equals the weight: v = mgR/(BL)² = ${n(m * 9.8e-3)} × ${R}/${n(B * L)}² = ${n(a)} m/s.` };
      },
      r => {
        const L = r(20, 100, 10), R = r(5, 25, 5), p = r([50, 60, 75, 80, 90]), a = (L / R) * Math.log(100 / (100 - p));
        return { q: `A coil of ${L} mH and total resistance ${R} Ω is joined to a battery. How long does the current take to reach ${p}% of its final value?`, a, unit: 'ms', tol: 0.01, how: `The current grows as I = I₀(1 − e^(−t/τ)), with τ = L/R = ${L}/${R} = ${n(L / R)} ms. Set 1 − e^(−t/τ) = ${p / 100}, so e^(−t/τ) = ${n(1 - p / 100)}. Then t = τ ln(${n(100 / (100 - p))}) = ${n(L / R)} × ${n(Math.log(100 / (100 - p)))} = ${n(a)} ms.` };
      },
      r => {
        const [R, X, Z] = r([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [4, 3, 5]]), V = R * Z, a = 1e6 / (100 * Math.PI * X);
        return { q: `A coil takes ${Z} A from a ${V} V battery, but only ${R} A from a ${V} V, 50 Hz supply. What capacitor in series with it brings the AC current back up to ${Z} A?`, a, unit: 'μF', tol: 0.01, how: `With DC only the resistance matters: R = ${V}/${Z} = ${R} Ω. With AC the impedance is Z = ${V}/${R} = ${Z} Ω. So X_L = √(${Z}² − ${R}²) = ${X} Ω. The current is ${Z} A again when Z = R, which is resonance: 1/(ωC) = ${X} Ω. So C = 1/(2π × 50 × ${X}) = ${n(a)} μF.` };
      },
    ],
  },
  {
    id: 'jp2-5',
    aim: 'Find the speed of microwaves in air from standing waves, and use it to find the relative permittivity of a hidden liquid.',
    needs: ['Microwave source, 8 to 12 GHz', 'Metal plate that reflects the waves', 'Small detector on a rail with a pen recorder', 'Long tank that can be filled with liquid X', 'Two pointers with magnifiers on the rail scale'],
    idea: 'The wave from the source and the wave reflected by the plate add up to a standing wave. Neighbouring minimum points are half a wavelength apart, so λ is twice that distance and the speed is v = fλ. In a material v = c/√ε_r if it is not magnetic, where ε_r is its relative permittivity.',
    steps: ['Choose air or liquid X, and set the frequency.', 'Pointer 1 is at the first minimum after the plate. Choose how many minimum points further pointer 2 is.', 'Read both pointers through the magnifiers.', 'Take three frequencies in air and three in liquid X.', 'Before you fill the tank, decide if the minimum points will move closer together or further apart. Then check it.'],
    care: ['Use many half wavelengths. One alone gives a large error in λ.', 'Do not stand in the beam. Microwaves warm the body.', 'Real liquids absorb some of the wave, so the pattern gets weaker with distance. This is left out here.'],
    setup: r => ({ medium: 'Air', f: 10, N: 4, n: r(1.4, 1.6, 0.02), plate: r(0.5, 1.5, 0.1) }),
    controls: [
      { key: 'medium', label: 'Tank filled with', options: ['Air', 'Liquid X'] },
      { key: 'f', label: 'Frequency f', min: 8, max: 12, step: 0.5, unit: 'GHz' },
      { key: 'N', label: 'Half waves between pointers', min: 1, max: 10, step: 1 },
    ],
    draw: (k, s) => {
      const X = q => 60 + q * 27.2, Y = e => 214 - 120 * e, xs = [pointer(s, 0), pointer(s, 1)];
      k.rect(X(s.plate), 80, 681 - (X(s.plate) - 60), 140, { fill: s.medium === 'Air' ? k.C.white : '#d9ecd2', color: k.C.soft, w: 1 });
      k.poly(Array.from({ length: 641 }, (_, i) => { const q = s.plate + ((25 - s.plate) * i) / 640; return [X(q), Y(0.04 + 0.92 * Math.sin((2 * Math.PI * (q - s.plate)) / wave(s)) ** 2)]; }), { color: k.C.blue });
      k.rect(X(s.plate) - 8, 74, 8, 152, { fill: k.C.metal }); k.poly([[744, 120], [778, 135], [778, 159], [744, 174]], { close: true, fill: k.C.brass });
      k.text('Metal plate', 60, 56); k.text('Pen trace of the detector', 400, 56, { align: 'center' }); k.text('Source', 786, 100, { align: 'right' });
      k.scale(60, 236, 680, 0, 25, { step: 0.5, big: 5 });
      xs.forEach((x, i) => { k.poly([[X(x), 220], [X(x) - 6, 234], [X(x) + 6, 234]], { close: true, fill: k.C.red, color: null }); k.eyepiece(150 + i * 380, 364, 74, x, { step: 0.1 }); k.text(`Pointer ${i + 1} (cm)`, 236 + i * 380, 364); });
      k.text('Rail scale (cm)', 400, 290, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'medium', label: 'Tank', from: s => s.medium },
      { key: 'f', label: 'Frequency f', unit: 'GHz', from: s => s.f },
      { key: 'N', label: 'Half waves', from: s => s.N },
      { key: 'x1', label: 'Pointer 1', unit: 'cm', read: s => Math.round(pointer(s, 0) * 20) / 20, tol: 0.05 },
      { key: 'x2', label: 'Pointer 2', unit: 'cm', read: s => Math.round(pointer(s, 1) * 20) / 20, tol: 0.05 },
      { key: 'l', label: 'Wavelength λ', unit: 'cm', calc: q => (2 * (q.x2 - q.x1)) / q.N, dp: 3 },
      { key: 'v', label: 'Speed fλ', unit: '10⁸ m/s', calc: q => (q.f * 2 * (q.x2 - q.x1)) / q.N / 10, dp: 3 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Speed of microwaves in air', unit: '10⁸ m/s', from: rows => speed(rows, true), true: () => 2.998, tol: 0.02 },
      { ask: 'Refractive index of liquid X for microwaves', unit: '', from: rows => speed(rows, true) / speed(rows, false), true: s => s.n, tol: 0.025 },
      { ask: 'Relative permittivity of liquid X', unit: '', from: rows => (speed(rows, true) / speed(rows, false)) ** 2, true: s => s.n ** 2, tol: 0.05 },
      { ask: 'At the metal plate the electric field is always', pick: ['Close to zero', 'Greatest', 'Halfway between'], answer: () => 'Close to zero' },
    ],
    why: 'Microwaves travel at the speed of light, because they are the same kind of wave with a longer wavelength. In the liquid the frequency stays the same but the speed and the wavelength fall. The electric field is zero at the metal, since charges in it move until they cancel the field along the surface. The magnetic field is greatest there.',
    trials: [['Air', 8], ['Air', 10], ['Air', 12], ['Liquid X', 8], ['Liquid X', 10], ['Liquid X', 12]].map(([medium, f]) => ({ set: { medium, f, N: 10 } })),
    viva: [
      ['Why does a microwave oven turn the food round?', 'Standing waves in the oven have hot and cold places a few centimetres apart. Turning moves the food through both.'],
      ['Do the electric and magnetic fields of a travelling wave peak together?', 'Yes. They are in phase, at right angles to each other and to the direction of travel, and E = cB.'],
      ['Why does the first pointer not sit at half a wavelength on the scale?', 'The plate is not at the zero of the scale. The difference of two readings removes this error.'],
    ],
    problems: [
      r => {
        const P = r(1, 10, 1), d = r(1, 4, 0.5), I = (P * 1e-3) / ((Math.PI * (d * 1e-3) ** 2) / 4), a = Math.sqrt((2 * I) / (8.85e-12 * 3e8));
        return { q: `A laser gives an even beam of ${P} mW and diameter ${d} mm. Find the peak electric field in the beam. Take ε₀ = 8.85 × 10⁻¹² F/m and c = 3 × 10⁸ m/s.`, a, unit: 'V/m', tol: 0.01, how: `The intensity is power/area = ${n(P * 1e-3)}/(π × (${d} × 10⁻³)²/4) = ${n(I)} W/m². The mean intensity is ½ε₀cE₀², where the ½ comes from averaging sin². So E₀ = √(2 × ${n(I)}/(8.85 × 10⁻¹² × 3 × 10⁸)) = ${n(a)} V/m.` };
      },
      r => {
        const R = r(4, 10, 1), i = r(1, 5, 0.5), out = r([true, false]), x = out ? R + r(2, 6, 1) : R - r(1, 3, 1), a = (out ? 0.2 * i / x : (0.2 * i * x) / R ** 2) * 100;
        return { q: `A capacitor with round plates of radius ${R} cm is charged by a steady current of ${i} A. Find the magnetic field at ${x} cm from the axis, halfway between the plates.`, a, unit: 'μT', tol: 0.01, how: `The changing field between the plates acts as a displacement current of ${i} A, spread evenly over the plates. ${out ? `The point is outside the plates, so a circle through it encloses the whole ${i} A` : `A circle of ${x} cm encloses only ${i} × ${x}²/${R}² = ${n((i * x * x) / (R * R))} A`}. By the Ampere-Maxwell law B × 2πr = μ₀ × enclosed current. So B = 2 × 10⁻⁷ × ${n(out ? i : (i * x * x) / (R * R))}/${x / 100} = ${n(a)} μT.` };
      },
      r => {
        const m = r(1, 5, 1), d = r(10, 30, 5), b = r([0.5, 1, 1.5]), a = (2 * m * 1e-6 * 9.8 * 3e8 * (d / b) ** 2) / 1000;
        return { q: `A small lamp sends light equally in all directions. A level disc of mass ${m} mg and radius ${b} cm, which reflects all light, floats ${d} cm above it. Find the power of the lamp. Take g = 9.8 m/s² and c = 3 × 10⁸ m/s. Treat all the light on the disc as hitting it straight on.`, a, unit: 'kW', tol: 0.01, how: `At distance r the intensity is I = P/(4πr²). A perfect reflector turns the light back, so the momentum given is doubled and the pressure is 2I/c. The force on the disc is (2I/c) × πb² = Pb²/(2r²c). It equals the weight, so P = 2mgc(r/b)² = 2 × ${m} × 10⁻⁶ × 9.8 × 3 × 10⁸ × (${d}/${b})² = ${n(a)} kW.` };
      },
    ],
  },
  {
    id: 'jp2-6',
    aim: 'Find the wavelength of light from Young\'s fringes, and the refractive index of a thin film from the way it moves them.',
    needs: ['Lamp with a filter for one colour', 'Two slits 0.50 mm apart', 'Film 8.0 μm thick that covers the right slit', 'Screen with a scale in mm', 'Two magnifiers', 'White light to find the central fringe'],
    idea: 'Bright fringes are β = λD/d apart. A film of thickness t in front of one slit makes that path longer by (n − 1)t. Every fringe then moves by (n − 1)t × D/d. The spacing β stays the same.',
    steps: ['With no film, set the screen distance D. Read the central fringe (mark 0) and the 10th bright fringe to its right (mark 10).', 'Repeat for two more distances.', 'Put the film on the right slit. First decide which way the fringes will move and if β will change.', 'Read the same two fringes for the same three distances.', 'Find λ from the slope of β against D. Find n from how far the central fringe moved.'],
    care: ['All fringes of one colour look the same. Only white light shows which one is central, so the page marks it for you.', 'The zero of the scale is not at the middle. Always use differences.', 'Never look straight into a laser if you use one instead of the lamp.'],
    setup: r => ({ film: 'None', D: 100, nm: r(520, 650, 10), n: r(1.4, 1.64, 0.02), zero: r(9, 11, 0.1) }),
    controls: [
      { key: 'film', label: 'Film on the right slit', options: ['None', '8.0 μm film'] },
      { key: 'D', label: 'Screen distance D', min: 80, max: 200, step: 10, unit: 'cm' },
    ],
    draw: (k, s) => {
      const b = fringe(s), c = centre(s), X = q => 100 + q * 10, top = 330 - (s.D - 80) * 0.25;
      k.rect(100, 50, 600, 50, { fill: '#15171c', color: null });
      for (let i = 0; i < 300; i++) k.rect(100 + i * 2, 50, 2.3, 50, { fill: tint(s.nm), color: null, alpha: Math.cos((Math.PI * ((i + 0.5) / 5 - c)) / b) ** 2 });
      k.scale(100, 102, 600, 0, 60, { step: 1, big: 10 }); k.text('Screen (mm)', 706, 74, { size: 15 });
      [[c, '0'], [c + 10 * b, '10']].forEach(([q, t]) => { k.poly([[X(q), 48], [X(q) - 6, 34], [X(q) + 6, 34]], { close: true, fill: k.C.red, color: null }); k.text(t, X(q), 22, { align: 'center', bold: true, color: k.C.red }); });
      k.eyepiece(120, 260, 78, c, { step: 0.1 }); k.text('Central fringe, mark 0', 120, 358, { align: 'center' }); k.eyepiece(680, 260, 78, c + 10 * b, { step: 0.1 }); k.text('Fringe at mark 10', 680, 358, { align: 'center' });
      const y = 330; for (const x of [385, 415]) { k.poly([[400, 420], [x, y], [x - 40, 160]], { color: tint(s.nm), w: 1.5 }); k.line(x, y, x + 40, 160, { color: tint(s.nm), w: 1.5 }); }
      k.line(290, y, 381, y, { w: 5 }); k.line(389, y, 411, y, { w: 5 }); k.line(419, y, 510, y, { w: 5 });
      if (s.film !== 'None') { k.rect(408, y - 13, 16, 9, { fill: '#a9d8f0' }); k.label('Film', 470, y - 40, 425, y - 9); }
      k.circle(400, 424, 9, { fill: tint(s.nm) }); k.text('Lamp', 420, 428); k.text('Slits, d = 0.50 mm', 300, y + 24, { align: 'center', size: 15 });
      k.arrow(270, 240, 270, 160, { color: k.C.soft }); k.arrow(270, 240, 270, 322, { color: k.C.soft }); k.text('D', 284, 240);
    },
    columns: [
      { key: 'film', label: 'Film', from: s => s.film },
      { key: 'D', label: 'Distance D', unit: 'cm', from: s => s.D },
      { key: 'x0', label: 'Fringe 0', unit: 'mm', read: s => round(centre(s), 1), tol: 0.1 },
      { key: 'x10', label: 'Fringe 10', unit: 'mm', read: s => round(centre(s) + 10 * fringe(s), 1), tol: 0.1 },
      { key: 'b', label: 'Spacing β', unit: 'mm', calc: q => (q.x10 - q.x0) / 10, dp: 3 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 'D', y: 'b', fit: 'origin' },
    results: [
      { ask: 'Wavelength of the light', unit: 'nm', from: (rows, line) => line.m * 5e4, true: s => s.nm, tol: 0.02 },
      { ask: 'n − 1 for the film', unit: '', from: rows => index(rows) - 1, true: s => s.n - 1, tol: 0.04 },
      { ask: 'The film moved the pattern towards the side of', pick: ['The slit with the film', 'The open slit'], answer: () => 'The slit with the film' },
      { ask: 'With the film in place, the fringe spacing', pick: ['Grew', 'Shrank', 'Stayed the same'], answer: () => 'Stayed the same' },
    ],
    why: 'Light through the film is delayed. To arrive together, the light from the other slit must travel further, so the central fringe moves towards the covered slit. The shift divided by β is (n − 1)t/λ, the number of extra waves in the film. This does not depend on D.',
    trials: ['None', '8.0 μm film'].flatMap(film => [100, 150, 200].map(D => ({ set: { film, D } }))),
    viva: [
      ['Why can you not see the shift with one colour alone?', 'All bright fringes look alike. If the pattern moves by a whole number of fringes, it looks the same as before.'],
      ['What happens to the fringes if the whole set-up is put in water?', 'The wavelength becomes λ/n, so the fringes move closer together.'],
      ['What happens if both slits are covered with the same film?', 'Both paths grow by the same amount, so nothing moves.'],
    ],
    problems: [
      r => {
        const g = r([1.5, 1.6, 1.65, 1.7]), f = r(10, 30, 5), a = (f * (g - 1)) / ((3 * g) / 4 - 1);
        return { q: `A thin glass lens (n = ${g}) has a focal length of ${f} cm in air. Find its focal length in water (n = 4/3).`, a, unit: 'cm', tol: 0.01, how: `By the lens maker's formula 1/f is proportional to (n_lens/n_around − 1). In air this is ${n(g - 1)}. In water it is ${g} × 3/4 − 1 = ${n((3 * g) / 4 - 1)}. So f = ${f} × ${n(g - 1)}/${n((3 * g) / 4 - 1)} = ${n(a)} cm.` };
      },
      r => {
        const A = r([50, 60, 70]), g = r(1.45, 1.6, 0.01), a = (2 * Math.asin(g * Math.sin((A * RAD) / 2))) / RAD - A;
        return { q: `A prism of angle ${A}° is made of glass with n = ${g}. Find the smallest angle by which it can bend a ray that passes through it.`, a, unit: '°', tol: 0.01, how: `The bend is smallest when the ray passes symmetrically. Then r = A/2 = ${A / 2}° at both faces. Snell's law: sin i = ${g} × sin ${A / 2}° = ${n(g * Math.sin((A * RAD) / 2))}, so i = ${n((a + A) / 2)}°. The bend is 2i − A = ${n(a + A)}° − ${A}° = ${n(a)}°.` };
      },
      r => {
        const nm = r(480, 640, 20), c = r([1, 1.5, 2, 4, 4.5, 5, 7]), t = (c * nm) / 1000, a = 100 * Math.cos((Math.PI * c) / 6) ** 2;
        return { q: `A two-slit set-up is completely under water (n = 4/3) and uses light of wavelength ${nm} nm in air. One slit is covered with a clear film (n = 1.5) of thickness ${n(t)} μm. The slits are equal. What is the intensity at the middle of the screen, as a percentage of the greatest intensity?`, a, unit: '%', tol: 0.01, how: `The film takes the place of water, so the extra optical path is (1.5 − 4/3)t = ${n(t)}/6 = ${n(t / 6)} μm. The phase difference uses the wavelength in vacuum: 2π × ${n((1000 * t) / 6)}/${nm} = ${n(60 * c)}°. The intensity is I₀ cos²(half the phase) = 100 × cos² ${n(30 * c)}° = ${n(a)}%.` };
      },
    ],
  },
  {
    id: 'jp2-7',
    aim: 'Find Planck\'s constant and the work function of a hidden metal, and predict which colour can\'t free electrons from it.',
    needs: ['Photocell with a hidden metal plate', 'Mercury lamp and red laser with filters', 'Supply for the stopping voltage', 'Dial voltmeter, 0 to 3 V', 'Sensitive ammeter'],
    idea: 'A photon of energy hf frees an electron if hf is more than the work function φ. The fastest electron leaves with hf − φ. It is stopped by a voltage V₀ with eV₀ = hf − φ. So V₀ against f is a straight line of slope h/e that cuts the voltage axis at −φ/e.',
    steps: ['Choose a line of the lamp. Look at the current.', 'Raise the stopping voltage until the current is just zero. Read the voltmeter.', 'Repeat for five wavelengths that give a current.', 'Change the brightness for one of them and see what stays the same.', 'Find h and φ from the graph. Then predict whether green light of 546 nm frees electrons, and test it.'],
    care: ['Ultraviolet light harms the eyes. Keep the lamp covered.', 'The two plates of a real photocell are different metals, which shifts every reading by a fixed voltage. The slope is still right. This shift is left out here.'],
    setup: r => ({ lamp: '365 nm', light: 'Bright', metal: r(Object.keys(works)), V: 0, on: false, done: false }),
    controls: [
      { key: 'lamp', label: 'Wavelength', options: Object.keys(lamps) },
      { key: 'light', label: 'Light', options: ['Bright', 'Dim'] },
      { label: 'Raise the stopping voltage', act: s => { s.V = 0; s.on = true; s.done = false; }, when: s => !s.on },
    ],
    change: s => { s.V = 0; s.on = s.done = false; },
    tick: (s, dt) => { if (!s.on) return; const V = stopping(s); if (!V) { s.on = false; return; } s.V = Math.min(V, s.V + dt * 0.8); if (s.V >= V) { s.on = false; s.done = true; } },
    draw: (k, s) => {
      const I = current(s), color = lamps[s.lamp];
      k.rect(20, 60, 90, 60, { fill: k.C.metal, r: 6 }); k.text('Lamp', 65, 90, { align: 'center' });
      for (const d of s.light === 'Bright' ? [0, 14, 28] : [14]) k.ray([[110, 76 + d], [262, 118 + d]], { color, w: 3 });
      k.rect(150, 62, 12, 80, { fill: color, alpha: 0.6 }); k.text(parseInt(s.lamp) < 400 ? 'Filter, ultraviolet' : 'Filter', 156, 40, { align: 'center' });
      k.ellipse(330, 140, 100, 70, { fill: k.C.glass }); k.arc(330, 140, 68, 130, 230, { w: 8, color: k.C.lead }); k.line(390, 110, 390, 170, { w: 4 });
      k.text('Metal plate X', 230, 232, { align: 'center' }); k.text('Collector', 440, 60, { align: 'center' }); k.line(432, 72, 392, 108, { color: k.C.soft, w: 1 });
      if (I > 0.4) for (let i = 0; i < Math.ceil(I / 8); i++) { k.circle(286 + i * 17, 128 + (i % 3) * 14, 4, { fill: k.C.blue, color: null }); }
      k.wire([[262, 140], [180, 140], [180, 420], [300, 420]]); k.wire([[390, 140], [480, 140], [480, 180]]);
      k.meter(600, 300, s.V, 3, 'V', { r: 112, div: 6, sub: 10 }); k.wire([[300, 420], [600, 420], [600, 398]]); k.wire([[480, 180], [700, 180], [700, 205]]);
      k.meter(330, 330, I, 50, 'nA', { r: 60 }); k.text('Photocurrent', 330, 262, { align: 'center' }); k.text('Stopping voltage', 600, 192, { align: 'center' });
      k.text(s.done ? 'The current is just zero' : s.on ? 'Raising the voltage' : I ? 'A current flows' : 'No current', 640, 70, { align: 'center', bold: true });
    },
    columns: [
      { key: 'nm', label: 'Wavelength λ', unit: 'nm', from: s => parseInt(s.lamp) },
      { key: 'light', label: 'Light', from: s => s.light },
      { key: 'f', label: 'Frequency f', unit: '10¹⁴ Hz', calc: q => 2997.92 / q.nm, dp: 2 },
      { key: 'V', label: 'Stopping voltage V₀', unit: 'V', read: s => Math.round(s.V * 20) / 20, tol: 0.05, when: s => s.done || (stopping(s) ? 'Raise the stopping voltage until the current is zero.' : 'This light frees no electrons, so there is nothing to stop. Choose a shorter wavelength.') },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'f', y: 'V', fit: 'line' },
    results: [
      { ask: 'Planck\'s constant h', unit: '10⁻³⁴ J s', from: (rows, line) => line.m * 16.022, true: () => 6.626, tol: 0.05 },
      { ask: 'Work function φ of the metal', unit: 'eV', from: (rows, line) => -line.c, true: s => works[s.metal], tol: 0.05 },
      { ask: 'Does 546 nm light free electrons from this metal?', pick: ['Yes', 'No'], answer: s => (1239.84 / 546 > works[s.metal] ? 'Yes' : 'No') },
      { ask: 'Brighter light of the same colour changes', pick: ['The current only', 'The stopping voltage only', 'Both'], answer: () => 'The current only' },
    ],
    why: 'Each electron takes the energy of one photon. More light means more photons and more electrons, but not faster ones. The slope is h/e for every metal, and only the intercept changes. Light below the threshold frequency frees nothing, however bright it is.',
    trials: ['254 nm', '313 nm', '365 nm', '405 nm', '436 nm'].map(lamp => ({ set: { lamp }, do: ['Raise the stopping voltage'], wait: 5 })),
    viva: [
      ['Why can the wave theory not explain the threshold?', 'In the wave theory, bright light of any colour would give enough energy in the end. The experiment shows it never does.'],
      ['Why do electrons leave with many different speeds?', 'Some start deeper in the metal and lose energy on the way out. Only those from the surface have the full hf − φ.'],
      ['Can one electron absorb two photons?', 'Not in ordinary light, because the chance is far too small. It does happen with very strong lasers.'],
    ],
    problems: [
      r => {
        const P = r(2, 20, 2), nm = r([300, 350, 400, 450]), e = r([0.1, 0.2, 0.5, 1]), a = ((P * e) / 100) * (nm / 1240) * 1000;
        return { q: `Light of ${nm} nm and power ${P} mW falls on a photocell. Only ${e}% of the photons free an electron, and all these electrons are collected. Find the current. Take hc = 1240 eV nm.`, a, unit: 'μA', tol: 0.01, how: `Each photon has 1240/${nm} = ${n(1240 / nm)} eV. A power of ${P} mW shared among photons of ${n(1240 / nm)} eV means a charge flow of ${P}/${n(1240 / nm)} = ${n((P * nm) / 1240)} mA if every photon freed one electron. Only ${e}% do, so the current is ${n(a)} μA.` };
      },
      r => {
        const w = r(2, 2.6, 0.1), nm = r([250, 300, 350, 400]), K = 1240 / nm - w, a = 1.2264 / Math.sqrt(K);
        return { q: `Light of ${nm} nm falls on a metal with a work function of ${n(w)} eV. Find the de Broglie wavelength of the fastest electrons. Take hc = 1240 eV nm, h = 6.626 × 10⁻³⁴ J s, m = 9.11 × 10⁻³¹ kg and e = 1.602 × 10⁻¹⁹ C.`, a, unit: 'nm', tol: 0.01, how: `The photon has 1240/${nm} = ${n(1240 / nm)} eV, so the fastest electron has K = ${n(K)} eV. Its wavelength is h/√(2mK). With the constants put in, this is 1.226 nm/√(K in eV) = 1.226/${n(Math.sqrt(K))} = ${n(a)} nm.` };
      },
      r => {
        const w = r(2, 3, 0.1), nm = r([200, 220, 250, 280]), R = r(1, 5, 1), V = 1240 / nm - w, a = (V * R * 1e-2) / 1.44e-9 / 1e7;
        return { q: `A metal ball of radius ${R} cm and work function ${n(w)} eV hangs alone in a vacuum on a silk thread. It has no charge at first. Light of ${nm} nm shines on it for a long time. How many electrons does it lose in all? Take hc = 1240 eV nm and ke = 1.44 × 10⁻⁹ V m.`, a, unit: '× 10⁷ electrons', tol: 0.01, how: `Each lost electron leaves the ball more positive. Loss stops when the potential V of the ball pulls back even the fastest electron: eV = hc/λ − φ = ${n(1240 / nm)} − ${n(w)} = ${n(V)} eV, so V = ${n(V)} V. For a ball V = kNe/R. So N = VR/(ke) = ${n(V)} × ${R / 100}/(1.44 × 10⁻⁹) = ${n(a)} × 10⁷ electrons.` };
      },
    ],
  },
  {
    id: 'jp2-8',
    aim: 'Find the half-life of a radioactive source from counts that also contain background radiation.',
    needs: ['Geiger counter with a scaler and timer', 'Generator that gives a fresh sample each time', 'Lead box for the source', 'Tongs'],
    idea: 'The counter also counts background radiation, which does not die away. The net count N = count − background falls as N = N₀e^(−λt). So ln N against t is a straight line of slope −λ, and the half-life is ln 2/λ.',
    steps: ['With the source in the lead box, count the background for 100 s.', 'Work out the background for 10 s. You need this number in every row.', 'Choose the age of the sample and count it for 10 s.', 'Repeat for at least six ages from 0 to 200 s. Each count uses a fresh sample.', 'Before you use the graph, think what would happen to the line if you forgot the background.'],
    care: ['Hold the source with tongs, point it away from people and keep it in its lead box when you are not counting.', 'Counts are never exactly the same twice. The scatter is about the square root of the count, so large counts are better.', 'At very high rates a real counter misses some particles. This is left out here.'],
    setup: r => ({ t: 0, T: r(60, 110, 5), bg: r(30, 60, 1), mode: '', clock: 0, target: 0, count: null, back: null }),
    controls: [
      { key: 't', label: 'Age of the sample', min: 0, max: 240, step: 20, unit: 's' },
      { label: 'Count background for 100 s', act: s => { s.mode = 'back'; s.clock = 0; s.back = null; s.target = scatter(s, s.bg * 10); }, when: s => !s.mode },
      { label: 'Count sample for 10 s', act: s => { s.mode = 'count'; s.clock = 0; s.count = null; s.target = scatter(s, 3000 * 0.5 ** (s.t / s.T) + s.bg); }, when: s => !s.mode },
    ],
    change: s => { s.mode = ''; s.clock = 0; s.count = null; },
    // The timer runs 40 times faster for the background and 5 times faster for the sample.
    tick: (s, dt) => { if (!s.mode) return; const end = s.mode === 'back' ? 100 : 10; s.clock = Math.min(end, s.clock + dt * (s.mode === 'back' ? 40 : 5)); if (s.clock === end) { s[s.mode] = s.target; s.mode = ''; } },
    draw: (k, s) => {
      const out = s.mode === 'count', part = s.mode ? Math.round((s.target * s.clock) / (out ? 10 : 100)) : 0;
      k.bench(); k.rect(40, 290, 130, 120, { fill: '#7c858f', r: 4 }); k.rect(66, 316, 78, 68, { fill: '#59616a' }); k.text('Lead box', 105, 270, { align: 'center' });
      const x = out ? 250 : 105, y = out ? 250 : 356; k.circle(x, y, 13, { fill: k.C.yellow });
      if (out) for (let i = 0; i < 5; i++) { const q = (-30 + i * 15) * RAD, d = 20 + ((s.clock * 60 + i * 17) % 40); k.line(x + d * Math.cos(q), y + d * Math.sin(q), x + (d + 12) * Math.cos(q), y + (d + 12) * Math.sin(q), { color: k.C.orange }); }
      k.rect(330, 228, 150, 44, { fill: k.C.metal, r: 6 }); k.rect(326, 232, 8, 36, { fill: k.C.glass }); k.text('Geiger tube', 405, 206, { align: 'center' }); k.stand(405, 272, 410); k.wire([[480, 250], [540, 250], [540, 200], [575, 200]]);
      k.rect(570, 70, 210, 290, { fill: '#eef1f4', r: 8 }); k.text('Sample, 10 s', 675, 94, { align: 'center' }); k.digital(675, 126, out ? part : s.count ?? '----', '', { width: 150 });
      k.text('Background, 100 s', 675, 182, { align: 'center' }); k.digital(675, 214, s.mode === 'back' ? part : s.back ?? '----', '', { width: 150 });
      k.text('Timer', 675, 270, { align: 'center' }); k.digital(675, 302, s.clock.toFixed(1), 's', { width: 150 });
      k.text(out ? 'Counting the sample' : s.mode ? 'Counting the background' : 'Counter ready', 330, 90, { align: 'center', bold: true });
    },
    columns: [
      { key: 't', label: 'Age t', unit: 's', from: s => s.t },
      { key: 'N', label: 'Count in 10 s', read: s => s.count, tol: 0.5, when: s => s.count !== null || 'Count the sample for 10 s first.' },
      { key: 'B', label: 'Background for 10 s', read: s => Math.round(s.back / 10), tol: 1, when: s => s.back !== null || 'Count the background for 100 s first.' },
      { key: 'net', label: 'Net count N', calc: q => q.N - q.B, dp: 0 },
      { key: 'ln', label: 'ln N', calc: q => Math.log(q.N - q.B), dp: 3 },
    ],
    unique: true,
    rows: 6,
    graph: { x: 't', y: 'ln', fit: 'line' },
    results: [
      { ask: 'Half-life of the source', unit: 's', from: (rows, line) => -Math.LN2 / line.m, true: s => s.T, tol: 0.06 },
      { ask: 'If you forget to subtract the background, the half-life comes out', pick: ['Too long', 'Too short', 'The same'], answer: () => 'Too long' },
      { ask: 'After three half-lives, the part of the source that has decayed is', pick: ['1/8', '3/4', '7/8', 'All of it'], answer: () => '7/8' },
    ],
    why: 'Each nucleus has a fixed chance of decaying in the next second, whatever its age. That is why the net count halves in equal times. Your value may be a few percent off, because decay is random. More counts make it better.',
    trials: [{ set: { t: 0 }, do: ['Count background for 100 s', 'Count sample for 10 s'], wait: 3 }, ...[40, 80, 120, 160, 200].map(t => ({ set: { t }, do: ['Count sample for 10 s'], wait: 3 }))],
    viva: [
      ['Where does background radiation come from?', 'From rocks and soil, radon gas in the air, building materials and cosmic rays.'],
      ['Why count the background for 100 s and not for 10 s?', 'The fractional scatter is 1/√N, so a count ten times larger is about three times more exact.'],
      ['Does heating the source change its half-life?', 'No. Decay happens in the nucleus, and ordinary heat or chemistry does not reach it.'],
    ],
    problems: [
      r => {
        const Z = r([1, 2, 3]), p = r([1, 2, 3]), q = p + r([1, 2, 3]), E = 13.6 * Z * Z * (1 / p ** 2 - 1 / q ** 2), a = 1240 / E;
        return { q: `An electron in ${['a hydrogen atom', 'a He⁺ ion', 'a Li²⁺ ion'][Z - 1]} falls from n = ${q} to n = ${p}. Find the wavelength of the photon. Take 13.6 eV for hydrogen and hc = 1240 eV nm.`, a, unit: 'nm', tol: 0.01, how: `The energy is 13.6Z²(1/n₁² − 1/n₂²) = 13.6 × ${Z * Z} × (1/${p * p} − 1/${q * q}) = ${n(E)} eV. The wavelength is 1240/${n(E)} = ${n(a)} nm.` };
      },
      r => {
        const P = r(200, 1000, 100), e = r([25, 30, 40]), N = (P * 1e6 * 86400 * 100) / (e * 200 * 1.6e-13), a = (N * 235) / 6.022e23 / 1000;
        return { q: `A nuclear power station gives ${P} MW of electric power and turns ${e}% of the heat into electricity. Each fission of uranium-235 gives 200 MeV. What mass of uranium-235 is split in one day? Take 1 MeV = 1.6 × 10⁻¹³ J.`, a, unit: 'kg', tol: 0.01, how: `The heat power is ${P}/${e / 100} = ${n((100 * P) / e)} MW. In one day this is ${n((100 * P) / e)} × 10⁶ × 86400 = ${n((P * 1e8 * 86400) / e / 1e13)} × 10¹³ J. Each fission gives 200 × 1.6 × 10⁻¹³ = 3.2 × 10⁻¹¹ J, so there are ${n(N / 1e24)} × 10²⁴ fissions. The mass is ${n(N / 1e24)} × 10²⁴ × 235/(6.022 × 10²³) g = ${n(a)} kg.` };
      },
      r => {
        const T = r([2, 4, 5, 6]), R = r([200, 400, 600, 800]), t1 = T * r([1, 2, 3]) + r([0, 1]), t2 = T * r([1, 2]) + r([1, 3]), g = 1 - 2 ** (-t1 / T), a = R * g * 2 ** (-t2 / T);
        return { q: `A reactor makes a radioactive isotope at a steady rate of ${R} million nuclei per second. Its half-life is ${T} h. There is none at first. The reactor runs for ${t1} h and is then switched off. Find the activity ${t2} h after that.`, a, unit: 'million decays per second', tol: 0.01, how: `While the reactor runs, dN/dt = R − λN, so the activity grows as λN = R(1 − e^(−λt)) = R(1 − 2^(−t/T)). After ${t1} h it is ${R} × (1 − 2^(−${t1}/${T})) = ${n(R * g)} million per second. After it is switched off the activity only falls: ${n(R * g)} × 2^(−${t2}/${T}) = ${n(a)} million decays per second.` };
      },
    ],
  },
  {
    id: 'jp2-9',
    aim: 'Identify two hidden logic gates from their truth tables, and find how many NAND gates would replace the first one.',
    needs: ['Sealed board with gate X and gate Y', 'Three input switches A, B and C', 'Dial voltmeter at the output P of gate X', 'LED at the output Q of gate Y', '5 V supply'],
    idea: 'A gate has only two output levels. Near 0 V is logic 0, and above about 2.4 V is logic 1. Gate X takes A and B and gives P. Gate Y takes P and C and gives Q. The pattern of 0s and 1s in the truth table tells you the gate.',
    steps: ['Set the switches A, B and C.', 'Read the voltmeter at P and look at the LED at Q.', 'Go through all eight settings of the switches.', 'Group your rows by A and B to find gate X. After that, group them by P and C to find gate Y.', 'Before the last two rows, use what you have to predict P and Q.'],
    care: ['Never leave an input unconnected. A free input can float to either level.', 'Real gates don\'t give exactly 0 V or 5 V, so decide the level from the range.'],
    setup: r => ({ A: '0', B: '0', C: '0', X: r(Object.keys(gates)), Y: r(Object.keys(gates)), hi: r(3.4, 4.6, 0.2), lo: r([0.1, 0.2, 0.3]) }),
    controls: ['A', 'B', 'C'].map(key => ({ key, label: `Switch ${key}`, options: ['0', '1'] })),
    draw: (k, s) => {
      const P = middle(s), Q = last(s), live = v => ({ color: v ? k.C.red : k.C.lead, w: 3 });
      k.rect(200, 30, 440, 235, { fill: '#e3efe6', r: 10 }); k.text('Sealed board', 216, 246);
      for (const [name, y] of [['A', 70], ['B', 130], ['C', 210]]) { const on = s[name] === '1'; k.rect(80, y - 13, 56, 26, { fill: on ? '#f3c1b8' : k.C.white, r: 13 }); k.circle(on ? 122 : 94, y, 10, { fill: on ? k.C.red : k.C.metal }); k.text(name, 56, y, { bold: true }); }
      k.wire([[136, 70], [260, 70]], live(+s.A)); k.wire([[136, 130], [260, 130]], live(+s.B)); k.wire([[136, 210], [440, 210], [440, 170], [480, 170]], live(+s.C)); k.wire([[360, 100], [480, 100]], live(P)); k.wire([[580, 135], [700, 135]], live(Q));
      k.rect(260, 50, 100, 100, { fill: k.C.lead, r: 6 }); k.text('Gate X', 310, 100, { align: 'center', color: k.C.white }); k.rect(480, 80, 100, 110, { fill: k.C.lead, r: 6 }); k.text('Gate Y', 530, 135, { align: 'center', color: k.C.white });
      k.circle(410, 100, 5, { fill: k.C.lead }); k.text('P', 410, 80, { align: 'center', bold: true }); k.wire([[410, 100], [410, 280]], { w: 1.5 });
      if (Q) k.circle(716, 135, 32, { fill: k.C.red, color: null, alpha: 0.3 }); k.circle(716, 135, 16, { fill: Q ? k.C.red : '#e6d6d6' }); k.text('LED at Q', 716, 185, { align: 'center' });
      k.meter(410, 358, P ? s.hi : s.lo, 5, 'V', { r: 88 }); k.text('Voltmeter at P', 530, 420);
    },
    columns: [
      ...['A', 'B', 'C'].map(key => ({ key, label: key, from: s => s[key] })),
      { key: 'V', label: 'Voltage at P', unit: 'V', read: s => (middle(s) ? s.hi : s.lo), tol: 0.2 },
      { key: 'P', label: 'Level P', calc: q => (q.V > 2.4 ? 1 : 0), dp: 0 },
      { key: 'Q', label: 'LED at Q', pick: ['Lit (1)', 'Dark (0)'], read: s => (last(s) ? 'Lit (1)' : 'Dark (0)') },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Gate X is', pick: Object.keys(gates), answer: s => s.X },
      { ask: 'Gate Y is', pick: Object.keys(gates), answer: s => s.Y },
      { ask: 'Fewest two-input NAND gates that can replace gate X', unit: 'gates', from: rows => NANDS[firstGate(rows)] ?? NaN, true: s => NANDS[s.X], tol: 0.01 },
    ],
    why: 'Four rows are enough to name a gate with two inputs. AND, OR and XOR differ from NAND, NOR and XNOR only by a NOT at the output. NAND is called universal because every other gate can be built from it, so a chip can be made from one kind of gate.',
    trials: ['000', '001', '010', '011', '100', '101', '110', '111'].map(t => ({ set: { A: t[0], B: t[1], C: t[2] } })),
    viva: [
      ['How do you make a NOT gate from a NAND gate?', 'Join its two inputs together. Then the output is the opposite of the input.'],
      ['State De Morgan\'s rules in words.', 'NOT (A AND B) is the same as (NOT A) OR (NOT B). NOT (A OR B) is the same as (NOT A) AND (NOT B).'],
      ['Which gate gives 1 only when its inputs are different?', 'XOR. It is used to add two binary digits.'],
    ],
    problems: [
      r => {
        const Vs = r(8, 20, 1), R = r([200, 400, 500]), RL = r([200, 300, 600, 1000]), Vz = r([5, 6, 8]), open = (Vs * RL) / (R + RL), on = open > Vz, a = on ? Vz : open;
        return { q: `A ${Vs} V supply is joined through ${R} Ω to a ${Vz} V Zener diode in reverse bias. A load of ${RL} Ω is in parallel with the diode. Find the voltage across the load.`, a, unit: 'V', tol: 0.01, how: `First leave the diode out. The load then gets ${Vs} × ${RL}/(${R} + ${RL}) = ${n(open)} V. ${on ? `This is more than ${Vz} V, so the diode breaks down and holds the load at ${Vz} V.` : `This is not more than ${Vz} V, so the diode does not conduct and the load keeps ${n(open)} V.`}` };
      },
      r => {
        const c = r(1, 9, 1), p = r([15, 16]), L = r(0.5, 2, 0.5), A = r([0.02, 0.05, 0.1]), sg = 1.6e-19 * c * 10 ** p * 1350, a = L / (sg * A);
        return { q: `A silicon bar is doped with ${c} × 10${p === 15 ? '¹⁵' : '¹⁶'} phosphorus atoms per cm³. It is ${L} cm long and has a cross-section of ${A} cm². The mobility of electrons is 1350 cm²/(V s). Find its resistance at room temperature, where every phosphorus atom has given its extra electron. Silicon alone has 1.5 × 10¹⁰ electrons per cm³.`, a, unit: 'Ω', tol: 0.01, how: `The electrons from doping are far more than those of pure silicon, so N = ${c} × 10${p === 15 ? '¹⁵' : '¹⁶'} per cm³. Holes are fewer still and can be left out. The conductivity is eNμ = 1.6 × 10⁻¹⁹ × N × 1350 = ${n(sg)} per Ω cm. The resistance is L/(σA) = ${L}/(${n(sg)} × ${A}) = ${n(a)} Ω.` };
      },
      r => {
        const Vz = r([5, 6, 8, 10]), P = r([0.2, 0.4, 0.5, 1]), R = r([100, 150, 200]), RL = r([200, 250, 400, 500]), I = P / Vz + Vz / RL, a = Vz + R * I;
        return { q: `A ${Vz} V Zener diode is rated at ${P} W. It keeps the voltage steady across a ${RL} Ω load, and the supply is joined through ${R} Ω. What is the highest supply voltage that does not harm the diode?`, a, unit: 'V', tol: 0.01, how: `The rating allows a diode current of ${P}/${Vz} = ${n((1000 * P) / Vz)} mA. The load is at ${Vz} V, so it takes ${Vz}/${RL} = ${n((1000 * Vz) / RL)} mA. By the junction rule the series resistor carries the sum, ${n(1000 * I)} mA, and has ${R} × ${n(I)} = ${n(R * I)} V across it. The supply can be at most ${Vz} + ${n(R * I)} = ${n(a)} V.` };
      },
    ],
  },
  {
    id: 'jp2-10',
    aim: 'Read two instruments that have zero errors of opposite sign, correct the readings, and find the volume of a small metal pin.',
    needs: ['Vernier callipers with a zero error, least count 0.1 mm', 'Screw gauge with a zero error, pitch 1 mm and 100 divisions', 'Small metal pin'],
    idea: 'With the jaws closed an instrument should read zero. If it reads something else, that reading is the zero error, and true value = reading − zero error. If the vernier zero is to the left of the main zero and mark k lines up, the error is −(10 − k) × 0.1 mm. If the closed screw gauge shows 95, it is −5 divisions, which is −0.05 mm.',
    steps: ['Close the jaws of both instruments and read each zero error with its sign. This is your first row.', 'Say whether each instrument will make the pin look too large or too small.', 'Measure the pin at three places. The callipers read its length and the screw gauge reads its diameter.', 'Take the mean of each and correct it.', 'Work out the volume πd²L/4.'],
    care: ['Subtracting a negative zero error makes the value larger. Check the sign twice.', 'Turn the screw gauge by its ratchet, so that it does not squeeze the pin.', 'Turn the screw one way only while you measure. This avoids backlash error.'],
    setup: r => { const sign = r([1, -1]); return { place: places[0], L: r(6, 9, 0.1), d: r(0.8, 1.4, 0.01), vz: sign * r(0.2, 0.4, 0.1), sz: -sign * r(0.04, 0.08, 0.01) }; },
    controls: [{ key: 'place', label: 'Between the jaws', options: places }],
    draw: (k, s) => {
      const v = callipers(s), g = gauge(s), at = places.indexOf(s.place);
      k.text('Vernier callipers: length', 40, 24); k.vernier(56, 92, v, { px: 28, count: marks(v) });
      k.text('Screw gauge: diameter', 40, 190); k.screw(56, 284, g, { px: 40 });
      k.text(at ? `Pin measured at place ${at}` : 'Jaws closed, nothing between them', 40, 400, { bold: true });
      k.text('Pin, drawn larger', 660, 200, { align: 'center' }); k.rect(570, 226, 180, 26, { fill: k.C.metal, r: 3 });
      [600, 660, 720].forEach((x, i) => { k.line(x, 258, x, 272, { color: at === i + 1 ? k.C.red : k.C.soft, w: at === i + 1 ? 4 : 2 }); k.text(i + 1, x, 286, { align: 'center', color: at === i + 1 ? k.C.red : k.C.soft }); });
      k.text('Each sleeve mark is 1 mm', 660, 340, { align: 'center', size: 15 }); k.text('Each thimble mark is 0.01 mm', 660, 364, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'place', label: 'Between the jaws', from: s => s.place },
      { key: 'v', label: 'Callipers', unit: 'mm', read: callipers, tol: 0.05 },
      { key: 's', label: 'Screw gauge', unit: 'mm', read: gauge, tol: 0.005 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Length of the pin, corrected', unit: 'mm', from: rows => fixed(rows, 'v'), true: s => s.L, tol: 0.01 },
      { ask: 'Mean diameter of the pin, corrected', unit: 'mm', from: rows => fixed(rows, 's'), true: s => s.d, tol: 0.01 },
      { ask: 'Volume of the pin', unit: 'mm³', from: rows => (Math.PI / 4) * fixed(rows, 's') ** 2 * fixed(rows, 'v'), true: s => (Math.PI / 4) * s.d ** 2 * s.L, tol: 0.02 },
      { ask: 'Which instrument has the negative zero error?', pick: ['Vernier callipers', 'Screw gauge'], answer: s => (s.vz < 0 ? 'Vernier callipers' : 'Screw gauge') },
    ],
    why: 'A zero error is the same in every reading, so taking a mean does not remove it. You must find it and subtract it with its sign. A mean helps only against errors that go both ways, such as a pin that is not perfectly round.',
    trials: places.map(place => ({ set: { place } })),
    viva: [
      ['Does a zero error change the difference of two readings?', 'No. It is in both readings, so it cancels.'],
      ['What is backlash error?', 'The screw fits loosely in its nut, so when you change direction it turns a little before it moves forward.'],
      ['Why is the diameter measured at several places?', 'A pin is never perfectly round or even, so the mean is closer to the true value.'],
    ],
    problems: [
      r => {
        const N = r([20, 25, 50]), lc = 1 / N, j = N - r(2, 6, 1), M = r(12, 40, 1), m = r(2, N - 7, 1), a = M + m * lc + (N - j) * lc;
        return { q: `On a pair of vernier callipers the main scale is in mm, and ${N} vernier divisions equal ${N - 1} main divisions. With the jaws closed the vernier zero is to the left of the main zero, and vernier mark ${j} lines up with a main scale mark. For a rod, the main scale shows ${M} mm and vernier mark ${m} lines up. Find the true length.`, a, unit: 'mm', tol: 0.0004, how: `The least count is 1 − ${N - 1}/${N} = ${lc} mm. The vernier zero is to the left, so the error is negative: −(${N} − ${j}) × ${lc} = −${n((N - j) * lc)} mm. The reading is ${M} + ${m} × ${lc} = ${n(M + m * lc)} mm. The true length is ${n(M + m * lc)} − (−${n((N - j) * lc)}) = ${n(a)} mm.` };
      },
      r => {
        const p = r(15, 20, 0.1), e = r(0.6, 1.5, 0.1), q = round(3 * p + 2 * e, 1), a = (q - 3 * p) / 0.6;
        return { q: `In a resonance tube the first two resonances with the same fork come at air columns of ${p} cm and ${q} cm. The end correction is 0.3 times the inside diameter of the tube. Find the diameter.`, a, unit: 'cm', tol: 0.01, how: `With the end correction e, the lengths fit a quarter and three quarters of a wavelength: ${p} + e = λ/4 and ${q} + e = 3λ/4. So ${q} + e = 3(${p} + e), which gives e = (${q} − ${n(3 * p)})/2 = ${n((q - 3 * p) / 2)} cm. The diameter is e/0.3 = ${n(a)} cm.` };
      },
      r => {
        const k = r(44, 48, 1), m = r(10, 35, 1), read = 0.5 + m / 100, d = read + (50 - k) / 100, L = r(1.5, 3, 0.5), M = r(4, 8, 1), x = round((4 * M * 9.8 * L) / (Math.PI * d * d * 200), 2), a = (4 * M * 9.8 * L) / (Math.PI * d * d * x * 100);
        return { q: `A screw gauge has a pitch of 0.5 mm and 50 divisions. When it is closed, division ${k} is on the line, just below zero. On a wire the sleeve shows 0.5 mm and division ${m} is on the line. The wire is ${L} m long and stretches by ${x} mm under a load of ${M} kg. Find Young's modulus. Take g = 9.8 m/s².`, a, unit: '× 10¹¹ Pa', tol: 0.01, how: `The least count is 0.5/50 = 0.01 mm. The zero error is −(50 − ${k}) × 0.01 = −${n((50 - k) / 100)} mm. The reading is 0.5 + ${m} × 0.01 = ${n(read)} mm, so the true diameter is ${n(read)} + ${n((50 - k) / 100)} = ${n(d)} mm. Y = 4MgL/(πd²ΔL) = 4 × ${M} × 9.8 × ${L}/(π × (${n(d)} × 10⁻³)² × ${x} × 10⁻³) = ${n(a)} × 10¹¹ Pa. Without the correction the answer would be ${n(100 * ((d / read) ** 2 - 1), 3)}% too large.` };
      },
    ],
  },
];
