/* Run with:  node tests/generators.test.js
   Checks every question generator against many random seeds. No dependencies needed. */
const path = require('path');
const js = (f) => require(path.join(__dirname, '..', 'js', f));
['core.js', 'visuals.js', 'standards.js', 'curriculum.js', 'gen-number-sense.js', 'gen-measurement.js', 'gen-geometry.js', 'gen-data.js'].forEach(js);
const MM = globalThis.MM;
const SEEDS = Number(process.env.SEEDS || 300);
const errors = [];
const fail = (g, seed, msg) => { if (errors.length < 60) errors.push(`${g.id} (seed ${seed}): ${msg}`); else errors.push(null); };
const norm = (s) => String(s).replace(/square units|cm²|m²|cm|m|°|¢/g, '').replace(/[$ \s,]/g, '');

// 1. every generator points at a real OECS content standard, in the right grade and strand
for (const g of MM.GENERATORS) {
  const s = MM.STANDARDS[g.standard];
  if (!s) fail(g, '-', `unknown standard ${g.standard}`);
  else if (s.grade !== g.grade || s.strand !== g.strand) fail(g, '-', 'standard grade/strand mismatch');
  const sub = MM.SUBSTRANDS[g.sub];
  if (!sub) fail(g, '-', `unknown sub-strand ${g.sub}`); else if (sub.strand !== g.strand) fail(g, '-', 'sub-strand belongs to another strand');
}
// 2. coverage: at least 2 generators for every grade x strand
for (const gr of MM.GRADES) for (const st of MM.STRAND_ORDER) {
  const n = MM.GENERATORS.filter((g) => g.grade === gr.id && g.strand === st).length;
  if (n < 2) errors.push(`Coverage: Grade ${gr.id} ${st} has only ${n} generator(s)`);
}
// 3. generate many questions and validate them
let total = 0;
const small = [];   // generators with a small question space (fine, but worth knowing about)
for (const g of MM.GENERATORS) {
  const prompts = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) {
    let item;
    try { item = g.make(MM.rng(seed * 7919 + g.id.length)); } catch (e) { fail(g, seed, 'threw: ' + e.message); continue; }
    total++;
    const { prompt, choices, answer, visual, meta } = item;
    if (typeof prompt !== 'string' || !prompt.trim()) fail(g, seed, 'empty prompt');
    if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4) { fail(g, seed, `bad choice count ${choices && choices.length}`); continue; }
    if (new Set(choices).size !== choices.length) fail(g, seed, 'duplicate choices: ' + choices.join(' | '));
    if (!(answer >= 0 && answer < choices.length)) fail(g, seed, 'answer index out of range');
    for (const c of choices) if (!String(c).trim() || /undefined|NaN|Infinity|null|\[object/.test(c)) fail(g, seed, 'bad choice text: ' + c);
    if (/undefined|NaN|Infinity|\[object/.test(prompt + visual)) fail(g, seed, 'bad text in prompt/visual: ' + prompt);
    if (/\b-\d/.test(choices.join(' ')) && !/−/.test(prompt)) fail(g, seed, 'negative number in choices: ' + choices.join(' | '));
    if (meta && meta.expr) {                                   // independent re-computation
      const expected = Function('"use strict"; return (' + meta.expr + ')')();
      const got = Number(norm(choices[answer]));
      if (!(Math.abs(expected - got) < 1e-9)) fail(g, seed, `arithmetic mismatch: ${meta.expr} = ${expected}, but correct choice is "${choices[answer]}"`);
    }
    prompts.add(prompt + visual + choices.slice().sort().join('|'));
  }
  if (prompts.size < 2) errors.push(`${g.id}: only ${prompts.size} distinct question(s) in ${SEEDS} tries`);
  else if (prompts.size < 12) small.push(`${g.id} (${prompts.size})`);
}
const real = errors.filter(Boolean);
console.log(`${MM.GENERATORS.length} generators, ${total} questions generated.`);
if (real.length) { console.error('\nFAILURES:\n' + real.join('\n') + (errors.length > real.length ? `\n... and ${errors.length - real.length} more` : '')); process.exit(1); }
if (small.length) console.log(`Note: ${small.length} generators have a small question space (<12 distinct): ${small.join(', ')}`);
console.log('All checks passed.');
