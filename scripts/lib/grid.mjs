// Turns a flat list of days into the GitHub calendar layout:
// one column per week (Sunday first), one row per weekday.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86400000;

function utc(date) {
  return Date.parse(`${date}T00:00:00Z`);
}

/**
 * @param {{date:string,count:number,level:number}[]} days sorted ascending
 * @param {{ weeks?: number }} opts keep only the most recent N week columns
 */
export function toGrid(days, { weeks } = {}) {
  if (!days.length) return { cols: 0, rows: 7, cells: [], months: [] };
  const first = utc(days[0].date);
  const firstSunday = first - new Date(first).getUTCDay() * DAY_MS;

  let cells = days.map((d) => {
    const t = utc(d.date);
    return {
      ...d,
      col: Math.floor((t - firstSunday) / DAY_MS / 7),
      row: new Date(t).getUTCDay(),
    };
  });

  let cols = cells[cells.length - 1].col + 1;
  if (weeks && cols > weeks) {
    const offset = cols - weeks;
    cells = cells.filter((c) => c.col >= offset).map((c) => ({ ...c, col: c.col - offset }));
    cols = weeks;
  }

  // Month label above the first column that contains the 1st..7th of a month.
  const months = [];
  for (const c of cells) {
    const dom = Number(c.date.slice(8, 10));
    if (c.row === 0 && dom <= 7) months.push({ col: c.col, label: MONTHS[Number(c.date.slice(5, 7)) - 1] });
  }
  // Drop a leading label that would collide with the next one.
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();
  if (months.length && months[0].col !== 0 && cells.length && months[0].col > 2) {
    const c0 = cells.find((c) => c.col === 0);
    if (c0) months.unshift({ col: 0, label: MONTHS[Number(c0.date.slice(5, 7)) - 1] });
  }

  return { cols, rows: 7, cells, months };
}

export function sumCounts(cells) {
  return cells.reduce((s, c) => s + c.count, 0);
}
