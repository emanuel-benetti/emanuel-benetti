import { color, levels } from './theme.mjs';
import { esc, num, formatInt, svgDoc, frame, tabStrip } from './svg.mjs';
import { toGrid } from './grid.mjs';

const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';

// ---------------------------------------------------------------- helpers

/** Syntax-coloured DevTools DOM line: <tag attr="value">text</tag> */
function domLine({ x, y, size, tag, attrs = [], text = '', close = true, suffix = '' }) {
  const t = (s, c) => `<tspan fill="${c}">${esc(s)}</tspan>`;
  let s = t('<', color.muted) + t(tag, color.tag);
  for (const [k, v] of attrs) s += ' ' + t(k, color.attr) + t('="', color.muted) + t(v, color.value) + t('"', color.muted);
  s += t('>', color.muted);
  if (text) s += t(text, color.text);
  if (close) s += t('</', color.muted) + t(tag, color.tag) + t('>', color.muted);
  if (suffix) s += t(suffix, color.dim);
  return `<text x="${x}" y="${y}" class="mono" font-size="${size}" xml:space="preserve">${s}</text>`;
}

/** Inspect-element overlay: margin / padding / content boxes around a rect. */
function inspectOverlay({ x, y, w, h, pad, margin }) {
  // Rings (evenodd) so the layers never stack: content stays pure DevTools blue.
  const box = (i) => `M${x - i} ${y - i}h${w + 2 * i}v${h + 2 * i}h${-(w + 2 * i)}Z`;
  return [
    `<path fill-rule="evenodd" d="${box(pad + margin)}${box(pad)}" fill="${color.hlMargin}"/>`,
    `<path fill-rule="evenodd" d="${box(pad)}${box(0)}" fill="${color.hlPadding}"/>`,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color.hlContent}"/>`,
  ].join('\n');
}

function tooltip({ x, y, label, size }) {
  const w = 7 * (label[0].length + label[1].length) + 30;
  return [
    `<rect x="${x}" y="${y}" width="${w}" height="20" rx="3" fill="#0f1012" stroke="${color.border}"/>`,
    `<path d="M${x + 12} ${y + 20} l5 5 l5 -5 Z" fill="#0f1012"/>`,
    `<text x="${x + 9}" y="${y + 14}" class="mono" font-size="11" xml:space="preserve"><tspan fill="${color.tag}">${esc(label[0])}</tspan><tspan fill="${color.muted}">  ${esc(label[1])}</tspan></text>`,
  ].join('\n');
}

// ------------------------------------------------------------------- hero

const HERO_CSS = `
.caret{animation:blink 1.1s steps(1) infinite}
.reveal{animation:reveal .9s ease-out .15s both}
@keyframes blink{50%{opacity:0}}
@keyframes reveal{from{opacity:0}to{opacity:1}}
${REDUCED}`;

export function hero({ name, tagline }) {
  const [before, after] = splitTagline(tagline);
  const W = 840;
  const H = 300;
  const nameBox = { x: 56, y: 86, w: 392, h: 54 };
  const body = [
    `<defs><clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath></defs>`,
    frame(W, H),
    `<g clip-path="url(#clip)">`,
    tabStrip(W, [{ label: 'Elements', active: true }, { label: 'Console' }, { label: 'Sources' }, { label: 'Network' }, { label: 'Security' }]),
    // inspected "page"
    `<rect x="0" y="35" width="${W}" height="188" fill="${color.bg}"/>`,
    `<g class="reveal">`,
    inspectOverlay({ ...nameBox, pad: 8, margin: 8 }),
    tooltip({ x: 40, y: 42, label: ['h1.name', `${nameBox.w} × ${nameBox.h}`] }),
    `</g>`,
    `<text x="${nameBox.x}" y="128" class="sans" font-size="46" font-weight="700" fill="${color.text}" textLength="${nameBox.w}" lengthAdjust="spacingAndGlyphs">${esc(name)}</text>`,
    `<text x="56" y="184" class="sans" font-size="19" fill="${color.muted}" textLength="480" lengthAdjust="spacingAndGlyphs">${esc(before)}<tspan fill="${color.accent}">${esc(after)}</tspan></text>`,
    `<rect class="caret" x="541" y="168" width="2" height="20" fill="${color.accent}"/>`,
    boxModel(596, 62),
    // Elements tree pane
    `<rect x="0" y="223" width="${W}" height="${H - 223}" fill="${color.panel}"/>`,
    `<line x1="0" y1="223.5" x2="${W}" y2="223.5" stroke="${color.border}"/>`,
    `<text x="18" y="245" class="mono" font-size="12" fill="${color.dim}">▾</text>`,
    domLine({ x: 32, y: 245, size: 12, tag: 'main', attrs: [['class', 'profile']], close: false }),
    `<rect x="0" y="253" width="${W}" height="20" fill="${color.accentSoft}"/>`,
    `<rect x="0" y="253" width="2" height="20" fill="${color.accent}"/>`,
    domLine({ x: 50, y: 267, size: 12, tag: 'h1', attrs: [['class', 'name']], text: name, suffix: ' == $0' }),
    domLine({ x: 50, y: 289, size: 12, tag: 'p', attrs: [['class', 'tagline']], text: '…' }),
    `</g>`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${color.border}"/>`,
  ].join('\n');
  return svgDoc({ width: W, height: H, title: `${name} — ${tagline}`, css: HERO_CSS, body });
}

export function heroCompact({ name, tagline }) {
  const [before, after] = splitTagline(tagline);
  const W = 420;
  const H = 290;
  const nameBox = { x: 28, y: 90, w: 292, h: 40 };
  const body = [
    `<defs><clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath></defs>`,
    frame(W, H),
    `<g clip-path="url(#clip)">`,
    tabStrip(W, [{ label: 'Elements', active: true }, { label: 'Console' }, { label: 'Security' }]),
    `<g class="reveal">`,
    inspectOverlay({ ...nameBox, pad: 6, margin: 6 }),
    tooltip({ x: 16, y: 46, label: ['h1.name', `${nameBox.w} × ${nameBox.h}`] }),
    `</g>`,
    `<text x="${nameBox.x}" y="121" class="sans" font-size="34" font-weight="700" fill="${color.text}" textLength="${nameBox.w}" lengthAdjust="spacingAndGlyphs">${esc(name)}</text>`,
    `<text x="28" y="170" class="sans" font-size="17" fill="${color.muted}">${esc(before.trim())}</text>`,
    `<text x="28" y="194" class="sans" font-size="17" fill="${color.accent}" textLength="160" lengthAdjust="spacingAndGlyphs">${esc(after)}</text>`,
    `<rect class="caret" x="193" y="179" width="2" height="18" fill="${color.accent}"/>`,
    `<rect x="0" y="216" width="${W}" height="${H - 216}" fill="${color.panel}"/>`,
    `<line x1="0" y1="216.5" x2="${W}" y2="216.5" stroke="${color.border}"/>`,
    `<rect x="0" y="228" width="${W}" height="20" fill="${color.accentSoft}"/>`,
    `<rect x="0" y="228" width="2" height="20" fill="${color.accent}"/>`,
    domLine({ x: 18, y: 242, size: 11, tag: 'h1', attrs: [['class', 'name']], text: '…', suffix: ' == $0' }),
    domLine({ x: 18, y: 270, size: 11, tag: 'p', attrs: [['class', 'tagline']], text: '…' }),
    `</g>`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${color.border}"/>`,
  ].join('\n');
  return svgDoc({ width: W, height: H, title: `${name} — ${tagline}`, css: HERO_CSS, body });
}

/** "Learning how things are built, and how they break." -> [head, "and how they break."] */
function splitTagline(tagline) {
  const i = tagline.lastIndexOf(', ');
  return i === -1 ? [tagline, ''] : [tagline.slice(0, i + 2), tagline.slice(i + 2)];
}

/** DevTools "Computed" box-model diagram. */
function boxModel(x, y) {
  const label = (lx, ly, s) => `<text x="${lx}" y="${ly}" class="mono" font-size="9" fill="${color.muted}">${s}</text>`;
  const val = (cx, cy, s) => `<text x="${cx}" y="${cy}" text-anchor="middle" class="mono" font-size="9" fill="${color.text}">${s}</text>`;
  return [
    `<rect x="${x}" y="${y}" width="212" height="140" rx="2" fill="rgba(246,178,107,0.08)" stroke="rgba(246,178,107,0.45)" stroke-dasharray="3 2"/>`,
    label(x + 6, y + 12, 'margin'),
    val(x + 106, y + 12, '8'),
    `<rect x="${x + 18}" y="${y + 20}" width="176" height="100" rx="2" fill="rgba(255,221,128,0.06)" stroke="rgba(255,221,128,0.35)"/>`,
    label(x + 24, y + 32, 'border'),
    val(x + 106, y + 32, '–'),
    `<rect x="${x + 34}" y="${y + 40}" width="144" height="60" rx="2" fill="${color.hlPadding}" stroke="rgba(147,196,125,0.45)"/>`,
    label(x + 40, y + 52, 'padding'),
    val(x + 106, y + 52, '8'),
    `<rect x="${x + 62}" y="${y + 58}" width="88" height="26" rx="2" fill="${color.hlContent}" stroke="${color.accent}"/>`,
    val(x + 106, y + 75, '392×54'),
  ].join('\n');
}

// ------------------------------------------------------------- chips

const GLYPHS = {
  github: (c) =>
    `<path transform="scale(1)" fill="${c}" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>`,
  instagram: (c) =>
    `<g fill="none" stroke="${c}" stroke-width="1.5"><rect x="1" y="1" width="14" height="14" rx="4"/><circle cx="8" cy="8" r="3.3"/></g><circle cx="12" cy="4" r="0.95" fill="${c}"/>`,
  // Discord glyph from Simple Icons (CC0), scaled from a 24px box.
  discord: (c) =>
    `<path transform="scale(0.6667)" fill="${c}" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>`,
};

/** Clickable social chip (the <a> lives in the README). */
export function socialChip(kind, label) {
  const H = 36;
  const textW = Math.ceil(label.length * 7.9);
  const W = 12 + 16 + 10 + textW + 12 + 10 + 12;
  const body = [
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="7" fill="${color.panel}" stroke="${color.border}"/>`,
    `<g transform="translate(12 10)">${GLYPHS[kind](color.text)}</g>`,
    `<text x="38" y="22.5" class="mono" font-size="13" fill="${color.text}" textLength="${textW}" lengthAdjust="spacingAndGlyphs">${esc(label)}</text>`,
    // external-link arrow
    `<path d="M${W - 21} 21 l6 -6 M${W - 19.5} 15 h4.5 v4.5" fill="none" stroke="${color.accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ].join('\n');
  return svgDoc({ width: W, height: H, title: label, body });
}

/** Tech chip: coloured marker + monospace label. */
export function techChip(label, marker) {
  const H = 32;
  const textW = Math.ceil(label.length * 7.6);
  const W = 12 + 8 + 10 + textW + 14;
  const body = [
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6" fill="${color.panel}" stroke="${color.border}"/>`,
    `<rect x="12" y="12" width="8" height="8" rx="2" fill="${marker}"/>`,
    `<text x="30" y="20.5" class="mono" font-size="12.5" fill="${color.text}" textLength="${textW}" lengthAdjust="spacingAndGlyphs">${esc(label)}</text>`,
  ].join('\n');
  return svgDoc({ width: W, height: H, title: label, body });
}

// Simple generic glyphs (24x24) for tools without a usable brand icon.
const BUILTIN_GLYPHS = {
  prompt: (c) =>
    `<rect x="1" y="3" width="22" height="18" rx="3" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M6 9l4 3-4 3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 16h6" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
  windows: (c) => `<g fill="${c}"><rect x="2" y="2" width="9.5" height="9.5" rx="1"/><rect x="12.5" y="2" width="9.5" height="9.5" rx="1"/><rect x="2" y="12.5" width="9.5" height="9.5" rx="1"/><rect x="12.5" y="12.5" width="9.5" height="9.5" rx="1"/></g>`,
  editor: (c) =>
    `<rect x="1" y="2" width="22" height="20" rx="3" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M1 7h22" stroke="${c}" stroke-width="1.5"/><path d="M8.5 11l-3 3 3 3M15.5 11l3 3-3 3M13 10.5l-2 7" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
};

/**
 * Stack tile: icon in a rounded square + label. Dashed outline = still learning.
 * Motion: the tile floats up and down while a glow in the brand colour grows
 * beneath it; `index` staggers the phase so the grid moves like a wave.
 */
export function stackTile(item, icons, index = 0) {
  const W = 88;
  const H = 104;
  const glyph = BUILTIN_GLYPHS[item.icon]
    ? BUILTIN_GLYPHS[item.icon](item.color)
    : `<path d="${icons[item.icon]}" fill="${item.color}"/>`;
  const dash = item.learning ? ` stroke-dasharray="4 3"` : '';
  const delay = num(-index * 0.28, 2);
  const css = [
    '@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}',
    '@keyframes gl{0%,100%{opacity:.18;transform:scaleX(.55)}50%{opacity:.85;transform:scaleX(1)}}',
    `.fl{animation:fl 3.2s ease-in-out ${delay}s infinite}`,
    `.gl{transform-box:fill-box;transform-origin:center;animation:gl 3.2s ease-in-out ${delay}s infinite}`,
    REDUCED,
  ].join('\n');
  const body = [
    `<defs><filter id="b" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>`,
    `<ellipse class="gl" cx="44" cy="72" rx="22" ry="2.6" fill="${item.color}" opacity=".5" filter="url(#b)"/>`,
    `<g class="fl">`,
    `<rect x="16.5" y="8.5" width="55" height="55" rx="12" fill="${color.panel}" stroke="${item.learning ? color.dim : color.border}"${dash}/>`,
    `<g transform="translate(30 22) scale(1.1667)">${glyph}</g>`,
    `</g>`,
    `<text x="${W / 2}" y="89" text-anchor="middle" class="mono" font-size="11" fill="${color.text}">${esc(item.label)}</text>`,
    item.learning ? `<text x="${W / 2}" y="101" text-anchor="middle" class="mono" font-size="8.5" fill="${color.dim}">learning</text>` : '',
  ].join('\n');
  return svgDoc({ width: W, height: H, title: `${item.label}${item.learning ? ' (learning)' : ''}`, css, body });
}

// ------------------------------------------------------------- stats cards

function ruleCard({ title, tabs, selector, rows, footer, empty }) {
  const W = 400;
  const H = 200;
  const out = [
    `<defs><clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath></defs>`,
    frame(W, H),
    `<g clip-path="url(#clip)">`,
    tabStrip(W, tabs),
    `</g>`,
    `<text x="20" y="62" class="mono" font-size="13" xml:space="preserve"><tspan fill="${color.attr}">${esc(selector)}</tspan><tspan fill="${color.muted}"> {</tspan></text>`,
  ];
  let y = 86;
  if (rows.length === 0) {
    for (const line of empty) {
      out.push(`<text x="36" y="${y}" class="mono" font-size="12" fill="${color.comment}">${esc(line)}</text>`);
      y += 22;
    }
  }
  for (const row of rows) {
    out.push(row(y));
    y += 22;
  }
  out.push(`<text x="20" y="${Math.max(y, 174)}" class="mono" font-size="13" fill="${color.muted}">}</text>`);
  out.push(`<text x="${W - 18}" y="186" text-anchor="end" class="mono" font-size="10" fill="${color.dim}">${esc(footer)}</text>`);
  return svgDoc({ width: W, height: H, title, desc: title, body: out.join('\n') });
}

function decl(y, prop, value, comment) {
  return (
    `<text x="36" y="${y}" class="mono" font-size="13" xml:space="preserve">` +
    `<tspan fill="${color.tag}">${esc(prop)}</tspan><tspan fill="${color.muted}">: </tspan>` +
    `<tspan fill="${color.value}">${esc(value)}</tspan><tspan fill="${color.muted}">;</tspan></text>` +
    (comment ? `<text x="382" y="${y}" text-anchor="end" class="mono" font-size="11" fill="${color.comment}">${esc(`/* ${comment} */`)}</text>` : '')
  );
}

export function statsCard(data) {
  const s = data.stats;
  const rows = [
    (y) => decl(y, 'public-repos', formatInt(s.publicRepos), 'public'),
    (y) => decl(y, 'commits', formatInt(s.publicCommits), 'public, all time'),
    (y) => decl(y, 'contributions', formatInt(s.contributionsLastYear), 'last 12 months'),
    (y) => decl(y, 'contributions-total', formatInt(s.contributionsAllTime), `since ${s.firstYear}`),
  ];
  return ruleCard({
    title: `GitHub stats: ${s.publicRepos} public repos, ${s.publicCommits} public commits, ${s.contributionsLastYear} contributions in the last 12 months, ${s.contributionsAllTime} in total`,
    tabs: [{ label: 'Computed', active: true }, { label: 'Network' }],
    selector: '#github-stats',
    rows,
    footer: `api.github.com · ${data.asOf}`,
    empty: [],
  });
}

const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', HTML: '#e34c26', CSS: '#8a6fd1', SCSS: '#c6538c',
  Python: '#3572a5', Shell: '#89e051', C: '#a8b9cc', 'C++': '#f34b7d', Java: '#b07219', Go: '#00add8',
  Rust: '#dea584', PHP: '#777bb4', Vue: '#41b883', Dockerfile: '#6a8fc7', PowerShell: '#4a8fd6',
};

export function languagesCard(data) {
  const entries = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, b]) => s + b, 0);
  const top = entries.slice(0, 4);
  const rows = top.map(([lang, bytes]) => (y) => {
    const pct = (bytes / total) * 100;
    const c = LANG_COLORS[lang] || color.accent;
    return [
      `<text x="36" y="${y}" class="mono" font-size="13" xml:space="preserve"><tspan fill="${color.tag}">${esc(lang.toLowerCase())}</tspan><tspan fill="${color.muted}">: </tspan><tspan fill="${color.value}">${num(pct, 1)}%</tspan><tspan fill="${color.muted}">;</tspan></text>`,
      `<rect x="240" y="${y - 8}" width="140" height="6" rx="3" fill="${levels[0]}"/>`,
      `<rect x="240" y="${y - 8}" width="${num(Math.max(3, (140 * pct) / 100))}" height="6" rx="3" fill="${c}"/>`,
    ].join('');
  });
  const desc = top.length
    ? `Languages across public repositories: ${top.map(([l, b]) => `${l} ${num((b / total) * 100, 1)}%`).join(', ')}`
    : 'Languages: no public code repositories yet';
  return ruleCard({
    title: desc,
    tabs: [{ label: 'Sources', active: true }, { label: 'Coverage' }],
    selector: '#languages',
    rows,
    footer: `by bytes · public repos · ${data.asOf}`,
    empty: ['/* no public code repositories yet */', '/* languages appear here as projects */', '/* are published */'],
  });
}

// ------------------------------------------------------------- calendar

export function calendar(data, { compact = false } = {}) {
  const weeks = compact ? 22 : 53;
  const pitch = compact ? 15 : 14;
  const cell = compact ? 12 : 11;
  const W = compact ? 400 : 840;
  const H = 214;
  const grid = toGrid(data.calendar, { weeks });
  const x0 = compact ? 44 : Math.round((W - grid.cols * pitch + (pitch - cell)) / 2) + 12;
  const y0 = 92;
  const total = data.stats.contributionsLastYear;
  const shown = grid.cells.reduce((s, c) => s + c.count, 0);

  const out = [
    `<defs><clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath></defs>`,
    frame(W, H),
    `<g clip-path="url(#clip)">`,
    tabStrip(W, [{ label: 'Activity', active: true }, { label: 'Timeline' }]),
    `</g>`,
    `<text x="20" y="62" class="sans" font-size="13" fill="${color.text}"><tspan font-weight="600">${formatInt(compact ? shown : total)}</tspan><tspan fill="${color.muted}"> contribution${(compact ? shown : total) === 1 ? '' : 's'} ${compact ? `in the last ${weeks} weeks` : 'in the last year'}</tspan></text>`,
  ];
  for (const m of grid.months) {
    out.push(`<text x="${x0 + m.col * pitch}" y="${y0 - 8}" class="mono" font-size="10" fill="${color.muted}">${m.label}</text>`);
  }
  for (const [row, label] of [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]) {
    out.push(`<text x="${x0 - 8}" y="${y0 + row * pitch + cell - 2}" text-anchor="end" class="mono" font-size="9" fill="${color.dim}">${label}</text>`);
  }
  for (const c of grid.cells) {
    const tip = `${c.count} contribution${c.count === 1 ? '' : 's'} on ${c.date}`;
    out.push(`<rect x="${x0 + c.col * pitch}" y="${y0 + c.row * pitch}" width="${cell}" height="${cell}" rx="2" fill="${levels[c.level]}"><title>${tip}</title></rect>`);
  }
  // legend
  const ly = H - 22;
  const lx = W - 20 - 5 * (cell + 3) - 34;
  out.push(`<text x="${lx - 6}" y="${ly + cell - 2}" text-anchor="end" class="mono" font-size="10" fill="${color.dim}">less</text>`);
  levels.forEach((c, i) => out.push(`<rect x="${lx + i * (cell + 3)}" y="${ly}" width="${cell}" height="${cell}" rx="2" fill="${c}"/>`));
  out.push(`<text x="${lx + 5 * (cell + 3) + 3}" y="${ly + cell - 2}" class="mono" font-size="10" fill="${color.dim}">more</text>`);
  out.push(`<text x="20" y="${ly + cell - 2}" class="mono" font-size="10" fill="${color.dim}">${esc(`as of ${data.asOf}`)}</text>`);

  return svgDoc({
    width: W,
    height: H,
    title: `Contribution calendar: ${total} contributions in the last year`,
    body: out.join('\n'),
  });
}
