// Extracts the Content Standards (Grades K-6) from the OECS text file into js/standards.js
const fs = require('fs');
const [,, src, out] = process.argv;
const lines = fs.readFileSync(src, 'utf8').split(/\r?\n/);

const STRAND_BY_CODE = { NS: 'NS', UM: 'UM', GT: 'GT', DH: 'DH' };
const codeRe = /^MT\.?([K1-6])?\.?CS\.([A-Z]{2})\.(\d+)\s*[:;]?\s*(.*)$/;
const result = {};
let grade = null, inCS = false, strand = null, cur = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (line.includes('....')) continue; // table of contents
  let m = line.match(/^CONTENT STANDARDS\s*[–-]\s*GRADE\s*([K1-6])/i);
  if (m) { grade = m[1].toUpperCase(); inCS = true; strand = null; cur = null; continue; }
  if (/^PERFORMANCE STANDARDS/i.test(line) || /^Mathematical Process Skills/i.test(line)) { inCS = false; cur = null; continue; }
  if (!inCS) continue;
  m = line.match(/\(([A-Z]{2})\)\s*$/);
  if (m && !line.startsWith('MT')) { strand = m[1]; cur = null; continue; }
  m = line.match(codeRe);
  if (m) {
    const g = m[1] ? m[1].toUpperCase() : grade;
    const s = strand || m[2];
    const code = `MT.${g}.CS.${s}.${m[3]}`;
    result[code] = { grade: g, strand: s, text: m[4].trim() };
    cur = code;
    continue;
  }
  if (cur && line && !/^\d+$/.test(line)) { result[cur].text += ' ' + line; } else if (!line || /^\d+$/.test(line)) { cur = null; }
}
for (const k of Object.keys(result)) result[k].text = result[k].text.replace(/\s+/g, ' ').trim();
const body = JSON.stringify(result, null, 1);
fs.writeFileSync(out, `/* AUTO-GENERATED from the OECS Primary Grades' Learning Standards: Mathematics (Content Standards).\n   Regenerate with tools/extract-standards.js. Do not edit by hand. */\n(function (root) {\n  root.MM = root.MM || {};\n  root.MM.STANDARDS = ${body};\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
console.log(Object.keys(result).length, 'standards');
const counts = {};
for (const v of Object.values(result)) counts[v.grade + v.strand] = (counts[v.grade + v.strand] || 0) + 1;
console.log(counts);
