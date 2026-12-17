/* Quiz engine + progress storage (no DOM code here, so it can be unit-tested in Node). */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {});
  const { shuffle } = MM.R;

  // ---------- progress storage (localStorage, with an in-memory fallback) ----------
  const KEY = 'jacquotMath.v1';
  try { if (!localStorage.getItem(KEY) && localStorage.getItem('jaquotMath.v1')) localStorage.setItem(KEY, localStorage.getItem('jaquotMath.v1')); } catch (_) {}
  try { if (!localStorage.getItem(KEY) && localStorage.getItem('mangoMaths.v1')) localStorage.setItem(KEY, localStorage.getItem('mangoMaths.v1')); } catch (_) {}
  const fresh = () => ({ v: 1, runs: {}, standards: {} });
  let memory = null;
  MM.store = {
    load() {
      if (MM.account && MM.account.active()) return MM.account.data();
      if (memory) return memory;
      try { const d = JSON.parse(root.localStorage.getItem(KEY)); if (d && d.v === 1) { memory = d; return d; } } catch (e) { /* private mode etc. */ }
      memory = fresh(); return memory;
    },
    save() { try { root.localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* ignore */ } },
    reset() { if (MM.account && MM.account.active()) return MM.account.reset(); memory = fresh(); MM.store.save(); },
    record(item, correct) {                       // per-standard accuracy
      if (MM.account && MM.account.active()) return MM.account.record({kind:"answer",standard:item.standard,correct});
      const d = MM.store.load(), s = d.standards[item.standard] || (d.standards[item.standard] = { right: 0, total: 0 });
      s.total++; if (correct) s.right++; MM.store.save();
    },
    finishRun(grade, strand, score, outOf) {
      if (MM.account && MM.account.active()) return MM.account.record({kind:"round",grade,strand,score,out_of:outOf});
      const d = MM.store.load(), k = grade + '|' + strand, r = d.runs[k] || (d.runs[k] = { attempts: 0, best: 0, last: 0, outOf });
      r.attempts++; r.last = score; r.best = Math.max(r.best, score); r.outOf = outOf; MM.store.save();
    }
  };

  // ---------- picking questions ----------
  // Light adaptivity: standards the pupil has found harder (or never tried) come up a little more often.
  function weight(gen, stats, used) {
    const s = stats && stats[gen.standard];
    let w = !s || s.total < 3 ? 2 : 1 + 2 * (1 - s.right / s.total);
    return w / (1 + 2 * (used[gen.id] || 0));
  }
  function weightedPick(rng, pool, stats, used) {
    const ws = pool.map((g) => weight(g, stats, used)), total = ws.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  // strand: 'NS' | 'UM' | 'GT' | 'DH' | 'MIX'
  MM.makeQuiz = function (grade, strand, n, rng, stats, generatorId) {
    n = n || 10; rng = rng || Math.random;
    const all = MM.GENERATORS.filter((g) => g.grade === String(grade) && (!generatorId || g.id === generatorId));
    const strands = strand === 'MIX' ? shuffle(rng, MM.STRAND_ORDER.filter((s) => all.some((g) => g.strand === s))) : [strand];
    const out = [], seen = new Set(), used = {};
    let guard = 0;
    while (out.length < n && guard++ < n * 40) {
      const s = strands[out.length % strands.length], pool = all.filter((g) => g.strand === s);
      if (!pool.length) break;
      const gen = weightedPick(rng, pool, stats, used), item = gen.make(rng), key = item.prompt + '|' + item.visual + '|' + item.choices.slice().sort().join(',');
      if (seen.has(key)) { used[gen.id] = (used[gen.id] || 0) + 0.5; continue; }
      seen.add(key); used[gen.id] = (used[gen.id] || 0) + 1;
      out.push(Object.assign({}, item, { gid: gen.id, standard: gen.standard, sub: gen.sub, strand: gen.strand, grade: gen.grade }));
    }
    return out;
  };

  MM.starsFor = (score, outOf) => { const p = score / outOf; return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0; };
})(typeof window !== 'undefined' ? window : globalThis);
