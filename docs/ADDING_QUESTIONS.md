# Adding a question generator

1. Find the standard in [COVERAGE.md](COVERAGE.md) or `js/standards.js`, for example `MT.4.CS.NS.5`.
2. Open the matching file in `js/` (`gen-number-sense.js`, `gen-measurement.js`, `gen-geometry.js` or `gen-data.js`).
3. Add a generator:

```js
// add(grade, 'STRAND.number', 'sub-strand code', 'short-name', make)
add('2', 'NS.4', 'OS', 'add-with-regrouping', (rng) => {
  const a = int(rng, 15, 59), b = int(rng, 15, 99 - a), ans = a + b;
  return q(rng, {
    prompt: `${a} + ${b} = ?`,
    correct: ans,
    wrong: [ans + 1, ans - 1, ans + 10, ans - 10],      // plausible mistakes
    explain: `${a} + ${b} = ${ans}`,
    meta: { expr: `${a}+${b}` }                         // lets the tests re-check the answer
  });
});
```

Rules of thumb:

- **Always use the `rng` argument**, never `Math.random()`, so tests are repeatable.
- Make wrong answers *plausible mistakes* (off by one, forgot to carry, swapped digits), not random numbers.
- Add `meta.expr` for anything that can be computed, so the test-suite verifies the answer independently.
- Add `visual` (an HTML/SVG string from `MM.V`) when a picture helps. All visuals come from code in `visuals.js`; never put user-typed text into `visual`.
- Fractions written as `3/4` in prompts and choices are shown stacked automatically.

Sub-strand codes: UN, OS, PR, NP (Number Sense) · LM, MA, MC, MM, UT, MW (Measurement) · PL, UA, PS, SS, DS (Geometry) · DC, DR, DI (Data).

4. Run `npm test`. It checks that the standard exists, that every question has 2–4 unique choices and a valid answer, and that arithmetic is right across 300 random seeds.
5. Run `npm run coverage` to refresh `docs/COVERAGE.md`.
