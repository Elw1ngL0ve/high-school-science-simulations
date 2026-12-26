// Every experiment in the file. Class 9 to 12 follow the CBSE 2026-27 practical lists; biology is left out.
// The labs for a group live in labs/<file>.js, and the ids are <file>-1, <file>-2 and so on.
const groups = [
  ['c9', '9', 'Chemistry', 'Experiments', [
    'True solution, suspension and colloid', 'Separating mixtures: funnel, chromatography, sublimation and alum', 'Law of conservation of mass']],
  ['p9', '9', 'Physics', 'Experiments', [
    'Conservation of energy with a simple pendulum', 'Speed of a pulse in a stretched string or slinky', 'Mechanical advantage of a lever',
    "Newton's second law with a trolley and hanging masses", 'Distance-time and velocity-time graphs on an inclined plane']],
  ['c10', '10', 'Chemistry', 'Experiments', [
    'pH of common samples', 'Reactions of acids and bases with litmus, zinc and sodium carbonate', 'Four types of chemical reaction',
    'Reactivity of zinc, iron, copper and aluminium', 'Properties of acetic acid', 'Cleaning action of soap in soft and hard water']],
  ['p10', '10', 'Physics', 'Experiments', [
    "Ohm's law: V against I", 'Resistors in series and in parallel', 'Focal length of a concave mirror from a distant object',
    'Focal length of a convex lens from a distant object', 'Ray of light through a glass slab', 'Ray of light through a glass prism']],
  ['p11a', '11', 'Physics', 'Section A experiments', [
    'Vernier callipers: diameter, depth and volume', 'Screw gauge: wire diameter and sheet thickness', 'Volume of an irregular lamina',
    'Radius of curvature with a spherometer', 'Mass with a beam balance', 'Weight by the parallelogram law of vectors',
    "Simple pendulum and the seconds pendulum", 'Pendulum bobs of different mass', 'Limiting friction and normal reaction', 'Force on a roller on an inclined plane']],
  ['p11x', '11', 'Physics', 'Section A activities', [
    'Make a paper scale of given least count', 'Mass by the principle of moments', 'Plot a graph with scales and error bars', 'Rolling friction of a roller',
    'Range of a projectile and angle', 'Energy of a ball on a double inclined plane', 'Energy lost by a pendulum: amplitude² against time']],
  ['p11b', '11', 'Physics', 'Section B experiments', [
    "Young's modulus of a wire", 'Force constant of a helical spring', "Boyle's law: pressure and volume of air", 'Surface tension by capillary rise',
    'Viscosity from terminal velocity', 'Cooling curve of a hot body', 'Specific heat capacity by the method of mixtures', 'Sonometer: frequency and length',
    'Sonometer: length and tension', 'Speed of sound with a resonance tube']],
  ['p11y', '11', 'Physics', 'Section B activities', [
    'Cooling curve of molten wax', 'Heating a bimetallic strip', 'Liquid level in a heated container', 'Detergent and surface tension', 'What affects the rate of cooling',
    'Bending of a loaded metre scale', 'Pressure falls as fluid speeds up']],
  ['p12a', '12', 'Physics', 'Section A experiments', [
    'Resistivity of wires from V against I', 'Resistance with a metre bridge', 'Series law with a metre bridge', 'Parallel law with a metre bridge',
    'Galvanometer: half-deflection and figure of merit', 'Turn a galvanometer into a voltmeter', 'Turn a galvanometer into an ammeter', 'Frequency of AC mains with a sonometer']],
  ['p12x', '12', 'Physics', 'Section A activities', [
    'Resistance and impedance of an inductor', 'Measure with a multimeter', 'Household circuit with three bulbs and a fuse', 'Assemble an electric circuit',
    'Potential drop along a wire', 'Find and correct the faults in a circuit']],
  ['p12b', '12', 'Physics', 'Section B experiments', [
    'Concave mirror: v for different u', 'Focal length of a convex mirror with a convex lens', 'Convex lens: graphs of u and v', 'Focal length of a concave lens with a convex lens',
    'Angle of minimum deviation of a prism', 'Refractive index of a slab with a travelling microscope', 'Refractive index of a liquid: convex lens and plane mirror',
    'Refractive index of a liquid: concave mirror and plane mirror', 'I-V curve of a p-n junction diode']],
  ['p12y', '12', 'Physics', 'Section B activities', [
    'Identify a diode, LED, resistor and capacitor', 'Test a diode and an LED with a multimeter', 'Light intensity and an LDR', 'Refraction and lateral shift in a glass slab',
    'Diffraction at a thin slit', 'Image formed by a convex lens or concave mirror', 'Lens combination of a given focal length']],
  ['c11a', '11', 'Chemistry', 'Techniques, purification and pH', [
    'Cut a glass tube and rod', 'Bend a glass tube', 'Draw out a glass jet', 'Bore a cork', 'Melting point of an organic compound', 'Boiling point of an organic compound',
    'Crystallise an impure sample', 'pH of fruit juices, acids, bases and salts', 'pH of strong and weak acids at equal concentration', 'pH change while titrating a strong base', 'Common-ion effect on pH']],
  ['c11b', '11', 'Chemistry', 'Equilibrium, volumetric and salt analysis', [
    'Shift the ferric-thiocyanate equilibrium', 'Shift the cobalt chloride equilibrium', 'Weigh with a chemical balance', 'Prepare standard oxalic acid', 'Strength of sodium hydroxide against oxalic acid',
    'Prepare standard sodium carbonate', 'Strength of hydrochloric acid against sodium carbonate', 'Salt analysis: one cation and one anion', 'Detect nitrogen, sulphur and chlorine']],
  ['c12a', '12', 'Chemistry', 'Surface, kinetics, heat and cells', [
    'Lyophilic and lyophobic sols', 'Dialysis of a sol', 'Emulsifying agents and oils', 'Thiosulphate and acid: concentration and temperature', 'Iodide ions and hydrogen peroxide',
    'Iodate and sulphite clock reaction', 'Enthalpy of dissolution', 'Enthalpy of neutralisation', 'Acetone and chloroform: hydrogen bond enthalpy', 'Cell potential and concentration',
    'Leaf and flower pigments by paper chromatography', 'Separate two cations by chromatography']],
  ['c12b', '12', 'Chemistry', 'Preparations, tests and titrations', [
    'Prepare potash alum or ferrous ammonium sulphate', 'Prepare potassium ferric oxalate', 'Prepare acetanilide', 'Prepare dibenzalacetone', 'Prepare p-nitroacetanilide', 'Prepare an azo dye',
    'Tests for functional groups', 'Tests for carbohydrates, fats and proteins', 'Permanganate against oxalic acid', 'Permanganate against ferrous ammonium sulphate', 'Salt analysis: one cation and one anion']],
  ['m9a', '9', 'Mathematics', 'Activities 1 to 17', [
    'Square root spiral', 'Irrational numbers on the number line', 'Identity: (a + b)²', 'Identity: (a − b)²', 'Identity: a² − b²', 'Identity: (a + b + c)²', 'Identity: (a + b)³', 'Identity: (a − b)³',
    'Identity: a³ + b³', 'Identity: a³ − b³', 'Read the coordinates of points', 'Find a hidden picture by plotting points', 'Angles made by two intersecting lines', 'Congruent triangles',
    'Angle sum of a triangle', 'Exterior angle of a triangle', 'Angle sum of a quadrilateral']],
  ['m9b', '9', 'Mathematics', 'Activities 18 to 34', [
    'Longer side and greater angle', 'Parallelograms on the same base', 'Triangles on the same base', 'Parallelogram and triangle on the same base', 'Angle at the centre and at the circle', 'Angles in the same segment',
    'Opposite angles of a cyclic quadrilateral', 'Area of a trapezium', 'Surface area of a cube', 'Surface area of a cuboid', 'Curved surface of a cone from a sector', 'Volumes of a cone, hemisphere and cylinder',
    'Curved surface of a cylinder', 'Surface area of a sphere', 'Histograms with equal and unequal classes', 'Probability of the last digit of phone numbers', 'Probability with a die']],
  ['m10a', '10', 'Mathematics', 'Activities 1 to 16', [
    "HCF by Euclid's division", 'Graph and zeroes of a quadratic polynomial', 'Consistent and inconsistent pairs of equations', 'Solve a quadratic by completing the square', 'Spot an arithmetic progression',
    'Sum of the first n natural numbers', 'Sum of the first n odd numbers', 'Sum of the first n even numbers', 'Sum of an arithmetic progression', 'Distance formula', 'Section formula', 'Area of a triangle from coordinates',
    'Tests for similar triangles', 'Similar squares on crossed strips', 'Similar triangles on Y-shaped strips', 'Basic proportionality theorem']],
  ['m10b', '10', 'Mathematics', 'Activities 17 to 32', [
    'Areas and sides of similar triangles', 'Ratio of areas of similar triangles', 'Draw a similar quadrilateral to scale', 'Pythagoras theorem', "Pythagoras theorem by Bhaskara's method", 'Tangent and radius', 'Number of tangents from a point',
    'Tangents from an outside point are equal', 'Height of a building with a clinometer', 'Area of a circle', 'Form a frustum of a cone', 'Surface area and volume of a frustum', 'Less-than ogive', 'More-than ogive', 'Throw a die 500 times', 'Toss a coin 1000 times']],
  ['m11a', '11', 'Mathematics', 'Activities 1 to 17', [
    'Number of subsets of a set', 'Number of relations from A to B', 'Set operations with Venn diagrams', 'Distributive law for sets', 'Identify a relation and a function', 'Relation or function?', 'Degrees and radians',
    'Sine and cosine in all four quadrants', 'Sine and cosine at multiples of π and π/2', 'Graphs of sin x, sin 2x, 2 sin x and sin (x/2)', 'Powers of i as turns', 'A quadratic from two linear functions', 'Half-plane of an inequality',
    'Choose three cards from five', "Pascal's triangle and the binomial expansion", 'Sum of squares of n natural numbers', 'Sum of squares: another way']],
  ['m11b', '11', 'Mathematics', 'Activities 18 to 33', [
    'Arithmetic mean and geometric mean', 'Sum of cubes of n natural numbers', 'Lines through the meeting point of two lines', 'Conic sections from a cone', 'Construct a parabola', 'Construct a parabola with thread', 'Construct an ellipse in a rectangle',
    'Ellipse with given axes', 'Ellipse with two given foci', 'The eight octants of space', 'Limit of (x² − c²)/(x − c)', 'Derivative as the slope of a tangent', "'Or' with switches in parallel", "'And' with switches in series", 'Sample space of dice', 'Sample space of coins']],
  ['m12a', '12', 'Mathematics', 'Activities 1 to 14', [
    'Perpendicular lines as a relation', 'Parallel lines as an equivalence relation', 'Onto but not one-one', 'One-one but not onto', 'Graph of sin⁻¹ x by reflection', 'Principal value of sin⁻¹ x', 'Graphs of aˣ and logₐ x', 'Common and natural logarithms',
    'Limit and continuity at a point', 'Small changes and continuity', "Rolle's theorem", 'Mean value theorem', 'Increasing and decreasing functions', 'Local maxima, minima and points of inflection']],
  ['m12b', '12', 'Mathematics', 'Activities 15 to 27', [
    'Greatest and least values on an interval', 'Open box of greatest volume', 'Greatest area of a changing rectangle', 'Square has the greatest area for its perimeter', 'Definite integral as the limit of a sum', 'Cross product is distributive', 'Angle in a semicircle by vectors',
    'Distance between points in space', 'Plane in normal form', 'Angle between two planes', 'Distance of a point from a plane', 'Shortest distance between two skew lines', 'Conditional probability with two dice']],
  ['jp1', 'JEE', 'Physics', 'Units 1 to 10', [
    'Units: how errors add up in a density measurement', 'Kinematics: longest throw up a slope', 'Laws of motion: when do stacked blocks slip?', 'Work and energy: lowest start for a full loop',
    'Rotation: ring, disc and sphere race', "Gravitation: orbits and Kepler's third law", 'Solids and liquids: how far does a tank jet reach?', 'Thermodynamics: a gas engine cycle on the P-V graph',
    'Kinetic theory: molecular speed and temperature', 'Oscillations and waves: find a tuning fork by beats']],
  ['jp2', 'JEE', 'Physics', 'Units 11 to 20', [
    'Electrostatics: null point of two charges', 'Current electricity: two cells and three resistors', 'Magnetism: velocity selector and e/m', 'Induction and AC: LCR resonance', 'EM waves: speed of light from standing microwaves',
    "Optics: Young's fringes and a thin film", "Dual nature: Planck's constant from photoelectrons", 'Atoms and nuclei: half-life with background counts', 'Electronics: find the hidden logic gate', 'Experimental skills: instruments with zero error']],
  ['jc1', 'JEE', 'Chemistry', 'Units 1 to 10', [
    'Mole concept: find the limiting reagent', 'Atomic structure: Rydberg constant from the hydrogen spectrum', 'Bonding: shapes from electron pairs', "Thermodynamics: Hess's law in a calorimeter", 'Solutions: molar mass from boiling point',
    'Equilibrium: find Kp for N₂O₄ and NO₂', 'Electrochemistry: Nernst equation and n', 'Kinetics: order and activation energy', 'Periodicity: find the group from ionisation energies', 'p-block: identify the halide']],
  ['jc2', 'JEE', 'Chemistry', 'Units 11 to 20', [
    'd-block: permanganate in acid, neutral and alkaline solution', "Coordination: Werner's formulas from silver chloride", 'Purification: percentage of nitrogen by Dumas', 'Organic principles: rank acids by pKa', 'Hydrocarbons: find the alkene by ozonolysis',
    'Halogen compounds: SN1 or SN2 from rates', 'Oxygen compounds: identify an alcohol', 'Nitrogen compounds: identify an amine', 'Biomolecules: isoelectric point of an amino acid', 'Practical chemistry: choose the right indicator']],
  ['jm', 'JEE', 'Mathematics', 'Units 1 to 14', [
    'Functions: move a graph onto a hidden one', 'Complex numbers: multiply by turning', 'Matrices: when does a system have no answer?', 'Permutations: count paths past a blocked corner', 'Binomial theorem: find the greatest term',
    'Sequences: total distance of a bouncing ball', 'Calculus: from secant to tangent', 'Integration: area between two curves', 'Differential equations: follow the slope field', 'Coordinate geometry: eccentricity of an ellipse',
    'Three dimensions: shortest distance between skew lines', 'Vectors: triple product as a volume', "Probability: Bayes' theorem with two bags", 'Trigonometry: count the solutions']],
  ['op', 'Olympiad', 'Physics', 'Experimental problems', [
    'Hidden mass in a sealed tube', 'Black box with three resistors', 'Gravity from a bar pendulum', 'Coupled pendulums and beats', "Planck's constant from LEDs", 'Magnet falling through a copper pipe', 'Track spacing of a CD', 'Power law of a glowing filament']],
  ['oc', 'Olympiad', 'Chemistry', 'Experimental problems', [
    'Name the bottles using only each other', 'Carbonate and bicarbonate mixture', 'Calcium and magnesium in hard water', 'Copper by iodine titration', "Formula of a complex by Job's method", 'Activation energy from a clock reaction', 'Solubility product from conductivity', 'Structure of an unknown organic compound']],
  ['om', 'Olympiad', 'Mathematics', 'Investigations', [
    'Invariants: numbers on a board', 'Pigeonhole principle on a grid', 'Euler line and nine-point circle', "Ptolemy's theorem", "Powers and remainders: Fermat's little theorem", 'Friends and strangers: Ramsey numbers', 'Inequalities: the best rectangle and box', 'Tilings and recursion']],
];

export const catalog = groups.flatMap(([file, level, subject, part, titles]) =>
  titles.map((title, i) => ({ id: `${file}-${i + 1}`, file, level, subject, part, title })));
