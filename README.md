# Practical File

331 physics, chemistry and maths practicals that run in the browser, for Class 9 to 12 (CBSE and NCERT), JEE and olympiads.

The student sets up the apparatus, reads the instrument, fills in the table, draws the graph and works out the result. The page checks each reading but does not give it away. Every student gets different hidden values.

**Use it here: https://notsoravii.github.io/high-school-science-simulations/**

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```
npm start
```

Then open http://localhost:4321. Work is saved in that browser only.

## Check it

```
npm run check
npm run check -- p11a c12b
```

This performs every practical, or only the named files, as three different students. It checks the readings, the results and that the text stays readable.

## Where things are

| Path | What it holds |
|---|---|
| `src/catalog.js` | The list of all practicals |
| `labs/` | The practicals, one file for each group |
| `src/kit.js` | Drawing tools: scales, meters, glassware, graphs |
| `src/engine.js`, `src/app.js` | How a practical runs, and the pages |
| `AUTHORING.md` | How to write a practical |

MIT licence.
