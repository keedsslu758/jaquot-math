// Every objective owns one generator and, for mixed generators, one question filter.
(function (MM) {
  'use strict';
  const { shuffle, pick, int } = MM.R;
  const topics = [];
  function register(g, suffix, title, accepts = () => true, make = g.make) {
    topics.push({id:g.id + suffix, grade:g.grade, strand:g.strand, title, g, accepts, make});
  }
  const labels = {
    'count-objects':'Count objects up to 12', 'count-to-20':'Count objects up to 20',
    'more-or-fewer':'Compare two groups', 'compare-sets':'Compare sets',
    'before-after-between':'Find neighbouring numbers', 'before-after':'Find the number before or after',
    'counting-patterns':'Continue a counting pattern', 'skip-counting':'Skip count',
    'round-to-ten':'Round to the nearest ten', rounding:'Round whole numbers',
    'tens-and-ones':'Build numbers from tens and ones', arrays:'Count using equal rows',
    'words-to-digits':'Write number words in digits', 'expanded-form':'Use expanded form',
    'estimate-sum':'Estimate sums', 'fraction-shaded':'Name the shaded fraction',
    'fraction-of-group':'Find a fraction of a group', 'fraction-of-quantity':'Find a fraction of a quantity',
    'compare-fractions':'Compare fractions', 'compare-decimals':'Compare decimals',
    'equivalent-fractions':'Find equivalent fractions', 'order-fractions':'Order fractions',
    'order-decimals':'Order decimals', 'decimal-place-value':'Identify decimal place values',
    'multiply-written':'Multiply whole numbers', 'mental-multiplication':'Multiply mentally',
    'number-patterns':'Continue number patterns', 'term-rules':'Apply a sequence rule',
    'times-as-many':'Solve “times as many” problems', 'longer-shorter':'Compare lengths',
    'clock-half-quarter':'Read clocks to the quarter hour', 'clock-5-minutes':'Read clocks to five minutes',
    'clock-digital':'Write clock times in digits', 'clock-to-the-minute':'Read clocks to the minute',
    'area-count-squares':'Measure area by counting squares', 'area-unit-squares':'Measure area in square units',
    'perimeter-rectangle':'Find the perimeter of a rectangle', 'count-notes':'Count banknotes',
    'money-words':'Read and write money amounts', 'where-is-it':'Describe positions',
    'position-words':'Locate an animal by position', 'repeating-patterns':'Complete repeating patterns',
    'growing-patterns':'Extend growing patterns', 'angle-vs-right-angle':'Compare angles with a right angle',
    'angle-types':'Name an angle from its diagram', 'classify-by-degrees':'Name an angle from its measure',
    'vertically-opposite':'Find vertically opposite angles', coordinates:'Read coordinates',
    'radius-and-diameter':'Relate radius and diameter',
    'count-in-picture':'Count items in a picture', 'which-has-most':'Compare group sizes',
    'picture-graph':'Read picture graphs', 'read-table':'Read a table',
    'pictograph-key-2':'Read pictographs with a key of 2', 'pictograph-key-5':'Read pictographs with a key of 5',
    'bar-chart':'Read a bar chart', 'bar-graph':'Interpret bar graphs', 'line-graph':'Read line graphs',
    'tally-chart':'Read tally charts', 'tally-totals':'Use tally charts', 'tally-to-totals':'Interpret tally charts',
    pictograph:'Interpret pictographs', 'table-conclusions':'Interpret a table'
  };
  function shape(rng) {
    const shapes=['circle','square','triangle','rectangle'];
    const row=shuffle(rng,shapes), correct=pick(rng,row), index=row.indexOf(correct);
    const visual='<div style="display:flex;width:100%;max-width:420px;margin:auto">'+row.map((s,i)=>
      '<div style="width:25%">'+MM.V.shape(s,['#ffca58','#54daba','#88c6ff','#fc9b95'][i])+
      '<b>'+('ABCD'[i])+'</b></div>').join('')+'</div>';
    const name=correct==='rectangle'?'rectangle with two longer sides':correct;
    return MM.q(rng,{prompt:'Which shape is a '+name+'?',visual,correct:'ABCD'[index],
      choices:[...'ABCD'],explain:'Shape '+ 'ABCD'[index]+' is a '+name+'.'});
  }
  function hour(rng) {
    const hour=int(rng,1,12), choices=shuffle(rng,[hour,hour%12+1,(hour+10)%12+1]);
    const visual='<div style="display:flex;width:100%;max-width:460px;margin:auto">'+choices.map((v,i)=>
      '<div style="width:33%">'+MM.V.clock(v,0)+'<b>'+('ABC'[i])+'</b></div>').join('')+'</div>';
    return MM.q(rng,{prompt:"Which clock shows "+hour+" o’clock?",visual,correct:'ABC'[choices.indexOf(hour)],
      choices:[...'ABC'],explain:'Look for the short hand on '+hour+' and the long hand on 12.'});
  }
  for(const g of MM.GENERATORS){
    const n=g.name;
    if(n==='fraction-shaded'&&g.grade==='2'){
      register(g,'',labels[n],undefined,rng=>{
        const q=g.make(rng),[a,b]=q.choices[q.answer].split('/').map(Number);
        const isBar=rng()<0.5, shaded=rng()<0.5;
        q.visual=(isBar?MM.V.fracBar:MM.V.pie)(shaded?a:b-a,b);
        if(!shaded){
          q.prompt='What fraction is unshaded?';
          q.explain=a+' of the '+b+' equal parts are white. That is '+a+'/'+b+'.';
        }
        return q;
      });
    }
    if(n==='name-plane-shape')register(g,'','Identify flat shapes',undefined,shape);
    if(n==='clock-hour')register(g,'','Tell time on the hour',undefined,hour);
    if(n.startsWith('place-value-'))register(g,'','Find the value of a digit');
    if(n.startsWith('add-sub-')){
      const unit=({decimals:'tenths',hundredths:'hundredths',fractions:'fractions'})[n.slice(8)]||'whole numbers';
      register(g,'.add','Add '+unit,q=>q.prompt.includes('+')&&!q.prompt.includes('+ ?'));
      register(g,'.subtract','Subtract '+unit,q=>/[−-]/.test(q.prompt));
    }
    if(['times-tables','times-and-division-facts','multiply-divide'].includes(n)){
      register(g,'.multiply','Multiply whole numbers',q=>q.prompt.includes('×'));
      register(g,'.divide','Divide whole numbers',q=>q.prompt.includes('÷'));
    }
    if(n==='range-mode-median')for(const k of ['range','median','mode'])
      register(g,'.'+k,'Find the '+k,q=>q.prompt.endsWith('the '+k+'?'));
    if(n.startsWith('money-to-')&&g.grade!=='2'){
      register(g,'.change','Calculate change',q=>q.prompt.includes('change'));
      register(g,'.total','Find the total cost',q=>q.prompt.includes('altogether'));
    }
    if(n==='coin-totals')register(g,'','Add coin values',q=>!!q.visual&&q.prompt.includes('altogether'));
    if(n==='area-rules')register(g,'','Calculate rectangle area',q=>q.prompt.includes('area?'));
    if(n==='perimeter-rules')register(g,'','Find the perimeter of a rectangle',q=>q.prompt.includes('perimeter?'));
    if(labels[n]&&!(n==='fraction-shaded'&&g.grade==='2'))register(g,'',labels[n]);
  }
  function build(topic,rng=Math.random){
    const seen=new Set(), out=[], positions=new Map();
    for(let attempt=0;attempt<1200&&out.length<20;attempt++){
      const q=topic.make(rng);
      if(!topic.accepts(q))continue;
      if(topic.strand==='UM'&&topic.g.name.startsWith('clock-'))
        q.explain=q.explain.replace('long hand points to 0.', 'long hand points to 12.');
      const key=q.prompt+'|'+q.visual;
      if(seen.has(key))continue;
      const right=q.choices[q.answer], size=q.choices.length;
      if(right===undefined||size<2||new Set(q.choices).size!==size)continue;
      seen.add(key);
      // Shuffle both distractors and the correct slot, balancing each choice count.
      if(!positions.get(size)?.length)positions.set(size,shuffle(rng,q.choices.map((_,i)=>i)));
      const answer=positions.get(size).pop(), choices=shuffle(rng,q.choices.filter(c=>c!==right));
      choices.splice(answer,0,right);
      const {grade,strand,standard,sub}=topic.g;
      out.push({...q,choices,answer,grade,strand,standard,sub,gid:topic.id});
    }
    if(out.length!==20)throw Error('Insufficient distinct questions for '+topic.id);
    return out;
  }
  MM.mastery={topics,build};
})(typeof window==='undefined'?globalThis.MM:window.MM);
