/* Core helpers: seeded randomness, question builder, number formatting, generator registry. */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {});

  // ---------- randomness (seeded so tests are reproducible) ----------
  MM.rng = function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const R = (MM.R = {
    int: (rng, a, b) => a + Math.floor(rng() * (b - a + 1)),
    pick: (rng, arr) => arr[Math.floor(rng() * arr.length)],
    shuffle(rng, arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    sample: (rng, arr, n) => R.shuffle(rng, arr).slice(0, n)
  });

  // ---------- friendly content pools ----------
  MM.NAMES = ['Shanice', 'Kemar', 'Anaya', 'Jabari', 'Maya', 'Tyrese', 'Sasha', 'Devon', 'Imani', 'Ravi', 'Keisha', 'Andre', 'Nia', 'Omar'];
  MM.THINGS = [
    { e: '🥭', s: 'mango', p: 'mangoes' }, { e: '🍌', s: 'banana', p: 'bananas' },
    { e: '🥥', s: 'coconut', p: 'coconuts' }, { e: '🍍', s: 'pineapple', p: 'pineapples' },
    { e: '🍊', s: 'orange', p: 'oranges' }, { e: '🐚', s: 'shell', p: 'shells' },
    { e: '⭐', s: 'star', p: 'stars' }, { e: '⚽', s: 'ball', p: 'balls' },
    { e: '🌺', s: 'flower', p: 'flowers' }, { e: '🐟', s: 'fish', p: 'fish' }
  ];

  // ---------- number formatting (the standards group thousands with a space) ----------
  const NBSP = ' ';
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  MM.fmt = (n) => (Math.abs(n) >= 10000 ? group(n) : String(n));
  MM.money = (n) => '$' + (Math.abs(n) >= 1000 ? group(n) : String(n));
  MM.cents = (c) => c + '¢';
  MM.dec = (n, places) => {            // n is an integer count of 10^-places
    const p = Math.pow(10, places), neg = n < 0; n = Math.abs(n);
    const whole = Math.floor(n / p), frac = String(n % p).padStart(places, '0');
    return (neg ? '-' : '') + whole + '.' + frac;
  };
  MM.frac = (n, d) => n + '/' + d;
  MM.gcd = (a, b) => (b ? MM.gcd(b, a % b) : a);
  MM.sameFraction = (a, b, c, d) => a * d === b * c;
  MM.isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };

  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  MM.words = function words(n) {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '');
    if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return ones[h] + ' hundred' + (r ? ' and ' + words(r) : ''); }
    const t = Math.floor(n / 1000), r = n % 1000;
    return words(t) + ' thousand' + (r ? (r < 100 ? ' and ' : ' ') + words(r) : '');
  };

  // Plausible wrong numbers close to c, nearest first isn't required - the builder shuffles.
  MM.near = function (c, o) {
    o = o || {};
    const min = o.min === undefined ? 0 : o.min, max = o.max === undefined ? Infinity : o.max;
    const step = o.step || 1, ks = o.ks || [1, 2, 3, 4, 5], out = [];
    for (const k of ks) for (const s of [1, -1]) {
      const v = Math.round((c + s * k * step) * 1e6) / 1e6;
      if (v >= min && v <= max && v !== c) out.push(v);
    }
    return out;
  };

  // ---------- question builder ----------
  // o: { prompt, correct, wrong: [..], visual?, explain?, meta?, sort? }
  const numeric = (s) => { const t = String(s).replace(/[$ \s]/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
  MM.q = function (rng, o) {
    const correct = String(o.correct);
    const seen = new Set([correct]);
    const wrong = [];
    for (const w of R.shuffle(rng, o.wrong || [])) {
      const s = String(w);
      if (!seen.has(s)) { seen.add(s); wrong.push(s); }
      if (wrong.length >= 3) break;
    }
    let choices;
    if (o.choices) {                      // fixed display order, e.g. ["Group A", "Group B"]
      choices = o.choices.map(String);
    } else {
      if (wrong.length < 1) throw new Error('No distractors for: ' + o.prompt);
      choices = R.shuffle(rng, [correct, ...wrong]);
      if (choices.every((c) => !Number.isNaN(numeric(c)))) choices.sort((a, b) => numeric(a) - numeric(b));
    }
    return {
      prompt: o.prompt,
      visual: o.visual || '',
      choices,
      answer: choices.indexOf(correct),
      explain: o.explain || '',
      meta: o.meta || null
    };
  };

  // ---------- generator registry ----------
  MM.GENERATORS = [];
  // add('K', 'NS.1', 'UN', 'count-objects', rng => MM.q(rng, {...}))
  MM.add = function (grade, std, sub, name, make) {
    MM.GENERATORS.push({
      id: grade + '.' + std + '.' + name,
      grade: String(grade),
      strand: std.split('.')[0],
      standard: 'MT.' + grade + '.CS.' + std,
      sub, name, make
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
