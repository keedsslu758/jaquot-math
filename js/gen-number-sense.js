/* Strand 1: Number Sense (NS) generators, Grades K-6.
   Each add(grade, 'NS.n', subStrand, name, make) is tagged with the OECS content standard it practises.
   `meta.expr` (optional) lets the test-suite re-compute the answer independently. */
(function (root) {
  'use strict';
  const MM = root.MM, V = MM.V, add = MM.add, q = MM.q, near = MM.near, fmt = MM.fmt, words = MM.words, dec = MM.dec;
  const { int, pick, shuffle } = MM.R;
  const thing = (rng) => pick(rng, MM.THINGS);
  const who = (rng) => pick(rng, MM.NAMES);
  const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  // plausible wrong answers for arithmetic
  const spread = (ans, big) => [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10].concat(big ? [ans + 100, ans - 100] : []).filter((x) => x >= 0 && x !== ans);

  // a op b = ? with an independent check expression
  function arith(rng, a, op, b, o) {
    o = o || {};
    const ans = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
    const wrong = spread(ans, o.big);
    if (op === '*') wrong.push(ans + a, ans - a, ans + b, ans - b);
    return q(rng, {
      prompt: `${fmt(a)} ${SYM[op]} ${fmt(b)} = ?`, visual: o.visual, correct: fmt(ans),
      wrong: wrong.filter((x) => x >= 0 && x !== ans).map(fmt),
      explain: `${fmt(a)} ${SYM[op]} ${fmt(b)} = ${fmt(ans)}`, meta: { expr: `${a}${op}${b}` }
    });
  }

  // ---- shared builders used by several grades ----
  function fractionShaded(dens) {
    return (rng) => {
      const d = pick(rng, dens), n = int(rng, 1, d - 1);
      const cand = [[n + 1, d], [n - 1, d], [n, d + 1], [n, d + 2], [d - n, d], [n + 1, d + 1], [n + 1, d + 2], [1, d]];
      const wrong = cand.filter(([a, b]) => a >= 1 && a < b && a * d !== n * b).map(([a, b]) => a + '/' + b);
      return q(rng, {
        prompt: 'What fraction of the shape is shaded?', visual: rng() < 0.5 ? V.pie(n, d) : V.fracBar(n, d),
        correct: n + '/' + d, wrong, explain: `The shape has ${d} equal parts and ${n} are shaded, so ${n}/${d}.`
      });
    };
  }
  function fractionOfGroup(dens, maxGroup) {
    return (rng) => {
      const d = pick(rng, dens), n = int(rng, 1, d - 1), unit = int(rng, 2, Math.max(2, Math.floor(maxGroup / d)));
      const total = d * unit, ans = n * unit, t = thing(rng);
      return q(rng, {
        prompt: `What is ${n}/${d} of ${total}?`, visual: total <= 24 ? V.emojiRow(t.e, total, { label: `${total} ${t.p}` }) : '',
        correct: ans, wrong: [unit, total - ans, ans + 1, ans - 1, ans + unit, ans - unit].filter((x) => x > 0),
        explain: `${total} ÷ ${d} = ${unit}, then ${unit} × ${n} = ${ans}.`
      });
    };
  }
  function placeValue(digits) {            // value of a digit (all digits distinct, so unambiguous)
    return (rng) => {
      const ds = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, digits);
      const n = Number(ds.join('')), idx = int(rng, 0, digits - 1), d = ds[idx], pw = Math.pow(10, digits - 1 - idx);
      const wrong = [d, d * pw * 10, d * Math.max(1, pw / 10), d * pw * 100].filter((x) => x !== d * pw);
      return q(rng, { prompt: `What is the value of the digit ${d} in ${fmt(n)}?`, correct: fmt(d * pw), wrong: wrong.map(fmt),
        explain: `The ${d} is in the ${fmt(pw)}s place, so its value is ${fmt(d * pw)}.` });
    };
  }
  function expandedForm(digits) {
    return (rng) => {
      const ds = Array.from({ length: digits }, (_, i) => int(rng, i ? 0 : 1, 9));
      if (ds[digits - 1] === 0) ds[digits - 1] = int(rng, 1, 9);
      const n = Number(ds.join('')), parts = ds.map((d, i) => d * Math.pow(10, digits - 1 - i)).filter((x) => x);
      const swap = ds.slice(); [swap[0], swap[digits - 1]] = [swap[digits - 1], swap[0]];
      const wrong = [Number(swap.join('')), n + 10, n - 10, n + 100, n * 10, Number(ds.slice(0, -1).join('') + '0' + ds[digits - 1])].filter((x) => x > 0 && x !== n);
      return q(rng, { prompt: parts.map(fmt).join(' + ') + ' = ?', correct: fmt(n), wrong: wrong.map(fmt), explain: `Put the parts together: ${fmt(n)}.`, meta: { expr: parts.join('+') } });
    };
  }
  function compareNumbers(lo, hi, count) {
    return (rng) => {
      const set = new Set(); while (set.size < count) set.add(int(rng, lo, hi));
      const nums = [...set], big = rng() < 0.5, ans = big ? Math.max(...nums) : Math.min(...nums);
      return q(rng, { prompt: `Which number is the ${big ? 'greatest' : 'smallest'}?  ${nums.map(fmt).join(',  ')}`, correct: fmt(ans), wrong: nums.filter((x) => x !== ans).map(fmt),
        explain: `Compare the digits from the left. ${fmt(ans)} is the ${big ? 'greatest' : 'smallest'}.` });
    };
  }
  function orderNumbers(lo, hi) {
    return (rng) => {
      const set = new Set(); while (set.size < 3) set.add(int(rng, lo, hi));
      const nums = [...set], asc = nums.slice().sort((a, b) => a - b), up = rng() < 0.5, good = up ? asc : asc.slice().reverse();
      const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((p) => p.map((i) => asc[i]));
      const str = (a) => a.map(fmt).join(', ');
      return q(rng, { prompt: `Which list is in order from ${up ? 'smallest to greatest' : 'greatest to smallest'}?`, correct: str(good), wrong: perms.map(str),
        explain: `Correct order: ${str(good)}.` });
    };
  }
  function roundTo(places, lo, hi) {
    return (rng) => {
      const p = pick(rng, places);
      let n; do { n = int(rng, lo, hi); } while (n % p === 0 || (n % p) * 2 === p);   // avoid exact multiples and ties
      const ans = Math.round(n / p) * p, lower = Math.floor(n / p) * p, upper = lower + p;
      const name = { 10: 'ten', 100: 'hundred', 1000: 'thousand' }[p];
      return q(rng, { prompt: `Round ${fmt(n)} to the nearest ${name}.`, correct: fmt(ans),
        wrong: [lower, upper, Math.round(n / (p * 10)) * p * 10, Math.round(n / (p / 10 || 1)) * (p / 10 || 1)].filter((x) => x !== ans).map(fmt),
        explain: `${fmt(n)} is between ${fmt(lower)} and ${fmt(upper)}. It is closer to ${fmt(ans)}.`, meta: { expr: `Math.round(${n}/${p})*${p}` } });
    };
  }
  function addSub(lo, hi, digitsBig) {        // sums/differences kept inside [0, hi]
    return (rng) => {
      if (rng() < 0.5) { const a = int(rng, lo, Math.floor(hi * 0.8)), b = int(rng, lo, hi - a); return arith(rng, a, '+', b, { big: digitsBig }); }
      const a = int(rng, Math.floor(hi * 0.2) + lo, hi), b = int(rng, lo, a - 1); return arith(rng, a, '-', b, { big: digitsBig });
    };
  }
  function equivalentFractions(maxDen) {
    return (rng) => {
      const d = pick(rng, [2, 3, 4, 5, 6].filter((x) => x * 2 <= maxDen)), n = int(rng, 1, d - 1);
      const k = pick(rng, [2, 3, 4].filter((x) => d * x <= maxDen)), N = n * k, D = d * k;
      if (rng() < 0.5) return q(rng, { prompt: `${n}/${d} = ?/${D}`, correct: N, wrong: near(N, { min: 1 }).concat([n + k, n]), explain: `Multiply top and bottom by ${k}: ${n}/${d} = ${N}/${D}.` });
      return q(rng, { prompt: `${n}/${d} = ${N}/?`, correct: D, wrong: near(D, { min: 2 }).concat([d + k, d]), explain: `Multiply top and bottom by ${k}: ${n}/${d} = ${N}/${D}.` });
    };
  }

  // ===================== KINDERGARTEN =====================
  add('K', 'NS.1', 'UN', 'count-objects', (rng) => {
    const t = thing(rng), n = int(rng, 1, 12);
    return q(rng, { prompt: `How many ${t.p} can you see?`, visual: V.emojiRow(t.e, n, { label: 'Some ' + t.p }), correct: n, wrong: near(n, { min: 1, max: 12 }), explain: `Touch and count each one. There are ${n}.` });
  });
  add('K', 'NS.1', 'UN', 'number-words', (rng) => {
    const n = int(rng, 1, 12);
    return q(rng, { prompt: `Which number is "${words(n)}"?`, correct: n, wrong: near(n, { min: 0, max: 12 }), explain: `${words(n)} is written ${n}.` });
  });
  add('K', 'NS.2', 'UN', 'before-after-between', (rng) => {
    const kind = pick(rng, ['after', 'before', 'between']), n = int(rng, 2, 48);
    const prompt = kind === 'after' ? `What number comes after ${n}?` : kind === 'before' ? `What number comes before ${n}?` : `What number is between ${n - 1} and ${n + 1}?`;
    const ans = kind === 'after' ? n + 1 : kind === 'before' ? n - 1 : n;
    return q(rng, { prompt, correct: ans, wrong: near(ans, { min: 0, max: 50 }), explain: `Count: ${n - 1}, ${n}, ${n + 1}. The answer is ${ans}.` });
  });
  add('K', 'NS.3', 'OS', 'add-sub-to-12', (rng) => {
    const t = thing(rng);
    if (rng() < 0.5) {
      const a = int(rng, 1, 9), b = int(rng, 1, 12 - a), ans = a + b;
      return q(rng, { prompt: `${a} + ${b} = ?`, visual: `<div class="emoji-eq">${V.emojiRow(t.e, a)}<span class="op">+</span>${V.emojiRow(t.e, b)}</div>`,
        correct: ans, wrong: near(ans, { min: 0, max: 12 }), explain: `${a} and ${b} more makes ${ans}.`, meta: { expr: `${a}+${b}` } });
    }
    const a = int(rng, 2, 12), b = int(rng, 1, a - 1), ans = a - b;
    return q(rng, { prompt: `${a} − ${b} = ?`, visual: V.emojiRow(t.e, a, { fade: b, label: `${a} things, ${b} crossed out` }),
      correct: ans, wrong: near(ans, { min: 0, max: 12 }), explain: `Take away ${b} from ${a}. ${ans} are left.`, meta: { expr: `${a}-${b}` } });
  });
  add('K', 'NS.4', 'UN', 'more-or-fewer', (rng) => {
    const t = thing(rng), a = int(rng, 1, 10); let b = int(rng, 1, 10); while (b === a) b = int(rng, 1, 10);
    const more = rng() < 0.5, ans = (a > b) === more ? 'Group A' : 'Group B';
    return q(rng, { prompt: `Which group has ${more ? 'more' : 'fewer'} ${t.p}?`, visual: V.labelledRows([{ label: 'A', emoji: t.e, n: a }, { label: 'B', emoji: t.e, n: b }]),
      correct: ans, choices: ['Group A', 'Group B'], explain: `Group A has ${a} and Group B has ${b}.` });
  });
  add('K', 'NS.4', 'UN', 'biggest-smallest', (rng) => {
    const set = new Set(); while (set.size < 3) set.add(int(rng, 1, 12));
    const nums = [...set], big = rng() < 0.5, ans = big ? Math.max(...nums) : Math.min(...nums);
    return q(rng, { prompt: `Which number is the ${big ? 'biggest' : 'smallest'}?`, correct: ans, wrong: nums.filter((x) => x !== ans), explain: `${ans} is the ${big ? 'biggest' : 'smallest'} of ${nums.join(', ')}.` });
  });
  add('K', 'NS.5', 'OS', 'story-problems', (rng) => {
    const t = thing(rng), nm = who(rng), kind = pick(rng, ['join', 'leave', 'bond']);
    if (kind === 'join') { const a = int(rng, 1, 8), b = int(rng, 1, 12 - a), ans = a + b;
      return q(rng, { prompt: `${nm} has ${a} ${t.p}. ${nm} gets ${b} more. How many ${t.p} now?`, visual: V.emojiRow(t.e, a), correct: ans, wrong: near(ans, { min: 0, max: 12 }), explain: `${a} + ${b} = ${ans}`, meta: { expr: `${a}+${b}` } }); }
    if (kind === 'leave') { const a = int(rng, 3, 12), b = int(rng, 1, a - 1), ans = a - b;
      return q(rng, { prompt: `${nm} has ${a} ${t.p}. ${nm} gives away ${b}. How many are left?`, visual: V.emojiRow(t.e, a), correct: ans, wrong: near(ans, { min: 0, max: 12 }), explain: `${a} − ${b} = ${ans}`, meta: { expr: `${a}-${b}` } }); }
    const total = int(rng, 4, 12), a = int(rng, 1, total - 1), ans = total - a;
    return q(rng, { prompt: `${a} + ? = ${total}`, correct: ans, wrong: near(ans, { min: 0, max: 12 }), explain: `${a} + ${ans} = ${total}` });
  });
  add('K', 'NS.6', 'NP', 'counting-patterns', (rng) => {
    const back = rng() < 0.5, start = back ? int(rng, 6, 20) : int(rng, 1, 16), d = back ? -1 : 1;
    const seq = [0, 1, 2, 3].map((i) => start + d * i), ans = start + d * 4;
    return q(rng, { prompt: `What number comes next?   ${seq.join(', ')}, __`, correct: ans, wrong: near(ans, { min: 0, max: 21 }), explain: `We are counting ${back ? 'backwards' : 'forwards'}. Next is ${ans}.` });
  });

  // ===================== GRADE 1 =====================
  add('1', 'NS.1', 'UN', 'count-to-20', (rng) => {
    const t = thing(rng), n = int(rng, 11, 20);
    return q(rng, { prompt: `How many ${t.p} are there?`, visual: V.emojiRow(t.e, n, { label: 'Some ' + t.p }), correct: n, wrong: near(n, { min: 1, max: 20 }), explain: `Count in tens and ones: ${n}.` });
  });
  add('1', 'NS.1', 'UN', 'number-words-20', (rng) => {
    const n = int(rng, 11, 20);
    return q(rng, { prompt: `Which number is "${words(n)}"?`, correct: n, wrong: near(n, { min: 10, max: 20 }), explain: `${words(n)} is written ${n}.` });
  });
  add('1', 'NS.1', 'UN', 'before-after', (rng) => {
    const kind = pick(rng, ['after', 'before', 'between']), n = int(rng, 2, 19);
    const prompt = kind === 'after' ? `What number comes after ${n}?` : kind === 'before' ? `What number comes before ${n}?` : `What number is between ${n - 1} and ${n + 1}?`;
    const ans = kind === 'after' ? n + 1 : kind === 'before' ? n - 1 : n;
    return q(rng, { prompt, correct: ans, wrong: near(ans, { min: 0, max: 20 }), explain: `The answer is ${ans}.` });
  });
  add('1', 'NS.2', 'UN', 'compare-sets', (rng) => {
    const t = thing(rng), a = int(rng, 6, 20), b = int(rng, 1, a - 1), diff = a - b;
    const mode = rng() < 0.5;
    return q(rng, { prompt: mode ? `How many more ${t.p} are in Set A than in Set B?` : `Set B needs more ${t.p} to be equal to Set A. How many more?`,
      visual: V.labelledRows([{ label: 'A', emoji: t.e, n: a }, { label: 'B', emoji: t.e, n: b }]), correct: diff, wrong: near(diff, { min: 1, max: 19 }), explain: `${a} − ${b} = ${diff}`, meta: { expr: `${a}-${b}` } });
  });
  add('1', 'NS.3', 'PR', 'half-or-quarter-shaded', (rng) => {
    const d = pick(rng, [2, 4]), ans = '1/' + d;
    return q(rng, { prompt: 'What fraction of the shape is shaded?', visual: V.pie(1, d), correct: ans, wrong: ['1/2', '1/4', '1/3', '3/4'], explain: `The shape has ${d} equal parts. 1 part is shaded: ${ans}.` });
  });
  add('1', 'NS.3', 'PR', 'half-quarter-of-group', (rng) => {
    const t = thing(rng), d = pick(rng, [2, 4]), unit = int(rng, 1, d === 2 ? 8 : 4), total = d * unit;
    return q(rng, { prompt: `${d === 2 ? 'Half' : 'A quarter'} of ${total} is ...`, visual: V.emojiRow(t.e, total, { label: total + ' ' + t.p }), correct: unit, wrong: near(unit, { min: 1 }).concat([total]), explain: `Share ${total} into ${d} equal groups. Each group has ${unit}.` });
  });
  add('1', 'NS.4', 'OS', 'add-sub-within-20', (rng) => {
    const kind = pick(rng, ['add', 'sub', 'missing', 'double']);
    if (kind === 'add') { const a = int(rng, 2, 12), b = int(rng, 1, 20 - a); return arith(rng, a, '+', b); }
    if (kind === 'sub') { const a = int(rng, 5, 20), b = int(rng, 1, a - 1); return arith(rng, a, '-', b); }
    if (kind === 'double') { const a = int(rng, 2, 10), ans = 2 * a; return q(rng, { prompt: `${a} + ${a} = ?`, correct: ans, wrong: near(ans, { min: 0, max: 20 }), explain: `Double ${a} is ${ans}.`, meta: { expr: `${a}+${a}` } }); }
    const total = int(rng, 8, 20), a = int(rng, 1, total - 1), ans = total - a;
    return q(rng, { prompt: `${a} + ? = ${total}`, correct: ans, wrong: near(ans, { min: 0, max: 20 }), explain: `${total} − ${a} = ${ans}` });
  });
  add('1', 'NS.4', 'OS', 'equal-groups', (rng) => {
    const t = thing(rng);
    if (rng() < 0.5) {
      const g = int(rng, 2, 5), each = pick(rng, [2, 3, 4, 5].filter((e) => e * g <= 20)), ans = g * each;
      return q(rng, { prompt: `There are ${g} groups of ${each} ${t.p}. How many ${t.p} altogether?`, visual: V.groups(t.e, g, each), correct: ans, wrong: near(ans, { min: 1, max: 20 }).concat([g + each]), explain: `${g} × ${each} = ${ans}`, meta: { expr: `${g}*${each}` } });
    }
    const kids = pick(rng, [2, 3, 4, 5]), each = int(rng, 2, Math.floor(20 / kids)), total = kids * each;
    return q(rng, { prompt: `${total} ${t.p} are shared equally between ${kids} children. How many does each child get?`, visual: V.emojiRow(t.e, total, { label: total + ' ' + t.p }), correct: each, wrong: near(each, { min: 1 }).concat([total - kids]), explain: `${total} ÷ ${kids} = ${each}`, meta: { expr: `${total}/${kids}` } });
  });
  add('1', 'NS.5', 'OS', 'maths-words', (rng) => {
    const kind = pick(rng, ['sum', 'difference', 'double', 'more', 'less']);
    const a = int(rng, 3, 10), b = int(rng, 1, a - 1);
    if (kind === 'sum') return q(rng, { prompt: `What is the sum of ${a} and ${b}?`, correct: a + b, wrong: near(a + b, { min: 0, max: 20 }).concat([a - b]), explain: `Sum means add: ${a} + ${b} = ${a + b}.`, meta: { expr: `${a}+${b}` } });
    if (kind === 'difference') return q(rng, { prompt: `What is the difference between ${a} and ${b}?`, correct: a - b, wrong: near(a - b, { min: 0, max: 20 }).concat([a + b]), explain: `Difference means subtract: ${a} − ${b} = ${a - b}.`, meta: { expr: `${a}-${b}` } });
    if (kind === 'double') return q(rng, { prompt: `What is double ${a}?`, correct: 2 * a, wrong: near(2 * a, { min: 0, max: 20 }).concat([a]), explain: `Double means twice as many: ${a} + ${a} = ${2 * a}.`, meta: { expr: `2*${a}` } });
    if (kind === 'more') return q(rng, { prompt: `What is 1 more than ${a + b}?`, correct: a + b + 1, wrong: near(a + b + 1, { min: 0, max: 20 }), explain: `One more than ${a + b} is ${a + b + 1}.` });
    return q(rng, { prompt: `What is 1 less than ${a + b}?`, correct: a + b - 1, wrong: near(a + b - 1, { min: 0, max: 20 }), explain: `One less than ${a + b} is ${a + b - 1}.` });
  });

  // ===================== GRADE 2 =====================
  add('2', 'NS.1', 'UN', 'place-value-100', (rng) => {
    const tens = int(rng, 1, 9); let ones = int(rng, 1, 9); while (ones === tens) ones = int(rng, 1, 9);
    const n = tens * 10 + ones, askTens = rng() < 0.5, d = askTens ? tens : ones, other = askTens ? ones : tens;
    return q(rng, { prompt: `What is the value of the ${d} in ${n}?`, correct: askTens ? d * 10 : d, wrong: [d, d * 10, other, other * 10, n].filter((x) => x !== (askTens ? d * 10 : d)), explain: `In ${n}, there are ${tens} tens and ${ones} ones.` });
  });
  add('2', 'NS.1', 'UN', 'tens-and-ones', (rng) => {
    const t = int(rng, 1, 9), o = int(rng, 0, 9), n = t * 10 + o;
    return q(rng, { prompt: `${t} tens and ${o} ones = ?`, correct: n, wrong: [t + o, o * 10 + t, n + 10, n - 10, n + 1].filter((x) => x > 0), explain: `${t} tens is ${t * 10}, plus ${o} ones is ${n}.`, meta: { expr: `${t}*10+${o}` } });
  });
  add('2', 'NS.2', 'NP', 'skip-counting', (rng) => {
    const step = pick(rng, [2, 5, 10, 3, 4]), back = rng() < 0.3;
    const start = back ? step * int(rng, 6, 10) : step * int(rng, 0, 6), d = back ? -step : step;
    const terms = [0, 1, 2, 3, 4].map((i) => start + d * i), h = int(rng, 1, 4), ans = terms[h];
    const shown = terms.map((t, i) => (i === h ? '__' : t)).join(', ');
    return q(rng, { prompt: `Which number is missing?   ${shown}`, correct: ans, wrong: near(ans, { min: 0, step: 1, ks: [1, 2, 3] }).concat([ans + step, ans - step]).filter((x) => x >= 0), explain: `We count ${back ? 'back' : 'on'} in ${step}s. The missing number is ${ans}.` });
  });
  add('2', 'NS.3', 'UN', 'round-to-ten', roundTo([10], 11, 94));
  add('2', 'NS.3', 'UN', 'greatest-smallest', compareNumbers(10, 99, 4));
  add('2', 'NS.3', 'UN', 'ordering', orderNumbers(10, 99));
  add('2', 'NS.4', 'OS', 'add-sub-to-99', addSub(5, 99, false));
  add('2', 'NS.5', 'OS', 'times-tables', (rng) => {
    const a = pick(rng, [2, 3, 4, 5, 6, 10]), b = int(rng, 1, Math.min(10, Math.floor(60 / a)));
    return rng() < 0.6 ? arith(rng, a, '*', b) : arith(rng, a * b, '/', a);
  });
  add('2', 'NS.5', 'OS', 'arrays', (rng) => {
    const t = thing(rng), r = int(rng, 2, 5), c = int(rng, 2, 6), ans = r * c;
    return q(rng, { prompt: `How many ${t.p} are there altogether?`, visual: V.array(t.e, r, c), correct: ans, wrong: near(ans, { min: 1 }).concat([r + c]), explain: `${r} rows of ${c} makes ${r} × ${c} = ${ans}.`, meta: { expr: `${r}*${c}` } });
  });
  add('2', 'NS.6', 'PR', 'fraction-shaded', (rng) => {
    const pairs = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]], [n, d] = pick(rng, pairs);
    return q(rng, { prompt: 'What fraction of the shape is shaded?', visual: V.pie(n, d), correct: n + '/' + d, wrong: pairs.map(([a, b]) => a + '/' + b), explain: `${d} equal parts, ${n} shaded: ${n}/${d}.` });
  });

  // ===================== GRADE 3 =====================
  add('3', 'NS.1', 'UN', 'place-value-999', placeValue(3));
  add('3', 'NS.1', 'UN', 'expanded-form', expandedForm(3));
  add('3', 'NS.1', 'UN', 'words-to-digits', (rng) => {
    const n = int(rng, 101, 999);
    return q(rng, { prompt: `Write "${words(n)}" in digits.`, correct: n, wrong: [Number(String(n).split('').reverse().join('')), n + 10, n - 10, n + 100, n - 100].filter((x) => x > 99 && x !== n), explain: `${words(n)} = ${n}` });
  });
  add('3', 'NS.2', 'OS', 'add-sub-3-digit', addSub(11, 999, true));
  add('3', 'NS.2', 'OS', 'times-and-division-facts', (rng) => {
    const a = int(rng, 2, 10), b = int(rng, 2, 10);
    return rng() < 0.6 ? arith(rng, a, '*', b) : arith(rng, a * b, '/', a);
  });
  add('3', 'NS.2', 'OS', 'equal-groups-problem', (rng) => {
    const t = thing(rng), g = int(rng, 3, 9), each = int(rng, 3, 9), nm = who(rng);
    if (rng() < 0.5) return q(rng, { prompt: `${nm} packs ${each} ${t.p} in each box. ${nm} fills ${g} boxes. How many ${t.p} are there?`, correct: g * each, wrong: near(g * each, { min: 1 }).concat([g + each]), explain: `${g} × ${each} = ${g * each}`, meta: { expr: `${g}*${each}` } });
    return q(rng, { prompt: `${nm} has ${g * each} ${t.p}. ${nm} packs them equally into ${g} bags. How many are in each bag?`, correct: each, wrong: near(each, { min: 1 }).concat([g * each - g]), explain: `${g * each} ÷ ${g} = ${each}`, meta: { expr: `${g * each}/${g}` } });
  });
  add('3', 'NS.3', 'UN', 'rounding', roundTo([10, 100], 101, 989));
  add('3', 'NS.3', 'UN', 'estimate-sum', (rng) => {
    const r100 = (x) => Math.round(x / 100) * 100;
    let a, b; do { a = int(rng, 101, 899); b = int(rng, 101, 899); } while (a % 100 === 50 || b % 100 === 50 || a + b > 999);
    const ans = r100(a) + r100(b);
    return q(rng, { prompt: `Estimate ${a} + ${b} by rounding each number to the nearest hundred.`, correct: ans, wrong: [a + b, ans + 100, ans - 100, ans + 200, ans - 200].filter((x) => x > 0), explain: `${a} ≈ ${r100(a)} and ${b} ≈ ${r100(b)}, so about ${ans}.` });
  });
  add('3', 'NS.3', 'UN', 'greatest-smallest', compareNumbers(100, 999, 4));
  add('3', 'NS.3', 'UN', 'ordering', orderNumbers(100, 999));
  add('3', 'NS.4', 'PR', 'fraction-shaded', fractionShaded([2, 3, 4, 5, 6, 8, 10]));
  add('3', 'NS.4', 'PR', 'fraction-of-group', fractionOfGroup([2, 3, 4, 5, 6, 8, 10], 24));
  add('3', 'NS.4', 'PR', 'compare-fractions', (rng) => {
    const d = pick(rng, [4, 5, 6, 8, 10]); let a = int(rng, 1, d - 1), b = int(rng, 1, d - 1); while (a === b) b = int(rng, 1, d - 1);
    const ans = a > b ? a : b;
    return q(rng, { prompt: `Which fraction is greater?  ${a}/${d}  or  ${b}/${d}`, correct: ans + '/' + d, choices: [a + '/' + d, b + '/' + d], explain: `Same-sized parts: ${ans} parts is more than ${Math.min(a, b)} parts.` });
  });

  // ===================== GRADE 4 =====================
  add('4', 'NS.1', 'UN', 'place-value-10000', placeValue(4));
  add('4', 'NS.1', 'UN', 'expanded-form', expandedForm(4));
  add('4', 'NS.1', 'UN', 'greatest-smallest', compareNumbers(1000, 9999, 4));
  add('4', 'NS.1', 'UN', 'ordering', orderNumbers(1000, 9999));
  add('4', 'NS.2', 'PR', 'fraction-shaded', fractionShaded([2, 3, 4, 5, 6, 8, 10]));
  add('4', 'NS.2', 'PR', 'fraction-of-group', fractionOfGroup([2, 3, 4, 5, 6, 8, 10], 40));
  add('4', 'NS.2', 'PR', 'tenths-decimals', (rng) => {
    const k = int(rng, 1, 9), kind = pick(rng, ['bar', 'fraction', 'decimal']);
    const decWrong = [k - 1, k + 1, k + 2, k - 2].filter((x) => x >= 1 && x <= 9 && x !== k).map((x) => '0.' + x).concat(['0.0' + k, k + '.0']);
    if (kind === 'bar') return q(rng, { prompt: 'What decimal is shaded?', visual: V.fracBar(k, 10), correct: '0.' + k, wrong: decWrong, explain: `${k} out of 10 parts is ${k}/10 = 0.${k}.` });
    if (kind === 'fraction') return q(rng, { prompt: `Write ${k}/10 as a decimal.`, correct: '0.' + k, wrong: decWrong, explain: `${k} tenths is 0.${k}.` });
    return q(rng, { prompt: `Write 0.${k} as a fraction.`, correct: k + '/10', wrong: [`${k}/100`, `1/${k}`, `10/${k}`, `${k}/1`], explain: `0.${k} is ${k} tenths, which is ${k}/10.` });
  });
  add('4', 'NS.2', 'PR', 'compare-decimals', (rng) => {
    const a = int(rng, 11, 99), b = int(rng, 11, 99);
    if (a === b || a % 10 === 0 || b % 10 === 0) return MM.GENERATORS.find((g) => g.id === '4.NS.2.compare-decimals').make(rng);
    const x = dec(a, 1), y = dec(b, 1), ans = a > b ? x : y;
    return q(rng, { prompt: `Which decimal is greater?  ${x}  or  ${y}`, correct: ans, choices: [x, y], explain: `Compare the whole numbers first, then the tenths. ${ans} is greater.` });
  });
  add('4', 'NS.3', 'OS', 'add-sub-4-digit', addSub(101, 9999, true));
  add('4', 'NS.4', 'OS', 'multiply-divide', (rng) => {
    if (rng() < 0.55) return arith(rng, int(rng, 12, 399), '*', int(rng, 2, 9), { big: true });
    const b = int(rng, 2, 9), qn = int(rng, Math.ceil(20 / b), Math.floor(999 / b));
    return arith(rng, b * qn, '/', b, { big: true });
  });
  add('4', 'NS.5', 'OS', 'add-sub-decimals', (rng) => {
    const sub = rng() < 0.5, a = int(rng, 12, 99), b = sub ? int(rng, 2, a - 1) : int(rng, 12, 99), ans = sub ? a - b : a + b;
    return q(rng, { prompt: `${dec(a, 1)} ${sub ? '−' : '+'} ${dec(b, 1)} = ?`, correct: dec(ans, 1),
      wrong: [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2].filter((x) => x > 0 && x !== ans).map((x) => dec(x, 1)),
      explain: `Line up the decimal points. The answer is ${dec(ans, 1)}.`, meta: { expr: `(${a}${sub ? '-' : '+'}${b})/10` } });
  });
  add('4', 'NS.6', 'PR', 'equivalent-fractions', equivalentFractions(10));

  // ===================== GRADE 5 =====================
  add('5', 'NS.1', 'UN', 'place-value-100000', placeValue(5));
  add('5', 'NS.1', 'UN', 'expanded-form', expandedForm(5));
  add('5', 'NS.1', 'UN', 'greatest-smallest', compareNumbers(10000, 99999, 4));
  add('5', 'NS.2', 'OS', 'add-sub-5-digit', addSub(1001, 99999, true));
  add('5', 'NS.2', 'OS', 'multiply-written', (rng) => (rng() < 0.5 ? arith(rng, int(rng, 101, 499), '*', int(rng, 2, 9), { big: true }) : arith(rng, int(rng, 12, 49), '*', int(rng, 12, 49), { big: true })));
  add('5', 'NS.2', 'OS', 'mental-multiplication', (rng) => {
    const kind = pick(rng, ['tens', 'hundred', 'five']);
    if (kind === 'tens') return arith(rng, int(rng, 3, 9), '*', int(rng, 2, 9) * 10);
    if (kind === 'hundred') return arith(rng, int(rng, 12, 99), '*', 100, { big: true });
    return arith(rng, 5 * int(rng, 2, 9), '*', pick(rng, [4, 6, 8]));
  });
  add('5', 'NS.3', 'PR', 'fraction-shaded', fractionShaded([2, 3, 4, 5, 6, 8, 10, 12]));
  add('5', 'NS.3', 'PR', 'fraction-of-quantity', fractionOfGroup([2, 3, 4, 5, 6, 8, 10, 12], 120));
  add('5', 'NS.4', 'PR', 'add-sub-fractions', (rng) => {
    if (rng() < 0.5) {
      const d = pick(rng, [5, 6, 8, 10, 12]), a = int(rng, 1, d - 2), b = int(rng, 1, d - 1 - a), sub = rng() < 0.4;
      const n = sub ? a + b : a + b, left = sub ? a + b : a, right = b, ans = sub ? a : a + b;
      const g = MM.gcd(ans, d);
      if (g > 1) return MM.GENERATORS.find((x) => x.id === '5.NS.4.add-sub-fractions').make(rng);   // keep answers in simplest form
      return q(rng, { prompt: `${sub ? left : a}/${d} ${sub ? '−' : '+'} ${right}/${d} = ?`, correct: ans + '/' + d,
        wrong: [`${left + right}/${d + d}`, `${ans + 1}/${d}`, `${Math.max(1, ans - 1)}/${d}`, `${ans}/${d + d}`].filter((s) => s !== ans + '/' + d),
        explain: `The parts are the same size, so ${sub ? 'subtract' : 'add'} the tops: ${ans}/${d}.` });
    }
    const sets = [['1/2', '+', '1/4', '3/4'], ['1/4', '+', '1/8', '3/8'], ['3/4', '−', '1/2', '1/4'], ['1/3', '+', '1/6', '1/2'], ['1/2', '−', '1/6', '1/3'], ['5/6', '−', '1/3', '1/2']];
    const [x, op, y, ans] = pick(rng, sets);
    return q(rng, { prompt: `${x} ${op} ${y} = ?`, correct: ans, wrong: ['2/6', '2/8', '1/2', '3/8', '2/4', '1/4', '3/4', '2/3'], explain: `Change to the same denominator first, then ${op === '+' ? 'add' : 'subtract'}: ${ans}.` });
  });
  add('5', 'NS.4', 'PR', 'count-in-fractions', (rng) => {
    const d = pick(rng, [4, 5]), back = rng() < 0.4;
    const shown = back ? [d - 1, d - 2, d - 3] : [1, 2, d === 5 ? 3 : 2].slice(0, d === 5 ? 3 : 2);
    const next = back ? shown[shown.length - 1] - 1 : shown[shown.length - 1] + 1;
    if (next < 1 || next >= d) return MM.GENERATORS.find((x) => x.id === '5.NS.4.count-in-fractions').make(rng);
    return q(rng, { prompt: `What comes next?   ${shown.map((n) => n + '/' + d).join(', ')}, __`, correct: next + '/' + d, wrong: [next + 1, next - 1, next + 2].filter((n) => n >= 1 && n < d).map((n) => n + '/' + d).concat([`${next}/${d + 1}`, `1/${d}`]), explain: `Count in ${d === 4 ? 'quarters' : 'fifths'}: next is ${next}/${d}.` });
  });
  add('5', 'NS.5', 'PR', 'equivalent-fractions', equivalentFractions(12));
  add('5', 'NS.6', 'OS', 'add-sub-hundredths', (rng) => {
    const sub = rng() < 0.5, a = int(rng, 120, 990), b = sub ? int(rng, 12, a - 1) : int(rng, 12, 990), ans = sub ? a - b : a + b;
    return q(rng, { prompt: `${dec(a, 2)} ${sub ? '−' : '+'} ${dec(b, 2)} = ?`, correct: dec(ans, 2),
      wrong: [ans + 1, ans - 1, ans + 10, ans - 10, ans + 100, ans - 100].filter((x) => x > 0 && x !== ans).map((x) => dec(x, 2)),
      explain: `Line up the decimal points: ${dec(ans, 2)}.`, meta: { expr: `(${a}${sub ? '-' : '+'}${b})/100` } });
  });
  add('5', 'NS.7', 'NP', 'number-patterns', (rng) => {
    const kind = pick(rng, ['add', 'sub', 'times']);
    if (kind === 'times') { const m = pick(rng, [2, 3, 10]), s = int(rng, 1, 5), t = [s, s * m, s * m * m, s * m * m * m], ans = s * m * m * m * m;
      return q(rng, { prompt: `What comes next?   ${t.map(fmt).join(', ')}, __`, correct: fmt(ans), wrong: [ans + m, ans - m, ans * m, t[3] + (t[3] - t[2])].map(fmt), explain: `Each number is ${m} times the one before.` }); }
    const d = int(rng, 3, 12), s = kind === 'add' ? int(rng, 1, 30) : d * 6 + int(rng, 0, 20), step = kind === 'add' ? d : -d;
    const t = [0, 1, 2, 3].map((i) => s + step * i), ans = s + step * 4;
    return q(rng, { prompt: `What comes next?   ${t.join(', ')}, __`, correct: ans, wrong: [ans + 1, ans - 1, ans + step, ans - step, ans + d].filter((x) => x >= 0 && x !== ans), explain: `The rule is ${kind === 'add' ? 'add' : 'subtract'} ${d}. Next is ${ans}.` });
  });
  add('5', 'NS.7', 'NP', 'times-as-many', (rng) => {
    const b = int(rng, 3, 12), m = int(rng, 2, 9), nm = who(rng), t = thing(rng);
    if (rng() < 0.5) return q(rng, { prompt: `${nm} has ${b} ${t.p}. Sam has ${m} times as many. How many does Sam have?`, correct: b * m, wrong: near(b * m, { min: 1 }).concat([b + m]), explain: `${b} × ${m} = ${b * m}`, meta: { expr: `${b}*${m}` } });
    return q(rng, { prompt: `Ana has ${b * m} stickers and Ben has ${b}. Ana has how many times as many stickers as Ben?`, correct: m, wrong: near(m, { min: 1 }).concat([b * m - b]), explain: `${b * m} ÷ ${b} = ${m}`, meta: { expr: `${b * m}/${b}` } });
  });

  // ===================== GRADE 6 =====================
  add('6', 'NS.1', 'UN', 'place-value-million', placeValue(6));
  add('6', 'NS.1', 'UN', 'expanded-form', expandedForm(6));
  add('6', 'NS.1', 'UN', 'words-to-digits', (rng) => {
    const n = int(rng, 1001, 99999);
    return q(rng, { prompt: `Write "${words(n)}" in digits.`, correct: fmt(n), wrong: [n + 10, n - 10, n + 100, n - 100, n + 1000, n * 10].map(fmt), explain: `${words(n)} = ${fmt(n)}` });
  });
  add('6', 'NS.2', 'UN', 'classify-numbers', (rng) => {
    const kind = pick(rng, ['prime', 'composite', 'square', 'multiple', 'factor']);
    const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
    const composites = [];
    for (let i = 12; i < 100; i++) if (!MM.isPrime(i)) composites.push(i);
    if (kind === 'prime') { const p = pick(rng, primes), w = shuffle(rng, composites).slice(0, 3); return q(rng, { prompt: 'Which of these is a prime number?', correct: p, wrong: w, explain: `${p} has only two factors: 1 and ${p}.` }); }
    if (kind === 'composite') { const c = pick(rng, composites), w = shuffle(rng, primes).slice(0, 3); return q(rng, { prompt: 'Which of these is a composite number?', correct: c, wrong: w, explain: `${c} has more than two factors, so it is composite.` }); }
    if (kind === 'square') { const k = int(rng, 4, 12), sq = new Set(Array.from({ length: 12 }, (_, i) => (i + 1) * (i + 1))); const w = shuffle(rng, composites.concat(primes)).filter((x) => !sq.has(x)).slice(0, 3);
      return q(rng, { prompt: 'Which of these is a square number?', correct: k * k, wrong: w, explain: `${k} × ${k} = ${k * k}, so ${k * k} is a square number.` }); }
    if (kind === 'multiple') { const m = int(rng, 3, 9), c = m * int(rng, 4, 12), w = shuffle(rng, composites.concat(primes)).filter((x) => x % m !== 0).slice(0, 3);
      return q(rng, { prompt: `Which of these is a multiple of ${m}?`, correct: c, wrong: w, explain: `${c} is in the ${m} times table.` }); }
    const n = pick(rng, [24, 30, 36, 40, 42, 48, 60]), facs = []; for (let i = 2; i < n; i++) if (n % i === 0) facs.push(i);
    const bad = []; for (let i = 5; i < n; i++) if (n % i !== 0) bad.push(i);
    return q(rng, { prompt: `Which of these is a factor of ${n}?`, correct: pick(rng, facs), wrong: shuffle(rng, bad).slice(0, 3), explain: `A factor divides ${n} exactly, with nothing left over.` });
  });
  add('6', 'NS.3', 'UN', 'rounding', roundTo([10, 100, 1000], 1001, 99999));
  add('6', 'NS.4', 'OS', 'add-sub-5-digit', addSub(1001, 99999, true));
  add('6', 'NS.5', 'OS', 'multiply-divide', (rng) => {
    if (rng() < 0.5) return arith(rng, int(rng, 12, 99), '*', int(rng, 11, 99), { big: true });
    const d = int(rng, 11, 49), qn = int(rng, 11, 99);
    return arith(rng, d * qn, '/', d, { big: true });
  });
  add('6', 'NS.6', 'PR', 'order-fractions', (rng) => {
    let list;
    do {
      const dens = shuffle(rng, [2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 4);
      list = dens.map((d) => [int(rng, 1, d - 1), d]);
    } while (new Set(list.map(([n, d]) => (n / d).toFixed(6))).size < 4);
    const big = rng() < 0.5, val = ([n, d]) => n / d, sorted = list.slice().sort((a, b) => val(a) - val(b)), ans = big ? sorted[3] : sorted[0];
    return q(rng, { prompt: `Which fraction is the ${big ? 'greatest' : 'smallest'}?   ${list.map(([n, d]) => n + '/' + d).join(',   ')}`, correct: ans[0] + '/' + ans[1],
      wrong: list.filter((x) => x !== ans).map(([n, d]) => n + '/' + d), explain: `Change them to the same denominator (or to decimals) to compare. ${ans[0]}/${ans[1]} is the ${big ? 'greatest' : 'smallest'}.` });
  });
  add('6', 'NS.7', 'PR', 'equivalent-fractions', (rng) => {
    const d = pick(rng, [2, 3, 4]), n = int(rng, 1, d - 1);
    if (rng() < 0.5) { const k = pick(rng, [2, 3, 4].filter((x) => d * x <= 12)), N = n * k, D = d * k;
      return q(rng, { prompt: `${n}/${d} = ${N}/?`, correct: D, wrong: near(D, { min: 2 }).concat([d + k]), explain: `Multiply top and bottom by ${k}: ${N}/${D}.` }); }
    const right = [2, 3, 4].filter((k) => d * k <= 12).map((k) => `${n * k}/${d * k}`), pool = [];
    for (let dd = 4; dd <= 12; dd++) for (let nn = 1; nn < dd; nn++) if (nn * d !== n * dd) pool.push(`${nn}/${dd}`);
    return q(rng, { prompt: `Which fraction is equivalent to ${n}/${d}?`, correct: pick(rng, right), wrong: shuffle(rng, pool).slice(0, 6), explain: `Equivalent fractions have the same value. Multiply the top and bottom by the same number.` });
  });
  add('6', 'NS.8', 'UN', 'decimal-place-value', (rng) => {
    const ds = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), whole = ds[0], [t, h, th] = ds.slice(1), which = int(rng, 1, 3), d = ds[which];
    const val = ['', '0.' + d, '0.0' + d, '0.00' + d][which], name = ['', 'tenths', 'hundredths', 'thousandths'][which];
    return q(rng, { prompt: `What is the value of the digit ${d} in ${whole}.${t}${h}${th}?`, correct: val, wrong: ['0.' + d, '0.0' + d, '0.00' + d, String(d)], explain: `The ${d} is in the ${name} place, so it is worth ${val}.` });
  });
  add('6', 'NS.8', 'UN', 'order-decimals', (rng) => {
    const set = new Set(); while (set.size < 4) set.add(int(rng, 101, 989));
    const nums = [...set].filter((x) => x % 10 !== 0); if (nums.length < 4) return MM.GENERATORS.find((x) => x.id === '6.NS.8.order-decimals').make(rng);
    const big = rng() < 0.5, sorted = nums.slice().sort((a, b) => a - b), ans = big ? sorted[3] : sorted[0];
    return q(rng, { prompt: `Which decimal is the ${big ? 'greatest' : 'smallest'}?   ${nums.map((x) => dec(x, 3)).join(',   ')}`, correct: dec(ans, 3), wrong: nums.filter((x) => x !== ans).map((x) => dec(x, 3)), explain: `Compare tenths first, then hundredths, then thousandths.` });
  });
  add('6', 'NS.9', 'PR', 'two-step-multiplicative', (rng) => {
    const b = int(rng, 4, 15), m = int(rng, 3, 9), nm = who(rng), nm2 = pick(rng, MM.NAMES.filter((x) => x !== nm)), t = thing(rng);
    if (rng() < 0.5) return q(rng, { prompt: `${nm} has ${b} ${t.p}. ${nm2} has ${m} times as many as ${nm}. How many ${t.p} do they have altogether?`, correct: b + b * m, wrong: [b * m, b * m - b, b + m, b * m * 2].concat(near(b + b * m, { min: 1 })), explain: `${nm2}: ${b} × ${m} = ${b * m}. Altogether: ${b} + ${b * m} = ${b + b * m}.`, meta: { expr: `${b}+${b}*${m}` } });
    return q(rng, { prompt: `${nm} saved $${b}. ${nm2} saved ${m} times as much. How much more did ${nm2} save than ${nm}?`, correct: MM.money(b * m - b), wrong: [b * m, b * m + b, b + m, b * (m - 2)].map(MM.money), explain: `${nm2} saved $${b * m}. The difference is $${b * m} − $${b} = $${b * m - b}.`, meta: { expr: `${b}*${m}-${b}`, money: true } });
  });
  add('6', 'NS.10', 'NP', 'term-rules', (rng) => {
    const s = int(rng, 2, 9), d = int(rng, 2, 9), t = [0, 1, 2, 3].map((i) => s + d * i);
    if (rng() < 0.5) { const n = int(rng, 8, 12), ans = s + d * (n - 1);
      return q(rng, { prompt: `Look at the pattern:  ${t.join(', ')}, ...   What is the ${n}th number in the pattern?`, correct: ans, wrong: [ans + d, ans - d, s + d * n, d * n, ans + 1], explain: `Start at ${s} and add ${d} each time, ${n - 1} times: ${s} + ${d} × ${n - 1} = ${ans}.`, meta: { expr: `${s}+${d}*${n - 1}` } }); }
    return q(rng, { prompt: `Which rule describes this pattern?   ${t.join(', ')}, ...`, correct: `Add ${d}`, wrong: [`Add ${d + 1}`, `Add ${Math.max(1, d - 1)}`, `Multiply by ${d}`, `Subtract ${d}`], explain: `Each number is ${d} more than the one before.` });
  });
})(typeof window !== 'undefined' ? window : globalThis);
