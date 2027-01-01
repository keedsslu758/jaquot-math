const assert=require('node:assert/strict');
for(const f of ['core','visuals','standards','curriculum','gen-number-sense','gen-measurement','gen-geometry','gen-data','quiz','mastery'])require('../js/'+f+'.js');
const {topics,build}=MM.mastery;
assert.equal(new Set(topics.map(t=>t.id)).size,topics.length);
for(const grade of MM.GRADES)for(const strand of MM.STRAND_ORDER){
 const group=topics.filter(t=>t.grade===grade.id&&t.strand===strand);
 assert(group.length,grade.id+strand);
 assert.equal(new Set(group.map(t=>t.title)).size,group.length,grade.id+strand);
 for(const n of [5,10])assert.equal(MM.makeQuiz(grade.id,strand,n,MM.rng(10)).length,n);
}
for(const t of topics){
 for(let seed=1;seed<=20;seed++){
  const raw=new Map();
  const qs=build({...t,make:rng=>{
   const q=t.make(rng);if(!raw.has(q.prompt+'|'+q.visual))raw.set(q.prompt+'|'+q.visual,q.choices[q.answer]);return q;
  }},MM.rng(seed));
  assert.equal(qs.length,20);
  assert.equal(new Set(qs.map(q=>q.prompt+'|'+q.visual)).size,20);
  assert(new Set(qs.map(q=>q.answer)).size>1);
  for(const q of qs){
   assert.equal(q.gid,t.id);assert(t.accepts(q));assert(MM.STANDARDS[q.standard]);
   assert.equal(q.choices[q.answer],raw.get(q.prompt+'|'+q.visual),t.id);
   assert.equal(new Set(q.choices).size,q.choices.length);
   assert(!/undefined|NaN/.test(q.prompt+q.visual+q.choices.join('')),t.id);
  }
 }
}
console.log(topics.length,'objectives verified');
