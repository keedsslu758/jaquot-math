"use strict";
// Candidate rules transcribed from supplied Python draft; not independently verified.
function review(q){
 const grade=q.grade==="K"?0:Number(q.grade), text=String(q.question??q.prompt??""), out=[];
 if(q.grade==null||!Number.isInteger(grade)||grade<0||grade>6)return out;
 const flag=(code,message)=>{if(!out.some(i=>i.code===code))out.push({severity:"review",code,message});};
 const fractions=[...text.matchAll(/\b(\d+)\s*\/\s*(\d+)\b/g)].map(m=>[+m[1],+m[2]]);
 for(const [n,d] of fractions){
 if(!d){flag("fraction-zero-denominator","Check zero denominator or non-fraction context");continue;}
 if(grade===0||grade===1&&(n!==1||![2,4].includes(d))||grade===2&&(d>8||n>=d)||grade===3&&![2,3,4,5,6,8,10].includes(d)||grade===4&&d>10||grade>=5&&d>12)flag("fraction-range","Check grade-specific fraction range");
 }
 if(fractions.length===2&&/[+−]|subtract|add/i.test(text)){
 const a=fractions[0][1],b=fractions[1][1];
 if(grade===4&&a!==b||grade===5&&a%b!==0&&b%a!==0)flag("fraction-operation","Check denominator relationship");
 }
 const nonMoney=text.replace(/(?:EC\s*)?\$\s*\d+(?:[ ,]\d{3})*(?:\.\d+)?/gi,"");
 for(const m of nonMoney.matchAll(/\b\d+\.(\d+)\b/g))if(grade<4||m[1].length>(grade===4?1:2))flag("decimal-precision","Check decimal precision for grade");
 const arithmetic=text.match(/^\s*(\d+(?: \d{3})*)\s*([+−×÷*-])\s*(\d+(?: \d{3})*)\s*=\s*\?\s*$/);
 if(arithmetic){const a=+arithmetic[1].replace(/ /g,""),b=+arithmetic[3].replace(/ /g,""),op=arithmetic[2];
 if(grade<2&&/[×÷*]/.test(op))flag("early-operation","Check symbolic operation introduction");
 if(grade===0&&op==="+"&&a+b>12)flag("kindergarten-total","Check content versus performance limit");
 if(grade===4&&op==="÷"&&b>9)flag("division-limit","Check divisor digits");
 if(grade===5&&/[×*]/.test(op)&&Math.max(a,b)>99)flag("multiplication-limit","Check factor digits");
 }
 if(grade<=1&&/\b(multiply|divide|quotient|product)\b|[×÷]/i.test(text))flag("operation-vocabulary","Check early operation terminology");
 if(grade===2&&/[×*]/.test(text)&&!/\b(groups of|sets of|times|repeated addition)\b/i.test(text))flag("repeated-addition","Check Grade 2 multiplication phrasing");
 const limits=[12,100,100,999,10000,100000,1000000];
 if(q.strand==="number"||q.strand==="NS"){for(const m of nonMoney.matchAll(/\b\d+(?:[ ,]\d{3})*\b/g))if(+m[0].replace(/[ ,]/g,"")>limits[grade])flag("number-magnitude","Candidate magnitude exceeded; verify skill-specific standard");}
 if(grade<=1&&/\b(angle|degree|protractor)s?\b/i.test(text)||grade===3&&/\b(acute|obtuse|reflex)\b/i.test(text)||grade===4&&/\bprotractor\b/i.test(text))flag("geometry-introduction","Check geometry progression");
 if(grade===5&&/\bprotractor\b/i.test(text)&&[...text.matchAll(/(\d+)\s*°/g)].some(m=>+m[1]%10))flag("angle-precision","Check protractor precision");
 const units=[[],[],["metre","kilogram","litre"],["centimetre","gram"],["millilitre"],["millimetre","kilometre"],["inch","yard","gallon","pound"]];
 for(let g=grade+1;g<units.length;g++)for(const u of units[g])if(new RegExp("\\b"+u+"s?\\b","i").test(text))flag("measurement-unit","Check introduction of "+u);
 const money=[null,20,50,999,1000,10000,100000];
 for(const m of text.matchAll(/(?:EC\s*)?\$\s*(\d+(?:[ ,]\d{3})*(?:\.\d+)?)/gi))if(money[grade]!=null&&+m[1].replace(/[ ,]/g,"")>money[grade])flag("money-limit","Check purchase, change or recognition limit");
 for(const m of text.matchAll(/\b(?:each symbol represents|scale of|each picture represents)\s+(\d+)/gi)){const n=+m[1];if(grade<=1&&n!==1||grade===3&&![1,2,5,10].includes(n))flag("graph-scale","Check graph scale");}
 if(grade<5&&/\bline graph\b/i.test(text))flag("graph-type","Check graph introduction");
 if(grade<6&&/\b[a-z]\s*=\s*\d|\bfind\s+[a-z]\b/i.test(text))flag("symbolic-algebra","Check symbolic equation progression");
 const vocab=[["add","subtract","multiply","divide","equals","sum","difference"],["multiply","divide","product","quotient","fraction","decimal"],["multiply","product","fraction","decimal","percent"],["decimal","percent","ratio","algebra"],["percent","ratio","proportion","algebra","exponent"],["ratio","proportion","algebra","integer","negative"],["exponent","square root","cube root","Pythagoras"]];
 for(const term of vocab[grade])if(new RegExp("\\b"+term+"\\b","i").test(text))flag("vocabulary-"+term.replace(/ /g,"-"),"Check grade vocabulary: "+term);
 return out;
}
module.exports={review};
