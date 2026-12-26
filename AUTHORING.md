# How to write a lab

Practical File lets a student do a practical in the browser. The student sets up the apparatus, **reads the instrument themselves**, types the reading into a table, draws the graph and works out the result. The page never tells them the reading. That is the point of the project.

Every experiment is listed in `src/catalog.js`. Labs for a group are in `labs/<file>.js`, which exports a list of labs. Look at `labs/p11a.js` (readings and a graph) and `labs/c10.js` (observations) first, then at the drawing tools in `src/kit.js`.

## A lab

| Field | What it is |
|---|---|
| `id` | The id from the catalog |
| `aim`, `idea`, `why` | One sentence; the theory in 2 to 4 sentences with formulas in plain characters (T = 2π√(L/g)); what the result means, shown after the student answers |
| `needs`, `steps`, `care` | Apparatus; what to do on this page, in order; precautions |
| `setup(r)` | Returns the starting state `s`. `r(min, max, step)` and `r([a, b])` pick this student's hidden values, so every student gets a different wire, salt or unknown. Later you can use `s.r` in `act`, but never in `draw` or `read` |
| `controls` | `{ key, label, min, max, step, unit }` is a slider, `{ key, label, options: [...] }` is a choice, `{ label, act: s => {}, when: s => true }` is a button. `s[key]` must start inside its control |
| `change(s, key)` | Optional. Runs after a control changes, for example to reset a clock |
| `tick(s, dt)` | Optional. Moves time on by `dt` seconds |
| `draw(k, s)` | Draws the 800 × 450 page from `s`. It must not change `s` |
| `columns` | The table, left to right. `from: s => ...` is filled in for the student (a setting they chose). `read: s => ...` with `tol` is typed by the student. `pick: [...]` with `read` is chosen from a list. `calc: row => ...` with `dp` is worked out from columns to its left. All take `key`, `label`, `unit`. `when: s => true or 'what to do first'` blocks an early reading |
| `rows` | How many rows are needed |
| `unique` | `true` if the same settings may not be recorded twice |
| `graph` | Optional `{ x, y, fit }` with column keys. `fit` is `'line'`, `'origin'` (through zero), `'smooth'` or `'none'` |
| `results` | Questions at the end. A number: `{ ask, unit, from: (rows, line, s) => ..., true: s => ..., tol }`, where `from` uses only the table and best line (`line.m`, `line.c`) and `tol` is a fraction such as 0.03. A choice: `{ ask, pick: [...], answer: (s, rows) => ... }` |
| `trials` | A full correct run, for the automatic check: `{ set: { key: value }, do: ['Button label'], wait: seconds }`. At least as many as `rows` |
| `viva` | At least 3 `[question, answer]` pairs |
| `problems` | For JEE (3 or more) and Olympiad (2 or more): `r => ({ q, a, unit, how, tol })`. Numbers come from `r`, so each try is new. `a` is a number, `how` is the worked solution |

## Rules that make it good

1. **The student reads, the page does not tell.** Draw a real scale, dial, vernier, burette or thermometer. Never print the value next to it. A stopwatch, digital balance or multimeter may show digits, because the real one does. Use `k.eyepiece` or `k.zoom` where the scale is too fine to read.
2. **`read` returns what a careful student would read**, rounded to the least count. `tol` is about one least count.
3. **Hidden values stay hidden** until the result is answered. Don't put them in labels.
4. **The science must be right.** Use accepted values and real behaviour: colours, precipitates, sign conventions, room temperature near 27 °C, g = 9.8 m/s². If you simplify something, say so in `care` or `why`. Never adjust `tol` to hide a wrong formula.
5. **Doing beats watching.** The student's choices must change what happens. For a technique or preparation, let them choose amounts, temperature or order, let mistakes have real consequences (low yield, broken tube, wrong product), and have them read a yield, a mass or an observation.
6. **Safety is part of chemistry.** Put it in `care`.
7. **Maths labs are experiments too.** The student moves points or changes numbers, measures or counts, fills the table, and finds the rule.
8. **Your own words.** Don't copy sentences or figures from NCERT or any other book. Use simple English that a Class 9 student understands, sentence case, no slang and no exclamation marks.
9. **Draw clearly.** Text is 17 by default and never under 14. Keep everything on the page and don't let labels cross. Label the parts of the apparatus. Use the colours in `k.C`.
10. **Keep it small.** Most labs need 40 to 90 lines. Share helpers inside your own file. No libraries, no images, no network, no `Math.random` and no `Date`.

## Check it

`node check.mjs p11a` performs every lab in `labs/p11a.js` with three different students. It checks that the readings lead to the right result, that every control draws at both ends, and that text stays readable. It must say 0 problems.
