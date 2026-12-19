"use strict";
// OECS Maths Validator v1.0.0 — shared, dependency-free core.
const strands={number:"NS",measurement:"UM",geometry:"GT",data:"DH",NS:"NS",UM:"UM",GT:"GT",DH:"DH"};
const subs={UN:"NS",OS:"NS",PR:"NS",NP:"NS",LM:"UM",MA:"UM",MC:"UM",MM:"UM",UT:"UM",MW:"UM",PL:"GT",UA:"GT",PS:"GT",SS:"GT",DS:"GT",DC:"DH",DR:"DH",DI:"DH"};
const levels=["Remember","Understand","Apply","Analyse","Evaluate","Create"];
function validate(q,standards){
 const issues=[]; const add=(severity,code)=>issues.push({severity,code});
 const prompt=q.question??q.prompt, choices=q.options??q.choices, grade=String(q.grade??""), strand=strands[q.strand], sub=q.substrand??q.sub;
 if(typeof prompt!=="string"||!prompt.trim())add("error","prompt");
 if(!Array.isArray(choices)||choices.length<2||choices.length>4||choices.some(x=>!String(x??"").trim())||new Set(choices.map(x=>String(x).trim().toLowerCase())).size!==choices.length)add("error","choices");
 if(!Number.isInteger(q.answer)||q.answer<0||q.answer>=(choices?.length??0))add("error","answer-index");
 if(!/^(K|[1-6])$/.test(grade)||!strand)add("review","grade-strand-missing");
 if(sub&&subs[sub]!==strand)add("error","substrand");
 const s=standards[q.standard];
 if(!s)add("review","unverified-standard");else if(String(s.grade)!==grade||s.strand!==strand)add("error","standard-mismatch");
 const bloom=q.bloomLevel??q.level;
 if(!levels.includes(bloom))add("review","bloom-unverified");
 if([prompt,...(Array.isArray(choices)?choices:[])].some(x=>/\d,\d{3}\b/.test(String(x))))add("review","thousands-format");
 // Only check explicit whole-number arithmetic; never evaluate arbitrary source.
 const m=String(prompt).trim().match(/^(\d[\d ]*)\s*([+−×÷*-])\s*(\d[\d ]*)\s*=\s*\?$/);
 if(m&&Array.isArray(choices)){
 const a=Number(m[1].replace(/ /g,"")),b=Number(m[3].replace(/ /g,"")),op=m[2];
 const expected=op==="+"?a+b:op==="-"||op==="−"?a-b:op==="÷"?a/b:a*b;
 const actual=Number(String(choices[q.answer]).replace(/ /g,""));
 if(!Number.isFinite(expected)||actual!==expected)add("error","arithmetic");
 }else add("review","answer-needs-review");
 // Performance-level limits require verified skill-specific mappings.
 add("review","performance-standard-review");
 return issues.concat(require("./curriculum-rules.cjs").review(q));
}
module.exports={validate,levels,strands,subs,version:"1.1.0"};
