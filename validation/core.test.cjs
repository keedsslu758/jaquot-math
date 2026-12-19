const assert=require("node:assert/strict");const {validate}=require("./core.cjs");const s=require("./standards.json");const q={grade:"K",strand:"number",standard:"MT.K.CS.NS.1",bloomLevel:"Apply",question:"2 + 3 = ?",options:["4","5","6"],answer:1};assert(!validate(q,s).some(i=>i.severity==="error"));assert(validate({...q,answer:0},s).some(i=>i.code==="arithmetic"));assert(validate({...q,grade:"2"},s).some(i=>i.code==="standard-mismatch"));assert(validate({...q,options:["5","5","6"]},s).some(i=>i.code==="choices"));console.log("Core tests passed");

const review=require("./curriculum-rules.cjs").review;
const has=(grade,question,code,strand="number")=>review({grade,question,strand}).some(i=>i.code===code);
assert(has("3","Add 1/3 and 1/7","fraction-range"));
assert(has("4","Convert 0.25 to a fraction","decimal-precision"));
assert(has("K","Multiply 5 by 3","operation-vocabulary"));
assert(!has("5","25 × 12 = ?","multiplication-limit"));
assert(!has("2","EC$2.50","decimal-precision"));
assert(!has("5","Measure 3 centimetres","measurement-unit"));
assert(has("4","Read 12 345","number-magnitude"));
assert(has("3","Each symbol represents 3","graph-scale","data"));
assert.equal(require("./core.cjs").version,"1.1.0");
console.log("Curriculum review tests passed");
