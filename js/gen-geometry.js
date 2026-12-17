/* Strand 3: Geometric Thinking (GT) generators, Grades K-6.
   Solid-shape counts use the usual primary-school convention: a cylinder has 3 faces (2 flat + 1 curved),
   2 edges and 0 vertices; a cone has 2 faces (1 flat + 1 curved), 1 edge and 1 vertex; a sphere has 1 curved face. */
(function (root) {
  'use strict';
  const MM = root.MM, V = MM.V, add = MM.add, q = MM.q, near = MM.near;
  const { int, pick, shuffle } = MM.R;

  const SOLIDS = {
    cube: { faces: 6, edges: 12, vertices: 8 }, cuboid: { faces: 6, edges: 12, vertices: 8 },
    cylinder: { faces: 3, edges: 2, vertices: 0 }, cone: { faces: 2, edges: 1, vertices: 1 }, sphere: { faces: 1, edges: 0, vertices: 0 }
  };
  const SOLID_NAMES = Object.keys(SOLIDS);
  const SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, octagon: 8 };
  const SYMMETRY = { square: 4, rectangle: 2, triangle: 3, rhombus: 2, parallelogram: 0, hexagon: 6, pentagon: 5, octagon: 8 };
  const DIRS = ['North', 'East', 'South', 'West'];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // ---- shared builders ----
  const nameShape = (names) => (rng) => {
    const n = pick(rng, names);
    return q(rng, { prompt: 'What is the name of this shape?', visual: V.shape(n), correct: cap(n), wrong: names.filter((x) => x !== n).map(cap), explain: `This is a ${n}.` });
  };
  const nameSolid = (names) => (rng) => {
    const n = pick(rng, names);
    return q(rng, { prompt: 'What is the name of this solid shape?', visual: V.solid(n), correct: cap(n), wrong: names.filter((x) => x !== n).map(cap), explain: `This is a ${n}.` });
  };
  const solidCount = (props) => (rng) => {
    const n = pick(rng, SOLID_NAMES), p = pick(rng, props), ans = SOLIDS[n][p];
    return q(rng, { prompt: `How many ${p} does a ${n} have?`, visual: V.solid(n), correct: ans, wrong: near(ans, { min: 0, max: 14 }).concat([0, 1, 2, 6, 8, 12]), explain: `A ${n} has ${ans} ${p}.` });
  };
  const sidesOfShape = (names, what) => (rng) => {
    const n = pick(rng, names), ans = SIDES[n], word = what || pick(rng, ['sides', 'corners']);
    return q(rng, { prompt: `How many ${word} does this shape have?`, visual: V.shape(n), correct: ans, wrong: near(ans, { min: 2, max: 10 }), explain: `A ${n} has ${ans} sides and ${ans} corners.` });
  };
  const symmetry = (names) => (rng) => {
    const n = pick(rng, names), ans = SYMMETRY[n];
    return q(rng, { prompt: 'How many lines of symmetry does this shape have?', visual: V.shape(n), correct: ans, wrong: [0, 1, 2, 3, 4, 5, 6].filter((x) => x !== ans), explain: `A ${n === 'triangle' ? 'triangle with 3 equal sides' : n} has ${ans} line${ans === 1 ? '' : 's'} of symmetry.` });
  };
  const linesKind = () => (rng) => {
    const k = pick(rng, ['line segment', 'ray', 'line']);
    return q(rng, { prompt: 'What is this called?', visual: V.lines(k), correct: cap(k), wrong: ['Line segment', 'Ray', 'Line'].filter((x) => x !== cap(k)).concat(['Angle']), explain: { 'line segment': 'A line segment has two end points.', ray: 'A ray has one end point and goes on forever the other way.', line: 'A line goes on forever in both directions.' }[k] });
  };
  const repeatPattern = (kinds) => (rng) => {
    const sym = shuffle(rng, ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠']), kind = pick(rng, kinds);
    const unit = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2], AABB: [0, 0, 1, 1] }[kind];
    const shown = unit.length * 2 + int(rng, 1, unit.length - 1 || 1), items = Array.from({ length: shown + 1 }, (_, i) => sym[unit[i % unit.length]]);
    const ans = items[shown];
    return q(rng, { prompt: 'What comes next in the pattern?', visual: V.sequence(items.slice(0, shown).concat(['❓'])), correct: ans, wrong: sym.slice(0, 4).filter((x) => x !== ans), explain: `The pattern is ${kind}. It repeats.` });
  };
  const growPattern = (allowShrink) => (rng) => {
    const shrink = allowShrink && rng() < 0.5, d = int(rng, 2, 5), n = int(rng, 5, 8);
    const a = shrink ? d * (n + 2) + int(rng, 0, 3) : int(rng, 2, 6), step = shrink ? -d : d, ans = a + (n - 1) * step;
    const t = [a, a + step, a + 2 * step];
    return q(rng, { prompt: `Pattern 1 uses ${t[0]} sticks, Pattern 2 uses ${t[1]} sticks and Pattern 3 uses ${t[2]} sticks. The pattern ${shrink ? 'shrinks' : 'grows'} the same way each time. How many sticks does Pattern ${n} use?`,
      correct: ans, wrong: [ans + Math.abs(step), ans - Math.abs(step), a + n * step, Math.abs(step) * n, ans + 1].filter((x) => x > 0 && x !== ans), explain: `Each pattern ${shrink ? 'loses' : 'adds'} ${d}. ${a} ${shrink ? '−' : '+'} ${d} × ${n - 1} = ${ans}.`, meta: { expr: `${a}+(${n}-1)*(${step})` } });
  };
  const positionRow = (n) => (rng) => {
    const e = shuffle(rng, ['🐱', '🐶', '🐦', '🐢', '🐟', '🦀']).slice(0, n), kind = pick(rng, ['left', 'right', 'middle', 'between', 'next']);
    const visual = V.sequence(e);
    if (kind === 'left') return q(rng, { prompt: 'Which animal is on the far left?', visual, correct: e[0], wrong: e.slice(1), explain: 'The far left is where the row starts.' });
    if (kind === 'right') return q(rng, { prompt: 'Which animal is on the far right?', visual, correct: e[n - 1], wrong: e.slice(0, -1), explain: 'The far right is where the row ends.' });
    if (kind === 'middle' && n === 3) return q(rng, { prompt: 'Which animal is in the middle?', visual, correct: e[1], wrong: [e[0], e[2]], explain: 'The middle one has one animal on each side.' });
    if (kind === 'between' && n >= 3) { const i = int(rng, 1, n - 2); return q(rng, { prompt: `Which animal is between ${e[i - 1]} and ${e[i + 1]}?`, visual, correct: e[i], wrong: e.filter((x) => x !== e[i]), explain: 'Between means in the middle of the two.' }); }
    const i = 0; return q(rng, { prompt: `Which animal is next to ${e[i]} (beside it)?`, visual, correct: e[1], wrong: e.slice(2), explain: `${e[1]} is right beside ${e[0]}.` });
  };
  const compassTurn = (rng) => {
    const start = int(rng, 0, 3), turn = pick(rng, [['a quarter turn clockwise (to the right)', 1], ['a half turn', 2], ['three-quarters of a turn clockwise', 3], ['a quarter turn anticlockwise (to the left)', 3]]);
    const ans = DIRS[(start + turn[1]) % 4];
    return q(rng, { prompt: `You are facing ${DIRS[start]}. You make ${turn[0]}. Which way are you facing now?`, correct: ans, wrong: DIRS.filter((d) => d !== ans), explain: `Turn from ${DIRS[start]} in steps of a quarter turn clockwise: North → East → South → West.` });
  };
  const angleType = (rng) => {
    const kind = pick(rng, ['acute', 'right', 'obtuse', 'straight', 'reflex']);
    const deg = { acute: int(rng, 20, 75), right: 90, obtuse: int(rng, 105, 165), straight: 180, reflex: int(rng, 195, 335) }[kind];
    const names = ['acute', 'right', 'obtuse', 'straight', 'reflex'];
    return q(rng, { prompt: 'What type of angle is this?', visual: V.angle(deg), correct: cap(kind), wrong: names.filter((x) => x !== kind).map(cap), explain: { acute: 'An acute angle is smaller than a quarter turn (90°).', right: 'A right angle is exactly a quarter turn (90°).', obtuse: 'An obtuse angle is bigger than a quarter turn but smaller than a half turn.', straight: 'A straight angle is a half turn (180°).', reflex: 'A reflex angle is bigger than a half turn but smaller than a full turn.' }[kind] });
  };
  const circlePart = (parts) => (rng) => {
    const p = pick(rng, parts);
    return q(rng, { prompt: 'What is the red part of the circle called?', visual: V.circle(p), correct: cap(p), wrong: parts.filter((x) => x !== p).map(cap), explain: { centre: 'The centre is the middle point.', radius: 'The radius goes from the centre to the edge.', diameter: 'The diameter goes right across the circle through the centre.', circumference: 'The circumference is the distance around the circle.', chord: 'A chord joins two points on the circle but does not pass through the centre.' }[p] });
  };
  const coordinates = (rng) => {
    const size = 8;
    if (rng() < 0.5) {
      let x = int(rng, 1, size), y = int(rng, 1, size); while (x === y) y = int(rng, 1, size);
      return q(rng, { prompt: 'What are the coordinates of point A?', visual: V.grid([{ x, y, label: 'A' }], size), correct: `(${x}, ${y})`, wrong: [`(${y}, ${x})`, `(${x}, ${Math.max(0, y - 1)})`, `(${x + 1}, ${y})`, `(${x}, ${y + 1})`, `(${Math.max(0, x - 1)}, ${y})`], explain: `Go across ${x} first, then up ${y}: (${x}, ${y}).` });
    }
    const pts = []; const used = new Set();
    while (pts.length < 4) { const x = int(rng, 1, size), y = int(rng, 1, size), k = x + ',' + y; if (!used.has(k) && !used.has(y + ',' + x)) { used.add(k); pts.push({ x, y, label: 'ABCD'[pts.length] }); } }
    const t = pick(rng, pts);
    return q(rng, { prompt: `Which point is at (${t.x}, ${t.y})?`, visual: V.grid(pts, size), correct: 'Point ' + t.label, wrong: pts.filter((p) => p !== t).map((p) => 'Point ' + p.label), explain: `Go across ${t.x}, then up ${t.y}. That is point ${t.label}.` });
  };

  // ===================== KINDERGARTEN =====================
  add('K', 'GT.1', 'PS', 'name-plane-shape', nameShape(['circle', 'square', 'triangle', 'rectangle']));
  add('K', 'GT.1', 'SS', 'plane-or-solid', (rng) => {
    const solid = rng() < 0.5, n = solid ? pick(rng, ['cube', 'sphere', 'cylinder', 'cone']) : pick(rng, ['circle', 'square', 'triangle', 'rectangle']);
    return q(rng, { prompt: 'Is this a plane (flat) shape or a solid shape?', visual: solid ? V.solid(n) : V.shape(n), correct: solid ? 'Solid shape' : 'Plane shape', choices: ['Plane shape', 'Solid shape'], explain: solid ? 'Solid shapes are 3-D. You can hold them.' : 'Plane shapes are flat (2-D).' });
  });
  add('K', 'GT.2', 'SS', 'sort-by-group', (rng) => {
    const G = { fruit: ['🍎', '🍌', '🥭', '🍊', '🍍'], animal: ['🐶', '🐱', '🐟', '🐦', '🐢'], vehicle: ['🚗', '🚌', '🚲', '✈️', '🚢'] }, keys = shuffle(rng, Object.keys(G)), g = keys[0];
    const items = shuffle(rng, G[g]), shown = items.slice(0, 3), ans = items[3];
    return q(rng, { prompt: 'Which one belongs in the same group?', visual: V.sequence(shown.concat(['❓'])), correct: ans, wrong: [G[keys[1]][0], G[keys[1]][1], G[keys[2]][0]], explain: `These are all ${g === 'fruit' ? 'fruits' : g === 'animal' ? 'animals' : 'vehicles'}.` });
  });
  add('K', 'GT.3', 'DS', 'where-is-it', positionRow(3));

  // ===================== GRADE 1 =====================
  add('1', 'GT.1', 'PS', 'name-plane-shape', nameShape(['circle', 'square', 'triangle', 'rectangle']));
  add('1', 'GT.1', 'SS', 'name-solid-shape', nameSolid(['cube', 'sphere', 'cylinder', 'cone']));
  add('1', 'GT.2', 'PS', 'sides-and-corners', sidesOfShape(['triangle', 'square', 'rectangle']));
  add('1', 'GT.2', 'SS', 'roll-or-stack', (rng) => {
    const roll = rng() < 0.5, n = pick(rng, SOLID_NAMES.filter((s) => s !== 'cuboid')), canRoll = ['sphere', 'cylinder', 'cone'].includes(n);
    return q(rng, { prompt: `Can a ${n} roll?`, visual: V.solid(n), correct: canRoll ? 'Yes' : 'No', choices: ['Yes', 'No'], explain: canRoll ? `A ${n} has a curved surface, so it can roll.` : `A ${n} has only flat faces, so it cannot roll.` });
  });

  // ===================== GRADE 2 =====================
  add('2', 'GT.1', 'PL', 'straight-or-curved', (rng) => {
    const straight = rng() < 0.5;
    return q(rng, { prompt: 'Is this line straight or curved?', visual: straight ? V.lines('line segment') : V.curve(), correct: straight ? 'Straight' : 'Curved', choices: ['Straight', 'Curved'], explain: straight ? 'It does not bend.' : 'It bends.' });
  });
  add('2', 'GT.2', 'PS', 'name-plane-shape', nameShape(['circle', 'square', 'triangle', 'rectangle']));
  add('2', 'GT.2', 'PS', 'sides-and-corners', sidesOfShape(['triangle', 'square', 'rectangle']));
  add('2', 'GT.3', 'SS', 'name-solid-shape', nameSolid(SOLID_NAMES));
  add('2', 'GT.3', 'SS', 'count-faces', solidCount(['faces']));
  add('2', 'GT.4', 'PS', 'repeating-patterns', repeatPattern(['AB', 'AAB', 'ABB']));
  add('2', 'GT.5', 'DS', 'position-words', positionRow(4));

  // ===================== GRADE 3 =====================
  add('3', 'GT.1', 'UA', 'angle-vs-right-angle', (rng) => {
    const kind = pick(rng, ['smaller', 'equal', 'bigger']), deg = { smaller: int(rng, 25, 70), equal: 90, bigger: int(rng, 110, 165) }[kind];
    return q(rng, { prompt: 'Compare this angle with a right angle (a square corner). Is it smaller, the same, or bigger?', visual: V.angle(deg), correct: { smaller: 'Smaller', equal: 'The same', bigger: 'Bigger' }[kind], choices: ['Smaller', 'The same', 'Bigger'], explain: { smaller: 'It is smaller than a square corner.', equal: 'It is exactly a square corner, a right angle.', bigger: 'It is wider than a square corner.' }[kind] });
  });
  add('3', 'GT.1', 'PS', 'lines-of-symmetry', symmetry(['square', 'rectangle', 'triangle']));
  add('3', 'GT.2', 'PS', 'sides-and-angles', sidesOfShape(['triangle', 'square', 'rectangle'], 'angles'));
  add('3', 'GT.3', 'SS', 'faces-edges-vertices', solidCount(['faces', 'edges', 'vertices']));
  add('3', 'GT.4', 'PS', 'repeating-patterns', repeatPattern(['AB', 'AAB', 'ABB', 'ABC']));
  add('3', 'GT.5', 'DS', 'position-words', positionRow(4));

  // ===================== GRADE 4 =====================
  add('4', 'GT.1', 'PL', 'segment-ray-line', linesKind());
  add('4', 'GT.2', 'UA', 'turns', (rng) => {
    const T = [['How many right angles make a half turn?', 2], ['How many right angles make a full turn?', 4], ['How many quarter turns make a full turn?', 4], ['How many quarter turns make a half turn?', 2], ['How many half turns make a full turn?', 2]];
    const [p, a] = pick(rng, T);
    return q(rng, { prompt: p, correct: a, wrong: [1, 2, 3, 4, 6].filter((x) => x !== a), explain: 'A quarter turn is a right angle. 4 quarter turns make a full turn, and 2 make a half turn.' });
  });
  add('4', 'GT.3', 'PS', 'lines-of-symmetry', symmetry(['square', 'rectangle', 'triangle']));
  add('4', 'GT.3', 'PS', 'shape-properties', (rng) => {
    const T = [['has 4 equal sides and 4 right angles', 'Square'], ['has 2 pairs of equal sides and 4 right angles', 'Rectangle'], ['has 3 sides', 'Triangle'], ['has 3 equal sides and 3 lines of symmetry', 'Triangle']], [d, a] = pick(rng, T);
    return q(rng, { prompt: `Which shape ${d}?`, correct: a, wrong: ['Square', 'Rectangle', 'Triangle', 'Circle'].filter((x) => x !== a), explain: `A ${a.toLowerCase()} ${d}.` });
  });
  add('4', 'GT.4', 'PS', 'parts-of-circle', circlePart(['centre', 'radius', 'diameter', 'circumference']));
  add('4', 'GT.5', 'SS', 'faces-edges-vertices', solidCount(['faces', 'edges', 'vertices']));
  add('4', 'GT.6', 'PS', 'repeating-patterns', repeatPattern(['AB', 'AAB', 'ABC', 'AABB']));
  add('4', 'GT.6', 'PS', 'growing-patterns', growPattern(false));
  add('4', 'GT.7', 'DS', 'compass-turns', compassTurn);

  // ===================== GRADE 5 =====================
  add('5', 'GT.1', 'PL', 'segment-ray-line', linesKind());
  add('5', 'GT.2', 'UA', 'angle-types', angleType);
  add('5', 'GT.3', 'PS', 'name-polygon', nameShape(['triangle', 'pentagon', 'hexagon', 'octagon']));
  add('5', 'GT.3', 'PS', 'not-a-polygon', (rng) => {
    const opts = shuffle(rng, ['triangle', 'square', 'pentagon', 'hexagon', 'rectangle', 'octagon']).slice(0, 3).map(cap);
    return q(rng, { prompt: 'Which of these is NOT a polygon?', correct: 'Circle', wrong: opts, explain: 'A polygon is closed and has only straight sides. A circle has a curved edge.' });
  });
  add('5', 'GT.4', 'PS', 'name-quadrilateral', nameShape(['square', 'rectangle', 'parallelogram', 'triangle']));
  add('5', 'GT.4', 'PS', 'quadrilateral-properties', (rng) => {
    const T = [['has 4 equal sides and 4 right angles', 'Square'], ['has 2 pairs of equal sides and 4 right angles', 'Rectangle'], ['has 2 pairs of parallel sides but no right angles', 'Parallelogram']], [d, a] = pick(rng, T);
    return q(rng, { prompt: `Which quadrilateral ${d}?`, correct: a, wrong: ['Square', 'Rectangle', 'Parallelogram', 'Triangle'].filter((x) => x !== a), explain: `A ${a.toLowerCase()} ${d}.` });
  });
  add('5', 'GT.4', 'PS', 'quadrilateral-symmetry', symmetry(['square', 'rectangle', 'parallelogram']));
  add('5', 'GT.5', 'PS', 'radius-and-diameter', (rng) => {
    const r = int(rng, 2, 25);
    if (rng() < 0.5) return q(rng, { prompt: `A circle has a radius of ${r} cm. What is its diameter?`, visual: V.circle('radius'), correct: 2 * r + ' cm', wrong: [r + 2, r / 2, r * 3, 2 * r + 2, r * r].filter((x) => Number.isInteger(x) && x > 0).map((x) => x + ' cm'), explain: `The diameter is double the radius: 2 × ${r} = ${2 * r}.`, meta: { expr: `2*${r}` } });
    return q(rng, { prompt: `A circle has a diameter of ${2 * r} cm. What is its radius?`, visual: V.circle('diameter'), correct: r + ' cm', wrong: [2 * r + 2, 4 * r, r + 2, r - 1, r * r].filter((x) => x > 0).map((x) => x + ' cm'), explain: `The radius is half the diameter: ${2 * r} ÷ 2 = ${r}.`, meta: { expr: `${2 * r}/2` } });
  });
  add('5', 'GT.6', 'SS', 'solid-faces', (rng) => {
    const T = [['has 6 square faces', 'Cube'], ['has 2 circular faces and 1 curved surface', 'Cylinder'], ['has 1 circular face, 1 curved surface and 1 vertex', 'Cone'], ['has no flat faces and one curved surface', 'Sphere']], [d, a] = pick(rng, T);
    return q(rng, { prompt: `Which solid shape ${d}?`, correct: a, wrong: ['Cube', 'Cylinder', 'Cone', 'Sphere', 'Cuboid'].filter((x) => x !== a), explain: `A ${a.toLowerCase()} ${d}.` });
  });
  add('5', 'GT.7', 'PS', 'growing-patterns', growPattern(false));
  add('5', 'GT.7', 'PS', 'repeating-patterns', repeatPattern(['AAB', 'ABC', 'AABB']));
  add('5', 'GT.8', 'DS', 'compass-turns', compassTurn);

  // ===================== GRADE 6 =====================
  add('6', 'GT.1', 'PL', 'segment-ray-line', linesKind());
  add('6', 'GT.2', 'UA', 'angle-types', angleType);
  add('6', 'GT.2', 'UA', 'classify-by-degrees', (rng) => {
    const kind = pick(rng, ['acute', 'obtuse', 'reflex', 'right', 'straight']);
    const deg = { acute: int(rng, 5, 89), obtuse: int(rng, 91, 179), reflex: int(rng, 181, 359), right: 90, straight: 180 }[kind];
    return q(rng, { prompt: `An angle measures ${deg}°. What type of angle is it?`, correct: cap(kind), wrong: ['Acute', 'Right', 'Obtuse', 'Straight', 'Reflex'].filter((x) => x !== cap(kind)), explain: `Compare ${deg}° with 90°, 180° and 360°: it is ${kind}.` });
  });
  add('6', 'GT.2', 'UA', 'vertically-opposite', (rng) => {
    let a; do { a = int(rng, 20, 150); } while (a === 90);
    return q(rng, { prompt: `Two straight lines cross. One angle is ${a}°. What is the size of the angle directly opposite it (the vertically opposite angle)?`, correct: a + '°', wrong: [180 - a, 360 - a, a + 10, a - 10].map((x) => x + '°'), explain: 'Vertically opposite angles are equal.' });
  });
  add('6', 'GT.3', 'PS', 'name-quadrilateral', nameShape(['square', 'rectangle', 'rhombus', 'parallelogram']));
  add('6', 'GT.3', 'PS', 'quadrilateral-properties', (rng) => {
    const T = [['has 4 equal sides and 4 right angles', 'Square'], ['has 2 pairs of equal sides and 4 right angles', 'Rectangle'], ['has 4 equal sides but no right angles', 'Rhombus'], ['has 2 pairs of parallel sides, no right angles and no lines of symmetry', 'Parallelogram']], [d, a] = pick(rng, T);
    return q(rng, { prompt: `Which quadrilateral ${d}?`, correct: a, wrong: ['Square', 'Rectangle', 'Rhombus', 'Parallelogram'].filter((x) => x !== a), explain: `A ${a.toLowerCase()} ${d}.` });
  });
  add('6', 'GT.3', 'PS', 'quadrilateral-symmetry', symmetry(['square', 'rectangle', 'rhombus', 'parallelogram']));
  add('6', 'GT.4', 'PS', 'parts-of-circle', circlePart(['centre', 'radius', 'diameter', 'circumference', 'chord']));
  add('6', 'GT.5', 'DS', 'coordinates', coordinates);
  add('6', 'GT.6', 'PS', 'growing-shrinking-patterns', growPattern(true));
})(typeof window !== 'undefined' ? window : globalThis);
