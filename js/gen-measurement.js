/* Strand 2: Understanding Measurement (UM) generators, Grades K-6. */
(function (root) {
  'use strict';
  const MM = root.MM, V = MM.V, add = MM.add, q = MM.q, near = MM.near, fmt = MM.fmt, money = MM.money, words = MM.words;
  const { int, pick, shuffle } = MM.R;
  const who = (rng) => pick(rng, MM.NAMES);
  const wrapH = (h) => ((((h - 1) % 12) + 12) % 12) + 1;
  const chips = (arr, cls) => `<div class="chips" role="img" aria-label="Some coins and notes">${arr.map((t) => `<span class="${cls || 'coin'}">${t}</span>`).join('')}</div>`;

  // ---------- time ----------
  function timeWords(h, m) {
    const next = (h % 12) + 1;
    if (m === 0) return `${h} o'clock`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 30) return `half past ${h}`;
    if (m === 45) return `quarter to ${next}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${next}`;
  }
  const digital = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  function clockInWords(mins) {
    return (rng) => {
      const h = int(rng, 1, 12), m = pick(rng, mins), ans = timeWords(h, m);
      const wrong = [timeWords(wrapH(h + 1), m), timeWords(wrapH(h - 1), m), timeWords(h, pick(rng, mins)), timeWords(h, pick(rng, mins)), timeWords(wrapH(h + 1), pick(rng, mins))];
      return q(rng, { prompt: 'What time does the clock show?', visual: V.clock(h, m), correct: ans, wrong, explain: `The short hand is near ${h} and the long hand points to ${m / 5}. It is ${ans}.` });
    };
  }
  function clockDigital(minuteSet) {
    return (rng) => {
      const h = int(rng, 1, 12), m = minuteSet ? pick(rng, minuteSet) : int(rng, 1, 59), ans = digital(h, m);
      const swapH = m === 0 ? h : Math.round(m / 5) || 12;
      const wrong = [digital(h, (m + 5) % 60), digital(h, (m + 55) % 60), digital(wrapH(h + 1), m), digital(wrapH(h - 1), m), digital(swapH, h * 5 % 60)];
      if (!minuteSet) wrong.push(digital(h, (m + 1) % 60), digital(h, (m + 59) % 60));
      return q(rng, { prompt: 'What time does the clock show? Write it as a digital time.', visual: V.clock(h, m), correct: ans, wrong, explain: `Hours: ${h}. Minutes: count from 12 in 5s and then on in 1s to get ${m}. It is ${ans}.` });
    };
  }

  // ---------- money ----------
  const NOTES = MM.EC_NOTES;
  function shopping(maxTotal, maxItem) {
    return (rng) => {
      const kind = pick(rng, ['total', 'change', 'difference']), nm = who(rng);
      const items = ['a book', 'a toy', 'a bag', 'a kite', 'a hat', 'a football', 'a lunch kit', 'a puzzle'];
      if (kind === 'total') { const a = int(rng, 2, maxItem), b = int(rng, 2, Math.min(maxItem, maxTotal - a)), i = shuffle(rng, items);
        return q(rng, { prompt: `${nm} buys ${i[0]} for ${money(a)} and ${i[1]} for ${money(b)}. How much does ${nm} spend altogether?`, correct: money(a + b), wrong: [a + b + 1, a + b - 1, a + b + 10, a + b - 10, Math.abs(a - b)].filter((x) => x > 0).map(money), explain: `${money(a)} + ${money(b)} = ${money(a + b)}`, meta: { expr: `${a}+${b}` } }); }
      if (kind === 'change') { const pay = pick(rng, NOTES.concat([200, 500, 1000]).filter((n) => n <= maxTotal && n >= 10)), price = int(rng, Math.floor(pay / 5), pay - 1), i = pick(rng, items);
        return q(rng, { prompt: `${nm} pays ${money(pay)} for ${i} that costs ${money(price)}. How much change should ${nm} get?`, correct: money(pay - price), wrong: [pay - price + 1, pay - price - 1, pay - price + 10, pay - price - 10, pay + price].filter((x) => x > 0).map(money), explain: `${money(pay)} − ${money(price)} = ${money(pay - price)}`, meta: { expr: `${pay}-${price}` } }); }
      const a = int(rng, 10, maxTotal - 1), b = int(rng, 5, a - 1);
      return q(rng, { prompt: `${nm} has ${money(a)}. ${nm} spends ${money(b)}. How much money is left?`, correct: money(a - b), wrong: [a - b + 1, a - b - 1, a - b + 10, a - b - 10, a + b].filter((x) => x > 0).map(money), explain: `${money(a)} − ${money(b)} = ${money(a - b)}`, meta: { expr: `${a}-${b}` } });
    };
  }
  function amountWords(lo, hi) {
    return (rng) => {
      const n = int(rng, lo, hi), toWords = rng() < 0.5;
      const tweak = [n + 10, n - 10, n + 100, n - 100, n + 1, Number(String(n).split('').reverse().join(''))].filter((x) => x > 0 && x !== n);
      if (toWords) return q(rng, { prompt: `Which amount is "${words(n)} dollars"?`, correct: money(n), wrong: tweak.map(money), explain: `${words(n)} dollars is written ${money(n)}.` });
      return q(rng, { prompt: `How do you write ${money(n)} in words?`, correct: words(n) + ' dollars', wrong: tweak.map((x) => words(x) + ' dollars'), explain: `${money(n)} is ${words(n)} dollars.` });
    };
  }

  // ---------- unit helpers ----------
  const UNIT_ITEMS = {
    cm: ['the length of a pencil', 'the width of your hand', 'the length of a spoon', 'the height of a cup'],
    m: ['the length of a classroom', 'the height of a door', 'the length of a bus', 'the width of a road'],
    km: ['the distance from Castries to Soufrière', 'the distance you travel on a long bus ride', 'the length of a long road'],
    g: ['the mass of a pencil', 'the mass of an egg', 'the mass of a coin', 'the mass of a slice of bread'],
    kg: ['the mass of a pupil', 'the mass of a bag of rice', 'the mass of a watermelon'],
    mL: ['a spoon of medicine', 'a cup of tea', 'a small juice box'],
    L: ['the water in a bucket', 'the water in a fish tank', 'a big bottle of soda', 'the water in a bathtub']
  };
  function chooseUnit(units) {
    return (rng) => {
      const u = pick(rng, units), item = pick(rng, UNIT_ITEMS[u]);
      return q(rng, { prompt: `Which unit is best for measuring ${item}?`, correct: u, wrong: units.filter((x) => x !== u), explain: `${u} is the sensible unit for ${item}.` });
    };
  }
  const CONV = [
    { from: 'm', to: 'cm', f: 100 }, { from: 'km', to: 'm', f: 1000 }, { from: 'kg', to: 'g', f: 1000 }, { from: 'L', to: 'mL', f: 1000 },
    { from: 'hour', to: 'minutes', f: 60 }, { from: 'minute', to: 'seconds', f: 60 }, { from: 'week', to: 'days', f: 7 }, { from: 'day', to: 'hours', f: 24 }
  ];
  const unitName = (u, n) => (n === 1 || !['hour', 'minute', 'week', 'day'].includes(u) ? u : u + 's');

  // ===================== KINDERGARTEN =====================
  add('K', 'UM.1', 'LM', 'longer-shorter', (rng) => {
    const a = int(rng, 20, 90); let b = int(rng, 20, 90); while (Math.abs(a - b) < 15) b = int(rng, 20, 90);
    const longer = rng() < 0.5, ans = (a > b) === longer ? 'A' : 'B';
    return q(rng, { prompt: `Which ribbon is ${longer ? 'longer' : 'shorter'}?`, visual: `<div class="hbars"><div class="hbar" style="--w:${a}"><b>A</b></div><div class="hbar" style="--w:${b}"><b>B</b></div></div>`, correct: 'Ribbon ' + ans, choices: ['Ribbon A', 'Ribbon B'], explain: `Ribbon ${a > b ? 'A' : 'B'} is the longer one.` });
  });
  add('K', 'UM.1', 'MM', 'heavy-light-full', (rng) => {
    // `a` has the property named in `more`; `b` has the opposite, named in `less`
    const sets = [
      { a: 'an elephant', b: 'a cat', more: 'heavier', less: 'lighter' }, { a: 'a brick', b: 'a feather', more: 'heavier', less: 'lighter' },
      { a: 'a coconut', b: 'a grape', more: 'heavier', less: 'lighter' }, { a: 'a bucket', b: 'a teaspoon', more: 'holds more water', less: 'holds less water' },
      { a: 'a bathtub', b: 'a cup', more: 'holds more water', less: 'holds less water' }, { a: 'a giraffe', b: 'a dog', more: 'taller', less: 'shorter' }
    ];
    const s = pick(rng, sets), askMore = rng() < 0.5, verb = (w) => (w.startsWith('holds') ? w : 'is ' + w);
    return q(rng, { prompt: `Which one ${verb(askMore ? s.more : s.less)}?`, correct: askMore ? s.a : s.b, choices: shuffle(rng, [s.a, s.b]),
      explain: `${s.a[0].toUpperCase() + s.a.slice(1)} ${verb(s.more)} than ${s.b}.` });
  });
  add('K', 'UM.2', 'UT', 'days-of-week', (rng) => {
    const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], i = int(rng, 0, 6), after = rng() < 0.5;
    const ans = D[(i + (after ? 1 : 6)) % 7];
    return q(rng, { prompt: `Which day comes ${after ? 'after' : 'before'} ${D[i]}?`, correct: ans, wrong: D.filter((d) => d !== ans && d !== D[i]), explain: `The days go: ${D.join(', ')}.` });
  });
  add('K', 'UM.3', 'UT', 'clock-hour', (rng) => {
    const h = int(rng, 1, 12), ans = `${h} o'clock`;
    return q(rng, { prompt: 'What time does the clock show?', visual: V.clock(h, 0), correct: ans, wrong: [1, 2, 3, -1, -2, -3].map((d) => `${wrapH(h + d)} o'clock`), explain: `The long hand points to 12 and the short hand points to ${h}.` });
  });
  add('K', 'UM.4', 'MW', 'notes-and-coins', (rng) => {
    const kind = pick(rng, ['coin', 'note']);
    if (kind === 'coin') { const c = pick(rng, [5, 10, 25]);
      return q(rng, { prompt: 'Which of these is a coin?', correct: `${c}¢`, wrong: ['$5 note', '$10 note', '$20 note', '$50 note'], explain: `Coins are small and metal. Notes are paper money.` }); }
    const n = pick(rng, NOTES);
    return q(rng, { prompt: 'Which of these is a note?', correct: `$${n} note`, wrong: ['5¢ coin', '10¢ coin', '25¢ coin', '$1 coin'], explain: `Notes are made of paper or plastic.` });
  });
  add('K', 'UM.5', 'MW', 'order-notes', (rng) => {
    const set = shuffle(rng, NOTES).slice(0, 3), big = rng() < 0.5, sorted = set.slice().sort((a, b) => a - b), ans = big ? sorted[2] : sorted[0];
    return q(rng, { prompt: `Which note is worth the ${big ? 'most' : 'least'} money?`, visual: chips(set.map((n) => '$' + n), 'note'), correct: '$' + ans, wrong: set.filter((x) => x !== ans).map((x) => '$' + x), explain: `$${ans} is worth the ${big ? 'most' : 'least'}.` });
  });

  // ===================== GRADE 1 =====================
  add('1', 'UM.1', 'LM', 'which-is-longer', (rng) => {
    const sets = [['a pencil', 'a classroom'], ['a hand span', 'a football field'], ['a crayon', 'a bus'], ['a paper clip', 'a tree']];
    const [small, big] = pick(rng, sets), askLong = rng() < 0.5;
    return q(rng, { prompt: `Which is ${askLong ? 'longer' : 'shorter'}?`, correct: askLong ? big : small, choices: shuffle(rng, [small, big]), explain: `${big} is longer than ${small}.` });
  });
  add('1', 'UM.2', 'MC', 'choose-instrument', (rng) => {
    const T = [['how long a pencil is', 'Ruler'], ['how long your desk is', 'Ruler'], ['how heavy a mango is', 'Scale'], ['how heavy a bag of rice is', 'Scale'], ['how much water is in a jug', 'Measuring jug'], ['how much juice is in a bottle', 'Measuring jug'], ['what time school starts', 'Clock'], ['how long a lesson lasts', 'Clock']];
    const [what, ans] = pick(rng, T);
    return q(rng, { prompt: `What would you use to measure ${what}?`, correct: ans, choices: ['Ruler', 'Scale', 'Measuring jug', 'Clock'], explain: `A ${ans.toLowerCase()} is the right tool for this.` });
  });
  add('1', 'UM.3', 'UT', 'clock-hour', (rng) => {
    const h = int(rng, 1, 12), ans = `${h} o'clock`;
    return q(rng, { prompt: 'What time does the clock show?', visual: V.clock(h, 0), correct: ans, wrong: [1, 2, 3, -1, -2, -3].map((d) => `${wrapH(h + d)} o'clock`), explain: `The long hand points to 12 and the short hand points to ${h}.` });
  });
  add('1', 'UM.4', 'UT', 'calendar', (rng) => {
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const kind = pick(rng, ['after', 'before', 'days', 'months']);
    if (kind === 'days') return q(rng, { prompt: 'How many days are in one week?', correct: 7, wrong: [5, 6, 8, 10], explain: 'There are 7 days in a week.' });
    if (kind === 'months') return q(rng, { prompt: 'How many months are in one year?', correct: 12, wrong: [10, 11, 13, 7], explain: 'There are 12 months in a year.' });
    const i = int(rng, 0, 11), after = kind === 'after', ans = M[(i + (after ? 1 : 11)) % 12];
    return q(rng, { prompt: `Which month comes ${after ? 'after' : 'before'} ${M[i]}?`, correct: ans, wrong: shuffle(rng, M.filter((m) => m !== ans && m !== M[i])), explain: `The months go in order: ${M.join(', ')}.` });
  });
  add('1', 'UM.5', 'MW', 'coin-totals', (rng) => {
    const n = int(rng, 2, 4), coins = Array.from({ length: n }, () => pick(rng, [5, 10, 25])), total = coins.reduce((a, b) => a + b, 0);
    if (rng() < 0.6) return q(rng, { prompt: 'How much money is this altogether?', visual: chips(coins.map((c) => c + '¢')), correct: total + '¢', wrong: [total + 5, total - 5, total + 10, total - 10, total + 20].filter((x) => x > 0).map((x) => x + '¢'), explain: `${coins.join(' + ')} = ${total}`, meta: { expr: coins.join('+') } });
    const price = 5 * int(rng, 1, 19), nm = who(rng);
    return q(rng, { prompt: `${nm} buys a mango for ${price}¢ and pays with a $1 coin (100¢). How much change does ${nm} get?`, correct: 100 - price + '¢', wrong: [100 - price + 5, 100 - price - 5, 100 - price + 10, 100 - price - 10].filter((x) => x > 0).map((x) => x + '¢'), explain: `100 − ${price} = ${100 - price}`, meta: { expr: `100-${price}` } });
  });

  // ===================== GRADE 2 =====================
  add('2', 'UM.1', 'LM', 'metres-kilograms-litres', (rng) => {
    const T = [['the length of the classroom', 'metres'], ['the height of a tree', 'metres'], ['the width of a road', 'metres'], ['a bag of sugar', 'kilograms'], ['a pumpkin', 'kilograms'], ['a bunch of bananas', 'kilograms'], ['a bucket of water', 'litres'], ['a water tank', 'litres'], ['a big bottle of juice', 'litres']];
    const [item, ans] = pick(rng, T);
    return q(rng, { prompt: `What would you measure ${item} in?`, correct: ans, choices: ['metres', 'kilograms', 'litres', 'minutes'], explain: `We measure ${item} in ${ans}.` });
  });
  add('2', 'UM.2', 'MM', 'choose-instrument', (rng) => {
    const T = [['the length of a book', 'Ruler'], ['the height of a plant', 'Ruler'], ['the mass of a pineapple', 'Scale'], ['the mass of a pupil', 'Scale'], ['the water in a pot', 'Measuring jug'], ['the milk in a glass', 'Measuring jug']];
    const [what, ans] = pick(rng, T);
    return q(rng, { prompt: `Which tool would you use to measure ${what}?`, correct: ans, choices: ['Ruler', 'Scale', 'Measuring jug', 'Clock'], explain: `Use a ${ans.toLowerCase()}.` });
  });
  add('2', 'UM.3', 'UT', 'clock-half-quarter', clockInWords([0, 15, 30, 45]));
  add('2', 'UM.4', 'MW', 'money-to-20', (rng) => {
    const kind = pick(rng, ['sum', 'change']), nm = who(rng);
    if (kind === 'sum') { const note = pick(rng, [5, 10]), coins = int(rng, 1, Math.min(9, 20 - note)), total = note + coins;
      return q(rng, { prompt: `${nm} has a $${note} note and ${coins} $1 coin${coins > 1 ? 's' : ''}. How much money does ${nm} have?`, visual: chips(['$' + note].concat(Array(coins).fill('$1')), 'coin'), correct: money(total), wrong: [total + 1, total - 1, total + 5, total - 5, note * coins].filter((x) => x > 0 && x <= 25).map(money), explain: `${note} + ${coins} = ${total}`, meta: { expr: `${note}+${coins}` } }); }
    const price = int(rng, 1, 19), pay = pick(rng, [5, 10, 20].filter((n) => n > price));
    return q(rng, { prompt: `A pencil case costs ${money(price)}. ${nm} pays with a $${pay} note. How much change does ${nm} get?`, correct: money(pay - price), wrong: [pay - price + 1, pay - price - 1, pay - price + 2, pay - price - 2, price].filter((x) => x > 0 && x < 20).map(money), explain: `${pay} − ${price} = ${pay - price}`, meta: { expr: `${pay}-${price}` } });
  });

  // ===================== GRADE 3 =====================
  add('3', 'UM.1', 'LM', 'choose-unit', chooseUnit(['cm', 'm', 'g', 'kg', 'mL', 'L']));
  add('3', 'UM.2', 'MC', 'choose-unit-capacity-mass', chooseUnit(['g', 'kg', 'mL', 'L']));
  add('3', 'UM.3', 'UT', 'clock-5-minutes', clockInWords([5, 10, 20, 25, 35, 40, 50, 55, 0, 15, 30, 45]));
  add('3', 'UM.4', 'MW', 'money-to-999', shopping(999, 500));
  add('3', 'UM.4', 'MW', 'count-notes', (rng) => {
    const a = pick(rng, [50, 20, 10]), b = pick(rng, [5, 10]), n = int(rng, 1, 4), m = int(rng, 1, 5), total = a * n + b * m;
    return q(rng, { prompt: `${n} × $${a} notes and ${m} × $${b} notes. How much money is this altogether?`, visual: chips(Array(n).fill('$' + a).concat(Array(m).fill('$' + b)), 'note'), correct: money(total), wrong: [total + 10, total - 10, total + 50, total - 5, a + b].filter((x) => x > 0).map(money), explain: `${a} × ${n} = ${a * n}; ${b} × ${m} = ${b * m}; ${a * n} + ${b * m} = ${total}`, meta: { expr: `${a}*${n}+${b}*${m}` } });
  });

  // ===================== GRADE 4 =====================
  add('4', 'UM.1', 'LM', 'choose-unit', chooseUnit(['cm', 'm', 'km', 'g', 'kg', 'mL', 'L']));
  add('4', 'UM.3', 'LM', 'convert-units', (rng) => {
    const c = pick(rng, CONV), n = int(rng, 2, 9), ans = n * c.f;
    return q(rng, { prompt: `${n} ${unitName(c.from, n)} = ? ${c.to}`, correct: fmt(ans), wrong: [ans * 10, ans / 10, ans + c.f, ans - c.f, n + c.f].filter((x) => x > 0 && Number.isInteger(x)).map(fmt), explain: `1 ${c.from} = ${fmt(c.f)} ${c.to}, so ${n} × ${fmt(c.f)} = ${fmt(ans)}.`, meta: { expr: `${n}*${c.f}` } });
  });
  add('4', 'UM.4', 'MA', 'area-count-squares', (rng) => {
    const l = int(rng, 3, 9), w = int(rng, 2, 6), ans = l * w;
    return q(rng, { prompt: 'Each small square is 1 square unit. What is the area of the rectangle?', visual: V.rect(l, w, { grid: true }), correct: ans + ' square units', wrong: [l + w, 2 * (l + w), ans + l, ans - w, ans + w].filter((x) => x > 0).map((x) => x + ' square units'), explain: `${l} squares in each row and ${w} rows: ${l} × ${w} = ${ans}.`, meta: { expr: `${l}*${w}` } });
  });
  add('4', 'UM.4', 'LM', 'perimeter-rectangle', (rng) => {
    const l = int(rng, 4, 14), w = int(rng, 2, l - 1), ans = 2 * (l + w);
    return q(rng, { prompt: 'What is the perimeter of the rectangle?', visual: V.rect(l, w, { labels: true }), correct: ans + ' cm', wrong: [l + w, l * w, ans + 2, ans - 2, l + l + w].filter((x) => x > 0).map((x) => x + ' cm'), explain: `Add all four sides: ${l} + ${w} + ${l} + ${w} = ${ans}.`, meta: { expr: `2*(${l}+${w})` } });
  });
  add('4', 'UM.5', 'UT', 'clock-digital', clockDigital([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]));
  add('4', 'UM.6', 'MW', 'money-words', amountWords(101, 999));
  add('4', 'UM.7', 'MW', 'money-to-100', shopping(100, 60));

  // ===================== GRADE 5 =====================
  add('5', 'UM.2', 'MC', 'choose-unit', chooseUnit(['cm', 'm', 'km', 'g', 'kg', 'mL', 'L']));
  add('5', 'UM.3', 'LM', 'convert-halves-quarters', (rng) => {
    const T = [['1/2', 'm', 50, 'cm'], ['1/4', 'm', 25, 'cm'], ['3/4', 'm', 75, 'cm'], ['1/2', 'km', 500, 'm'], ['1/4', 'km', 250, 'm'], ['1/2', 'kg', 500, 'g'], ['1/4', 'kg', 250, 'g'], ['3/4', 'kg', 750, 'g'],
      ['1/2', 'L', 500, 'mL'], ['1/4', 'L', 250, 'mL'], ['3/4', 'L', 750, 'mL'], ['1/2', 'hour', 30, 'minutes'], ['1/4', 'hour', 15, 'minutes'], ['3/4', 'hour', 45, 'minutes']];
    const [fr, from, ans, to] = pick(rng, T), whole = rng() < 0.5 ? 0 : int(rng, 1, 4), factor = { cm: 100, m: 1000, g: 1000, mL: 1000, minutes: 60 }[to];
    const total = whole * factor + ans;
    const fromName = from === 'hour' && whole >= 2 ? 'hours' : from;
    const wrong = [total * 10, total + factor, total + 10, total - 10, whole * factor + ans / 5].filter((x) => Number.isInteger(x) && x > 0 && x !== total);
    return q(rng, { prompt: `${whole ? whole + ' ' : ''}${fr} ${fromName} = ? ${to}`, correct: fmt(total), wrong: wrong.map(fmt), explain: `1 ${from} = ${fmt(factor)} ${to}. ${fr} of ${fmt(factor)} is ${ans}${whole ? `, plus ${whole} × ${fmt(factor)}` : ''}.` });
  });
  add('5', 'UM.4', 'LM', 'perimeter', (rng) => {
    if (rng() < 0.5) { const l = int(rng, 4, 20), w = int(rng, 2, l - 1), ans = 2 * (l + w);
      return q(rng, { prompt: 'What is the perimeter of the rectangle?', visual: V.rect(l, w, { labels: true, unit: 'm' }), correct: ans + ' m', wrong: [l + w, l * w, ans + 4, ans - 4, l + l + w].filter((x) => x > 0).map((x) => x + ' m'), explain: `2 × (${l} + ${w}) = ${ans}`, meta: { expr: `2*(${l}+${w})` } }); }
    const s = int(rng, 3, 25);
    return q(rng, { prompt: `A square has sides of ${s} cm. What is its perimeter?`, correct: 4 * s + ' cm', wrong: [s * s, 2 * s, 3 * s, 4 * s + 4, 4 * s - 4].map((x) => x + ' cm'), explain: `A square has 4 equal sides: 4 × ${s} = ${4 * s}.`, meta: { expr: `4*${s}` } });
  });
  add('5', 'UM.5', 'MA', 'area-unit-squares', (rng) => {
    const l = int(rng, 4, 12), w = int(rng, 3, 8), ans = l * w;
    return q(rng, { prompt: 'Each small square is 1 square centimetre. What is the area of the rectangle?', visual: V.rect(l, w, { grid: true }), correct: ans + ' cm²', wrong: [l + w, 2 * (l + w), ans + l, ans - w, ans + w].filter((x) => x > 0).map((x) => x + ' cm²'), explain: `${l} squares in a row × ${w} rows = ${ans}.`, meta: { expr: `${l}*${w}` } });
  });
  add('5', 'UM.6', 'UT', 'clock-to-the-minute', clockDigital(null));
  add('5', 'UM.7', 'MW', 'money-words', amountWords(1001, 9999));
  add('5', 'UM.8', 'MW', 'money-to-1000', shopping(1000, 600));

  // ===================== GRADE 6 =====================
  add('6', 'UM.2', 'MC', 'choose-unit', chooseUnit(['cm', 'm', 'km', 'g', 'kg', 'mL', 'L']));
  add('6', 'UM.3', 'LM', 'convert-tenths', (rng) => {
    const T = [['m', 'cm', 100], ['km', 'm', 1000], ['kg', 'g', 1000], ['L', 'mL', 1000]], [from, to, f] = pick(rng, T), k = int(rng, 1, 9), ans = (k * f) / 10;
    return q(rng, { prompt: `${k}/10 ${from} = ? ${to}`, correct: fmt(ans), wrong: [ans * 10, ans / 10, f / 2, k * 10, ans + f / 10].filter((x) => x > 0 && x !== ans).map(fmt), explain: `1 ${from} = ${fmt(f)} ${to}. One tenth of ${fmt(f)} is ${f / 10}, so ${k}/10 is ${fmt(ans)}.` });
  });
  add('6', 'UM.3', 'LM', 'convert-to-larger', (rng) => {
    const T = [['g', 'kg', 1000, 250], ['mL', 'L', 1000, 250], ['m', 'km', 1000, 250], ['cm', 'm', 100, 25]], [from, to, f, step] = pick(rng, T), x = step * int(rng, 3, 39), ans = x / f;
    const clean = (v) => String(Math.round(v * 1e6) / 1e6);
    return q(rng, { prompt: `${fmt(x)} ${from} = ? ${to}`, correct: clean(ans), wrong: [ans * 10, ans / 10, ans * 100, ans / 100].filter((v) => v > 0 && v !== ans).map(clean), explain: `Divide by ${fmt(f)}: ${fmt(x)} ÷ ${fmt(f)} = ${ans}.`, meta: { expr: `${x}/${f}` } });
  });
  add('6', 'UM.4', 'LM', 'perimeter-rules', (rng) => {
    const kind = pick(rng, ['rect', 'square', 'missing']);
    if (kind === 'square') { const s = int(rng, 6, 40); return q(rng, { prompt: `The perimeter of a square is ${4 * s} cm. How long is each side?`, correct: s + ' cm', wrong: [s * 2, s + 4, s - 2, s * s].filter((x) => x > 0).map((x) => x + ' cm'), explain: `Each side is ${4 * s} ÷ 4 = ${s}.`, meta: { expr: `${4 * s}/4` } }); }
    const l = int(rng, 8, 40), w = int(rng, 3, l - 1);
    if (kind === 'rect') return q(rng, { prompt: `A rectangle is ${l} m long and ${w} m wide. What is its perimeter?`, correct: 2 * (l + w) + ' m', wrong: [l + w, l * w, 2 * l + w, 2 * (l + w) + 2].map((x) => x + ' m'), explain: `Perimeter = 2 × (length + width) = 2 × ${l + w} = ${2 * (l + w)}.`, meta: { expr: `2*(${l}+${w})` } });
    return q(rng, { prompt: `A rectangle has a perimeter of ${2 * (l + w)} cm and a length of ${l} cm. What is its width?`, correct: w + ' cm', wrong: [l + w, 2 * w, w + 2, w - 1, (l + w) * 2 - l].filter((x) => x > 0).map((x) => x + ' cm'), explain: `Half the perimeter is ${l + w}. Take away the length ${l} to get ${w}.`, meta: { expr: `${2 * (l + w)}/2-${l}` } });
  });
  add('6', 'UM.5', 'MA', 'area-rules', (rng) => {
    const kind = pick(rng, ['grid', 'formula', 'missing']);
    if (kind === 'grid') { const l = int(rng, 5, 12), w = int(rng, 3, 8); return q(rng, { prompt: 'Each small square is 1 square metre. What is the area?', visual: V.rect(l, w, { grid: true }), correct: l * w + ' m²', wrong: [l + w, 2 * (l + w), l * w + l, l * w - w].map((x) => x + ' m²'), explain: `${l} × ${w} = ${l * w}`, meta: { expr: `${l}*${w}` } }); }
    const l = int(rng, 6, 30), w = int(rng, 3, 15);
    if (kind === 'formula') return q(rng, { prompt: `A rectangle is ${l} cm long and ${w} cm wide. What is its area?`, correct: l * w + ' cm²', wrong: [2 * (l + w), l + w, l * w + l, l * w - w].map((x) => x + ' cm²'), explain: `Area = length × width = ${l} × ${w} = ${l * w}.`, meta: { expr: `${l}*${w}` } });
    return q(rng, { prompt: `A rectangle has an area of ${l * w} cm² and a length of ${l} cm. What is its width?`, correct: w + ' cm', wrong: [l * w - l, w + 2, w - 1, l + w].filter((x) => x > 0).map((x) => x + ' cm'), explain: `${l * w} ÷ ${l} = ${w}`, meta: { expr: `${l * w}/${l}` } });
  });
  add('6', 'UM.6', 'UT', 'clock-to-the-minute', clockDigital(null));
  add('6', 'UM.7', 'MW', 'money-words', amountWords(1001, 9999));
  add('6', 'UM.8', 'MW', 'money-to-1000', shopping(1000, 700));
  // ===================== gap-fillers: instruments, estimating, comparing =====================
  add('4', 'UM.2', 'MC', 'instrument-and-unit', (rng) => {
    const T = [['the length of a pencil', 'Ruler, centimetres'], ['the length of a netball court', 'Tape measure, metres'], ['the mass of an egg', 'Scale, grams'], ['the mass of a pupil', 'Scale, kilograms'],
      ['the water in a bucket', 'Measuring jug, litres'], ['medicine in a spoon', 'Medicine cup, millilitres'], ['the distance between two towns', 'Odometer, kilometres']];
    const [what, ans] = pick(rng, T);
    return q(rng, { prompt: `Which instrument and unit are best for measuring ${what}?`, correct: ans, wrong: T.map((t) => t[1]).filter((x) => x !== ans), explain: `For ${what}, use: ${ans}.` });
  });
  const ESTIMATES = [
    ['the length of a pencil', '15 cm', ['15 m', '150 m', '1.5 cm']], ['the height of a classroom door', '2 m', ['20 cm', '20 m', '200 m']], ['the length of a school desk', '1 m', ['10 cm', '10 m', '100 m']],
    ['the mass of a mango', '300 g', ['3 g', '3 kg', '30 kg']], ['the mass of a pupil in Grade 5', '35 kg', ['3.5 kg', '350 kg', '35 g']], ['the mass of a pencil', '5 g', ['5 kg', '50 kg', '500 g']],
    ['the water in a cup', '250 mL', ['25 mL', '2 L', '25 L']], ['the water in a bucket', '10 L', ['10 mL', '100 mL', '1 000 L']],
    ['the time it takes to brush your teeth', '2 minutes', ['2 seconds', '2 hours', '2 days']], ['the length of a school day', '6 hours', ['6 minutes', '60 hours', '6 days']]
  ];
  const estimate = (rng) => {
    const [what, ans, wrong] = pick(rng, ESTIMATES);
    return q(rng, { prompt: `Which is the best estimate for ${what}?`, correct: ans, wrong, explain: `A sensible estimate for ${what} is about ${ans}.` });
  };
  add('5', 'UM.1', 'LM', 'estimate-measures', estimate);
  add('6', 'UM.1', 'LM', 'estimate-measures', estimate);
  add('6', 'UM.1', 'MM', 'compare-measures', (rng) => {
    const T = [['kg', 'g', 1000], ['m', 'cm', 100], ['L', 'mL', 1000], ['km', 'm', 1000]], [big, small, f] = pick(rng, T), a = int(rng, 1, 5);
    let b; do { b = a * f + pick(rng, [-1, 1]) * int(rng, 1, 9) * (f / 10); } while (b <= 0 || b === a * f);
    const ansBig = a * f > b, A = `${a} ${big}`, B = `${fmt(b)} ${small}`, more = rng() < 0.5;
    const correct = (ansBig === more) ? A : B;
    return q(rng, { prompt: `Which is ${more ? 'more' : 'less'}:  ${A}  or  ${B}?`, correct, choices: [A, B], explain: `${a} ${big} = ${fmt(a * f)} ${small}. Compare ${fmt(a * f)} with ${fmt(b)}.` });
  });
})(typeof window !== 'undefined' ? window : globalThis);
