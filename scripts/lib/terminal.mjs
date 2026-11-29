// Neofetch-style terminal card: ASCII art, "Key: value" info, live GitHub
// numbers, a palette strip and a prompt that types the configured phrases.
//
// Typing is pure CSS (no SMIL, no script): each phrase is drawn on a fixed
// monospace grid (textLength), hidden by a background-coloured cover that slides
// right in steps(). Reduced motion shows the first phrase, fully typed.

import { color, levels, pacman as pal } from './theme.mjs';
import { esc, num, formatInt, svgDoc } from './svg.mjs';
import { globeFrames } from './globe.mjs';

const GLOBE_FRAMES = 30;
const GLOBE_SECONDS = 7.5; // one full turn

const TYPE_S = 0.055; // per character
const DELETE_S = 0.025;
const HOLD_S = 1.9;
const GAP_S = 0.35;
const INTRO_ART_STEP = 0.022; // seconds between ASCII rows (top-down reveal)
const INTRO_LINE_STEP = 0.08; // seconds between info lines
const INTRO_LINE_START = 0.35;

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

/** Live GitHub lines; hidden while the account is inactive (see profile.githubStats). */
export function liveEntries(data, profile = {}) {
  const mode = profile.githubStats ?? 'auto';
  if (mode === 'never' || (mode === 'auto' && !(data.stats.contributionsLastYear > 0))) return [];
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

export function terminalCard(data, profile, art, { compact = false, ramp = '' } = {}) {
  const W = compact ? 420 : 840;
  const bar = 34;
  // `art` is either an array of text lines or { globe: mask } for the rotating Earth.
  const isGlobe = Boolean(art && art.globe);
  const A = isGlobe
    ? compact ? { fs: 8, cw: 4.8, lh: 8.8 } : { fs: 10, cw: 6, lh: 11 }
    : compact ? { fs: 5.4, cw: 3.24, lh: 5.9 } : { fs: 6, cw: 3.6, lh: 6.6 };
  const globe = isGlobe ? globeFrames(art.globe, { cols: 50, cw: A.cw, lh: A.lh, frames: GLOBE_FRAMES }) : null;
  const artLines = isGlobe ? globe.frames[0].chars : trimArt(art);
  const artCols = Math.max(...artLines.map((l) => l.length));

  // ---- geometry
  const I = compact ? { fs: 11, cw: 6.6, lh: 18 } : { fs: 12, cw: 7.2, lh: 20 };
  const P = compact ? { fs: 11.5, cw: 6.9 } : { fs: 13, cw: 7.8 };
  const artW = artCols * A.cw;
  const artH = artLines.length * A.lh;
  const artX = compact ? (W - artW) / 2 : 24;
  const artY = bar + 22;
  const infoX = compact ? 18 : Math.round(artX + artW + 30);
  const infoTop = compact ? artY + artH + 34 : bar + 40;
  const maxCols = Math.floor((W - infoX - 18) / I.cw);

  const entries = [...profile.info, ...liveEntries(data, profile)];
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
  // Opening: everything drops in from the top, row by row, once. Typing starts after.
  const artRows = artLines.length;
  const infoCount = lines.length + 3; // title, lines, swatches, prompt
  const introEnd = Math.max(artRows * INTRO_ART_STEP, INTRO_LINE_START + infoCount * INTRO_LINE_STEP) + 0.5;
  const d = (sec) => ` style="animation-delay:${num(sec, 3)}s"`;
  const css = [
    `.cur{animation:blink 1s steps(1) infinite}`,
    `@keyframes blink{50%{opacity:0}}`,
    `@keyframes drop{from{opacity:0;transform:translateY(-9px)}to{opacity:1;transform:translateY(0)}}`,
    `.in{animation:drop .45s cubic-bezier(.2,.7,.3,1) both}`,
    `.art text{white-space:pre}`,
  ];
  if (isGlobe) {
    const step = num(100 / GLOBE_FRAMES, 3);
    css.push(
      `@keyframes gf{0%,${step}%{opacity:1}${num(Number(step) + 0.001, 3)}%,100%{opacity:0}}`,
      `.gf{opacity:0;animation:gf ${GLOBE_SECONDS}s step-end infinite}`,
      `.gf0{opacity:1}`,
      `.L{fill:${color.string}}.l{fill:#6f8f4e}.O{fill:${color.accent};fill-opacity:.75}.o{fill:#2c4f82}`,
    );
  }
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
      `.v${i}{animation:v${i} ${num(total, 3)}s linear ${num(introEnd, 3)}s infinite backwards}`,
      `.c${i}{animation:c${i} ${num(total, 3)}s linear ${num(introEnd, 3)}s infinite backwards}`,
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

  if (isGlobe) b.push(renderGlobe(globe, { x: artX, y: artY, A }));
  // ASCII art, each line pinned to the grid so every font lines up.
  if (!isGlobe) b.push(`<g class="mono art" font-size="${A.fs}" fill="${color.attr}" xml:space="preserve">`);
  if (!isGlobe) artLines.forEach((line, r) => {
    const lead = line.length - line.trimStart().length;
    const body = line.trimStart();
    if (!body) return;
    b.push(`<text class="in" xml:space="preserve"${d(r * INTRO_ART_STEP)} x="${num(artX + lead * A.cw)}" y="${num(artY + (r + 1) * A.lh)}" textLength="${num(body.length * A.cw)}" lengthAdjust="spacingAndGlyphs">${toneSpans(body, ramp)}</text>`);
  });
  if (!isGlobe) b.push(`</g>`);

  // Info column
  const user = `${profile.handle}@github`;
  b.push(
    `<text${d(INTRO_LINE_START)} x="${infoX}" y="${titleY}" class="mono in" font-size="${I.fs + 3}" font-weight="700" fill="${color.accent}">${esc(user)}</text>`,
    `<rect class="in"${d(INTRO_LINE_START)} x="${infoX}" y="${titleY + 8}" width="${num(user.length * (I.fs + 3) * 0.6)}" height="1.5" fill="${color.accent}"/>`,
  );
  lines.forEach((l, i) => {
    const y = firstLineY + i * I.lh;
    const x = infoX + (l.indent ? (l.indent + 0) * I.cw : 0);
    const key = l.key ? `<tspan fill="${color.text}" font-weight="700">${esc(l.key)}</tspan><tspan fill="${color.muted}">: </tspan>` : '';
    const isLive = l.key.startsWith('GitHub.') || (!l.key && lines.slice(0, i).reverse().find((p) => p.key)?.key.startsWith('GitHub.'));
    b.push(`<text${d(INTRO_LINE_START + (i + 1) * INTRO_LINE_STEP)} x="${num(x)}" y="${y}" class="mono in" font-size="${I.fs}" xml:space="preserve">${key}<tspan fill="${isLive ? color.value : color.tag}">${esc(l.value)}</tspan></text>`);
  });

  // Palette strip (neofetch style) from the profile's own colours.
  const sw = [levels[0], pal.ghosts[0], color.string, pal.body, color.accent, '#a98bff', pal.ghosts[2], color.text];
  const swDelay = INTRO_LINE_START + (lines.length + 1) * INTRO_LINE_STEP;
  sw.forEach((c, i) => b.push(`<rect class="in"${d(swDelay + i * 0.04)} x="${infoX + i * 20}" y="${swatchY}" width="14" height="14" rx="2" fill="${c}"${i === 0 ? ` stroke="${color.border}"` : ''}/>`));

  // Prompt
  b.push(
    `<text${d(swDelay + 0.2)} x="22" y="${promptY}" class="mono in" font-size="${P.fs - 1}" xml:space="preserve"><tspan fill="${color.accent}">┌──(</tspan><tspan fill="${color.tag}" font-weight="700">${esc(user)}</tspan><tspan fill="${color.accent}">)-[</tspan><tspan fill="${color.text}">~</tspan><tspan fill="${color.accent}">]</tspan></text>`,
    `<text${d(swDelay + 0.28)} x="22" y="${promptY + 22}" class="mono in" font-size="${P.fs}" fill="${color.accent}" xml:space="preserve">${esc(promptPrefix)}</text>`,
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
    desc: [...profile.info, ...liveEntries(data, profile)].map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('. '),
    css: css.join('\n'),
    body: b.join('\n'),
  });
}

const TONES = [0.3, 0.5, 0.7, 0.88, 1];

/** Split a line of art into runs of equal brightness (tspans with fill-opacity). */
export function toneSpans(line, ramp) {
  if (!ramp) return esc(line);
  const level = (ch) => {
    const i = ramp.indexOf(ch);
    return i <= 0 ? (ch === ' ' ? -1 : TONES.length - 1) : Math.round((i / (ramp.length - 1)) * (TONES.length - 1));
  };
  let out = '';
  let run = '';
  let cur = null;
  const flush = () => {
    if (!run) return;
    out += cur < 0 ? esc(run) : `<tspan fill-opacity="${TONES[cur]}">${esc(run)}</tspan>`;
    run = '';
  };
  for (const ch of line) {
    const l = level(ch);
    if (l !== cur) {
      flush();
      cur = l;
    }
    run += ch;
  }
  flush();
  return out;
}

/** Rotating Earth: one group per frame, shown in turn by a shared step keyframe. */
function renderGlobe(globe, { x, y, A }) {
  const dt = GLOBE_SECONDS / globe.frames.length;
  const R = (globe.cols * A.cw) / 2;
  const cx = x + R;
  const cy = y + (globe.rows * A.lh) / 2 + A.lh * 0.25;
  const out = [
    `<g class="in">`,
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(R + 4)}" fill="none" stroke="${color.accent}" stroke-opacity=".18" stroke-width="6"/>`,
    `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(R + 1.5)}" fill="none" stroke="${color.accent}" stroke-opacity=".35"/>`,
    `<g class="mono art" font-size="${A.fs}">`,
  ];
  globe.frames.forEach((frame, k) => {
    out.push(`<g class="gf${k === 0 ? ' gf0' : ''}"${k ? ` style="animation-delay:${num(k * dt, 3)}s"` : ''}>`);
    frame.chars.forEach((line, r) => {
      const lead = line.length - line.trimStart().length;
      const body = line.trimEnd().slice(lead);
      if (!body) return;
      const cls = frame.classes[r].slice(lead, lead + body.length);
      let spans = '';
      let i = 0;
      while (i < body.length) {
        let j = i;
        while (j < body.length && cls[j] === cls[i]) j++;
        const run = esc(body.slice(i, j));
        spans += cls[i] === ' ' ? run : `<tspan class="${cls[i]}">${run}</tspan>`;
        i = j;
      }
      out.push(`<text xml:space="preserve" x="${num(x + lead * A.cw)}" y="${num(y + (r + 1) * A.lh)}" textLength="${num(body.length * A.cw)}" lengthAdjust="spacingAndGlyphs">${spans}</text>`);
    });
    out.push('</g>');
  });
  out.push('</g>', '</g>');
  return out.join('\n');
}

function trimArt(art) {
  const lines = [...art];
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  return lines;
}
