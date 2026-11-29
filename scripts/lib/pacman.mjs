// Pac-Man over the real contribution calendar.
//
// Board  = the actual calendar grid (one week per column, one weekday per row).
// Pellet = every real day on the calendar.
// Power pellet = a day that has contributions (coloured by its real level);
//                eating one turns the four ghosts "frightened" for a moment.
//
// Rendering constraints (GitHub shows README SVGs through <img>, via its camo proxy):
//   - no <script>, no external resources, no fonts -> pure SVG + inline <style>
//   - animation uses CSS @keyframes on `transform`/`opacity`, the approach that is
//     proven inside GitHub's image sandbox (it is what Platane/snk ships); no SMIL
//     needed, so nothing depends on animateMotion support.
//   - prefers-reduced-motion stops everything; elements then sit at their static
//     `transform` attributes, which form a sensible still frame.

import { color, levels, pacman as pal } from './theme.mjs';
import { esc, num, formatInt, svgDoc, frame, tabStrip } from './svg.mjs';
import { toGrid } from './grid.mjs';

const ROWS = 7;

const PRESETS = {
  full: { weeks: 53, pitch: 14, cell: 11, width: 840, speed: 18, label: 'last 12 months' },
  compact: { weeks: 22, pitch: 15, cell: 12, width: 400, speed: 12, label: 'last 22 weeks' },
};

const GHOST_LAGS = [4.5, 7, 9.5, 12]; // distance behind Pac-Man, in cells
const FRIGHT_SECONDS = 2.6;
const BLINK_SECONDS = 0.8;

/**
 * Serpentine route over the board: row 0 left->right, row 1 right->left, ...
 * entering through a tunnel on the left and leaving through one on the right,
 * so the loop is seamless (both tunnel mouths are outside the clip area).
 * Returns segments in grid units.
 */
export function buildRoute(cols) {
  const pts = [{ x: -1.5, y: 0 }];
  for (let r = 0; r < ROWS; r++) {
    const end = r % 2 === 0 ? cols - 1 : 0;
    pts.push({ x: end, y: r });
    if (r < ROWS - 1) pts.push({ x: end, y: r + 1 });
  }
  // ROWS is odd, so the last row runs left->right: exit through the right tunnel.
  pts.push({ x: cols + 1.5, y: ROWS - 1 });

  const segments = [];
  let dist = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    if (len === 0) continue;
    const dir = b.x > a.x ? 'right' : b.x < a.x ? 'left' : b.y > a.y ? 'down' : 'up';
    segments.push({ from: a, to: b, start: dist, len, dir });
    dist += len;
  }
  return { segments, length: dist, cols };
}

/** Position (grid units) and heading after travelling `d` cells along the route. */
export function positionAt(route, d) {
  const L = route.length;
  let s = ((d % L) + L) % L;
  for (const seg of route.segments) {
    if (s <= seg.start + seg.len) {
      const k = (s - seg.start) / seg.len;
      return { x: seg.from.x + (seg.to.x - seg.from.x) * k, y: seg.from.y + (seg.to.y - seg.from.y) * k, dir: seg.dir };
    }
  }
  const last = route.segments[route.segments.length - 1];
  return { ...last.to, dir: last.dir };
}

/** Distance along the route at which Pac-Man's centre reaches each cell centre. */
export function arrivalDistances(route) {
  const at = new Map();
  for (const seg of route.segments) {
    // Walk the integer cell centres covered by the segment (segments may start
    // at fractional tunnel coordinates such as x = -1.5).
    const horizontal = seg.from.y === seg.to.y;
    const a = horizontal ? seg.from.x : seg.from.y;
    const b = horizontal ? seg.to.x : seg.to.y;
    const dir = Math.sign(b - a);
    for (let v = dir > 0 ? Math.ceil(a) : Math.floor(a); dir > 0 ? v <= b : v >= b; v += dir) {
      const [cx, cy] = horizontal ? [v, seg.from.y] : [seg.from.x, v];
      if (cx < 0 || cx >= route.cols || cy < 0 || cy >= ROWS) continue; // tunnel
      const key = `${cx},${cy}`;
      if (!at.has(key)) at.set(key, seg.start + Math.abs(v - a));
    }
  }
  return at;
}

/** Small deterministic PRNG so the maze is stable between runs (no daily churn). */
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Maze walls in the gaps between rows. They never block the route: Pac-Man only
 * moves horizontally inside rows, and vertically at the turn column of each gap,
 * which is kept clear (plus one column of margin).
 * Returns [{ gap, from, to }] in grid columns; gap g lies between rows g and g+1.
 */
export function mazeWalls(cols, seed = 1) {
  const rnd = prng(seed);
  const walls = [];
  for (let g = 0; g < ROWS - 1; g++) {
    const turn = g % 2 === 0 ? cols - 1 : 0;
    let c = 1 + Math.floor(rnd() * 3);
    while (c < cols - 1) {
      const len = 2 + Math.floor(rnd() * 5);
      const from = c;
      const to = Math.min(c + len, cols - 1);
      if (to - from >= 2 && Math.abs(turn - from) > 1 && Math.abs(turn - to) > 1 && !(turn > from && turn < to)) {
        walls.push({ gap: g, from, to });
      }
      c = to + 2 + Math.floor(rnd() * 4);
    }
  }
  return walls;
}

/** Merge frightened windows and turn them into opacity keyframe stops (0..1 of the loop). */
export function frightStops(eatTimes, T) {
  const windows = [];
  for (const t of [...eatTimes].sort((a, b) => a - b)) {
    const end = Math.min(t + FRIGHT_SECONDS, T);
    const last = windows[windows.length - 1];
    if (last && t <= last.end) last.end = Math.max(last.end, end);
    else windows.push({ start: t, end });
  }
  const stops = [[0, 0]];
  for (const w of windows) {
    stops.push([w.start, 0], [w.start + 0.001, 1]);
    const blinkFrom = Math.max(w.start, w.end - BLINK_SECONDS);
    let on = true;
    for (let t = blinkFrom; t < w.end; t += 0.2) {
      stops.push([t, on ? 1 : 0.15]);
      on = !on;
    }
    stops.push([w.end, 1], [Math.min(w.end + 0.001, T), 0]);
  }
  stops.push([T, 0]);
  return { windows, stops: stops.map(([t, o]) => [Math.min(100, (t / T) * 100), o]) };
}

// ------------------------------------------------------------------ drawing

function pacShape(r) {
  // Two half discs that rotate apart = chomping mouth facing +x.
  return [
    `<path class="jt" transform="rotate(-30)" d="M${-r} 0 A${r} ${r} 0 0 1 ${r} 0 Z" fill="${pal.body}"/>`,
    `<path class="jb" transform="rotate(30)" d="M${-r} 0 A${r} ${r} 0 0 0 ${r} 0 Z" fill="${pal.body}"/>`,
  ].join('');
}

function ghostBody(r, fill, cls = '') {
  const w = r;
  const a = `M${-w} ${w} V0 A${w} ${w} 0 0 1 ${w} 0 V${w} L${num(w * 0.66)} ${num(w * 0.66)} L${num(w * 0.33)} ${w} L0 ${num(w * 0.66)} L${num(-w * 0.33)} ${w} L${num(-w * 0.66)} ${num(w * 0.66)} Z`;
  const b = `M${-w} ${num(w * 0.82)} V0 A${w} ${w} 0 0 1 ${w} 0 V${num(w * 0.82)} L${num(w * 0.82)} ${w} L${num(w * 0.5)} ${num(w * 0.7)} L${num(w * 0.16)} ${w} L${num(-w * 0.16)} ${num(w * 0.7)} L${num(-w * 0.5)} ${w} L${num(-w * 0.82)} ${num(w * 0.7)} Z`;
  return `<g class="${cls}"><path class="sa" d="${a}" fill="${fill}"/><path class="sb" d="${b}" fill="${fill}"/></g>`;
}

function ghostShape(r, i, hasFright, still) {
  const eyeX = num(r * 0.38);
  const eyeY = num(-r * 0.15);
  const pupilShift = still.dir === 'left' ? -1 : still.dir === 'right' ? 1 : 0;
  const pupilDown = still.dir === 'down' ? 1 : 0;
  const parts = [
    ghostBody(r, pal.ghosts[i]),
    `<ellipse cx="-${eyeX}" cy="${eyeY}" rx="${num(r * 0.3)}" ry="${num(r * 0.36)}" fill="${pal.eye}"/>`,
    `<ellipse cx="${eyeX}" cy="${eyeY}" rx="${num(r * 0.3)}" ry="${num(r * 0.36)}" fill="${pal.eye}"/>`,
    `<g class="gd g${i}" transform="translate(${num(pupilShift * r * 0.14)} ${num(pupilDown * r * 0.14)})">`,
    `<circle cx="-${eyeX}" cy="${eyeY}" r="${num(r * 0.16)}" fill="${pal.pupil}"/>`,
    `<circle cx="${eyeX}" cy="${eyeY}" r="${num(r * 0.16)}" fill="${pal.pupil}"/>`,
    `</g>`,
  ];
  if (hasFright) {
    parts.push(
      `<g class="fr">`,
      ghostBody(r, pal.frightened),
      `<circle cx="-${eyeX}" cy="${eyeY}" r="${num(r * 0.15)}" fill="#ffd9e3"/>`,
      `<circle cx="${eyeX}" cy="${eyeY}" r="${num(r * 0.15)}" fill="#ffd9e3"/>`,
      `<path d="M${-r * 0.6} ${num(r * 0.45)} l${num(r * 0.3)} -${num(r * 0.2)} l${num(r * 0.3)} ${num(r * 0.2)} l${num(r * 0.3)} -${num(r * 0.2)} l${num(r * 0.3)} ${num(r * 0.2)}" fill="none" stroke="#ffd9e3" stroke-width="0.9"/>`,
      `</g>`,
    );
  }
  return parts.join('');
}

const HEADING = { right: 'none', left: 'scale(-1,1)', down: 'rotate(90deg)', up: 'rotate(-90deg)' };
const HEADING_ATTR = { right: '', left: 'scale(-1 1)', down: 'rotate(90)', up: 'rotate(-90)' };

/**
 * @param data profile snapshot (needs .calendar and .stats)
 * @param {{ compact?: boolean, animated?: boolean }} opts
 */
export function pacmanBoard(data, { compact = false, animated = true } = {}) {
  const P = compact ? PRESETS.compact : PRESETS.full;
  const grid = toGrid(data.calendar, { weeks: P.weeks });
  const cols = Math.max(grid.cols, 1);
  const W = P.width;
  const H = 222;
  const p = P.pitch;
  const s = P.cell;
  const x0 = compact ? 30 : Math.round((W - cols * p + (p - s)) / 2);
  const y0 = 82;
  const cx = (gx) => x0 + gx * p + s / 2;
  const cy = (gy) => y0 + gy * p + s / 2;

  const route = buildRoute(cols);
  const T = route.length / P.speed; // seconds per loop
  const arrive = arrivalDistances(route);
  const pct = (sec) => num((sec / T) * 100, 3);

  // Still frame (used when motion is off): Pac-Man mid-board on row 3, heading left.
  const stillDist = route.segments.find((g) => g.from.y === 3 && g.dir === 'left').start + Math.round(cols * 0.35);
  const stillPac = positionAt(route, stillDist);

  const lead = 0.35; // eat slightly before the centre: the mouth gets there first
  const cells = grid.cells.map((c) => ({ ...c, t: Math.max(0, (arrive.get(`${c.col},${c.row}`) - lead) / P.speed) }));
  const powerTimes = cells.filter((c) => c.level > 0).map((c) => c.t);
  const fright = frightStops(powerTimes, T);
  const hasFright = fright.windows.length > 0;

  // ---------- CSS
  const css = [];
  if (animated) {
    const moveStops = [];
    const headStops = [];
    for (const seg of route.segments) {
      moveStops.push(`${pct(seg.start / P.speed)}%{transform:translate(${num(cx(seg.from.x))}px,${num(cy(seg.from.y))}px)}`);
      headStops.push(`${pct(seg.start / P.speed)}%{transform:${HEADING[seg.dir]}}`);
    }
    const last = route.segments[route.segments.length - 1];
    moveStops.push(`100%{transform:translate(${num(cx(last.to.x))}px,${num(cy(last.to.y))}px)}`);
    headStops.push(`100%{transform:${HEADING[last.dir]}}`);
    const eye = (dir) => (dir === 'left' ? '-1' : dir === 'right' ? '1' : '0');
    const eyeStops = route.segments.map(
      (seg) => `${pct(seg.start / P.speed)}%{transform:translate(${num(eye(seg.dir) * 0.9)}px,${seg.dir === 'down' ? '0.9' : '0'}px)}`,
    );

    css.push(
      `@keyframes mv{${moveStops.join('')}}`,
      `@keyframes hd{${headStops.join('')}}`,
      `@keyframes ey{${eyeStops.join('')}}`,
      `@keyframes jt{0%,100%{transform:rotate(-32deg)}50%{transform:rotate(-1deg)}}`,
      `@keyframes jb{0%,100%{transform:rotate(32deg)}50%{transform:rotate(1deg)}}`,
      `@keyframes sa{0%,49.9%{opacity:1}50%,100%{opacity:0}}`,
      `@keyframes sb{0%,49.9%{opacity:0}50%,100%{opacity:1}}`,
      `.mv{animation:mv ${num(T, 3)}s linear infinite both}`,
      `.hd{animation:hd ${num(T, 3)}s step-end infinite both}`,
      `.jt{animation:jt .3s ease-in-out infinite}`,
      `.jb{animation:jb .3s ease-in-out infinite}`,
      `.sa{animation:sa .34s linear infinite}`,
      `.sb{animation:sb .34s linear infinite}`,
      `.gd{animation:ey ${num(T, 3)}s step-end infinite both}`,
      `.e{animation:${num(T, 3)}s linear infinite}`,
    );
    GHOST_LAGS.forEach((lag, i) => {
      const d = num(lag / P.speed, 3);
      css.push(`.m${i}{animation-delay:${d}s}`, `.g${i}{animation-delay:${d}s}`);
    });
    if (hasFright) {
      css.push(
        `@keyframes fr{${fright.stops.map(([q, o]) => `${num(q, 3)}%{opacity:${o}}`).join('')}}`,
        `.fr{opacity:0;animation:fr ${num(T, 3)}s linear infinite}`,
      );
    }
    cells.forEach((c, i) => {
      const a = pct(c.t);
      const b = num(Math.min(100, Number(a) + 0.2), 3);
      css.push(`@keyframes k${i}{0%,${a}%{opacity:1}${b}%,100%{opacity:0}}`);
    });
    css.push('@media (prefers-reduced-motion: reduce){*{animation:none!important}.fr{opacity:0}}');
  } else {
    css.push('.fr{opacity:0}');
  }

  // ---------- board
  const stillT = stillDist / P.speed;
  const body = [
    `<defs>`,
    `<clipPath id="clip"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10"/></clipPath>`,
    // Board clip: just outside the outermost cells, so actors stay whole on the
    // edge columns but vanish inside the tunnels (centres at -1.5 / cols+1.5).
    `<clipPath id="board"><rect x="${x0 - 3}" y="${y0 - 3}" width="${cols * p + 3}" height="${ROWS * p + 3}"/></clipPath>`,
    `</defs>`,
    frame(W, H),
    `<g clip-path="url(#clip)">`,
    tabStrip(W, [{ label: 'Animations', active: true }, { label: 'Performance' }]),
    `</g>`,
    `<text x="20" y="62" class="mono" font-size="12" xml:space="preserve"><tspan fill="${color.tag}">pacman</tspan><tspan fill="${color.muted}">.run(</tspan><tspan fill="${color.value}">contributions</tspan><tspan fill="${color.muted}">)</tspan></text>`,
  ];
  if (!compact) {
    body.push(`<text x="${W - 20}" y="62" text-anchor="end" class="mono" font-size="11" fill="${color.muted}">${esc(headerSummary(data, grid, P, compact))}</text>`);
  }

  // Real calendar cells (always visible, faint) + their pellets (eaten over time).
  const pellets = [];
  cells.forEach((c, i) => {
    const x = x0 + c.col * p;
    const y = y0 + c.row * p;
    body.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="2" fill="${levels[0]}"/>`);
    if (!animated && c.t < stillT) return; // static frame: already eaten
    const style = animated ? ` class="e" style="animation-name:k${i}"` : '';
    if (c.level > 0) {
      pellets.push(
        `<g${style}><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="2" fill="${levels[c.level]}"/><circle cx="${num(x + s / 2)}" cy="${num(y + s / 2)}" r="${num(s * 0.2)}" fill="#e8f2ff"/></g>`,
      );
    } else {
      pellets.push(`<circle${style} cx="${num(x + s / 2)}" cy="${num(y + s / 2)}" r="1.5" fill="#aeb6c2"/>`);
    }
  });
  body.push(...pellets);

  // Maze: outer frame with the two tunnel mouths open + inner walls.
  const gx = (c) => num(x0 + c * p - (p - s) / 2);
  const gy = (r) => num(y0 + r * p - (p - s) / 2);
  const L = num(x0 - (p - s) / 2 - 3);
  const R = num(x0 + cols * p - (p - s) / 2 + 3);
  const Top = num(y0 - (p - s) / 2 - 3);
  const Bot = num(y0 + ROWS * p - (p - s) / 2 + 3);
  const maze = [
    `M${L} ${gy(1)} V${Bot} H${R}`, // left side opens on row 0 (entry tunnel)
    `M${L} ${Top} H${R} V${gy(ROWS - 1)}`, // right side opens on row 6 (exit tunnel)
    ...mazeWalls(cols, 1337).map((w) => `M${gx(w.from)} ${gy(w.gap + 1)} H${gx(w.to)}`),
  ];
  body.push(`<path d="${maze.join(' ')}" fill="none" stroke="${color.accent}" stroke-opacity="0.75" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`);

  // Actors, clipped to the board so the tunnels hide the wrap-around.
  body.push(`<g clip-path="url(#board)">`);
  const actorR = s / 2 + 0.5;
  GHOST_LAGS.forEach((lag, i) => {
    const g = positionAt(route, stillDist - lag);
    body.push(
      `<g class="mv m${i}" transform="translate(${num(cx(g.x))} ${num(cy(g.y))})">${ghostShape(actorR - 0.5, i, hasFright, g)}</g>`,
    );
  });
  body.push(
    `<g class="mv" transform="translate(${num(cx(stillPac.x))} ${num(cy(stillPac.y))})">`,
    `<g class="hd" transform="${HEADING_ATTR[stillPac.dir]}">${pacShape(actorR)}</g>`,
    `</g>`,
    `</g>`,
  );

  // Legend
  const ly = H - 20;
  body.push(
    `<circle cx="26" cy="${ly - 4}" r="1.8" fill="#aeb6c2"/>`,
    `<text x="34" y="${ly}" class="mono" font-size="10" fill="${color.dim}">day</text>`,
    `<rect x="66" y="${ly - 9}" width="10" height="10" rx="2" fill="${levels[3]}"/>`,
    `<text x="82" y="${ly}" class="mono" font-size="10" fill="${color.dim}">contribution day</text>`,
  );
  if (compact) {
    body.push(`<text x="${W - 20}" y="${ly}" text-anchor="end" class="mono" font-size="10" fill="${color.muted}">${esc(headerSummary(data, grid, P, compact))}</text>`);
  } else {
    body.push(
      `<text x="${W - 20}" y="${ly}" text-anchor="end" class="mono" font-size="10" fill="${color.dim}">${esc(`as of ${data.asOf} · ${animated ? `loop ${num(T, 1)}s` : 'still frame'}`)}</text>`,
    );
  }

  const total = data.stats.contributionsLastYear;
  return svgDoc({
    width: W,
    height: H,
    title: `Pac-Man eating the contribution calendar (${formatInt(total)} contributions in the ${P.label})`,
    desc: 'Pac-Man walks every day of the real GitHub contribution calendar, followed by four ghosts. Days with contributions are power pellets.',
    css: css.join('\n'),
    body: body.join('\n'),
  });
}

function headerSummary(data, grid, P, compact) {
  const n = compact ? grid.cells.reduce((sum, c) => sum + c.count, 0) : data.stats.contributionsLastYear;
  return `${formatInt(n)} contribution${n === 1 ? '' : 's'} · ${P.label}`;
}
