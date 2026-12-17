/* Strand 4: Data Handling (DH) generators, Grades K-6.
   Note: the OECS standards name range, mode and median (not mean) as the statistical measures for Grades 5-6. */
(function (root) {
  'use strict';
  const MM = root.MM, V = MM.V, add = MM.add, q = MM.q, near = MM.near;
  const { int, pick, shuffle, sample } = MM.R;

  const CATS = [
    { title: 'Favourite fruit', labels: ['Mango', 'Banana', 'Pineapple', 'Guava', 'Orange', 'Watermelon'], emoji: '🥭' },
    { title: 'Favourite sport', labels: ['Cricket', 'Football', 'Netball', 'Swimming', 'Athletics', 'Basketball'], emoji: '⚽' },
    { title: 'How pupils travel to school', labels: ['Bus', 'Walk', 'Car', 'Bicycle', 'Boat', 'Taxi'], emoji: '🚌' },
    { title: 'Favourite pet', labels: ['Dog', 'Cat', 'Fish', 'Bird', 'Rabbit', 'Turtle'], emoji: '🐶' },
    { title: "Pupils' favourite colour", labels: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'], emoji: '🎨' }
  ];
  const distinctMultiples = (rng, k, step, lo, hi) => {
    const pool = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) pool.push(v);
    return sample(rng, pool, k);
  };

  // Build one reading question about a set of category counts.
  // display(ctx, labels, values) -> html ; o: {kinds, k, step, lo, hi, per?}
  function readCategories(display, o) {
    return (rng) => {
      const ctx = pick(rng, CATS), k = o.k || 4, labels = sample(rng, ctx.labels, k), step = o.step || 1;
      const values = distinctMultiples(rng, k, step, o.lo, o.hi);
      const visual = display(ctx, labels, values, rng), kind = pick(rng, o.kinds), unit = 'pupils';
      const idx = shuffle(rng, labels.map((_, i) => i)), i = idx[0], j = idx[1];
      const wrongVals = (v) => near(v, { min: 0, step: step, ks: [1, 2, 3] }).concat(o.per ? [v / o.per] : []);
      if (kind === 'most' || kind === 'least') {
        const target = kind === 'most' ? Math.max(...values) : Math.min(...values), ans = labels[values.indexOf(target)];
        return q(rng, { prompt: `Which choice was chosen by the ${kind === 'most' ? 'most' : 'fewest'} ${unit}?`, visual, correct: ans, wrong: labels.filter((l) => l !== ans), explain: `${ans} has the ${kind === 'most' ? 'highest' : 'lowest'} count: ${target}.` });
      }
      if (kind === 'value') return q(rng, { prompt: `How many ${unit} chose ${labels[i]}?`, visual, correct: values[i], wrong: wrongVals(values[i]), explain: `${labels[i]}: ${values[i]} ${unit}.` });
      if (kind === 'diff') {
        const hi = values[i] > values[j] ? i : j, lo = hi === i ? j : i, d = values[hi] - values[lo];
        return q(rng, { prompt: `How many more ${unit} chose ${labels[hi]} than ${labels[lo]}?`, visual, correct: d, wrong: near(d, { min: 1, step, ks: [1, 2, 3] }).concat([values[hi], values[hi] + values[lo]]), explain: `${values[hi]} − ${values[lo]} = ${d}`, meta: { expr: `${values[hi]}-${values[lo]}` } });
      }
      if (kind === 'two') { const s = values[i] + values[j];
        return q(rng, { prompt: `How many ${unit} chose ${labels[i]} or ${labels[j]} altogether?`, visual, correct: s, wrong: near(s, { min: 1, step, ks: [1, 2, 3] }).concat([Math.abs(values[i] - values[j])]), explain: `${values[i]} + ${values[j]} = ${s}`, meta: { expr: `${values[i]}+${values[j]}` } }); }
      const total = values.reduce((a, b) => a + b, 0);
      return q(rng, { prompt: `How many ${unit} answered the question altogether?`, visual, correct: total, wrong: near(total, { min: 1, step, ks: [1, 2, 3] }), explain: `${values.join(' + ')} = ${total}`, meta: { expr: values.join('+') } });
    };
  }

  // ---- display helpers ----
  const asBars = (step) => (ctx, labels, values) => V.bars(ctx.title, labels, values, step);
  const asTable = (ctx, labels, values) => V.table(ctx.title, ['Choice', 'Number of pupils'], labels.map((l, i) => [l, values[i]]));
  const asTally = (ctx, labels, values) => V.tallyTable(ctx.title + ' (tally chart)', labels, values);
  const asPicto = (per) => (ctx, labels, values) => V.pictograph(ctx.title, labels, values, '🧒', per, `${per} pupil${per > 1 ? 's' : ''}`);

  // ---- statistics ----
  const CONTEXTS = [
    (n) => `The number of mangoes picked from ${n} trees:`, (n) => `The scores of ${n} pupils in a spelling test:`,
    (n) => `The number of goals scored in ${n} netball matches:`, (n) => `The number of books ${n} pupils read in a month:`
  ];
  function dataset(rng, n, lo, hi, withMode) {
    let mode = int(rng, lo, hi);
    const set = new Set([mode]); while (set.size < n - (withMode ? 1 : 0) - 0) set.add(int(rng, lo, hi)); // distinct pool
    let arr = [...set];
    if (withMode) { const reps = int(rng, 2, 3); arr = arr.filter((x) => x !== mode); while (arr.length < n - reps) { const v = int(rng, lo, hi); if (v !== mode && !arr.includes(v)) arr.push(v); } arr = arr.slice(0, n - reps); for (let i = 0; i < reps; i++) arr.push(mode); }
    else arr = arr.slice(0, n);
    return { arr: shuffle(rng, arr), mode };
  }
  function stats(lo, hi, sizes, kinds) {
    return (rng) => {
      const n = pick(rng, sizes), kind = pick(rng, kinds), withMode = kind === 'mode';
      let d; do { d = dataset(rng, n, lo, hi, withMode); } while (d.arr.length !== n);
      const arr = d.arr, sorted = arr.slice().sort((a, b) => a - b), intro = pick(rng, CONTEXTS)(n), list = arr.join(',  ');
      if (kind === 'range') { const ans = sorted[n - 1] - sorted[0];
        return q(rng, { prompt: `${intro}  ${list}.  What is the range?`, correct: ans, wrong: [sorted[n - 1], sorted[0], ans + 1, ans - 1, sorted[n - 1] + sorted[0]].filter((x) => x > 0), explain: `Range = biggest − smallest = ${sorted[n - 1]} − ${sorted[0]} = ${ans}.`, meta: { expr: `${sorted[n - 1]}-${sorted[0]}` } }); }
      if (kind === 'mode') return q(rng, { prompt: `${intro}  ${list}.  What is the mode?`, correct: d.mode, wrong: arr.filter((x) => x !== d.mode).concat([d.mode + 1, d.mode - 1]).filter((x) => x > 0), explain: `The mode is the number that appears most often: ${d.mode}.` });
      const mid = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      return q(rng, { prompt: `${intro}  ${list}.  What is the median?`, correct: mid, wrong: [arr[Math.floor(n / 2)], mid + 1, mid - 1, mid + 2, sorted[0], sorted[n - 1]].filter((x) => x > 0), explain: `Put the numbers in order: ${sorted.join(', ')}. ${n % 2 ? 'The middle number is ' : 'The two middle numbers are ' + sorted[n / 2 - 1] + ' and ' + sorted[n / 2] + '; halfway between them is '}${mid}.` });
    };
  }

  // ---- line graphs ----
  const LINES = [
    { title: 'Temperature each day (°C)', labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], what: 'the temperature (°C)', yTitle: '°C' },
    { title: 'Height of a bean plant (cm)', labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5'], what: 'the height of the plant (cm)', yTitle: 'cm' },
    { title: 'Rainfall each month (mm)', labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct'], what: 'the rainfall (mm)', yTitle: 'mm' }
  ];
  function lineGraph(step, lo, hi) {
    return (rng) => {
      const c = pick(rng, LINES), values = distinctMultiples(rng, 5, step, lo, hi), visual = V.line(c.title, c.labels, values, step, { yTitle: c.yTitle });
      const kind = pick(rng, ['value', 'highest', 'lowest', 'change', 'range']), i = int(rng, 0, 3);
      if (kind === 'value') return q(rng, { prompt: `What was ${c.what} in ${c.labels[i]}?`, visual, correct: values[i], wrong: near(values[i], { min: 0, step, ks: [1, 2, 3] }), explain: `Find ${c.labels[i]} along the bottom, go up to the point, then read across: ${values[i]}.` });
      if (kind === 'highest' || kind === 'lowest') { const t = kind === 'highest' ? Math.max(...values) : Math.min(...values), ans = c.labels[values.indexOf(t)];
        return q(rng, { prompt: `Which time had the ${kind} value?`, visual, correct: ans, wrong: c.labels.filter((l) => l !== ans), explain: `${ans} has the ${kind === 'highest' ? 'highest' : 'lowest'} point (${t}).` }); }
      if (kind === 'change') { const d = values[i + 1] - values[i], word = d > 0 ? 'increase' : 'decrease';
        return q(rng, { prompt: `By how much did the value ${word} from ${c.labels[i]} to ${c.labels[i + 1]}?`, visual, correct: Math.abs(d), wrong: near(Math.abs(d), { min: 1, step, ks: [1, 2, 3] }).concat([values[i + 1]]), explain: `${Math.max(values[i], values[i + 1])} − ${Math.min(values[i], values[i + 1])} = ${Math.abs(d)}`, meta: { expr: `Math.abs(${values[i + 1]}-${values[i]})` } }); }
      const r = Math.max(...values) - Math.min(...values);
      return q(rng, { prompt: 'What is the range of the values shown on the graph?', visual, correct: r, wrong: near(r, { min: 1, step, ks: [1, 2, 3] }).concat([Math.max(...values)]), explain: `Range = highest − lowest = ${Math.max(...values)} − ${Math.min(...values)} = ${r}.`, meta: { expr: `${Math.max(...values)}-${Math.min(...values)}` } });
    };
  }

  const chooseGraph = (rng) => {
    const T = [['show how a plant grows over 5 weeks', 'Line graph'], ['show how the temperature changes through the day', 'Line graph'], ['compare how many pupils like each sport', 'Bar graph'], ['compare the favourite colours of the class', 'Bar graph'],
      ['show data using small pictures that stand for pupils', 'Pictograph'], ['record each answer, one by one, as pupils answer a question', 'Tally chart']];
    const [what, ans] = pick(rng, T);
    return q(rng, { prompt: `Which is the best way to ${what}?`, correct: ans, choices: ['Bar graph', 'Line graph', 'Pictograph', 'Tally chart'], explain: `A ${ans.toLowerCase()} is best for this job.` });
  };
  const collectMethod = (rng) => {
    const T = [['find out how pupils travel to school', 'Ask pupils and record the answers in a tally chart'], ['find out which birds visit the school garden', 'Watch the garden and record what you see'], ['find out what pupils think about the school lunch', 'Ask pupils questions in a short survey (interview)'], ['find out how many pupils are absent each day', 'Count and record the number each day']];
    const [what, ans] = pick(rng, T), bad = ['Guess the answer', 'Ask only one person', 'Make up the numbers', 'Do not write anything down'];
    return q(rng, { prompt: `What is a good way to ${what}?`, correct: ans, wrong: bad, explain: 'Good data collection means asking or observing and then recording what you find.' });
  };

  // ===================== KINDERGARTEN =====================
  add('K', 'DH.1', 'DC', 'why-collect', (rng) => {
    const T = [
      ['Why do we collect information (data)?', 'To answer questions and make decisions', ['To make a mess', 'To go to sleep', 'To paint a picture']],
      ['The class wants to know the favourite fruit. What should we do?', 'Ask everyone and count the answers', ['Guess', 'Ask nobody', 'Look at the sky']],
      ['We want to choose a class pet. How can data help?', 'We can count which pet most pupils like', ['It cannot help', 'It tells us the weather', 'It makes the pet bigger']],
      ['Which of these is a way to collect data?', 'Ask friends a question and count the answers', ['Close your eyes and wait', 'Colour in a picture', 'Jump up and down']]
    ];
    const [prompt, correct, wrong] = pick(rng, T);
    return q(rng, { prompt, correct, wrong, explain: 'We collect data to find answers and help us decide.' });
  });
  add('K', 'DH.2', 'DC', 'count-in-picture', (rng) => {
    const [a, b, c] = sample(rng, MM.THINGS, 3), na = int(rng, 1, 6), nb = int(rng, 1, 6), nc = int(rng, 1, 6), t = pick(rng, [[a, na], [b, nb], [c, nc]]);
    const bag = shuffle(rng, [].concat(Array(na).fill(a.e), Array(nb).fill(b.e), Array(nc).fill(c.e)));
    return q(rng, { prompt: `How many ${t[0].p} are in the picture?`, visual: V.emojiRow(bag.join(''), 1, { label: 'A mixed picture' }).replace(/<span class="">(.*?)<\/span>/, '<span>$1</span>'), correct: t[1], wrong: near(t[1], { min: 0, max: 8 }), explain: `Count only the ${t[0].p}: ${t[1]}.` });
  });
  add('K', 'DH.2', 'DI', 'which-has-most', (rng) => {
    const things = sample(rng, MM.THINGS, 4), vals = distinctMultiples(rng, 4, 1, 1, 8), big = rng() < 0.5, target = big ? Math.max(...vals) : Math.min(...vals), idx = vals.indexOf(target);
    return q(rng, { prompt: `Which group has the ${big ? 'most' : 'fewest'}?`, visual: V.labelledRows(things.map((t, i) => ({ label: cap(t.p), emoji: t.e, n: vals[i] }))), correct: cap(things[idx].p), wrong: things.filter((_, i) => i !== idx).map((t) => cap(t.p)), explain: `${cap(things[idx].p)} has ${big ? 'the most' : 'the fewest'}: ${target}.` });
  });
  function cap(s) { return s[0].toUpperCase() + s.slice(1); }

  // ===================== GRADE 1 =====================
  add('1', 'DH.1', 'DC', 'how-to-collect', collectMethod);
  add('1', 'DH.2', 'DR', 'picture-graph', readCategories(asPicto(1), { kinds: ['most', 'least', 'value', 'two'], k: 4, lo: 1, hi: 8, step: 1, per: 1 }));

  // ===================== GRADE 2 =====================
  add('2', 'DH.1', 'DC', 'plan-collection', collectMethod);
  add('2', 'DH.2', 'DI', 'read-table', readCategories(asTable, { kinds: ['most', 'least', 'value', 'diff', 'two'], k: 4, lo: 2, hi: 20, step: 1 }));
  add('2', 'DH.3', 'DR', 'pictograph-key-2', readCategories(asPicto(2), { kinds: ['most', 'value', 'two', 'diff'], k: 4, lo: 2, hi: 16, step: 2, per: 2 }));
  add('2', 'DH.3', 'DR', 'bar-chart', readCategories(asBars(1), { kinds: ['most', 'least', 'value', 'diff'], k: 4, lo: 1, hi: 8, step: 1 }));

  // ===================== GRADE 3 =====================
  add('3', 'DH.1', 'DC', 'observe-or-ask', collectMethod);
  add('3', 'DH.2', 'DR', 'tally-chart', readCategories(asTally, { kinds: ['value', 'most', 'least', 'two', 'diff'], k: 4, lo: 3, hi: 16, step: 1 }));
  add('3', 'DH.2', 'DR', 'pictograph-key-5', readCategories(asPicto(5), { kinds: ['value', 'most', 'two', 'diff'], k: 4, lo: 5, hi: 30, step: 5, per: 5 }));
  add('3', 'DH.3', 'DI', 'bar-graph', readCategories(asBars(2), { kinds: ['value', 'most', 'least', 'diff', 'two'], k: 4, lo: 2, hi: 16, step: 2 }));

  // ===================== GRADE 4 =====================
  add('4', 'DH.1', 'DC', 'plan-and-collect', collectMethod);
  add('4', 'DH.2', 'DR', 'tally-totals', readCategories(asTally, { kinds: ['total', 'value', 'diff'], k: 4, lo: 3, hi: 18, step: 1 }));
  add('4', 'DH.2', 'DR', 'pictograph', readCategories(asPicto(10), { kinds: ['value', 'two', 'diff', 'most'], k: 4, lo: 10, hi: 60, step: 10, per: 10 }));
  add('4', 'DH.3', 'DI', 'bar-graph', readCategories(asBars(5), { kinds: ['value', 'diff', 'two', 'total', 'most'], k: 4, lo: 5, hi: 40, step: 5 }));
  add('4', 'DH.3', 'DI', 'table-conclusions', readCategories(asTable, { kinds: ['total', 'diff', 'two', 'most', 'least'], k: 5, lo: 12, hi: 60, step: 1 }));

  // ===================== GRADE 5 =====================
  add('5', 'DH.1', 'DC', 'tally-to-totals', readCategories(asTally, { kinds: ['total', 'two', 'diff'], k: 5, lo: 4, hi: 20, step: 1 }));
  add('5', 'DH.2', 'DR', 'choose-a-graph', chooseGraph);
  add('5', 'DH.2', 'DR', 'pictograph', readCategories(asPicto(10), { kinds: ['value', 'two', 'diff', 'total'], k: 4, lo: 10, hi: 60, step: 10, per: 10 }));
  add('5', 'DH.3', 'DI', 'bar-graph', readCategories(asBars(10), { kinds: ['value', 'diff', 'two', 'total'], k: 5, lo: 10, hi: 80, step: 10 }));
  add('5', 'DH.3', 'DI', 'line-graph', lineGraph(5, 5, 40));
  add('5', 'DH.4', 'DI', 'range-mode-median', stats(2, 20, [5, 7, 9], ['range', 'mode', 'median']));

  // ===================== GRADE 6 =====================
  add('6', 'DH.1', 'DC', 'tally-to-totals', readCategories(asTally, { kinds: ['total', 'two', 'diff'], k: 5, lo: 5, hi: 25, step: 1 }));
  add('6', 'DH.2', 'DR', 'choose-a-graph', chooseGraph);
  add('6', 'DH.3', 'DI', 'bar-graph', readCategories(asBars(20), { kinds: ['value', 'diff', 'two', 'total'], k: 5, lo: 20, hi: 160, step: 20 }));
  add('6', 'DH.3', 'DI', 'line-graph', lineGraph(10, 10, 80));
  add('6', 'DH.4', 'DI', 'range-mode-median', stats(5, 60, [5, 6, 7, 8, 9], ['range', 'mode', 'median']));
  add('6', 'DH.4', 'DI', 'related-problems', (rng) => {
    const small = int(rng, 4, 30), r = int(rng, 6, 40), nm = pick(rng, MM.NAMES), kind = pick(rng, ['largest', 'smallest']);
    if (kind === 'largest') return q(rng, { prompt: `The smallest score in a data set is ${small}. The range is ${r}. What is the largest score?`, correct: small + r, wrong: [r - small, small * r, small + r + 1, small + r - 1, r].filter((x) => x > 0), explain: `Range = largest − smallest, so largest = ${small} + ${r} = ${small + r}.`, meta: { expr: `${small}+${r}` } });
    const big = small + r;
    return q(rng, { prompt: `${nm}'s highest score was ${big}. The range of ${nm}'s scores was ${r}. What was ${nm}'s lowest score?`, correct: small, wrong: [big + r, r, small + 1, small - 1, big].filter((x) => x > 0), explain: `Lowest = highest − range = ${big} − ${r} = ${small}.`, meta: { expr: `${big}-${r}` } });
  });
})(typeof window !== 'undefined' ? window : globalThis);
