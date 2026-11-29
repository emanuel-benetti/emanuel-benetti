// Neofetch-style terminal card: ASCII art, "Key: value" info, live GitHub
// numbers, a palette strip and a prompt that types the configured phrases.
//
// Typing is pure CSS (no SMIL, no script): each phrase is drawn on a fixed
// monospace grid (textLength), hidden by a background-coloured cover that slides
// right in steps(). Reduced motion shows the first phrase, fully typed.

import { color, levels, pacman as pal } from './theme.mjs';
import { esc, num, formatInt, svgDoc } from './svg.mjs';

const TYPE_S = 0.055; // per character
const DELETE_S = 0.025;
const HOLD_S = 1.9;
const GAP_S = 0.35;

/** Wrap "Key: value" into lines of at most `max` columns, indenting continuations. */
export function wrapEntry(key, value, max) {
  const text = Array.isArray(value) ? value.join(', ') : String(value);
  const head = `${key}: `;
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const limit = max - (lines.length === 0 ? head.length : 2);
    if (cur && (cur + ' ' + w).length > limit) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines.map((l, i) => (i === 0 ? { key, value: l } : { key: '', value: l, indent: 2 }));
}

function liveEntries(data) {
  const s = data.stats;
  const langs = Object.entries(data.languages || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([l]) => l.toLowerCase());
  return [
    ['GitHub.Repos', formatInt(s.publicRepos)],
    ['GitHub.Commits', `${formatInt(s.publicCommits)} (public)`],
    ['GitHub.Contributions', `${formatInt(s.contributionsAllTime)} total · ${formatInt(s.contributionsLastYear)} last year`],
    ['GitHub.Languages', langs.length ? langs.join(', ') : 'none yet'],
  ];
}

/** Timeline of the typing loop: [{ start, typed, held, deleted, end }] in seconds. */
export function typingTimeline(phrases) {
  let t = 0;
  const out = [];
  for (const p of phrases) {
    const start = t;
    const typed = start + p.length * TYPE_S;
    const held = typed + HOLD_S;
    const deleted = held + p.length * DELETE_S;
    const end = deleted + GAP_S;
    out.push({ start, typed, held, deleted, end, n: p.length });
    t = end;
  }
  return { slots: out, total: t };
}

export function terminalCard(data, profile, art, { compact = false } = {}) {
  const W = compact ? 420 : 840;
  const bar = 34;
  const artLines = trimArt(art);
  const artCols = Math.max(...artLines.map((l) => l.length));

  // ---- geometry
  const A = compact ? { fs: 5.4, cw: 3.24, lh: 5.9 } : { fs: 6, cw: 3.6, lh: 6.6 };
  const I = compact ? { fs: 11, cw: 6.6, lh: 18 } : { fs: 12, cw: 7.2, lh: 20 };
  const P = compact ? { fs: 11.5, cw: 6.9 } : { fs: 13, cw: 7.8 };
  const artW = artCols * A.cw;
  const artH = artLines.length * A.lh;
  const artX = compact ? (W - artW) / 2 : 24;
  const artY = bar + 22;
  const infoX = compact ? 18 : Math.round(artX + artW + 30);
  const infoTop = compact ? artY + artH + 34 : bar + 40;
  const maxCols = Math.floor((W - infoX - 18) / I.cw);

  const entries = [...profile.info, ...liveEntries(data)];
  const lines = entries.flatMap(([k, v]) => wrapEntry(k, v, maxCols));

  const titleY = infoTop;
  const firstLineY = titleY + 34;
  const lastLineY = firstLineY + (lines.length - 1) * I.lh;
  const swatchY = lastLineY + 20;
  const contentBottom = Math.max(swatchY + 14, compact ? 0 : artY + artH);
  const promptY = contentBottom + 40;
  const H = promptY + 22 + 26;

  // ---- typing CSS
  const { slots, total } = typingTimeline(profile.phrases);
  const pct = (s) => num((s / total) * 100, 3);
  const promptPrefix = '└─$ ';
  const phraseX = 22 + promptPrefix.length * P.cw;
  const css = [
    `.cur{animation:blink 1s steps(1) infinite}`,
    `@keyframes blink{50%{opacity:0}}`,
  ];
  slots.forEach((s, i) => {
    const w = num(s.n * P.cw);
    // Hard on/off switches (paired keyframes), never a fade between phrases.
    const a = Number(pct(s.start));
    const e = Number(pct(s.end));
    const vis =
      s.start === 0
        ? [`0%,${e}%{opacity:1}`, `${num(Math.min(100, e + 0.01), 3)}%,100%{opacity:0}`]
        : [`0%,${num(a - 0.01, 3)}%{opacity:0}`, `${a}%,${e}%{opacity:1}`, `${num(Math.min(100, e + 0.01), 3)}%,100%{opacity:0}`];
    css.push(
      `@keyframes v${i}{${vis.join('')}}`,
      `@keyframes c${i}{0%,${pct(s.start)}%{transform:translateX(0);animation-timing-function:steps(${s.n},end)}` +
        `${pct(s.typed)}%,${pct(s.held)}%{transform:translateX(${w}px);animation-timing-function:steps(${s.n},end)}` +
        `${pct(s.deleted)}%,100%{transform:translateX(0)}}`,
      `.v${i}{animation:v${i} ${num(total, 3)}s linear infinite}`,
      `.c${i}{animation:c${i} ${num(total, 3)}s linear infinite}`,
    );
  });
  css.push('@media (prefers-reduced-motion: reduce){*{animation:none!important}}');

  // ---- body
  const b = [];
  b.push(
    `<defs><clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath></defs>`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${color.bg}"/>`,
    `<g clip-path="url(#clip)">`,
    `<rect x="0" y="0" width="${W}" height="${bar}" fill="${color.toolbar}"/>`,
    `<line x1="0" y1="${bar + 0.5}" x2="${W}" y2="${bar + 0.5}" stroke="${color.border}"/>`,
    `<circle cx="20" cy="${bar / 2}" r="5.5" fill="#ff5f57"/><circle cx="38" cy="${bar / 2}" r="5.5" fill="#febc2e"/><circle cx="56" cy="${bar / 2}" r="5.5" fill="#28c840"/>`,
    `<text x="${W / 2}" y="${bar / 2 + 4}" text-anchor="middle" class="mono" font-size="11" fill="${color.muted}">${esc(`${profile.handle}@github: ~`)}</text>`,
    `</g>`,
  );

  // ASCII art, each line pinned to the grid so every font lines up.
  b.push(`<g class="mono" font-size="${A.fs}" fill="${color.attr}" xml:space="preserve">`);
  artLines.forEach((line, r) => {
    const lead = line.length - line.trimStart().length;
    const body = line.trimStart();
    if (!body) return;
    b.push(`<text x="${num(artX + lead * A.cw)}" y="${num(artY + (r + 1) * A.lh)}" textLength="${num(body.length * A.cw)}" lengthAdjust="spacingAndGlyphs">${esc(body)}</text>`);
  });
  b.push(`</g>`);

  // Info column
  const user = `${profile.handle}@github`;
  b.push(
    `<text x="${infoX}" y="${titleY}" class="mono" font-size="${I.fs + 3}" font-weight="700" fill="${color.accent}">${esc(user)}</text>`,
    `<rect x="${infoX}" y="${titleY + 8}" width="${num(user.length * (I.fs + 3) * 0.6)}" height="1.5" fill="${color.accent}"/>`,
  );
  lines.forEach((l, i) => {
    const y = firstLineY + i * I.lh;
    const x = infoX + (l.indent ? (l.indent + 0) * I.cw : 0);
    const key = l.key ? `<tspan fill="${color.text}" font-weight="700">${esc(l.key)}</tspan><tspan fill="${color.muted}">: </tspan>` : '';
    const isLive = l.key.startsWith('GitHub.') || (!l.key && lines.slice(0, i).reverse().find((p) => p.key)?.key.startsWith('GitHub.'));
    b.push(`<text x="${num(x)}" y="${y}" class="mono" font-size="${I.fs}" xml:space="preserve">${key}<tspan fill="${isLive ? color.value : color.tag}">${esc(l.value)}</tspan></text>`);
  });

  // Palette strip (neofetch style) from the profile's own colours.
  const sw = [levels[0], pal.ghosts[0], color.string, pal.body, color.accent, '#a98bff', pal.ghosts[2], color.text];
  sw.forEach((c, i) => b.push(`<rect x="${infoX + i * 20}" y="${swatchY}" width="14" height="14" rx="2" fill="${c}"${i === 0 ? ` stroke="${color.border}"` : ''}/>`));

  // Prompt
  b.push(
    `<text x="22" y="${promptY}" class="mono" font-size="${P.fs - 1}" xml:space="preserve"><tspan fill="${color.accent}">┌──(</tspan><tspan fill="${color.tag}" font-weight="700">${esc(user)}</tspan><tspan fill="${color.accent}">)-[</tspan><tspan fill="${color.text}">~</tspan><tspan fill="${color.accent}">]</tspan></text>`,
    `<text x="22" y="${promptY + 22}" class="mono" font-size="${P.fs}" fill="${color.accent}" xml:space="preserve">${esc(promptPrefix)}</text>`,
  );
  const py = promptY + 22;
  profile.phrases.forEach((phrase, i) => {
    const w = phrase.length * P.cw;
    const still = i === 0; // reduced-motion frame: first phrase, fully typed
    b.push(
      `<g class="v${i}"${still ? '' : ' opacity="0"'}>`,
      `<text x="${num(phraseX)}" y="${py}" class="mono" font-size="${P.fs}" fill="${color.text}" textLength="${num(w)}" lengthAdjust="spacing">${esc(phrase)}</text>`,
      `<g class="c${i}"${still ? ` transform="translate(${num(w)} 0)"` : ''}>`,
      `<rect x="${num(phraseX - 1)}" y="${py - P.fs}" width="${num(w + 14)}" height="${P.fs + 6}" fill="${color.bg}"/>`,
      `<rect class="cur" x="${num(phraseX + 1)}" y="${py - P.fs + 1}" width="${num(P.cw * 0.9)}" height="${P.fs + 2}" fill="${color.accent}" opacity="0.85"/>`,
      `</g>`,
      `</g>`,
    );
  });

  b.push(`<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="${color.border}"/>`);

  return svgDoc({
    width: W,
    height: H,
    title: `${profile.name} — terminal profile card`,
    desc: [...profile.info, ...liveEntries(data)].map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('. '),
    css: css.join('\n'),
    body: b.join('\n'),
  });
}

function trimArt(art) {
  const lines = [...art];
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  return lines;
}
