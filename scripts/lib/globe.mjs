// Rotating ASCII Earth. Each frame is an orthographic projection of the land
// mask (data/world-mask.txt, 2° cells, derived from NASA's public-domain Blue
// Marble), lit from the upper left and tilted like the real axis.
//
// Output per frame: rows of characters plus a parallel "class" row:
//   L = lit land, l = shaded land, O = lit ocean, o = shaded ocean, ' ' = space

const TILT = (23.4 * Math.PI) / 180;
const LIGHT = (() => {
  const v = [-0.55, -0.45, 0.7];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();
const LAND = '-=+*#%@';
const OCEAN = ' ..::';

export function parseMask(text) {
  const rows = text.trim().split(/\r?\n/);
  return { rows, w: rows[0].length, h: rows.length };
}

/**
 * @param mask   parsed mask
 * @param opts   { cols, cw, lh, frames }  cw/lh = character cell size in px
 */
export function globeFrames(mask, { cols, cw, lh, frames }) {
  const R = (cols * cw) / 2;
  const rows = Math.round((2 * R) / lh);
  const out = [];
  for (let f = 0; f < frames; f++) {
    const phase = (f / frames) * 2 * Math.PI;
    const chars = [];
    const classes = [];
    for (let r = 0; r < rows; r++) {
      let line = '';
      let cls = '';
      for (let c = 0; c < cols; c++) {
        const nx = ((c + 0.5) * cw - R) / R;
        const ny = ((r + 0.5) * lh - R) / R;
        const d2 = nx * nx + ny * ny;
        if (d2 > 1) {
          line += ' ';
          cls += ' ';
          continue;
        }
        const nz = Math.sqrt(1 - d2);
        // undo the axial tilt (rotate view vector around the x axis)
        const y = ny * Math.cos(TILT) - nz * Math.sin(TILT);
        const z = ny * Math.sin(TILT) + nz * Math.cos(TILT);
        const lat = Math.asin(Math.max(-1, Math.min(1, -y)));
        const lon = Math.atan2(nx, z) - phase; // eastward spin: features drift right
        const u = (((lon / (2 * Math.PI) + 0.5) % 1) + 1) % 1;
        const v = 0.5 - lat / Math.PI;
        const land = mask.rows[Math.min(mask.h - 1, Math.floor(v * mask.h))][Math.floor(u * mask.w)] === '#';
        const shade = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
        const lit = shade > 0.45;
        if (land) {
          line += LAND[Math.min(LAND.length - 1, Math.floor((0.15 + shade * 0.85) * LAND.length))];
          cls += lit ? 'L' : 'l';
        } else {
          const ch = OCEAN[Math.min(OCEAN.length - 1, 1 + Math.floor(shade * (OCEAN.length - 1)))];
          line += ch;
          cls += lit ? 'O' : 'o';
        }
      }
      chars.push(line);
      classes.push(cls);
    }
    out.push({ chars, classes });
  }
  return { frames: out, rows, cols };
}
