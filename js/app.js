/* Jacquot Math UI: home -> grade -> quiz -> results, plus a progress page. Hash-routed, no framework. */
(function () {
  'use strict';
  const MM = window.MM, app = document.getElementById('app');
  const QUIZ_LENGTH = 10;
  const PRAISE = ['Great job! 🎉', 'Brilliant! ⭐', 'You got it! 🦜', 'Jacquot-tastic! 🌴', 'Super! 🌟', 'Well done! 👏'];

  // ---------- tiny DOM helper ----------
  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'class') n.className = v; else if (k === 'html') n.innerHTML = v; else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(kid));
    return n;
  }
  // Show "3/4" as a stacked fraction. Everything else stays plain text (so it is always safe).
  function rich(node, str) {
    node.textContent = '';
    String(str).split(/(\d+\/\d+)/).forEach((part) => {
      const m = part.match(/^(\d+)\/(\d+)$/);
      if (m) node.append(h('span', { class: 'frac', role: 'text', 'aria-label': `${m[1]} over ${m[2]}` }, h('span', { class: 'n', text: m[1], 'aria-hidden': 'true' }), h('span', { class: 'd', text: m[2], 'aria-hidden': 'true' })));
      else if (part) node.append(document.createTextNode(part));
    });
    return node;
  }
  const spoken = (s) => String(s).replace(/(\d+)\/(\d+)/g, '$1 over $2').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/\+/g, ' plus ')
    .replace(/=/g, ' equals ').replace(/__/g, ' blank ').replace(/\$(\d[\d ]*)/g, (_, d) => d.replace(/ /g, '') + ' dollars').replace(/(\d+)¢/g, '$1 cents').replace(/\s+/g, ' ');
  const stars = (n, of) => '★'.repeat(n) + '☆'.repeat((of || 3) - n);
  const gradeInfo = (id) => MM.GRADES.find((g) => g.id === String(id));

  function show(view, title) {
    app.replaceChildren(view); document.title = (title ? title + ' – ' : '') + 'Jacquot Math';
    window.scrollTo(0, 0); const f = view.querySelector('[data-focus]'); (f || app).focus({ preventScroll: true });
  }

  // ---------- screens ----------
  function homeView() {
    document.body.dataset.grade = '';
    return h('section', { class: 'screen' },
      h('h1', { 'data-focus': true, tabindex: '-1', text: 'Learn. Practise. Master. Soar!' }),
      h('a',{class:'btn',href:'#/mastery',text:'🎯 Mastery · 20 questions on one skill'}),
      MM.enhance.home(),
      h('p', { class: 'lead', text: 'Pick your grade to begin. There are four kinds of maths to explore in every grade.' }),
      h('div', { class: 'grade-grid' }, MM.GRADES.map((g) =>
        h('a', { class: 'grade-btn', href: `#/grade/${g.id}`, 'aria-label': `${g.label}, age ${g.age}` },
          h('span', { class: 'gnum', text: g.short }), h('span', { class: 'gname', text: g.id === 'K' ? 'Kindergarten' : 'Grade ' + g.id }), h('span', { class: 'gage', text: `Age ${g.age}` })))),
      h('p', { class: 'hint' }, 'Teachers and parents: see ', h('a', { href: '#/progress', text: 'My progress' }), ' to check which standards need more practice.'));
  }

  function gradeView(gradeId) {
    const g = gradeInfo(gradeId); if (!g) return homeView();
    document.body.dataset.grade = g.id;
    const data = MM.store.load();
    const card = (key, icon, name, blurb, cls) => {
      const run = data.runs[`${g.id}|${key}`];
      return h('a', { class: `strand-card ${cls}`, href: `#/play/${g.id}/${key}` },
        h('span', { class: 'sicon', 'aria-hidden': 'true', text: icon }),
        h('span', { class: 'sbody' }, h('strong', { text: name }), h('span', { text: blurb })),
        h('span', { class: 'sbest' }, run ? h('span', { class: 'stars', 'aria-label': `Best score ${run.best} out of ${run.outOf}` }, stars(MM.starsFor(run.best, run.outOf)), h('small', { text: ` ${run.best}/${run.outOf}` })) : h('span', { class: 'go', text: 'Play ▶' })));
    };
    return h('section', { class: 'screen' },
      h('a', { class: 'back', href: '#/', text: '← All grades' }),
      h('h1', { 'data-focus': true, tabindex: '-1', text: `${g.id === 'K' ? 'Kindergarten' : 'Grade ' + g.id} · Age ${g.age}` }),
      h('a',{class:'btn',href:'#/mastery/'+g.id,text:'🎯 Mastery · 20 questions on one skill'}),
      h('p', { class: 'lead', text: 'Or choose a strand for 10 questions.' }),
      h('div', { class: 'strand-list' },
        MM.STRAND_ORDER.map((s) => card(s, MM.STRANDS[s].icon, MM.STRANDS[s].name, MM.STRANDS[s].blurb, 'c-' + MM.STRANDS[s].color)),
        card('MIX', '🦜', 'Mixed practice', 'A bit of everything, picked for you.', 'c-jacquot')));
  }

  function masteryView(grade, strand) {
    const g=gradeInfo(grade)||MM.GRADES[0];
    const code=MM.STRAND_ORDER.includes(strand)?strand:'NS';
    document.body.dataset.grade=g.id;
    const runs=MM.store.load().runs;
    const select=h('select',{'aria-label':'Choose grade',onchange:e=>{location.hash='#/mastery/'+e.target.value+'/'+code}},
      MM.GRADES.map(x=>h('option',{value:x.id,selected:x.id===g.id,text:x.label})));
    const topics=MM.mastery.topics.filter(t=>t.grade===g.id&&t.strand===code);
    return h('section',{class:'screen'},
      h('a',{class:'back',href:'#/',text:'← Home'}),
      h('h1',{'data-focus':true,tabindex:'-1',text:'🎯 Mastery'}),
      h('p',{class:'lead',text:'Choose a skill. All 20 questions will practise that skill.'}),
      h('label',{},'Grade ',select),
      h('div',{class:'quest-grid'},MM.STRAND_ORDER.map(s=>h('a',{class:'quest-tile',
        href:'#/mastery/'+g.id+'/'+s,'aria-current':code===s?'page':null,
        style:s===code?'background:#07594c;color:white':'',text:MM.STRANDS[s].icon+' '+MM.STRANDS[s].short}))),
      h('h2',{text:MM.STRANDS[code].name}),
      h('div',{class:'strand-list'},topics.map(t=>{
        const run=runs['mastery|'+t.id];
        return h('a',{class:'quest-tile',style:'justify-content:space-between;gap:12px;text-align:left',href:'#/mastery/'+g.id+'/'+code+'/'+t.id},
          h('span',{},t.title,run?h('small',{style:'display:block',text:'Best '+run.best+'/20 · Last '+run.last+'/20'}):null),
          h('span',{text:'▶','aria-hidden':'true'}));
      })));
  }

  // ---------- quiz ----------
  function playView(gradeId, strandKey, mode, topic) {
    const g = gradeInfo(gradeId);
    if (!g || !(strandKey === 'MIX' || MM.STRANDS[strandKey])) return show(homeView());
    document.body.dataset.grade = g.id;
    const stats = MM.store.load().standards;
    const daily = mode === 'daily'; const day = new Date().toISOString().slice(0,10); let seed = Array.from(day+g.id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,0); const random = daily ? ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296 : Math.random;
    const st = { topic, questions: topic ? MM.mastery.build(topic) : MM.makeQuiz(g.id, strandKey, daily?5:QUIZ_LENGTH, random, stats, daily?null:mode), i: 0, score: 0, missed: [], locked: false };
    const strandName = strandKey === 'MIX' ? 'Mixed practice' : MM.STRANDS[strandKey].name;
    const accent = strandKey === 'MIX' ? 'c-jacquot' : 'c-' + MM.STRANDS[strandKey].color;
    const root = h('section', { class: `screen quiz ${accent}` });
    show(root, topic?'Mastery · '+topic.title:strandName);

    function render() {
      const item = st.questions[st.i], total = st.questions.length;
      const prompt = rich(h('p', { class: 'prompt', 'data-focus': true, tabindex: '-1' }), item.prompt);
      const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
      const next = h('button', { class: 'btn next', type: 'button', hidden: true, onclick: advance, text: st.i + 1 === total ? 'See my results ▶' : 'Next ▶' });
      const buttons = item.choices.map((c, idx) => {
        const label = rich(h('span', { class: 'txt' }), c);
        return h('button', { class: 'choice', type: 'button', onclick: () => choose(idx) }, h('span', { class: 'key', 'aria-hidden': 'true', text: idx + 1 }), label);
      });
      const speak = 'speechSynthesis' in window ? h('button', { class: 'speak', type: 'button', 'aria-label': 'Read the question aloud', text: '🔊', onclick: () => {
        const u = new SpeechSynthesisUtterance(spoken(item.prompt)); u.lang = 'en-GB'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } }) : null;
      const card = h('div', { class: 'card q' },
        h('div', { class: 'qhead' }, prompt, speak),
        item.visual ? h('div', { class: 'visual', html: item.visual }) : null,
        h('div', { class: `choices n${item.choices.length}`, role: 'group', 'aria-label': 'Answer choices' }, buttons),
        feedback, next);
      const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': st.i, 'aria-label': 'Question progress' }, h('span', { style: `width:${(st.i / total) * 100}%` }));
      root.replaceChildren(
        h('div', { class: 'qtop' }, h('a', { class: 'back', href: topic ? '#/mastery/'+g.id+'/'+strandKey : `#/grade/${g.id}`, text: '✕ Stop' }), h('span', { class: 'qcount', text: `Question ${st.i + 1} of ${total}` }), h('span', { class: 'score', text: `🦜 ${st.score}` })),
        bar, ...(topic?[h('strong',{text:'🎯 '+topic.title})]:[]), card);
      st.ui = { buttons, feedback, next, item };
      st.locked = false;
      prompt.focus({ preventScroll: true });
    }

    function choose(idx) {
      if (st.locked) return; st.locked = true;
      const { buttons, feedback, next, item } = st.ui, ok = idx === item.answer;
      MM.store.record(item, ok);
window.dispatchEvent(new CustomEvent("mq:avatar-react",{detail:{type:ok?"correct":"incorrect",source:"js/app.js"}}));
      buttons.forEach((b, i) => { b.disabled = true; if (i === item.answer) b.classList.add('correct'); else if (i === idx) b.classList.add('wrong'); b.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
      if (ok) { st.score++; feedback.className = 'feedback good'; feedback.textContent = PRAISE[Math.floor(Math.random() * PRAISE.length)]; }
      else {
        st.missed.push(item); feedback.className = 'feedback oops'; feedback.textContent = '';
        feedback.append(h('strong', {}, 'Not quite. The answer is ', rich(h('span'), item.choices[item.answer]), '.'));
        if (item.explain) feedback.append(h('span', { class: 'why' }, rich(h('span'), item.explain)));
      }
      next.hidden = false; next.focus();
    }
    function advance() { if (st.i + 1 < st.questions.length) { st.i++; render(); } else finish(); }
    function finish() {
      if(topic) MM.account.record({kind:'round',grade:g.id,strand:strandKey,score:st.score,out_of:20,mastery_topic:topic.id});
      else MM.store.finishRun(g.id, strandKey, st.score, st.questions.length);
      root.replaceChildren(resultsView(g, strandKey, st)); window.scrollTo(0, 0); root.querySelector('[data-focus]').focus({ preventScroll: true });
    }
    // number keys pick an answer, Enter / Space goes on
    root.addEventListener('keydown', (e) => {
      if (!st.ui || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!st.locked && /^[1-4]$/.test(e.key) && Number(e.key) <= st.ui.buttons.length) choose(Number(e.key) - 1);
    });
    render();
    return null;
  }

  function resultsView(g, strandKey, st) {
    const total = st.questions.length, n = MM.starsFor(st.score, total);
    const msg = n === 3 ? 'Amazing work!' : n === 2 ? 'Great effort!' : n === 1 ? 'Good try! Keep going.' : 'Practice makes progress. Try again!';
    return h('div', { class: 'results' },
      h('h1', { 'data-focus': true, tabindex: '-1', text: msg }),
      st.topic?h('h2',{text:st.topic.title}):null,
      h('div', { class: 'bigstars', 'aria-label': `${n} out of 3 stars`, text: stars(n) }),
      h('p', { class: 'lead', text: `You scored ${st.score} out of ${total}.` }),
      h('div', { class: 'actions' },
        h('a', { class: 'btn', href: st.topic?location.hash:`#/play/${g.id}/${strandKey}`, onclick: e=>{if(st.topic){e.preventDefault();route()}else setTimeout(route,0)}, text: st.topic?'↻ Practise this skill again':'↻ Play again' }),
        h('a', { class: 'btn alt', href: st.topic?'#/mastery/'+g.id+'/'+strandKey:`#/grade/${g.id}`, text: st.topic?'Choose another skill':'Choose something else' })),
      st.missed.length ? h('div', { class: 'card review' }, h('h2', { text: 'Let’s look at these again' }),
        h('ul', {}, st.missed.map((m) => h('li', {}, rich(h('span', { class: 'rq' }), m.prompt), st.topic&&m.visual?h('div',{class:'visual',html:m.visual}):null, h('span', { class: 'ra' }, 'Answer: ', rich(h('b'), m.choices[m.answer])))))) : h('p', { class: 'hint', text: 'You answered every question correctly! 🌟' }));
  }

  // ---------- progress ----------
  function progressView() {
    document.body.dataset.grade = '';
    const data = MM.store.load();
    const acc = (c) => { const s = data.standards[c]; return s && s.total ? s : null; };
    const grades = MM.GRADES.map((g) => {
      const strandRows = MM.STRAND_ORDER.map((sc) => {
        const codes = Object.keys(MM.STANDARDS).filter((c) => MM.STANDARDS[c].grade === g.id && MM.STANDARDS[c].strand === sc);
        const practised = new Set(MM.GENERATORS.filter((x) => x.grade === g.id && x.strand === sc).map((x) => x.standard));
        const run = data.runs[`${g.id}|${sc}`];
        return h('details', { class: `pstrand c-${MM.STRANDS[sc].color}` },
          h('summary', {}, h('span', { text: `${MM.STRANDS[sc].icon} ${MM.STRANDS[sc].name}` }), h('span', { class: 'pbest', text: run ? `Best ${run.best}/${run.outOf} · ${run.attempts} round${run.attempts > 1 ? 's' : ''}` : 'Not played yet' })),
          h('ul', { class: 'standards' }, codes.map((c) => {
            const a = acc(c), pct = a ? Math.round((a.right / a.total) * 100) : 0;
            return h('li', {}, h('div', { class: 'scode', text: c.replace('MT.', '').replace('.CS.', ' · ') }), h('div', { class: 'stext', text: MM.STANDARDS[c].text }),
              practised.has(c) ? h('div', { class: 'meter', role: 'img', 'aria-label': a ? `${pct}% correct from ${a.total} questions` : 'Not practised yet' }, h('span', { style: `width:${pct}%` }), h('em', { text: a ? `${pct}% (${a.total})` : 'not yet' })) : h('div', { class: 'meter na', text: 'coming soon' }));
          })));
      });
      return h('details', { class: 'pgrade' }, h('summary', { text: g.id === 'K' ? 'Kindergarten' : 'Grade ' + g.id }), strandRows);
    });
    return h('section', { class: 'screen' },
      h('a', { class: 'back', href: '#/', text: '← Home' }),
      h('h1', { 'data-focus': true, tabindex: '-1', text: 'My progress' }),
      h('p', { class: 'lead', text: 'The bars show how many answers were right for each OECS content standard. Standards marked “coming soon” do not have practice questions yet.' }),
      h('div', { class: 'pgrades' }, grades),
      h('p', { class: 'hint' }, h('button', { class: 'btn small alt', type: 'button', text: 'Reset my progress', onclick: () => { if (confirm('Delete all saved progress for the current account or guest?')) { Promise.resolve(MM.store.reset()).then(route).catch(e => alert(e.message)); } } })));
  }

  // ---------- router ----------
  function route() {
    const signedIn = MM.account.active();
    document.querySelector('.top nav').hidden = !signedIn;
    document.getElementById('admin-link').hidden = !MM.account.isAdmin();
    if (MM.account.recovering()) return show(MM.account.view(), 'Reset password');
    if (!signedIn) return show(MM.account.view(), 'Sign in');
    const parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').filter(Boolean);
    if (!MM.access.allowed() && !['account','admin'].includes(parts[0])) return show(MM.access.view(), 'Access status');
    if (['adventure','dashboard','learn','daily','subscription'].includes(parts[0])) return show(MM.enhance[parts[0]](), 'Jacquot Math');
    if (parts[0] === 'admin' && MM.account.isAdmin()) return show(MM.admin.view(), 'Administrator');
    if (parts[0] === 'account') return show(MM.account.view(), 'My account');
    if (parts[0] === 'mastery') {
      const topic=MM.mastery.topics.find(t=>t.grade===parts[1]&&t.strand===parts[2]&&t.id===parts[3]);
      if(topic)return playView(topic.grade,topic.strand,null,topic);
      return show(masteryView(parts[1],parts[2]),'Mastery');
    }
    if (parts[0] === 'grade') return show(gradeView(parts[1]), 'Grade ' + parts[1]);
    if (parts[0] === 'play') return playView(parts[1], parts[2], parts[3] ? decodeURIComponent(parts[3]) : null);
    if (parts[0] === 'progress') return show(progressView(), 'My progress');
    return show(homeView());
  }
  window.addEventListener('jacquot-access', route);
  window.addEventListener('hashchange', route);
  window.addEventListener('jacquot-account', () => { if (!location.hash.startsWith('#/play/')) route(); else location.hash = '#/'; });
  route();
})();

