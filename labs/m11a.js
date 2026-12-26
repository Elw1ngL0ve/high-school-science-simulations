import { fit } from '../src/engine.js';
import { block } from './m9a.js';

const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const sum = list => list.reduce((t, v) => t + v, 0);
const shuffle = (r, list) => { const left = [...list], out = []; while (left.length) out.push(left.splice(Math.floor(r(0, left.length)), 1)[0]); return out; };
const sup = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
const curly = list => (list.length ? `{${list.join(', ')}}` : '{ }');

// Slanting lines drawn only where test(x, y) is true. slope is 1 or -1.
const hatch = (k, [x0, y0, x1, y1], test, slope, color) => {
  const h = y1 - y0;
  for (let c = -h; c < x1 - x0; c += 9) {
    let from = null;
    for (let t = 0; t <= h + 3; t += 3) {
      const x = x0 + c + t, y = slope > 0 ? y1 - t : y0 + t, ok = t <= h && x >= x0 && x <= x1 && test(x, y);
      if (ok && !from) from = [x, y];
      if (!ok && from) { k.line(...from, x - 3, slope > 0 ? y + 3 : y - 3, { color, w: 1.5 }); from = null; }
    }
  }
};
// Which part of a Venn diagram a point is in: 1 for the first circle + 2 for the second + 4 for the third.
const partOf = (circles, x, y) => sum(circles.map(([cx, cy, R], i) => (Math.hypot(x - cx, y - cy) < R ? 2 ** i : 0)));
// Dots on a grid, wanted[i] of them in part i, clear of the circle edges.
const scatter = (r, [x0, y0, x1, y1], gap, clear, circles, wanted) => {
  const left = [...wanted], cells = [];
  for (let x = x0; x <= x1; x += gap) for (let y = y0; y <= y1; y += gap) if (circles.every(([cx, cy, R]) => Math.abs(Math.hypot(x - cx, y - cy) - R) > clear)) cells.push([x, y]);
  return shuffle(r, cells).filter(([x, y]) => left[partOf(circles, x, y)]-- > 0);
};

// m11a-1
const letters = ['a', 'b', 'c', 'd'];
const newList = s => { s.list = []; s.in = []; s.note = ''; };
// Every subset once, moving one letter at a time.
const allSubsets = n => each(2 ** n, i => i).flatMap(i => (i ? [`Move ${letters[Math.log2(i & -i)]}`, 'Write this subset'] : ['Write this subset']));

// m11a-3
const venn = [[235, 225, 125], [385, 225, 125]];
const sets = { A: p => p & 1, B: p => p & 2, 'A ∪ B': p => p, 'A ∩ B': p => p === 3, 'A − B': p => p === 1, '(A ∪ B)′': p => !p, 'A′ ∩ B′': p => !(p & 1) && !(p & 2) };
const parts = { 'Neither part': 0, 'Part in A only': 1, 'Part in B only': 2, 'Part in both': 3 };
const shadedRight = s => Object.values(parts).every(p => !!sets[s.set](p) === s.on[p]);
// The two tiny circles keep dots away from the names A and B.
const vennDots = r => scatter(r, [76, 72, 544, 378], 27, 11, [...venn, [128, 112, 6], [492, 112, 6]], [r(2, 6, 1), r(3, 8, 1), r(3, 8, 1), r(2, 5, 1)]);
const inSet = (s, name) => s.dots.filter(([x, y]) => sets[name](partOf(venn, x, y))).length;

// m11a-4. Each side of the law has two sets to colour, and says whether both colours are needed or any one.
const three = [[210, 160, 88], [158, 250, 88], [262, 250, 88]];
const A = p => p & 1, B = p => p & 2, D = p => p & 4;
const laws = {
  'A ∩ (B ∪ C)': [
    { name: 'A ∩ (B ∪ C)', first: ['A', A], second: ['B ∪ C', p => B(p) || D(p)], both: true },
    { name: '(A ∩ B) ∪ (A ∩ C)', first: ['A ∩ B', p => A(p) && B(p)], second: ['A ∩ C', p => A(p) && D(p)], both: false }],
  'A ∪ (B ∩ C)': [
    { name: 'A ∪ (B ∩ C)', first: ['A', A], second: ['B ∩ C', p => B(p) && D(p)], both: false },
    { name: '(A ∪ B) ∩ (A ∪ C)', first: ['A ∪ B', p => A(p) || B(p)], second: ['A ∪ C', p => A(p) || D(p)], both: true }],
};
const dotsIn = (s, side) => { const q = laws[s.law][side]; return s.dots.filter(([x, y]) => { const p = partOf(three, x, y), a = !!q.first[1](p), b = !!q.second[1](p); return q.both ? a && b : a || b; }).length; };
const newDots = r => scatter(r, [66, 76, 354, 344], 16, 7, [...three, [292, 96, 6], [78, 330, 6], [342, 330, 6]], [r(1, 3, 1), r(2, 5, 1), r(2, 5, 1), r(1, 2, 1), r(2, 5, 1), r(1, 2, 1), r(1, 2, 1), r(1, 3, 1)]);

// m11a-5. Hidden rules for the two boards, for a = 1 to 4 and b = 1 to 6.
const one = { 'b = a + 1': (a, b) => b === a + 1, 'b = a + 2': (a, b) => b === a + 2, 'b = 5 − a': (a, b) => b === 5 - a, 'b = 7 − a': (a, b) => b === 7 - a };
const many = [(a, b) => b % a === 0, (a, b) => b > a, (a, b) => b === 2 * a, (a, b) => b < a, (a, b) => b === a || b === 6];
const lit = (s, a = s.a) => each(6, i => i + 1).filter(b => s.boards[s.board](a, b));

// m11a-6. Each card lists the arrows that leave the inputs 1 to 4, as positions in p, q, r, s.
const outs = ['p', 'q', 'r', 's'];
const newCards = r => {
  const mix = () => shuffle(r, [0, 1, 2, 3]), few = () => { const [a, b] = mix(); return shuffle(r, [[a], [a], [b], [b]]); };
  const oneOne = () => mix().map(v => [v]), constant = () => { const a = r(0, 3, 1); return each(4, () => [a]); };
  const twice = () => { const [a, b, ...c] = mix(); return shuffle(r, [[a, b], [a], [b], [c[0]]]); }, none = () => shuffle(r, [...oneOne().slice(1), []]), both = () => { const [a, b, c] = mix(); return shuffle(r, [[a, b], [c], [c], []]); };
  return shuffle(r, [oneOne(), few(), twice(), none(), r([constant, both])(), r([few, twice])()]);
};
const isFunction = card => card.every(q => q.length === 1);

// m11a-10. Greatest height and turning speed.
const waves = { 'sin x': [1, 1], 'sin 2x': [1, 2], '2 sin x': [2, 1], 'sin (x/2)': [1, 0.5] };

// m11a-11
const complex = (a, b) => (b ? `${a} + ${b === 1 ? '' : b}i` : String(a));
const turned = s => { const [c, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][s.n % 4]; return [s.a * c - s.b * d || 0, s.a * d + s.b * c || 0]; };

// m11a-12
const heights = s => [s.x - s.p, s.up * (s.x - s.q) || 0];
const zeroOf = (rows, key) => { const line = fit(rows.map(q => [q.x, q[key]])); return -line.c / line.m; };

// m11a-13
const holds = (q, [x, y]) => (q.sign === '≤' ? q.a * x + q.b * y <= q.c : q.a * x + q.b * y >= q.c);
const ineq = q => `${q.a === 1 ? '' : q.a}x ${q.b < 0 ? '−' : '+'} ${Math.abs(q.b) === 1 ? '' : Math.abs(q.b)}y ${q.sign} ${q.c}`;

// m11a-14: every way to choose r of the first n letters.
const combos = (n, r, from = 0) => (r ? each(n - from, i => from + i).flatMap(i => combos(n, r - 1, i + 1).map(q => ['ABCDEF'[i], ...q])) : [[]]);
const factorial = n => (n > 1 ? n * factorial(n - 1) : 1), choose = (n, r) => factorial(n) / factorial(r) / factorial(n - r);
const average = list => sum(list) / list.length;

export default [
  {
    id: 'm11a-1',
    aim: 'List every subset of a small set and find the rule for how many there are.',
    needs: ['Letter tiles a, b, c and d', 'A tray for the subset', 'A sheet for the list'],
    idea: 'A subset is made by taking some, all or none of the elements of a set. For each element there are only two choices: put it in or leave it out. The empty set { } and the whole set also count as subsets.',
    steps: ['Choose how many elements the set A has.', 'Move letters into the tray to make a subset, then write it in the list. An empty tray is the empty set.', 'Go on until you cannot make a new subset.', 'Count the subsets in your list and write the number in your table.', 'Do this for at least four sizes of A, then find the rule.'],
    care: ['Don\'t forget the empty set and the set A itself.', 'Change one letter at a time, so that you don\'t miss a subset.', 'The order of letters does not matter: {a, b} and {b, a} are the same set.'],
    setup: () => ({ n: 2, list: [], in: [], note: '' }),
    controls: [
      { key: 'n', label: 'Elements in A', min: 0, max: 4, step: 1 },
      ...letters.map((c, i) => ({ label: `Move ${c}`, when: s => i < s.n, act: s => { s.in = s.in.includes(c) ? s.in.filter(q => q !== c) : [...s.in, c].sort(); s.note = ''; } })),
      { label: 'Write this subset', act: s => { const t = curly(s.in); if (s.list.includes(t)) s.note = `${t} is already in the list.`; else { s.list.push(t); s.note = ''; } } },
      { label: 'Clear the list', act: newList },
    ],
    change: newList,
    draw: (k, s) => {
      k.text(`A = ${curly(letters.slice(0, s.n))}`, 40, 36, { bold: true });
      k.rect(40, 76, 300, 90, { fill: k.C.glass, r: 8 }); k.text('Tray: in the subset', 40, 62, { size: 15, color: k.C.soft });
      k.rect(40, 236, 300, 90, { fill: '#f1ead9', r: 8 }); k.text('Left out', 40, 222, { size: 15, color: k.C.soft });
      letters.slice(0, s.n).forEach((c, i) => { const y = s.in.includes(c) ? 121 : 281, x = 82 + i * 72; k.rect(x - 25, y - 25, 50, 50, { fill: k.C.yellow, r: 6 }); k.text(c, x, y, { size: 24, bold: true, align: 'center' }); });
      k.text(s.note || 'Each letter is either in the tray or left out.', 40, 370, { size: 15, color: s.note ? k.C.red : k.C.soft });
      k.rect(400, 24, 370, 402, { fill: k.C.white, r: 4 }); k.text('Subsets written so far', 585, 48, { align: 'center', bold: true });
      s.list.forEach((t, i) => k.text(t, 440 + (i % 2) * 170, 90 + Math.floor(i / 2) * 43, { size: 19, color: k.C.ink }));
    },
    columns: [
      { key: 'n', label: 'Elements in A', from: s => s.n },
      { key: 'N', label: 'Subsets', read: s => s.list.length, tol: 0.1, when: s => s.list.length === 2 ** s.n || 'There are more subsets to find.' },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Number of subsets of a set with 6 elements', from: rows => { const q = rows.at(-1); return q.N * 2 ** (6 - q.n); }, true: () => 64, tol: 0.001 },
      { ask: 'A set with n elements has', pick: ['2n subsets', 'n² subsets', '2ⁿ subsets', 'n + 2 subsets'], answer: () => '2ⁿ subsets' },
    ],
    why: 'Each new element doubles the list: every old subset stays, and every old subset with the new element put in is added. So n elements give 2 × 2 × ... × 2 = 2ⁿ subsets.',
    trials: [0, 1, 2, 3, 4].map(n => ({ set: { n }, do: allSubsets(n) })),
    viva: [
      ['How many subsets does the empty set have?', 'One, the empty set itself, because 2⁰ = 1.'],
      ['What is a proper subset?', 'A subset that is not equal to the set. A set with n elements has 2ⁿ − 1 proper subsets.'],
      ['What is the power set of A?', 'The set of all the subsets of A. It has 2ⁿ elements when A has n elements.'],
    ],
  },
  {
    id: 'm11a-2',
    aim: 'Find how many different relations there are from a set A to a set B.',
    needs: ['Cards with the elements of A and B', 'Pieces of thread', 'Dot paper'],
    idea: 'A × B is the set of all ordered pairs (a, b) with a from A and b from B. A relation from A to B is any subset of A × B. So to make a relation you go through the pairs one by one and decide whether to put each pair in or leave it out.',
    steps: ['Choose how many elements A and B have. Each line joins one pair of A × B. Count the lines.', 'Press the button to use the next pair. Each relation on the sheet is kept as it is, and is also copied with the new pair put in.', 'Go on until all the pairs are used.', 'Count the relations on the sheet. Each small box is one relation: a dark dot is a pair that is in it.', 'Repeat for at least four choices of A and B with different numbers of pairs.'],
    care: ['The box with no dark dot is the empty relation. It counts too.', 'Count one row of boxes and the number of rows, then multiply.'],
    setup: () => ({ m: 1, n: 2, used: 0 }),
    controls: [
      { key: 'm', label: 'Elements in A', min: 1, max: 2, step: 1 },
      { key: 'n', label: 'Elements in B', min: 1, max: 3, step: 1 },
      { label: 'Use the next pair', when: s => s.used < s.m * s.n, act: s => { s.used++; } },
    ],
    change: s => { s.used = 0; },
    draw: (k, s) => {
      const ya = i => 225 + (i - (s.m - 1) / 2) * 110, yb = j => 225 + (j - (s.n - 1) / 2) * 90;
      k.ellipse(80, 225, 44, 150, { fill: k.C.glass }); k.ellipse(270, 225, 44, 150, { fill: '#f1ead9' });
      k.text('A', 80, 54, { align: 'center', bold: true, size: 20 }); k.text('B', 270, 54, { align: 'center', bold: true, size: 20 });
      each(s.m * s.n, p => k.line(98, ya(Math.floor(p / s.n)), 252, yb(p % s.n), p < s.used ? { color: k.C.ink, w: 3 } : { color: k.C.soft, w: 1.5, dash: [5, 5] }));
      each(s.m, i => k.text(i + 1, 80, ya(i), { align: 'center', size: 20 })); each(s.n, j => k.text(['p', 'q', 'r'][j], 270, yb(j), { align: 'center', size: 20 }));
      k.text('Thick lines: pairs already used', 175, 408, { align: 'center', size: 15, color: k.C.soft });
      k.text('Sheet of relations', 580, 28, { align: 'center', bold: true });
      each(2 ** s.used, t => {
        const x = 386 + (t % 8) * 49, y = 48 + Math.floor(t / 8) * 44;
        k.rect(x, y, 45, 39, { fill: s.used && t >= 2 ** (s.used - 1) ? '#fbf0c8' : k.C.white, w: 1, color: k.C.soft });
        each(s.m * s.n, p => k.circle(x + 22.5 + ((p % s.n) - (s.n - 1) / 2) * 13, y + 19.5 + (Math.floor(p / s.n) - (s.m - 1) / 2) * 15, 4, t & (1 << p) ? { fill: k.C.ink, color: k.C.ink, w: 1 } : { fill: k.C.white, color: k.C.soft, w: 1 }));
      });
      k.text('Yellow boxes: copies with the newest pair put in', 580, 420, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'm', label: 'Elements in A', from: s => s.m },
      { key: 'n', label: 'Elements in B', from: s => s.n },
      { key: 'p', label: 'Pairs in A × B', read: s => s.m * s.n, tol: 0.1 },
      { key: 'N', label: 'Relations', read: s => 2 ** s.used, tol: 0.1, when: s => s.used === s.m * s.n || 'Use all the pairs first.' },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Number of relations from a set of 3 elements to a set of 3 elements', from: rows => { const q = rows.at(-1); return q.N ** (9 / q.p); }, true: () => 512, tol: 0.001 },
      { ask: 'If A has m elements and B has n elements, the number of relations is', pick: ['m × n', '2ᵐ⁺ⁿ', '2ᵐⁿ', 'nᵐ'], answer: () => '2ᵐⁿ' },
    ],
    why: 'A × B has m × n pairs, and a relation is any subset of it. Each pair doubles the number of relations, so there are 2ᵐⁿ of them. Only nᵐ of these are functions.',
    trials: [[1, 1], [1, 2], [1, 3], [2, 2], [2, 3]].map(([m, n]) => ({ set: { m, n }, do: each(m * n, () => 'Use the next pair') })),
    viva: [
      ['Is A × B the same as B × A?', 'No, unless A = B or one of them is empty. The pairs are ordered, so (1, p) and (p, 1) are different. The number of pairs is the same.'],
      ['What is the largest relation from A to B?', 'A × B itself, which has all the pairs.'],
      ['How many relations are there on a set with 3 elements?', 'There are 3 × 3 = 9 pairs, so 2⁹ = 512 relations.'],
    ],
  },
  {
    id: 'm11a-3',
    aim: 'Show union, intersection, difference and complement on a Venn diagram and count the elements in each.',
    needs: ['Sheet with two overlapping circles A and B in a rectangle U', 'Colour pencil', 'Dots for the elements'],
    idea: 'A ∪ B has the elements that are in A or in B or in both. A ∩ B has the elements in both. A − B has the elements of A that are not in B. A′ has the elements of U that are not in A.',
    steps: ['Choose the set you want to show.', 'Shade every part of the diagram that belongs to it, and no other part.', 'Count the dots in the shaded region and write the number.', 'Do this for all seven sets.', 'Compare the numbers and the shading to answer the questions in Result.'],
    care: ['Dots in the middle part belong to A and to B, so count them for both.', 'The region outside the circles is also a part of U.'],
    setup: r => ({ set: 'A', on: [false, false, false, false], dots: vennDots(r) }),
    controls: [
      { key: 'set', label: 'Set to show', options: Object.keys(sets) },
      ...Object.entries(parts).map(([label, p]) => ({ label, act: s => { s.on[p] = !s.on[p]; } })),
    ],
    change: s => { s.on = [false, false, false, false]; },
    draw: (k, s) => {
      k.rect(50, 48, 520, 356, { fill: k.C.white });
      hatch(k, [50, 48, 570, 404], (x, y) => s.on[partOf(venn, x, y)], 1, '#7fa6dd');
      venn.forEach(([x, y, r], i) => k.circle(x, y, r, { color: i ? k.C.orange : k.C.ink, w: 3 }));
      s.dots.forEach(([x, y]) => k.circle(x, y, 6, { fill: k.C.red, color: k.C.white, w: 1.5 }));
      k.text('U', 548, 68, { bold: true, size: 20 }); k.text('A', 128, 112, { bold: true, size: 22, color: k.C.ink, align: 'center' }); k.text('B', 492, 112, { bold: true, size: 22, color: k.C.orange, align: 'center' });
      k.text('Set to show', 685, 130, { align: 'center', color: k.C.soft }); k.text(s.set, 685, 168, { align: 'center', size: 27, bold: true });
      k.text('Shade its parts,', 685, 230, { align: 'center', size: 15 }); k.text('then count the dots', 685, 252, { align: 'center', size: 15 }); k.text('in the shaded region.', 685, 274, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'set', label: 'Set', from: s => s.set },
      { key: 'n', label: 'Elements', read: s => inSet(s, s.set), tol: 0.1, when: s => shadedRight(s) || 'Your shading is not this set yet. Shade each part that belongs to it and no other part.' },
    ],
    unique: true,
    rows: 7,
    results: [
      { ask: 'n(A) + n(B) − n(A ∩ B), from your table', from: rows => { const n = t => rows.find(q => q.set === t)?.n; return n('A') + n('B') - n('A ∩ B'); }, true: s => inSet(s, 'A ∪ B'), tol: 0.001 },
      { ask: 'This number is always equal to', pick: ['n(U)', 'n(A ∪ B)', 'n(A − B)', 'n((A ∪ B)′)'], answer: () => 'n(A ∪ B)' },
      { ask: 'Which set has the same shading as (A ∪ B)′?', pick: ['A′ ∪ B′', 'A′ ∩ B′', 'A − B', 'A ∩ B'], answer: () => 'A′ ∩ B′' },
    ],
    why: 'n(A) + n(B) counts the middle dots twice, so taking away n(A ∩ B) once gives n(A ∪ B). An element outside A ∪ B is outside A and also outside B, which is why (A ∪ B)′ = A′ ∩ B′. This is one of De Morgan\'s laws.',
    trials: [['A', 1, 3], ['B', 2, 3], ['A ∪ B', 1, 2, 3], ['A ∩ B', 3], ['A − B', 1], ['(A ∪ B)′', 0], ['A′ ∩ B′', 0]].map(([set, ...p]) => ({ set: { set }, do: p.map(q => Object.keys(parts).find(t => parts[t] === q)) })),
    viva: [
      ['When is n(A ∪ B) = n(A) + n(B)?', 'When A and B have no common element, so that A ∩ B is empty. Such sets are called disjoint.'],
      ['What is (A ∩ B)′ equal to?', 'A′ ∪ B′. It is everything outside the middle part.'],
      ['Is A − B the same as B − A?', 'No. A − B is the part in A only, and B − A is the part in B only.'],
    ],
  },
  {
    id: 'm11a-4',
    aim: 'Check the distributive laws of sets by colouring both sides of each law.',
    needs: ['Two copies of a diagram of three circles', 'Blue and orange pencils', 'Dots for the elements'],
    idea: 'In arithmetic, 2 × (3 + 4) = 2 × 3 + 2 × 4. Sets have two laws like this, one for ∩ over ∪ and one for ∪ over ∩. If a law is true, both sides must be the same region, so they must hold the same dots every time.',
    steps: ['Choose a law. The left diagram is for the left side of the law and the right diagram is for the right side. The dots are the same in both.', 'Colour the first set, then the second set, in each diagram.', 'Read the rule below each diagram. For ∩ count dots that have both colours around them. For ∪ count dots that have any colour around them.', 'Write both numbers. Then scatter new dots and count again.', 'Do each law at least twice.'],
    care: ['Colour what is inside the brackets as one set.', 'A dot in both colours is counted only once.'],
    setup: r => ({ law: 'A ∩ (B ∪ C)', colours: 'No colour', no: 1, dots: newDots(r) }),
    controls: [
      { key: 'law', label: 'Left side of the law', options: Object.keys(laws) },
      { key: 'colours', label: 'Colour', options: ['No colour', 'First set', 'Both sets'] },
      { label: 'Scatter new dots', act: s => { s.dots = newDots(s.r); s.no++; } },
    ],
    change: (s, key) => { if (key === 'law') s.colours = 'No colour'; },
    draw: (k, s) => laws[s.law].forEach((q, side) => {
      const dx = side * 380, at = f => (x, y) => f(partOf(three, x - dx, y));
      k.text(q.name, 210 + dx, 24, { align: 'center', bold: true, size: 20 });
      k.rect(50 + dx, 48, 320, 310, { fill: k.C.white });
      if (s.colours !== 'No colour') hatch(k, [50 + dx, 48, 370 + dx, 358], at(q.first[1]), 1, '#5b8fd8');
      if (s.colours === 'Both sets') hatch(k, [50 + dx, 48, 370 + dx, 358], at(q.second[1]), -1, k.C.orange);
      three.forEach(([x, y, r]) => k.circle(x + dx, y, r));
      s.dots.forEach(([x, y]) => k.circle(x + dx, y, 5, { fill: k.C.black, color: k.C.white, w: 1.5 }));
      k.text('A', 292 + dx, 96, { bold: true, align: 'center' }); k.text('B', 78 + dx, 330, { bold: true, align: 'center' }); k.text('C', 342 + dx, 330, { bold: true, align: 'center' });
      k.text(`Blue: ${q.first[0]}`, 118 + dx, 380, { align: 'center', color: k.C.blue }); k.text(`Orange: ${q.second[0]}`, 298 + dx, 380, { align: 'center', color: '#b85a14' });
      k.text(q.both ? 'Count dots where the colours cross' : 'Count dots in any colour', 210 + dx, 412, { align: 'center' });
    }),
    columns: [
      { key: 'law', label: 'Law', from: s => s.law },
      { key: 'no', label: 'Set of dots', from: s => s.no },
      { key: 'l', label: 'Dots, left side', read: s => dotsIn(s, 0), tol: 0.1, when: s => s.colours === 'Both sets' || 'Colour both sets first.' },
      { key: 'r', label: 'Dots, right side', read: s => dotsIn(s, 1), tol: 0.1 },
      { key: 'd', label: 'Difference', calc: r => r.l - r.r, dp: 0 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'A ∩ (B ∪ C) is equal to', pick: ['(A ∩ B) ∪ (A ∩ C)', '(A ∪ B) ∩ (A ∪ C)', '(A ∩ B) ∪ C', 'A ∩ B ∩ C'], answer: () => '(A ∩ B) ∪ (A ∩ C)' },
      { ask: 'A ∪ (B ∩ C) is equal to', pick: ['(A ∩ B) ∪ (A ∩ C)', '(A ∪ B) ∩ (A ∪ C)', '(A ∪ B) ∩ C', 'A ∪ B ∪ C'], answer: () => '(A ∪ B) ∩ (A ∪ C)' },
    ],
    why: 'The two coloured regions have the same shape, so they hold the same dots wherever the dots fall. Equal counts alone don\'t prove a law, but equal regions do.',
    trials: [['A ∩ (B ∪ C)', 0], ['A ∩ (B ∪ C)', 1], ['A ∪ (B ∩ C)', 1], ['A ∪ (B ∩ C)', 1]].map(([law, fresh]) => ({ set: { law, colours: 'Both sets' }, do: fresh ? ['Scatter new dots'] : [] })),
    viva: [
      ['Why are the dots scattered again?', 'A single count could match by chance. The law must hold for any elements in any part of the diagram.'],
      ['In numbers, is 2 + (3 × 4) equal to (2 + 3) × (2 + 4)?', 'No. For numbers only multiplication distributes over addition, but for sets both laws are true.'],
      ['Into how many parts do three circles divide the rectangle?', 'Eight. Each point is in or out of each circle, so there are 2 × 2 × 2 parts.'],
    ],
  },
  {
    id: 'm11a-5',
    aim: 'Use a board of bulbs to find which pairs belong to a relation, and decide whether each relation is a function.',
    needs: ['Two boards with 4 lower and 6 upper terminals, wired at the back', 'Six bulbs', 'Battery', 'Loose wire'],
    idea: 'A relation from A to B is a set of pairs (a, b). On these boards a bulb lights only when the pair (a, b) belongs to the relation. The relation is a function if every a in A has exactly one b in B.',
    steps: ['Choose a board and an element a.', 'Touch the loose wire to b = 1, 2, 3 and so on up to 6. A bulb that lights stays on until you change a.', 'Count the bulbs that lit. Also write the smallest b whose bulb lit, or 0 if none did.', 'Do this for a = 1, 2, 3 and 4 on both boards.', 'Decide which board is a function and find its rule.'],
    care: ['Try every b before you count. More than one bulb may light for the same a.', 'An a with no bulb at all also stops the relation from being a function.'],
    setup: r => {
      const rule = r(Object.keys(one)), pair = shuffle(r, [one[rule], r(many)]);
      return { board: 'Board 1', a: 1, b: 0, rule, boards: { 'Board 1': pair[0], 'Board 2': pair[1] } };
    },
    controls: [
      { key: 'board', label: 'Board', options: ['Board 1', 'Board 2'] },
      { key: 'a', label: 'Join the battery to a', min: 1, max: 4, step: 1 },
      { label: 'Touch the next b', when: s => s.b < 6, act: s => { s.b++; } },
    ],
    change: s => { s.b = 0; },
    draw: (k, s) => {
      const X = b => 210 + (b - 1) * 88, Y = a => 260 + (a - 1) * 102;
      k.rect(150, 62, 580, 280, { fill: '#efe3cb', r: 8 }); k.text(s.board, 710, 322, { align: 'right', bold: true });
      k.wire([[X(6), 84], [60, 84], [60, 400], [88, 400]]); k.wire([[112, 400], [Y(s.a), 400], [Y(s.a), 306]]); k.cell(100, 400, 'Battery');
      each(6, i => { const b = i + 1; k.wire([[X(b), 84], [X(b), 170]]); k.bulb(X(b), 112, b <= s.b && lit(s).includes(b) ? 1 : 0); k.circle(X(b), 170, 6, { fill: k.C.brass }); k.text(b, X(b) + 18, 168, { size: 19, bold: true, align: 'center' }); });
      each(4, i => { k.circle(Y(i + 1), 306, 6, { fill: k.C.brass }); k.text(i + 1, Y(i + 1) + 19, 316, { size: 19, bold: true, align: 'center' }); });
      if (s.b) k.poly([[Y(s.a), 306], [X(s.b), 170]], { color: k.C.red, w: 4 }); else k.poly([[Y(s.a), 306], [Y(s.a) - 26, 262], [Y(s.a) - 8, 226]], { color: k.C.red, w: 4 });
      k.text('B', 172, 170, { bold: true, size: 20, align: 'center' }); k.text('A', 172, 306, { bold: true, size: 20, align: 'center' });
      k.text(s.b ? `Loose wire: from a = ${s.a} to b = ${s.b}` : 'Loose wire: free', 440, 424, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'board', label: 'Board', from: s => s.board },
      { key: 'a', label: 'a', from: s => s.a },
      { key: 'n', label: 'Bulbs that lit', read: s => lit(s).length, tol: 0.1, when: s => s.b === 6 || 'Touch the wire to every b from 1 to 6.' },
      { key: 'b', label: 'Smallest b that lit (0 if none)', read: s => lit(s)[0] ?? 0, tol: 0.1 },
    ],
    unique: true,
    rows: 8,
    results: [
      { ask: 'Board 1 is', pick: ['A function', 'A relation, not a function'], answer: s => (each(4, i => lit({ ...s, board: 'Board 1' }, i + 1).length).every(n => n === 1) ? 'A function' : 'A relation, not a function') },
      { ask: 'Board 2 is', pick: ['A function', 'A relation, not a function'], answer: s => (each(4, i => lit({ ...s, board: 'Board 2' }, i + 1).length).every(n => n === 1) ? 'A function' : 'A relation, not a function') },
      { ask: 'Rule of the board that is a function', pick: Object.keys(one), answer: s => s.rule },
    ],
    why: 'Any set of pairs is a relation, so both boards show relations. A function needs exactly one lit bulb for every a. If some a lights two bulbs, or none, the relation is not a function from A to B.',
    trials: ['Board 1', 'Board 2'].flatMap(board => each(4, i => ({ set: { board, a: i + 1 }, do: each(6, () => 'Touch the next b') }))),
    viva: [
      ['Is every function a relation?', 'Yes. A function is a relation in which each element of the domain has exactly one image.'],
      ['Can two values of a light the same bulb in a function?', 'Yes. Different inputs may share an output. One input may not have two outputs.'],
      ['What are the domain and the range of a relation?', 'The domain is the set of first elements of its pairs, and the range is the set of second elements.'],
    ],
  },
  {
    id: 'm11a-6',
    aim: 'Read arrow diagrams and decide which of them show functions.',
    needs: ['Six cards with arrow diagrams', 'Pencil and eraser'],
    idea: 'An arrow diagram shows a relation from the inputs to the outputs. It is a function when exactly one arrow leaves every input. It does not matter how many arrows reach an output.',
    steps: ['Choose a card and put your finger on each input in turn. The arrows that leave it turn red.', 'Count the inputs that have exactly one arrow, and decide whether the card shows a function.', 'Record all six cards as they are given.', 'Then take a card that is not a function. Rub out or draw arrows to make it one, and record it too.'],
    care: ['Look at the arrows that leave the inputs, not at the arrows that reach the outputs.', 'Check for an input with no arrow.'],
    setup: r => { const cards = newCards(r); return { card: 1, x: 1, cards, now: cards[0].map(q => [...q]), changed: false }; },
    controls: [
      { key: 'card', label: 'Card', min: 1, max: 6, step: 1 },
      { key: 'x', label: 'Finger on input', min: 1, max: 4, step: 1 },
      { label: 'Rub out an arrow from this input', when: s => s.now[s.x - 1].length > 0, act: s => { s.now[s.x - 1].pop(); s.changed = true; } },
      { label: 'Draw an arrow from this input', when: s => s.now[s.x - 1].length < 4, act: s => { const q = s.now[s.x - 1]; q.push([0, 1, 2, 3].find(v => !q.includes(v))); s.changed = true; } },
    ],
    change: (s, key) => { if (key === 'card') { s.now = s.cards[s.card - 1].map(q => [...q]); s.changed = false; s.x = 1; } },
    draw: (k, s) => {
      const Y = i => 108 + i * 82;
      k.rect(90, 14, 620, 424, { fill: k.C.white, r: 8 }); k.text(`Card ${s.card}${s.changed ? ', changed' : ''}`, 400, 38, { align: 'center', bold: true });
      k.ellipse(230, 231, 74, 178, { fill: k.C.glass }); k.ellipse(570, 231, 74, 178, { fill: '#f1ead9' });
      k.text('Inputs', 130, 60, { align: 'center' }); k.text('Outputs', 666, 60, { align: 'center' });
      each(4, i => { k.text(i + 1, 220, Y(i), { size: 22, align: 'center', bold: true }); k.text(outs[i], 580, Y(i), { size: 22, align: 'center', bold: true }); });
      s.now.forEach((q, i) => i !== s.x - 1 && q.forEach(v => k.arrow(242, Y(i), 558, Y(v), { color: k.C.ink })));
      s.now[s.x - 1].forEach(v => k.arrow(242, Y(s.x - 1), 558, Y(v), { color: k.C.red, w: 3.5 }));
      k.circle(220, Y(s.x - 1), 19, { color: k.C.red, w: 3 });
    },
    columns: [
      { key: 'card', label: 'Card', from: s => s.card },
      { key: 'as', label: 'Arrows', from: s => (s.changed ? 'Changed' : 'As given') },
      { key: 'n', label: 'Inputs with exactly one arrow', read: s => s.now.filter(q => q.length === 1).length, tol: 0.1 },
      { key: 'f', label: 'Function?', pick: ['Function', 'Not a function'], read: s => (isFunction(s.now) ? 'Function' : 'Not a function') },
    ],
    unique: true,
    rows: 7,
    results: [
      { ask: 'How many of the six cards, as given, are functions?', from: rows => rows.filter(q => q.as === 'As given' && q.f === 'Function').length, true: s => s.cards.filter(isFunction).length, tol: 0.001 },
      { ask: 'A relation is a function when', pick: ['every output has exactly one arrow', 'every input has exactly one arrow', 'no two inputs share an output', 'there are as many inputs as outputs'], answer: () => 'every input has exactly one arrow' },
    ],
    why: 'A function must give one clear answer for each input. Two arrows from one input give two answers, and no arrow gives none. Two inputs may share an output, as in f(x) = x² where 2 and −2 both give 4.',
    trials: [...each(6, i => ({ set: { card: i + 1 } })), { do: ['Rub out an arrow from this input'] }],
    viva: [
      ['On a graph, how can you tell that a curve is a function of x?', 'Every vertical line meets it at most once. Two meetings would mean two outputs for one input.'],
      ['Is x = y² a function of x?', 'No. For x = 4 there are two values, y = 2 and y = −2.'],
      ['What is a one-one function?', 'A function in which different inputs always have different outputs.'],
    ],
  },
  {
    id: 'm11a-7',
    aim: 'Wrap a thread round a circle to find how radians and degrees are related.',
    needs: ['Wooden discs of radius 4 cm to 9 cm', 'Thread', 'Ruler', 'Round degree scale'],
    idea: 'An arc of length l on a circle of radius r makes an angle of l/r radians at the centre. One radian is the angle made by an arc as long as the radius. A full turn has an arc of 2πr, so it is 2π radians or 360°.',
    steps: ['Choose a disc and cut a thread of the length you want.', 'Wrap the thread round the disc, starting at the 0° line.', 'Read the angle at the end of the thread on the degree scale.', 'Repeat for at least five pairs of radius and thread. Try a thread exactly as long as the radius.', 'Use the slope of the graph to find how many degrees make 1 radian.'],
    care: ['Keep the thread tight on the edge of the disc.', 'Measure the radius and the thread in the same unit.', 'The degree scale runs anticlockwise from 0° at the right.'],
    setup: () => ({ R: 6, l: 6, done: 0, on: false }),
    controls: [
      { key: 'R', label: 'Radius of the disc', min: 4, max: 9, step: 0.5, unit: 'cm' },
      { key: 'l', label: 'Length of the thread', min: 4, max: 25, step: 0.5, unit: 'cm' },
      { label: 'Wrap the thread', when: s => !s.on && s.done < s.l, act: s => { s.on = true; } },
    ],
    change: s => { s.done = 0; s.on = false; },
    tick: (s, dt) => { if (!s.on) return; s.done = Math.min(s.l, s.done + dt * 9); if (s.done >= s.l) s.on = false; },
    draw: (k, s) => {
      const px = 15, x = 260, y = 225, rim = 168, at = (d, q) => [x + q * Math.cos(k.rad(d)), y - q * Math.sin(k.rad(d))], a = (s.done / s.R) * (180 / Math.PI);
      k.circle(x, y, rim + 6, { fill: k.C.white, w: 1 });
      each(180, i => { const d = i * 2, n = d % 10 ? 6 : 13; k.line(...at(d, rim), ...at(d, rim - n), { w: d % 10 ? 1 : 1.5 }); if (d % 30 === 0) k.text(`${d}°`, ...at(d, rim + 26), { size: 15, align: 'center' }); });
      k.circle(x, y, s.R * px, { fill: k.C.wood }); k.line(x, y, ...at(0, rim), { color: k.C.soft, w: 1.5 }); k.circle(x, y, 3, { fill: k.C.lead });
      if (s.done) { k.arc(x, y, s.R * px, 0, -a, { back: true, color: k.C.red, w: 5 }); k.line(x, y, ...at(a, rim), { color: k.C.red, w: 1.5 }); }
      k.scale(610, 35, 26 * px, 0, 26, { vertical: true, step: 0.5, big: 2 }); k.text('cm', 633, 18, { size: 14, align: 'center' });
      if (s.done < s.l) { k.line(598, 425 - s.done * px, 598, 425 - s.l * px, { color: k.C.red, w: 5 }); k.label('Thread', 540, 425 - s.l * px, 594, 427 - s.l * px); }
      k.text(`Disc: r = ${s.R} cm`, 14, 20, { size: 15 });
    },
    columns: [
      { key: 'R', label: 'Radius r', unit: 'cm', from: s => s.R },
      { key: 'l', label: 'Thread l', unit: 'cm', from: s => s.l },
      { key: 'd', label: 'Angle', unit: '°', read: s => Math.round((s.l / s.R) * (180 / Math.PI)), tol: 2, when: s => s.done >= s.l || 'Wrap the whole thread first.' },
      { key: 'c', label: 'Angle l/r', unit: 'rad', calc: r => r.l / r.R, dp: 3 },
    ],
    unique: true,
    rows: 5,
    graph: { x: 'c', y: 'd', fit: 'origin' },
    results: [
      { ask: 'Degrees in 1 radian', unit: '°', from: (rows, line) => line.m, true: () => 180 / Math.PI, tol: 0.02 },
      { ask: 'Value of π from your graph (radians in half a turn)', from: (rows, line) => 180 / line.m, true: () => Math.PI, tol: 0.02 },
    ],
    why: 'The angle in degrees grows in step with l/r, whatever the size of the disc. The slope is about 57.3, so 1 radian is about 57.3°, and π radians are 180°.',
    trials: [[6, 6], [4, 9], [5, 14.5], [8, 21], [4.5, 21], [9, 25]].map(([R, l]) => ({ set: { R, l }, do: ['Wrap the thread'], wait: 4 })),
    viva: [
      ['What is one radian?', 'The angle at the centre of a circle made by an arc whose length equals the radius.'],
      ['Why does a radian have no real unit?', 'It is a length divided by a length, so the units cancel.'],
      ['How do you change 60° to radians?', 'Multiply by π/180. So 60° = π/3 radians, about 1.05.'],
    ],
  },
  {
    id: 'm11a-8',
    aim: 'Read the sine and cosine of angles in all four quadrants from a unit circle and find their signs.',
    needs: ['Graph paper with a circle of radius 1 unit', 'Turning pointer', 'Magnifier'],
    idea: 'Turn a pointer of length 1 unit anticlockwise by an angle θ from the positive x-axis. Its tip P has the coordinates (cos θ, sin θ). So the signs of cos θ and sin θ are the signs of x and y in that quadrant.',
    steps: ['Turn the pointer to an angle.', 'Write the quadrant in which P lies.', 'Read x and y of P. The thin lines lead to the axes, and the two magnifiers show the axis scales at those points.', 'Take at least six angles, with one or more in each quadrant.', 'Compare the signs, and look at the last column.'],
    care: ['Read negative values with their sign.', 'Each small division under the magnifier is 0.01.'],
    setup: () => ({ t: 30 }),
    controls: [{ key: 't', label: 'Angle θ', min: 10, max: 350, step: 10, unit: '°' }],
    draw: (k, s) => {
      const x = Math.cos(k.rad(s.t)), y = Math.sin(k.rad(s.t));
      const g = k.graph(30, 21, 408, 408, { xmin: -1.2, xmax: 1.2, ymin: -1.2, ymax: 1.2, nx: 24, ny: 24, numbers: false });
      k.circle(g.X(0), g.Y(0), 170, { color: k.C.ink });
      for (const q of [-1, -0.5, 0.5, 1]) { k.line(g.X(q), g.Y(0) - 6, g.X(q), g.Y(0) + 6); k.text(q, g.X(q) + (q === 1 ? 13 : q === -1 ? -14 : 0), g.Y(0) + 17, { size: 14, align: 'center' }); k.line(g.X(0) - 6, g.Y(q), g.X(0) + 6, g.Y(q)); k.text(q, g.X(0) - 11, g.Y(q) + (q === 1 ? -10 : q === -1 ? 10 : 0), { size: 14, align: 'right' }); }
      g.line([[x, 0], [x, y], [0, y]], { color: k.C.soft, w: 1.5, dash: [5, 4] });
      k.arc(g.X(0), g.Y(0), 34, 0, -s.t, { back: true, color: k.C.green, w: 2.5 });
      k.arrow(g.X(0), g.Y(0), g.X(x), g.Y(y), { color: k.C.red, w: 3 }); k.text('P', g.X(x * 1.1), g.Y(y * 1.1), { bold: true, align: 'center', color: k.C.red });
      k.eyepiece(630, 112, 82, x, { step: 0.01, big: 0.05 }); k.text('x of P', 630, 212, { align: 'center' });
      k.eyepiece(630, 326, 82, y, { step: 0.01, big: 0.05 }); k.text('y of P', 630, 426, { align: 'center' });
    },
    columns: [
      { key: 't', label: 'θ', unit: '°', from: s => s.t },
      { key: 'q', label: 'Quadrant', pick: ['I', 'II', 'III', 'IV', 'On an axis'], read: s => (s.t % 90 ? ['I', 'II', 'III', 'IV'][Math.floor(s.t / 90)] : 'On an axis') },
      { key: 'x', label: 'cos θ = x', read: s => +Math.cos((s.t * Math.PI) / 180).toFixed(2), tol: 0.01 },
      { key: 'y', label: 'sin θ = y', read: s => +Math.sin((s.t * Math.PI) / 180).toFixed(2), tol: 0.01 },
      { key: 'one', label: 'x² + y²', calc: r => r.x ** 2 + r.y ** 2, dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'Sine is positive and cosine is negative in quadrant', pick: ['I', 'II', 'III', 'IV'], answer: () => 'II' },
      { ask: 'Sine and cosine are both negative in quadrant', pick: ['I', 'II', 'III', 'IV'], answer: () => 'III' },
      { ask: 'Average of cos² θ + sin² θ', from: rows => sum(rows.map(q => q.one)) / rows.length, true: () => 1, tol: 0.02 },
    ],
    why: 'Cosine is the x-coordinate, so it is positive to the right of the y-axis. Sine is the y-coordinate, so it is positive above the x-axis. P is always 1 unit from the centre, which gives cos² θ + sin² θ = 1.',
    trials: [30, 70, 130, 160, 220, 250, 310, 340].map(t => ({ set: { t } })),
    viva: [
      ['In which quadrants is tan θ positive?', 'In I and III, because there sine and cosine have the same sign.'],
      ['Why can sin θ never be more than 1?', 'It is a coordinate of a point on a circle of radius 1, so it stays between −1 and 1.'],
      ['How are sin 150° and sin 30° related?', 'They are equal. The two points are mirror images in the y-axis, so their heights are the same.'],
    ],
  },
  {
    id: 'm11a-9',
    aim: 'Find the sine and cosine of whole-number multiples of π/2 and π from the shadows of a turning arm.',
    needs: ['Arm of length 1 unit with a bead at its tip', 'Two lamps, one above and one at the left', 'Two scales marked from −1 to 1'],
    idea: 'π/2 is a quarter turn and π is a half turn. The shadow of the bead from the lamp above gives cos θ, and the shadow from the lamp at the side gives sin θ. After every four quarter turns the arm is back where it began.',
    steps: ['The arm starts at angle 0. Turn it by quarter turns. A turn anticlockwise is positive and a turn clockwise is negative.', 'After each turn, read the shadow on the lower scale (cosine) and on the side scale (sine).', 'Record at least six angles, some of them more than one full turn or negative.', 'Look for the pattern at the multiples of π, and use it for large angles.'],
    care: ['Wait for the arm to stop.', 'Keep count of the quarter turns: n quarter turns make the angle nπ/2.'],
    setup: () => ({ n: 0, a: 0 }),
    controls: [
      { label: 'Quarter turn anticlockwise', when: s => s.n < 12 && s.a === s.n, act: s => { s.n++; } },
      { label: 'Quarter turn clockwise', when: s => s.n > -12 && s.a === s.n, act: s => { s.n--; } },
    ],
    tick: (s, dt) => { s.a = s.a < s.n ? Math.min(s.n, s.a + dt * 1.5) : Math.max(s.n, s.a - dt * 1.5); },
    draw: (k, s) => {
      const x = 300, y = 195, R = 130, a = k.rad(s.a * 90), bx = x + R * Math.cos(a), by = y - R * Math.sin(a);
      k.circle(x, y, R, { color: k.C.faint, w: 2 }); k.line(x - R - 14, y, x + R + 14, y, { color: k.C.faint, w: 1 }); k.line(x, y - R - 14, x, y + R + 14, { color: k.C.faint, w: 1 });
      for (const [px, py, qx, qy] of [[bx, 38, bx, 366], [70, by, 516, by]]) k.line(px, py, qx, qy, { color: k.C.yellow, w: 7 });
      k.line(x, y, bx, by, { w: 6, color: k.C.wood }); k.line(x, y, bx, by, { w: 1 }); k.circle(x, y, 5, { fill: k.C.lead });
      k.rect(180, 14, 240, 18, { fill: k.C.yellow }); k.text('Lamp above', 432, 23, { size: 15 }); k.rect(48, 75, 18, 240, { fill: k.C.yellow }); k.text('Side lamp', 58, 334, { size: 15, align: 'center' });
      k.scale(x - R, 370, 2 * R, -1, 1, { step: 0.1, big: 0.5 }); k.scale(520, y - R, 2 * R, -1, 1, { vertical: true, step: 0.1, big: 0.5 });
      k.ellipse(bx, 367, 11, 4, { fill: k.C.black, color: null }); k.ellipse(517, by, 4, 11, { fill: k.C.black, color: null });
      k.circle(bx, by, 10, { fill: k.C.red });
      k.text('cos θ', x, 422, { align: 'center' }); k.text('sin θ', 543, 346, { align: 'center' });
      k.text('Start line', 672, 116, { align: 'center', size: 15, color: k.C.soft }); k.circle(672, 190, 52, { fill: k.C.white }); k.line(672, 190, 724, 190, { w: 2, dash: [4, 4] });
      const turn = s.a * 90; if (turn) k.poly(each(121, i => { const d = k.rad((turn * i) / 120), q = 14 + (Math.abs(turn) * i) / 120 / 32; return [672 + q * Math.cos(d), 190 - q * Math.sin(d)]; }), { color: k.C.ink, w: 2 });
      k.text('Path of the turn so far', 672, 262, { align: 'center', size: 15 });
    },
    columns: [
      { key: 'n', label: 'Quarter turns n', from: s => s.n },
      { key: 'a', label: 'θ = nπ/2', from: s => { const q = Math.abs(s.n), top = q % 2 ? q : q / 2; return (s.n < 0 ? '−' : '') + (q ? `${top === 1 ? '' : top}π${q % 2 ? '/2' : ''}` : '0'); } },
      { key: 'c', label: 'cos θ', read: s => Math.round(Math.cos((s.n * Math.PI) / 2)) || 0, tol: 0.05, when: s => s.a === s.n || 'Wait for the arm to stop.' },
      { key: 's', label: 'sin θ', read: s => Math.round(Math.sin((s.n * Math.PI) / 2)) || 0, tol: 0.05 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'cos 15π', from: rows => rows.find(q => (q.n + 100) % 4 === 2)?.c ?? NaN, true: () => -1, tol: 0.02 },
      { ask: 'sin (21π/2)', from: rows => rows.find(q => (q.n + 100) % 4 === 1)?.s ?? NaN, true: () => 1, tol: 0.02 },
      { ask: 'For every whole number n, sin nπ is', pick: ['0', '1', '−1', '(−1)ⁿ'], answer: () => '0' },
      { ask: 'For every whole number n, cos nπ is', pick: ['0', '1', '−1', '(−1)ⁿ'], answer: () => '(−1)ⁿ' },
    ],
    why: 'At multiples of π the arm lies along the x-axis, so the sine is 0 and the cosine is 1 or −1 by turns. 15π is 7 full turns and a half turn, so it acts like π. 21π/2 is 5 full turns and a quarter turn, so it acts like π/2.',
    trials: each(7, () => ({ do: ['Quarter turn anticlockwise'], wait: 1 })),
    viva: [
      ['What is the period of sine and cosine?', '2π. Four quarter turns bring the arm back to the same place.'],
      ['Where is cos θ equal to 0?', 'At odd multiples of π/2, where the arm points straight up or down.'],
      ['How do sin (−θ) and cos (−θ) compare with sin θ and cos θ?', 'sin (−θ) = −sin θ and cos (−θ) = cos θ, because turning the other way flips the height only.'],
    ],
  },
  {
    id: 'm11a-10',
    aim: 'Trace the graphs of sin x, sin 2x, 2 sin x and sin (x/2) and compare their height and period.',
    needs: ['Turning arm joined to a pen', 'Graph paper', 'Ruler'],
    idea: 'In y = a sin bx, the arm has length a and turns b times as fast as x. The pen copies the height of the tip of the arm. The greatest height is called the amplitude, and the length of one full wave is the period.',
    steps: ['Choose a function and trace its curve. The pen moves from x = 0° to 720°.', 'Read the greatest height from the y-axis.', 'Read where the first full wave ends: the curve is back at zero and is rising again. This is the period. Move the ruler line to help you.', 'Do this for all four functions.'],
    care: ['One full wave has a hill and a valley. Don\'t stop at the first zero.', 'In radians, 360° is 2π and 720° is 4π.'],
    setup: () => ({ f: 'sin x', x: 0, on: false, line: 0 }),
    controls: [
      { key: 'f', label: 'y =', options: ['sin x', 'sin 2x', '2 sin x', 'sin (x/2)'] },
      { key: 'line', label: 'Ruler line at x', min: 0, max: 720, step: 15, unit: '°' },
      { label: 'Trace the curve', when: s => !s.on, act: s => { s.x = 0; s.on = true; } },
    ],
    change: (s, key) => { if (key === 'f') { s.x = 0; s.on = false; } },
    tick: (s, dt) => { if (!s.on) return; s.x = Math.min(720, s.x + dt * 240); if (s.x === 720) s.on = false; },
    draw: (k, s) => {
      const [a, b] = waves[s.f], cx = 116, cy = 215, u = 62, t = k.rad(b * s.x), tx = cx + a * u * Math.cos(t), ty = cy - a * u * Math.sin(t);
      const g = k.graph(270, 60, 510, 310, { xmin: 0, xmax: 720, ymin: -2.5, ymax: 2.5, nx: 8, ny: 10, xlabel: 'x in degrees', ylabel: `y = ${s.f}` });
      k.circle(cx, cy, a * u, { color: k.C.faint }); k.line(0, cy, 232, cy, { color: k.C.faint, w: 1 });
      k.line(tx, ty, g.X(s.x), ty, { color: k.C.soft, w: 1, dash: [5, 4] }); k.line(cx, cy, tx, ty, { w: 5, color: k.C.wood }); k.circle(cx, cy, 5, { fill: k.C.lead });
      if (s.x) g.plot(x => a * Math.sin(k.rad(b * x)), { w: 2.5 }, 0, s.x);
      k.circle(tx, ty, 7, { fill: k.C.red }); k.circle(g.X(s.x), ty, 6, { fill: k.C.red });
      k.line(g.X(s.line), 60, g.X(s.line), 370, { color: k.C.orange, w: 2 });
      k.text('Turning arm', cx, 372, { align: 'center' });
    },
    columns: [
      { key: 'f', label: 'Function', from: s => s.f },
      { key: 'h', label: 'Greatest height', read: s => waves[s.f][0], tol: 0.1, when: s => s.x === 720 || 'Trace the whole curve first.' },
      { key: 'p', label: 'Period', unit: '°', read: s => 360 / waves[s.f][1], tol: 10 },
      { key: 'w', label: 'Waves in 360°', calc: r => 360 / r.p, dp: 1 },
    ],
    unique: true,
    rows: 4,
    results: [
      { ask: 'Period of sin 4x, from the pattern', unit: '°', from: rows => { const p = f => rows.find(q => q.f === f)?.p; return p('sin 2x') / 2; }, true: () => 90, tol: 0.05 },
      { ask: 'The 2 in 2 sin x changes', pick: ['the height only', 'the period only', 'both', 'nothing'], answer: () => 'the height only' },
      { ask: 'The 2 in sin 2x', pick: ['makes the wave twice as high', 'makes the period twice as long', 'makes the period half as long', 'moves the wave to the right'], answer: () => 'makes the period half as long' },
    ],
    why: 'A number in front of sin stretches the graph up and down. A number b in front of x changes how fast the angle grows, so the period becomes 360°/b, which is 2π/b in radians.',
    trials: ['sin x', 'sin 2x', '2 sin x', 'sin (x/2)'].map(f => ({ set: { f }, do: ['Trace the curve'], wait: 4 })),
    viva: [
      ['What is the period of sin (x/2)?', '720° or 4π, because the angle x/2 grows half as fast as x.'],
      ['What are the greatest and least values of 2 sin x?', '2 and −2.'],
      ['Do sin 2x and 2 sin x ever meet?', 'Yes, where 2 sin x cos x = 2 sin x, which means sin x = 0 or cos x = 1. So they meet at 0°, 180°, 360° and so on.'],
    ],
  },
  {
    id: 'm11a-11',
    aim: 'Show that multiplying a complex number by i turns it by a quarter turn, and find the powers of i.',
    needs: ['Graph paper as an Argand plane', 'Arrow fixed at the origin with a pin'],
    idea: 'The number z = a + bi is the point (a, b) on the Argand plane. The horizontal axis is for real parts and the vertical axis for imaginary parts. The number i is defined by i² = −1.',
    steps: ['Start with z = 1, which is the point (1, 0).', 'Multiply by i, wait for the arrow to stop, and read the real and imaginary parts of the new number. This gives i. Multiply again to get i², and so on up to i⁴.', 'Then choose another z and multiply it by i one or more times.', 'Write at least six readings.', 'See after how many multiplications the arrow comes back.'],
    care: ['Read the real part along the horizontal axis first.', 'Write the sign of each part.'],
    setup: () => ({ a: 1, b: 0, n: 0, t: 0 }),
    controls: [
      { key: 'a', label: 'Real part of z', min: 1, max: 5, step: 1 },
      { key: 'b', label: 'Imaginary part of z', min: 0, max: 5, step: 1 },
      { label: 'Multiply by i', when: s => s.t === s.n && s.n < 12, act: s => { s.n++; } },
      { label: 'Go back to z', act: s => { s.n = s.t = 0; } },
    ],
    change: s => { s.n = s.t = 0; },
    tick: (s, dt) => { s.t = Math.min(s.n, s.t + dt * 1.4); },
    draw: (k, s) => {
      const g = k.graph(50, 22, 400, 400, { xmin: -6, xmax: 6, ymin: -6, ymax: 6, nx: 12, ny: 12, numbers: false }), t = (s.t * Math.PI) / 2, x = s.a * Math.cos(t) - s.b * Math.sin(t), y = s.a * Math.sin(t) + s.b * Math.cos(t);
      for (const q of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) { k.text(q, g.X(q), g.Y(0) + 13, { size: 14, align: 'center' }); k.text(q, g.X(0) - 7, g.Y(q), { size: 14, align: 'right' }); }
      each(Math.floor(s.t), i => { const c = [1, 0, -1, 0][i % 4], d = [0, 1, 0, -1][i % 4]; k.arrow(g.X(0), g.Y(0), g.X(s.a * c - s.b * d), g.Y(s.a * d + s.b * c), { color: '#a9b7d6', w: 2 }); });
      const from = Math.atan2(s.b, s.a) * 180 / Math.PI; if (s.t) k.arc(g.X(0), g.Y(0), 24, -from, -from - Math.min(359, s.t * 90), { back: true, color: k.C.green, w: 2.5 });
      k.arrow(g.X(0), g.Y(0), g.X(x), g.Y(y), { color: k.C.red, w: 3.5 }); g.dot(x, y, { r: 6 });
      k.text('Real', 456, 222, { size: 15 }); k.text('Imaginary', 250, 11, { size: 15, align: 'center' });
      k.text('Start', 640, 90, { align: 'center', color: k.C.soft }); k.text(`z = ${complex(s.a, s.b)}`, 640, 122, { align: 'center', size: 24, bold: true });
      k.text('Now the arrow shows', 640, 200, { align: 'center', color: k.C.soft }); k.text(s.n ? `${s.a === 1 && s.b === 0 ? '' : 'z × '}i${s.n > 1 ? sup(s.n) : ''}` : 'z', 640, 234, { align: 'center', size: 27, bold: true, color: k.C.red });
      k.text('Read it on the graph paper.', 640, 290, { align: 'center', size: 15 }); k.text('Grey arrows: earlier positions', 640, 330, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'z', label: 'Start z', from: s => complex(s.a, s.b) },
      { key: 'n', label: 'Times multiplied by i', from: s => s.n },
      { key: 'x', label: 'Real part', read: s => turned(s)[0], tol: 0.1, when: s => s.t === s.n || 'Wait for the arrow to stop.' },
      { key: 'y', label: 'Imaginary part', read: s => turned(s)[1], tol: 0.1 },
      { key: 'l', label: 'Length of the arrow', calc: r => Math.hypot(r.x, r.y), dp: 2 },
    ],
    unique: true,
    rows: 6,
    results: [
      { ask: 'After how many multiplications by i does the arrow come back to its start?', from: () => 4, true: () => 4, tol: 0.001 },
      { ask: 'i² is', pick: ['1', '−1', 'i', '−i'], answer: () => '−1' },
      { ask: 'i⁴⁷ is', pick: ['1', '−1', 'i', '−i'], answer: () => '−i' },
    ],
    why: 'Each multiplication by i is a quarter turn anticlockwise and does not change the length. Two quarter turns point the arrow the opposite way, so i² = −1. The powers repeat after 4, and 47 = 4 × 11 + 3, so i⁴⁷ = i³ = −i.',
    trials: [...each(4, () => ({ do: ['Multiply by i'], wait: 1 })), ...each(3, i => ({ set: i ? {} : { a: 3, b: 2 }, do: ['Multiply by i'], wait: 1 }))],
    viva: [
      ['What does multiplying by −1 do to the arrow?', 'It makes a half turn, the same as multiplying by i twice.'],
      ['What does dividing by i do?', 'It turns the arrow a quarter turn clockwise, because 1/i = −i.'],
      ['Which powers of i are real?', 'The even powers. i⁴ⁿ = 1 and i⁴ⁿ⁺² = −1.'],
    ],
  },
  {
    id: 'm11a-12',
    aim: 'Multiply two linear functions point by point and show that the product is a quadratic function.',
    needs: ['Graph paper with two straight lines', 'Ruler', 'Squared paper for the rectangle'],
    idea: 'A linear function has a straight line as its graph. At each x, multiply the heights of the two lines. The product of two linear functions, such as (x + 1)(x − 2), has an x² term, so it is a quadratic.',
    steps: ['Move the ruler line to a value of x.', 'Read the height of the blue line and of the orange line. A height below the x-axis is negative.', 'The rectangle has these heights as its sides, so its area is the size of the product.', 'Take at least seven values of x on both sides of the y-axis.', 'Look at the graph of the product, and compare its zeros with the points where the two lines cut the x-axis.'],
    care: ['Two negative heights give a positive product.', 'Each square of the grid is 1 unit wide and 1 unit high.'],
    setup: r => ({ x: 0, p: r(-3, -1, 1), q: r(1, 3, 1), up: r([1, -1]) }),
    controls: [{ key: 'x', label: 'Ruler line at x', min: -5, max: 5, step: 1 }],
    draw: (k, s) => {
      const g = k.graph(40, 24, 380, 400, { xmin: -5.5, xmax: 5.5, ymin: -9, ymax: 9, nx: 11, ny: 18, numbers: false }), [y1, y2] = heights(s), px = 24;
      each(11, i => { k.line(g.X(i - 5), 24, g.X(i - 5), 424, { color: '#e4e9ee', w: 1 }); if (i !== 5) k.text(i - 5, g.X(i - 5), g.Y(0) + 13, { size: 14, align: 'center' }); });
      for (let q = -8; q <= 8; q += 2) if (q) k.text(q, g.X(0) - 6, g.Y(q), { size: 14, align: 'right' });
      g.plot(x => x - s.p, { color: k.C.blue, w: 3 }); g.plot(x => s.up * (x - s.q), { color: k.C.orange, w: 3 });
      k.line(g.X(s.x), 24, g.X(s.x), 424, { color: k.C.red, w: 1.5, dash: [6, 4] }); g.dot(s.x, y1, { fill: k.C.blue, color: k.C.lead, r: 6 }); g.dot(s.x, y2, { fill: k.C.orange, color: k.C.lead, r: 6 });
      const x0 = 520, y0 = 330, w = Math.abs(y1) * px, h = Math.abs(y2) * px;
      k.rect(x0, y0 - h, w, h, { fill: y1 * y2 >= 0 ? '#cfe3f7' : '#f6d3d0', color: null }); for (let i = 1; i < Math.abs(y1); i++) k.line(x0 + i * px, y0 - h, x0 + i * px, y0, { color: k.C.white, w: 1 }); for (let i = 1; i < Math.abs(y2); i++) k.line(x0, y0 - i * px, x0 + w, y0 - i * px, { color: k.C.white, w: 1 });
      k.line(x0, y0, x0 + w, y0, { color: k.C.blue, w: 5 }); k.line(x0, y0, x0, y0 - h, { color: k.C.orange, w: 5 });
      k.text('Rectangle with the two heights as sides', 610, 30, { align: 'center', size: 15 }); k.text('Blue area: the product is positive', 610, 380, { align: 'center', size: 15, color: k.C.blue }); k.text('Red area: the product is negative', 610, 406, { align: 'center', size: 15, color: k.C.red });
      k.text(w * h ? '' : 'One side is zero, so the area is zero.', 610, 354, { align: 'center', size: 15, color: k.C.soft });
    },
    columns: [
      { key: 'x', label: 'x', from: s => s.x },
      { key: 'y1', label: 'Height of the blue line', read: s => heights(s)[0], tol: 0.2 },
      { key: 'y2', label: 'Height of the orange line', read: s => heights(s)[1], tol: 0.2 },
      { key: 'y', label: 'Product', calc: r => r.y1 * r.y2, dp: 1 },
    ],
    unique: true,
    rows: 7,
    graph: { x: 'x', y: 'y', fit: 'smooth' },
    results: [
      { ask: 'Smaller zero of the product', from: rows => zeroOf(rows, 'y1'), true: s => s.p, tol: 0.05 },
      { ask: 'Larger zero of the product', from: rows => zeroOf(rows, 'y2'), true: s => s.q, tol: 0.05 },
      { ask: 'The graph of the product is', pick: ['a straight line', 'a parabola', 'a circle', 'two straight lines'], answer: () => 'a parabola' },
    ],
    why: 'A product is zero only when one of the factors is zero. So the parabola cuts the x-axis exactly where the two lines cut it. It opens upwards if the slopes of the lines have the same sign, and downwards if they differ.',
    trials: [-5, -4, -2, -1, 0, 1, 2, 4, 5].map(x => ({ set: { x } })),
    viva: [
      ['When does the product give a parabola that only touches the x-axis?', 'When both lines cut the x-axis at the same point, as in (x − 2)(x − 2).'],
      ['Where is the lowest or highest point of the parabola?', 'Halfway between the two zeros, because a parabola is symmetrical.'],
      ['Is every quadratic the product of two real linear functions?', 'No. x² + 1 has no real zero, so it has no real linear factors.'],
    ],
  },
  {
    id: 'm11a-13',
    aim: 'Find which half of the plane is the solution of a linear inequality by testing points.',
    needs: ['Graph paper on a board', 'Darts', 'Ruler', 'Colour pencil'],
    idea: 'The line ax + by = c divides the plane into two half-planes. On one side ax + by is always less than c, and on the other side it is always more. So testing one point tells you about its whole side.',
    steps: ['Choose an inequality. Its line is drawn on the graph.', 'Throw a dart and read the x and y of the point it hits.', 'Look at the value of the left side worked out from your reading, and decide if the inequality is true at this point.', 'Note whether the dart is on the same side of the line as the origin O.', 'Test at least three points for each inequality, then shade the half-plane that is the solution.'],
    care: ['Read x first, along the horizontal axis, with its sign.', 'With ≤ or ≥ the points on the line are solutions too. With < or > they are not, and the line is drawn dashed.'],
    setup: r => {
      const line = sign => ({ a: r([1, 2, 3]), b: r([-2, -1, 1, 2]), c: r(2, 4, 1), sign }), kinds = shuffle(r, ['≤', '≥']);
      return { which: 'First', lines: { First: line(kinds[0]), Second: line(kinds[1]) }, darts: [], shade: 'Nothing' };
    },
    controls: [
      { key: 'which', label: 'Inequality', options: ['First', 'Second'] },
      { label: 'Throw a dart', act: s => {
        const q = s.lines[s.which], side = s.darts.length % 2; let p, d;
        do { p = [s.r(-5, 5, 1), s.r(-5, 5, 1)]; d = q.a * p[0] + q.b * p[1] - q.c; } while (!d || d > 0 === !!side || s.darts.some(o => o[0] === p[0] && o[1] === p[1]));
        s.darts = [...s.darts.slice(-11), p];
      } },
      { key: 'shade', label: 'Shade', options: ['Nothing', 'Side with O', 'Side without O'] },
    ],
    change: (s, key) => { if (key === 'which') { s.darts = []; s.shade = 'Nothing'; } },
    draw: (k, s) => {
      const g = k.graph(40, 22, 400, 400, { xmin: -6, xmax: 6, ymin: -6, ymax: 6, nx: 12, ny: 12, numbers: false }), q = s.lines[s.which], at = x => (q.c - q.a * x) / q.b;
      if (s.shade !== 'Nothing') hatch(k, [40, 22, 440, 422], (X, Y) => { const v = q.a * ((X - 240) / (400 / 12)) + q.b * ((222 - Y) / (400 / 12)); return s.shade === 'Side with O' ? v < q.c : v > q.c; }, 1, '#8fb48f');
      for (const v of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) { k.text(v, g.X(v), g.Y(0) + 13, { size: 14, align: 'center' }); k.text(v, g.X(0) - 7, g.Y(v), { size: 14, align: 'right' }); }
      g.plot(at, { color: k.C.ink, w: 3 }); g.dot(0, 0, { fill: k.C.green, r: 6 }); k.text('O', g.X(0) - 11, g.Y(0) - 12, { bold: true, align: 'center', color: k.C.green });
      s.darts.forEach((p, i) => (i === s.darts.length - 1 ? g.dot(...p, { r: 8, color: k.C.black, w: 1.5 }) : g.dot(...p, { fill: k.C.soft, r: 5 })));
      k.text(`${s.which} inequality`, 620, 110, { align: 'center', color: k.C.soft }); k.text(ineq(q), 620, 146, { align: 'center', size: 26, bold: true });
      k.text(s.darts.length ? 'Red dot: the latest dart' : 'Throw a dart to begin', 620, 230, { align: 'center', size: 15 }); k.text('Grey dots: earlier darts', 620, 256, { align: 'center', size: 15, color: k.C.soft }); k.text('Blue line: where both sides are equal', 620, 300, { align: 'center', size: 15, color: k.C.ink });
    },
    columns: [
      { key: 'i', label: 'Inequality', from: s => ineq(s.lines[s.which]) },
      { key: 'x', label: 'x', read: s => s.darts.at(-1)[0], tol: 0.1, when: s => !!s.darts.length || 'Throw a dart first.' },
      { key: 'y', label: 'y', read: s => s.darts.at(-1)[1], tol: 0.1 },
      { key: 't', label: 'True here?', pick: ['True', 'False'], read: s => (holds(s.lines[s.which], s.darts.at(-1)) ? 'True' : 'False') },
      { key: 'side', label: 'Side of the line', pick: ['Same side as O', 'Other side'], read: s => { const q = s.lines[s.which], [x, y] = s.darts.at(-1); return q.a * x + q.b * y < q.c ? 'Same side as O' : 'Other side'; } },
      { key: 'v', label: 'Left side', calc: (r, s) => { const q = s.lines[s.which]; return q.a * r.x + q.b * r.y; }, dp: 0 },
    ],
    rows: 6,
    results: [
      { ask: 'Solution of the first inequality', pick: ['The half-plane with O', 'The half-plane without O'], answer: s => (s.lines.First.sign === '≤' ? 'The half-plane with O' : 'The half-plane without O') },
      { ask: 'Solution of the second inequality', pick: ['The half-plane with O', 'The half-plane without O'], answer: s => (s.lines.Second.sign === '≤' ? 'The half-plane with O' : 'The half-plane without O') },
      { ask: 'Are the points on the line part of these solutions?', pick: ['Yes, both signs include "equal to"', 'No, never', 'Only the origin is'], answer: () => 'Yes, both signs include "equal to"' },
    ],
    why: 'Every point on one side of the line gives the same answer, so a single test point is enough. The origin is the easiest one to test when the line does not pass through it, because the left side is then 0.',
    trials: ['First', 'Second'].flatMap(which => each(3, i => ({ ...(i ? {} : { set: { which } }), do: ['Throw a dart'] }))),
    viva: [
      ['Which point is easiest to test?', 'The origin, if it is not on the line, because both terms on the left become 0.'],
      ['How do you draw the line for x + y < 4?', 'Dashed, to show that the points on it are not solutions.'],
      ['What is the solution of two inequalities together?', 'The region that is shaded for both, where the half-planes overlap.'],
    ],
  },
  {
    id: 'm11a-14',
    aim: 'Find the number of ways to choose three cards from five, and compare choosing with arranging.',
    needs: ['Six cards with the letters A to F', 'Paper and pencil'],
    idea: 'When you choose cards, their order does not matter: ABC and CAB are the same choice. When you arrange them, the order matters. Each choice of r cards can be arranged in r! ways, so ⁿPᵣ = ⁿCᵣ × r!.',
    steps: ['Set the number of cards to 5 and choose 3 of them.', 'Write the choices one after the other, in the order of the alphabet, until there are no more.', 'Count them.', 'Repeat with other numbers.', 'Multiply by r! to get the number of arrangements.'],
    care: ['Write each choice in alphabetical order. Then you cannot write the same one twice.', 'Change the last letter first, then the one before it.'],
    setup: () => ({ n: 5, c: 3, k: 0 }), controls: [{ key: 'n', label: 'Cards on the table', min: 4, max: 6, step: 1 }, { key: 'c', label: 'Cards to choose', min: 1, max: 4, step: 1 }, { label: 'Write the next choice', act: s => { s.k++; }, when: s => s.k < choose(s.n, s.c) }],
    change: s => { s.k = 0; },
    draw: (k, s) => {
      const list = combos(s.n, s.c), now = list[s.k - 1] ?? []; each(s.n, i => { const x = 70 + i * 74, L = 'ABCDEF'[i], on = now.includes(L); k.rect(x - 28, on ? 34 : 50, 56, 78, { fill: on ? k.C.yellow : k.C.white, r: 6 }); k.text(L, x, on ? 73 : 89, { align: 'center', size: 30, bold: true }); });
      k.text('Your list', 60, 170, { bold: true }); list.slice(0, s.k).forEach((q, i) => k.text(q.join(' '), 60 + Math.floor(i / 5) * 150, 206 + (i % 5) * 40, { size: 20, color: i === s.k - 1 ? k.C.red : k.C.ink })); if (!s.k) k.text('Write the first choice.', 60, 206, { color: k.C.soft }); if (s.k === list.length) k.text('No more choices', 560, 89, { color: k.C.green, bold: true });
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'c', label: 'r', from: s => s.c }, { key: 'C', label: 'Number of choices', read: s => choose(s.n, s.c), tol: 0.1, when: s => s.k === choose(s.n, s.c) || 'Your list is not complete yet.' }, { key: 'f', label: 'r!', calc: q => factorial(q.c), dp: 0 }, { key: 'P', label: 'Choices × r!', calc: q => q.C * factorial(q.c), dp: 0 }],
    unique: true, rows: 4,
    results: [
      { ask: 'Ways to choose three cards from five', from: rows => rows.find(q => q.n === 5 && q.c === 3)?.C, true: () => 10, tol: 0.001 },
      { ask: 'Ways to arrange three of five cards in a row', from: rows => rows.find(q => q.n === 5 && q.c === 3)?.P, true: () => 60, tol: 0.001 },
      { ask: 'Choosing 3 of 5 cards gives as many ways as choosing', pick: ['1 of 5', '2 of 5', '4 of 5'], answer: () => '2 of 5' },
    ],
    why: 'ⁿCᵣ = n!/(r!(n − r)!). For five cards and three to choose this is 120/(6 × 2) = 10. When you choose three cards you also choose the two that stay on the table, so ⁵C₃ = ⁵C₂.',
    trials: [[5, 3], [5, 2], [4, 2], [6, 3], [6, 1]].map(([n, c]) => ({ set: { n, c }, do: Array(choose(n, c)).fill('Write the next choice') })),
    viva: [['Is choosing a team a permutation or a combination?', 'A combination, because the order of the players does not matter.'], ['What is ⁿC₀?', '1. There is one way to choose nothing.'], ['How many straight lines join 7 points, if no three lie on one line?', '⁷C₂ = 21.']],
  },
  {
    id: 'm11a-15',
    aim: "Build Pascal's triangle and use it to write the expansion of (x + y)ⁿ.",
    needs: ['Matchsticks or paper with a triangular pattern', 'Pencil'],
    idea: 'Each row starts and ends with 1. Every other number is the sum of the two numbers just above it. Row n holds the coefficients of (x + y)ⁿ, starting with n = 0 at the top.',
    steps: ['Choose the row n. All rows above it are already filled.', 'Choose a place r in that row, counted from 0.', 'Add the two numbers above it and write the coefficient.', 'Fill all six places of row 5.', 'Write the expansion of (x + y)⁵.'],
    care: ['The first place in a row is r = 0, not r = 1.', 'The powers of x and y in each term add up to n.'],
    setup: () => ({ n: 4, c: 1 }), controls: [{ key: 'n', label: 'Row n', min: 1, max: 7, step: 1 }, { key: 'c', label: 'Place r', min: 0, max: 7, step: 1 }],
    draw: (k, s) => {
      const spot = (n, c) => [290 + (c - n / 2) * 70, 50 + n * 50]; each(s.n + 1, n => each(n + 1, c => { const [x, y] = spot(n, c), last = n === s.n, me = last && c === s.c, up = n === s.n - 1 && (c === s.c || c === s.c - 1) && s.c <= s.n; k.circle(x, y, 21, { fill: me ? k.C.yellow : up ? '#cfe6d2' : k.C.white, w: me ? 3 : 1.5 }); k.text(last ? (me ? '?' : '') : choose(n, c), x, y, { align: 'center', bold: true }); }));
      each(s.n + 1, n => k.text(`n = ${n}`, 24, 50 + n * 50, { size: 15, color: k.C.soft })); k.text(`Expansion of (x + y)${sup(s.n)}`, 570, 80, { bold: true }); if (s.c <= s.n) { k.text(`Term for r = ${s.c}:`, 570, 116); k.text(`? × x${sup(s.n - s.c)} y${sup(s.c)}`, 570, 150, { size: 22, color: k.C.ink }); } else k.text('This row is shorter.', 570, 116, { color: k.C.red });
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'c', label: 'r', from: s => s.c }, { key: 'C', label: 'Coefficient', read: s => choose(s.n, s.c), tol: 0.1, when: s => s.c <= s.n || 'Row n ends at the place r = n.' }],
    unique: true, rows: 7,
    results: [
      { ask: 'Sum of all coefficients in row 5', from: rows => sum(rows.filter(q => q.n === 5).map(q => q.C)), true: () => 32, tol: 0.001 },
      { ask: 'Coefficient of x²y³ in (x + 2y)⁵', from: rows => 8 * rows.find(q => q.n === 5 && q.c === 3)?.C, true: () => 80, tol: 0.001 },
      { ask: 'The number in row n at place r is', pick: ['ⁿPᵣ', 'ⁿCᵣ', 'n × r'], answer: () => 'ⁿCᵣ' },
    ],
    why: 'To get the term xⁿ⁻ʳyʳ you choose y from r of the n brackets, which is possible in ⁿCᵣ ways. The rule of adding two neighbours is ⁿ⁻¹Cᵣ₋₁ + ⁿ⁻¹Cᵣ = ⁿCᵣ. With x = y = 1 the coefficients add up to 2ⁿ.',
    trials: [...each(6, c => [5, c]), [6, 2], [7, 3]].map(([n, c]) => ({ set: { n, c } })),
    viva: [['What is the middle term of (x + y)⁶?', '20x³y³.'], ['What do the coefficients of (x − y)⁵ look like?', 'The same numbers with signs that change in turn: 1, −5, 10, −10, 5, −1.'], ['How can you find 11³ from the triangle?', 'Row 3 is 1, 3, 3, 1, and 11³ = 1331.']],
  },
  {
    id: 'm11a-16',
    aim: 'Show that 1² + 2² + … + n² = n(n + 1)(2n + 1)/6 with unit cubes.',
    needs: ['Wooden or plastic cubes of 1 cm', 'Ruler', 'Glue'],
    idea: 'Build a stepped tower: a layer of n × n cubes, on it (n − 1) × (n − 1) cubes, and so on up to one cube. It holds 1² + 2² + … + n² cubes. Six such towers fit together to make one cuboid.',
    steps: ['Choose n.', 'Count the cubes in one tower, layer by layer.', 'Read the three edges of the cuboid that six towers make.', 'Repeat for five values of n.', 'Compare one sixth of the cuboid with the number of cubes.'],
    care: ['Do not forget the cubes that are hidden inside the tower.', 'Six towers fill the cuboid without gaps.'],
    setup: () => ({ n: 3 }), controls: [{ key: 'n', label: 'n', min: 1, max: 5, step: 1 }],
    draw: (k, s) => {
      const n = s.n, P = k.space(190, 330, 34, 30, 22); for (let i = n; i >= 1; i--) block(k, P, { at: [-n / 2, -n / 2, n - i], size: [i, i, 1], fill: i % 2 ? '#b9dcee' : '#f7dc8a' }); k.text(`One tower with n = ${n}`, 190, 420, { align: 'center' });
      const big = Math.min(24, 260 / (2 * n + 1)), Q = k.space(580, 330, big, 30, 22); block(k, Q, { at: [-(2 * n + 1) / 2, -(n + 1) / 2, 0], size: [2 * n + 1, n + 1, n], fill: '#c5e3c4' }); k.text('Cuboid made of six towers', 580, 420, { align: 'center' });
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'S', label: 'Cubes in one tower', read: s => sum(each(s.n, i => (i + 1) ** 2)), tol: 0.1 }, { key: 'l', label: 'Length', unit: 'cm', read: s => 2 * s.n + 1, tol: 0.1 }, { key: 'b', label: 'Breadth', unit: 'cm', read: s => s.n + 1, tol: 0.1 }, { key: 'h', label: 'Height', unit: 'cm', read: s => s.n, tol: 0.1 }, { key: 'V', label: 'l × b × h ÷ 6', calc: q => (q.l * q.b * q.h) / 6, dp: 1 }],
    unique: true, rows: 5,
    results: [
      { ask: 'Cubes in one tower ÷ (l × b × h ÷ 6), mean of your table', from: rows => average(rows.map(q => q.S / q.V)), true: () => 1, tol: 0.001 },
      { ask: '1² + 2² + … + 10²', from: rows => 385 * average(rows.map(q => q.S / q.V)), true: () => 385, tol: 0.001 },
    ],
    why: 'The cuboid has the edges n, n + 1 and 2n + 1, so it holds n(n + 1)(2n + 1) cubes, and one tower is a sixth of it. A picture for five values is not yet a proof. The proof for all n uses mathematical induction.',
    trials: [1, 2, 3, 4, 5].map(n => ({ set: { n } })),
    viva: [['What is the sum of the squares from 6² to 10²?', '385 − 55 = 330.'], ['Which method proves the formula for every n?', 'Mathematical induction.'], ['Why is n(n + 1)(2n + 1) always divisible by 6?', 'The number of cubes in a tower is a whole number, and six towers make the product.']],
  },
  {
    id: 'm11a-17',
    aim: 'Find the sum of the squares of the first n natural numbers with number triangles.',
    needs: ['Triangular paper or counters', 'Coloured pencils'],
    idea: 'Write 1 once, 2 twice, 3 three times and so on in a triangle. All its numbers together give 1² + 2² + 3² + …. Now turn the triangle twice, by a third of a turn each time, and add the three numbers at the same place.',
    steps: ['Choose n and look at the three triangles.', 'Choose a place, and add the three numbers in the yellow circles.', 'Try several places. What do you notice?', 'Count the places in one triangle.', 'Repeat for four values of n.'],
    care: ['All three triangles hold the same numbers. Only their position changes.', 'Look at the same place in each triangle.'],
    setup: () => ({ n: 4, at: 1 }), controls: [{ key: 'n', label: 'n', min: 2, max: 6, step: 1 }, { key: 'at', label: 'Place', min: 1, max: 3, step: 1 }],
    draw: (k, s) => {
      const n = s.n, g = Math.min(44, 230 / n), pick = { 1: [0, 0], 2: [n - 1, 0], 3: [n - 1, n - 1] }[s.at], [pi, pj] = s.at === 1 ? [Math.floor(n / 2), Math.floor(n / 4)] : pick;
      [(i, j) => i + 1, (i, j) => n - j, (i, j) => n - i + j].forEach((f, t) => { const x0 = 140 + t * 260; k.text(['Triangle', 'Turned once', 'Turned twice'][t], x0, 50, { align: 'center', bold: true }); each(n, i => each(i + 1, j => { const x = x0 + (j - i / 2) * g, y = 100 + i * g, on = i === pi && j === pj; k.circle(x, y, g * 0.42, { fill: on ? k.C.yellow : ['#dcebf2', '#e6f1e2', '#f8e3ea'][t], w: on ? 3 : 1 }); k.text(f(i, j), x, y, { align: 'center', bold: true, size: 16 }); })); });
      k.text(`n = ${n}. The numbers of the first triangle add up to 1² + 2² + … + ${n}².`, 400, 400, { align: 'center', size: 16 });
    },
    columns: [{ key: 'n', label: 'n', from: s => s.n }, { key: 'at', label: 'Place', from: s => s.at }, { key: 't', label: 'Sum of the three numbers', read: s => 2 * s.n + 1, tol: 0.1 }, { key: 'm', label: 'Places in one triangle', read: s => (s.n * (s.n + 1)) / 2, tol: 0.1 }, { key: 'S', label: 'Sum × places ÷ 3', calc: q => (q.t * q.m) / 3, dp: 1 }],
    unique: true, rows: 5,
    results: [
      { ask: 'The sum at one place is always', pick: ['n + 1', '2n + 1', '3n'], answer: () => '2n + 1' },
      { ask: '1² + 2² + … + 20²', from: rows => 2870 * average(rows.map(q => q.S / sum(each(q.n, i => (i + 1) ** 2)))), true: () => 2870, tol: 0.001 },
    ],
    why: 'Three triangles hold three times the sum of the squares. There are n(n + 1)/2 places, and each has the sum 2n + 1. So 3S = (2n + 1) × n(n + 1)/2, which gives S = n(n + 1)(2n + 1)/6.',
    trials: [[4, 1], [4, 2], [4, 3], [3, 1], [5, 2], [6, 3]].map(([n, at]) => ({ set: { n, at } })),
    viva: [['Why is the sum of three numbers the same everywhere?', 'When you go one step in any direction, one of the numbers grows by 1, another falls by 1 and the third stays the same.'], ['What is 1 + 2 + … + n?', 'n(n + 1)/2, the number of places.'], ['Is S for n = 4 equal to 30?', 'Yes: 1 + 4 + 9 + 16 = 30.']],
  },
];
