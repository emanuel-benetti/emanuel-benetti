import { color, font } from './theme.mjs';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for safe use in SVG/XML text nodes and attributes. */
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

/** Round to at most `d` decimals and drop trailing zeros (keeps SVGs small and deterministic). */
export function num(value, d = 2) {
  const f = 10 ** d;
  return String(Math.round(value * f) / f);
}

export function formatInt(n) {
  return Number(n).toLocaleString('en-US');
}

/**
 * Wrap content in a root <svg>. `title` + `desc` give screen readers context
 * even though GitHub also uses the <img alt>.
 */
export function svgDoc({ width, height, title, desc = '', css = '', body }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">`,
    `<title id="t">${esc(title)}</title>`,
    `<desc id="d">${esc(desc || title)}</desc>`,
    `<style>`,
    `.sans{font-family:${font.sans}}`,
    `.mono{font-family:${font.mono}}`,
    css,
    `</style>`,
    body,
    `</svg>`,
    '',
  ].join('\n');
}

/** Rounded charcoal card with a hairline border. */
export function frame(width, height, r = 10) {
  return `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${r}" fill="${color.bg}" stroke="${color.border}"/>`;
}

/**
 * DevTools-like tab strip along the top of a card.
 * tabs: [{ label, active }]
 */
export function tabStrip(width, tabs, { height = 34, r = 10, x0 = 46 } = {}) {
  const parts = [
    // top bar with rounded top corners only
    `<path d="M0.5 ${height} V${r + 0.5} A${r - 0.5} ${r - 0.5} 0 0 1 ${r} 0.5 H${width - r} A${r - 0.5} ${r - 0.5} 0 0 1 ${width - 0.5} ${r + 0.5} V${height} Z" fill="${color.toolbar}"/>`,
    `<line x1="0.5" y1="${height + 0.5}" x2="${width - 0.5}" y2="${height + 0.5}" stroke="${color.border}"/>`,
    // inspect (select element) icon
    `<g transform="translate(16 ${height / 2 - 7})" fill="none" stroke="${color.accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">`,
    `<path d="M9 1 H2.5 A1.5 1.5 0 0 0 1 2.5 V9.5 A1.5 1.5 0 0 0 2.5 11 H5"/>`,
    `<path d="M7 6 L13.5 8.6 L10.6 9.7 L9.5 12.6 Z" fill="${color.accent}"/>`,
    `</g>`,
  ];
  let x = x0;
  for (const tab of tabs) {
    const w = tab.label.length * 7 + 22;
    if (tab.active) {
      parts.push(`<rect x="${x}" y="${height - 2}" width="${w}" height="2" fill="${color.accent}"/>`);
    }
    parts.push(
      `<text x="${x + w / 2}" y="${height / 2 + 4}" text-anchor="middle" class="sans" font-size="12" fill="${tab.active ? color.text : color.muted}">${esc(tab.label)}</text>`,
    );
    x += w;
  }
  // kebab menu on the right
  for (let i = 0; i < 3; i++) {
    parts.push(`<circle cx="${width - 18}" cy="${height / 2 - 4 + i * 4}" r="1.2" fill="${color.muted}"/>`);
  }
  return parts.join('\n');
}
