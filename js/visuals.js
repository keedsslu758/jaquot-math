/* SVG / HTML visual helpers. Everything here is generated from trusted code (never from user input). */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {});
  const INK = '#2b2d42', PAPER = '#fff', MANGO = '#f59e0b';
  const PALETTE = ['#f59e0b', '#14b8a6', '#8b5cf6', '#3b82f6', '#ef4444', '#10b981'];
  const f = (n) => Number(n).toFixed(1);
  const svg = (w, h, label, inner) =>
    `<svg class="vis" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const V = (MM.V = {});

  // ----- emoji pictures -----
  V.emojiRow = (emoji, n, o) => {
    o = o || {};
    const fade = o.fade || 0;
    let s = '';
    for (let i = 0; i < n; i++) s += `<span class="${i >= n - fade ? 'gone' : ''}">${emoji}</span>`;
    return `<div class="emoji-row${n > 12 ? ' dense' : ''}" role="img" aria-label="${o.label || 'A picture of ' + n + ' things'}">${s}</div>`;
  };
  V.labelledRows = (rows) => // rows: [{label, emoji, n}]
    `<div class="rows">${rows.map((r) => `<div class="lrow"><b>${r.label}</b>${V.emojiRow(r.emoji, r.n, { label: r.label })}</div>`).join('')}</div>`;
  V.groups = (emoji, groups, each) => {
    let s = '';
    for (let g = 0; g < groups; g++) s += `<div class="group">${V.emojiRow(emoji, each, { label: 'a group' })}</div>`;
    return `<div class="groups">${s}</div>`;
  };
  V.array = (emoji, rows, cols) => {
    let s = '';
    for (let r = 0; r < rows; r++) s += `<div>${Array(cols).fill(emoji).join('')}</div>`;
    return `<div class="emoji-array" role="img" aria-label="An array of ${rows} rows and ${cols} columns">${s}</div>`;
  };
  V.sequence = (items) =>
    `<div class="emoji-row seq" role="img" aria-label="A pattern of pictures">${items.map((x) => `<span class="${x === '❓' ? 'unknown' : ''}">${x}</span>`).join('')}</div>`;

  // ----- clock -----
  V.clock = (h, m) => {
    let s = `<circle cx="100" cy="100" r="92" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>`;
    for (let i = 0; i < 60; i++) {
      const a = (i * 6 * Math.PI) / 180, long = i % 5 === 0, r1 = long ? 80 : 85;
      s += `<line x1="${f(100 + r1 * Math.sin(a))}" y1="${f(100 - r1 * Math.cos(a))}" x2="${f(100 + 90 * Math.sin(a))}" y2="${f(100 - 90 * Math.cos(a))}" stroke="${INK}" stroke-width="${long ? 3 : 1}"/>`;
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i * 30 * Math.PI) / 180;
      s += `<text x="${f(100 + 66 * Math.sin(a))}" y="${f(100 - 66 * Math.cos(a) + 7)}" text-anchor="middle" font-size="20" font-weight="800" fill="${INK}">${i}</text>`;
    }
    const hand = (deg, len, w, col) => {
      const a = (deg * Math.PI) / 180;
      return `<line x1="100" y1="100" x2="${f(100 + len * Math.sin(a))}" y2="${f(100 - len * Math.cos(a))}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    };
    s += hand(((h % 12) * 30) + m / 2, 44, 8, INK) + hand(m * 6, 66, 5, '#ef4444') + `<circle cx="100" cy="100" r="6" fill="${INK}"/>`;
    return svg(200, 200, 'An analogue clock', s);
  };

  // ----- fractions -----
  V.pie = (num, den, color) => {
    color = color || MANGO;
    let s = '';
    for (let i = 0; i < den; i++) {
      const a0 = (i / den) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / den) * 2 * Math.PI - Math.PI / 2;
      const x0 = 80 + 70 * Math.cos(a0), y0 = 80 + 70 * Math.sin(a0), x1 = 80 + 70 * Math.cos(a1), y1 = 80 + 70 * Math.sin(a1);
      s += `<path d="M80 80 L${f(x0)} ${f(y0)} A70 70 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f(x1)} ${f(y1)} Z" fill="${i < num ? color : PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    return svg(160, 160, `A circle split into ${den} equal parts with ${num} shaded`, s);
  };
  V.fracBar = (num, den, color) => {
    color = color || '#14b8a6';
    const w = 280 / den;
    let s = '';
    for (let i = 0; i < den; i++) s += `<rect x="${f(10 + i * w)}" y="10" width="${f(w)}" height="50" fill="${i < num ? color : PAPER}" stroke="${INK}" stroke-width="3"/>`;
    return svg(300, 70, `A bar split into ${den} equal parts with ${num} shaded`, s);
  };

  // ----- plane shapes -----
  const polygon = (n, rot) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = rot + (i * 2 * Math.PI) / n; pts.push(f(80 + 66 * Math.cos(a)) + ',' + f(80 + 66 * Math.sin(a))); }
    return pts.join(' ');
  };
  const SHAPE_POINTS = {
    triangle: '80,14 146,128.3 14,128.3',
    pentagon: polygon(5, -Math.PI / 2),
    hexagon: polygon(6, 0),
    octagon: polygon(8, -Math.PI / 2 + Math.PI / 8),
    rhombus: '80,26 150,80 80,134 10,80',
    parallelogram: '40,40 150,40 120,120 10,120'
  };
  V.shape = (name, color) => {
    color = color || '#a78bfa';
    const style = `fill="${color}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
    let inner;
    if (name === 'circle') inner = `<circle cx="80" cy="80" r="66" ${style}/>`;
    else if (name === 'square') inner = `<rect x="22" y="22" width="116" height="116" ${style}/>`;
    else if (name === 'rectangle') inner = `<rect x="8" y="40" width="144" height="80" ${style}/>`;
    else inner = `<polygon points="${SHAPE_POINTS[name]}" ${style}/>`;
    return svg(160, 160, 'A ' + name, inner);
  };

  // ----- lines and angles -----
  V.lines = (kind) => {
    const dot = (x) => `<circle cx="${x}" cy="40" r="6" fill="${INK}"/>`;
    const arrow = (x, dir) => `<polygon points="${x},40 ${x - dir * 14},32 ${x - dir * 14},48" fill="${INK}"/>`;
    let inner = `<line x1="30" y1="40" x2="190" y2="40" stroke="${INK}" stroke-width="4"/>`;
    if (kind === 'line segment') inner += dot(30) + dot(190);
    if (kind === 'ray') inner += dot(30) + arrow(192, 1);
    if (kind === 'line') inner += arrow(194, 1) + arrow(26, -1);
    return svg(220, 80, 'A picture of a ' + kind, inner);
  };
  V.angle = (deg) => {
    const vx = 125, vy = 125, L = 100, r = 30, a = (deg * Math.PI) / 180;
    let inner = `<line x1="${vx}" y1="${vy}" x2="${vx + L}" y2="${vy}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
      `<line x1="${vx}" y1="${vy}" x2="${f(vx + L * Math.cos(a))}" y2="${f(vy - L * Math.sin(a))}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    if (deg === 90) inner += `<path d="M${vx + 20} ${vy} L${vx + 20} ${vy - 20} L${vx} ${vy - 20}" fill="none" stroke="#ef4444" stroke-width="3"/>`;
    else if (deg === 180) inner += `<path d="M${vx + r} ${vy} A${r} ${r} 0 0 0 ${vx - r} ${vy}" fill="none" stroke="#ef4444" stroke-width="3"/>`;
    else inner += `<path d="M${vx + r} ${vy} A${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${f(vx + r * Math.cos(a))} ${f(vy - r * Math.sin(a))}" fill="none" stroke="#ef4444" stroke-width="3"/>`;
    inner += `<circle cx="${vx}" cy="${vy}" r="5" fill="${INK}"/>`;
    return svg(250, 250, 'An angle', inner);
  };

  // ----- solid shapes (simple flat illustrations) -----
  V.solid = (name) => {
    const st = (fill) => `fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"`;
    let inner;
    if (name === 'sphere') inner = `<defs><radialGradient id="sg" cx="35%" cy="30%"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></radialGradient></defs><circle cx="80" cy="82" r="62" fill="url(#sg)" stroke="${INK}" stroke-width="3.5"/>`;
    else if (name === 'cube') inner = `<polygon points="30,62 62,30 138,30 106,62" ${st('#fde68a')}/><rect x="30" y="62" width="76" height="76" ${st('#fbbf24')}/><polygon points="106,62 138,30 138,106 106,138" ${st('#f59e0b')}/>`;
    else if (name === 'cuboid') inner = `<polygon points="14,70 46,40 148,40 116,70" ${st('#a7f3d0')}/><rect x="14" y="70" width="102" height="62" ${st('#34d399')}/><polygon points="116,70 148,40 148,102 116,132" ${st('#10b981')}/>`;
    else if (name === 'cylinder') inner = `<path d="M34 40 L34 120 A46 16 0 0 0 126 120 L126 40 Z" ${st('#93c5fd')}/><ellipse cx="80" cy="40" rx="46" ry="16" ${st('#bfdbfe')}/>`;
    else inner = `<path d="M24 120 L80 14 L136 120 A56 18 0 0 1 24 120 Z" ${st('#fca5a5')}/><ellipse cx="80" cy="120" rx="56" ry="18" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
    return svg(160, 160, 'A ' + name, inner);
  };
  // ----- circle with one part highlighted -----
  V.circle = (part) => {
    const red = '#ef4444', C = 100, r = 70;
    const pt = (deg) => [f(C + r * Math.cos((deg * Math.PI) / 180)), f(C + r * Math.sin((deg * Math.PI) / 180))];
    let s = `<circle cx="${C}" cy="${C}" r="${r}" fill="#e0f2fe" stroke="${part === 'circumference' ? red : INK}" stroke-width="${part === 'circumference' ? 7 : 3}"/>`;
    if (part === 'radius') s += `<line x1="${C}" y1="${C}" x2="${C + r}" y2="${C}" stroke="${red}" stroke-width="6" stroke-linecap="round"/>`;
    if (part === 'diameter') s += `<line x1="${C - r}" y1="${C}" x2="${C + r}" y2="${C}" stroke="${red}" stroke-width="6" stroke-linecap="round"/>`;
    if (part === 'chord') { const a = pt(210), b = pt(330); s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${red}" stroke-width="6" stroke-linecap="round"/>`; }
    s += `<circle cx="${C}" cy="${C}" r="${part === 'centre' ? 9 : 4}" fill="${part === 'centre' ? red : INK}"/>`;
    return svg(200, 200, 'A circle with one part marked in red', s);
  };
  V.curve = () => svg(220, 80, 'A curved line', `<path d="M20 55 C60 5, 90 5, 110 40 S170 75, 200 25" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
  V.bigEmoji = (e) => `<div class="big-emoji" role="img" aria-label="A picture">${e}</div>`;

  // ----- coordinate grid (first quadrant) -----
  V.grid = (points, size) => {
    size = size || 8;
    const u = 26, ox = 34, oy = 34 + size * u;
    let s = '';
    for (let i = 0; i <= size; i++) {
      s += `<line x1="${ox + i * u}" y1="${oy}" x2="${ox + i * u}" y2="${oy - size * u}" stroke="#d6d3d1" stroke-width="1"/>`;
      s += `<line x1="${ox}" y1="${oy - i * u}" x2="${ox + size * u}" y2="${oy - i * u}" stroke="#d6d3d1" stroke-width="1"/>`;
      s += `<text x="${ox + i * u}" y="${oy + 18}" text-anchor="middle" font-size="13" fill="${INK}">${i}</text>`;
      s += `<text x="${ox - 10}" y="${oy - i * u + 4}" text-anchor="end" font-size="13" fill="${INK}">${i}</text>`;
    }
    s += `<line x1="${ox}" y1="${oy}" x2="${ox + size * u + 8}" y2="${oy}" stroke="${INK}" stroke-width="3"/><line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - size * u - 8}" stroke="${INK}" stroke-width="3"/>`;
    points.forEach((p, i) => {
      s += `<circle cx="${ox + p.x * u}" cy="${oy - p.y * u}" r="7" fill="${PALETTE[i % PALETTE.length]}" stroke="${INK}" stroke-width="2"/>`;
      if (p.label) s += `<text x="${ox + p.x * u + 10}" y="${oy - p.y * u - 8}" font-size="16" font-weight="800" fill="${INK}">${p.label}</text>`;
    });
    return svg(ox + size * u + 20, oy + 30, 'A coordinate grid', s);
  };

  // ----- rectangles for perimeter / area -----
  V.rect = (l, w, o) => {
    o = o || {};
    const unit = o.unit || 'cm';
    const cell = Math.min(24, 240 / l, 130 / w), W = l * cell, H = w * cell, x0 = 40, y0 = 24;
    let s = `<rect x="${x0}" y="${y0}" width="${f(W)}" height="${f(H)}" fill="#fde68a" stroke="${INK}" stroke-width="4"/>`;
    if (o.grid) {
      for (let i = 1; i < l; i++) s += `<line x1="${f(x0 + i * cell)}" y1="${y0}" x2="${f(x0 + i * cell)}" y2="${f(y0 + H)}" stroke="${INK}" stroke-width="1.5"/>`;
      for (let j = 1; j < w; j++) s += `<line x1="${x0}" y1="${f(y0 + j * cell)}" x2="${f(x0 + W)}" y2="${f(y0 + j * cell)}" stroke="${INK}" stroke-width="1.5"/>`;
    }
    if (o.labels) {
      s += `<text x="${f(x0 + W / 2)}" y="${y0 - 8}" text-anchor="middle" font-size="15" font-weight="800" fill="${INK}">${l} ${unit}</text>`;
      s += `<text x="${x0 - 8}" y="${f(y0 + H / 2 + 5)}" text-anchor="end" font-size="15" font-weight="800" fill="${INK}">${w} ${unit}</text>`;
    }
    return svg(x0 + W + 24, y0 + H + 14, o.grid ? 'A rectangle made of unit squares' : 'A rectangle', s);
  };

  // ----- data displays -----
  const frame = (title, body) => `<figure class="chart">${title ? `<figcaption>${title}</figcaption>` : ''}${body}</figure>`;
  V.table = (title, headers, rows) =>
    frame(title, `<table class="data"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>` +
      rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') + '</tbody></table>');
  V.pictograph = (title, labels, counts, emoji, per, keyText) =>
    frame(title, `<table class="picto"><tbody>` +
      labels.map((l, i) => `<tr><th>${l}</th><td>${Array(counts[i] / per).fill(emoji).join('')}</td></tr>`).join('') +
      `</tbody></table><p class="key">Key: ${emoji} = ${keyText || per}</p>`);
  V.tally = (n) => {
    const groups = Math.floor(n / 5), rem = n % 5;
    let s = '', x = 10;
    for (let g = 0; g < groups; g++) {
      for (let i = 0; i < 4; i++) s += `<line x1="${x + i * 10}" y1="8" x2="${x + i * 10}" y2="48" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
      s += `<line x1="${x - 6}" y1="42" x2="${x + 36}" y2="14" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>`;
      x += 58;
    }
    for (let i = 0; i < rem; i++) s += `<line x1="${x + i * 10}" y1="8" x2="${x + i * 10}" y2="48" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    return svg(Math.max(60, x + rem * 10 + 6), 56, 'Tally marks', s);
  };
  V.tallyTable = (title, labels, counts) =>
    frame(title, `<table class="data tallies"><tbody>` +
      labels.map((l, i) => `<tr><th>${l}</th><td>${V.tally(counts[i])}</td></tr>`).join('') + '</tbody></table>');

  const axes = (n, step, maxV, W, H, L, B, T) => {
    let s = '';
    for (let v = 0; v <= maxV; v += step) {
      const y = B - (v / maxV) * (B - T);
      s += `<line x1="${L}" y1="${f(y)}" x2="${W - 8}" y2="${f(y)}" stroke="${v === 0 ? INK : '#d6d3d1'}" stroke-width="${v === 0 ? 3 : 1}"/>`;
      s += `<text x="${L - 6}" y="${f(y + 4)}" text-anchor="end" font-size="12" fill="${INK}">${v}</text>`;
    }
    return s + `<line x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="${INK}" stroke-width="3"/>`;
  };
  V.bars = (title, labels, values, step, o) => {
    o = o || {};
    const W = 340, H = 230, L = 42, B = 190, T = 16, n = values.length;
    const maxV = Math.ceil(Math.max(...values) / step) * step + (o.noPad ? 0 : step);
    const slot = (W - L - 8) / n, bw = Math.min(46, slot * 0.62);
    let s = axes(n, step, maxV, W, H, L, B, T);
    values.forEach((v, i) => {
      const h = (v / maxV) * (B - T), x = L + slot * i + (slot - bw) / 2;
      s += `<rect x="${f(x)}" y="${f(B - h)}" width="${f(bw)}" height="${f(h)}" fill="${PALETTE[i % PALETTE.length]}" stroke="${INK}" stroke-width="2" rx="3"/>`;
      s += `<text x="${f(x + bw / 2)}" y="${B + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${labels[i]}</text>`;
    });
    if (o.yTitle) s += `<text x="12" y="${(B + T) / 2}" transform="rotate(-90 12 ${(B + T) / 2})" text-anchor="middle" font-size="12" fill="${INK}">${o.yTitle}</text>`;
    return frame(title, svg(W, H, 'A bar graph', s));
  };
  V.line = (title, labels, values, step, o) => {
    o = o || {};
    const W = 340, H = 230, L = 42, B = 190, T = 16, n = values.length;
    const maxV = Math.ceil(Math.max(...values) / step) * step + step;
    const slot = (W - L - 16) / (n - 1 || 1);
    let s = axes(n, step, maxV, W, H, L, B, T);
    const pts = values.map((v, i) => [L + 12 + slot * i, B - (v / maxV) * (B - T)]);
    s += `<polyline points="${pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="none" stroke="#3b82f6" stroke-width="4" stroke-linejoin="round"/>`;
    pts.forEach((p, i) => {
      s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="6" fill="#3b82f6" stroke="${INK}" stroke-width="2"/>`;
      s += `<text x="${f(p[0])}" y="${B + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${labels[i]}</text>`;
    });
    if (o.yTitle) s += `<text x="12" y="${(B + T) / 2}" transform="rotate(-90 12 ${(B + T) / 2})" text-anchor="middle" font-size="12" fill="${INK}">${o.yTitle}</text>`;
    return frame(title, svg(W, H, 'A line graph', s));
  };
})(typeof window !== 'undefined' ? window : globalThis);
