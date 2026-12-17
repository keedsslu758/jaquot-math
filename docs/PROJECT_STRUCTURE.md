# Project structure

```
jacquot-math/
├── index.html                  App shell (loads the scripts below, in this order)
├── css/styles.css              All styling (large, friendly, mobile-first)
├── js/
│   ├── core.js                 Seeded random numbers, the question builder q(), number/money formatting, generator registry add()
│   ├── visuals.js              SVG/HTML pictures: clocks, pies, shapes, solids, angles, graphs, tallies, grids
│   ├── standards.js            AUTO-GENERATED: the 142 OECS content standards (code, grade, strand, text)
│   ├── curriculum.js           Strands, sub-strands, grades/ages, EC currency
│   ├── gen-number-sense.js     Strand 1 question generators (Grades K–6)
│   ├── gen-measurement.js      Strand 2 question generators
│   ├── gen-geometry.js         Strand 3 question generators
│   ├── gen-data.js             Strand 4 question generators
│   ├── quiz.js                 Picks 10 questions (weighted towards weaker standards) + saves progress
│   └── app.js                  The screens: home → grade → quiz → results, and My progress
├── tests/
│   ├── generators.test.js      Runs every generator on 300 seeds; recomputes arithmetic independently
│   └── e2e.playwright.js       Optional: plays every grade/strand through the real UI
├── tools/
│   ├── extract-standards.js    Rebuilds js/standards.js from the OECS text file
│   └── coverage.js             Writes docs/COVERAGE.md
├── docs/                       This file, COVERAGE.md, ADDING_QUESTIONS.md
└── .github/workflows/          test.yml (CI) and pages.yml (deploy to GitHub Pages)
```

## How a question is made

1. A **generator** is registered with the grade, the OECS standard, the sub-strand and a name:
   `add('3', 'NS.2', 'OS', 'add-sub-3-digit', (rng) => ...)`
   This means *Grade 3, standard `MT.3.CS.NS.2`, sub-strand Operational Sense*.
2. When called, it uses a random-number function to build the numbers, then returns `q(rng, { prompt, visual, correct, wrong, explain, meta })`.
3. `q()` removes duplicate answers, picks up to three wrong answers, shuffles, and sorts numeric choices.
4. `quiz.js` asks several generators for questions, skips repeats, and tags each question with its standard.
5. `app.js` shows the question; answers are saved per standard in `localStorage`.

Because generators are code, one generator gives thousands of different questions, and each is always tied to the curriculum.

## Why plain HTML, CSS and JavaScript?

- Runs on GitHub Pages for free with no build step, so a teacher can read and fix it.
- Easy to turn into an installable app later (PWA, or wrapped for iOS/Android).
- The question engine has no browser code in it, so it runs in Node for testing, and could later power a server or a worksheet printer.

## Roadmap (suggested order)

1. **Teacher review** of wording, vocabulary and conventions; fix anything that does not match classroom practice.
2. **More variety** for the 28 generators with small question spaces (listed when you run `npm test`), mostly shape/solid vocabulary.
3. **Difficulty levels** inside each generator (for example, no regrouping → regrouping) and move up or down based on the pupil's recent answers.
4. **Performance standards**: the OECS document lists finer-grained performance standards under each content standard. Tag generators with those for more precise reporting.
5. **Accounts and teacher dashboards**: add a backend such as Supabase or Firebase (GitHub Pages hosts only static files). Keep `localStorage` as the offline fallback.
6. **Installable and offline** (PWA), **printable worksheets** from the same generators, and **audio** for pre-readers.
7. **Mathematical processes**: add question styles for reasoning, communication and problem solving (for example, "explain which is correct"), and a way to type answers.
8. **Accessibility and device testing** with real pupils, including low-end tablets and phones.

## Known limitations of this prototype

- All answers are multiple choice. Typed answers, drag-and-drop and drawing are not yet supported.
- Some standards ask for hands-on or open-ended work (collecting data, drawing shapes), which a multiple-choice app can only approximate.
- The OECS Data Handling strand names range, mode and median for Grades 5–6; the mean is mentioned in the strand overview but not in the content standards, so it is not practised.
- Progress is stored only in the browser on one device.
