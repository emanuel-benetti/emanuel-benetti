import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { parseCalendarHtml, parseGraphqlCalendar } from '../scripts/lib/github.mjs';
import { toGrid } from '../scripts/lib/grid.mjs';
import { buildRoute, positionAt, arrivalDistances, frightStops, pacmanBoard } from '../scripts/lib/pacman.mjs';
import { projectsBlock, replaceBlock } from '../scripts/lib/readme.mjs';
import { renderAll } from '../scripts/generate.mjs';
import { checkXml } from './xml.mjs';

const fixtureHtml = await readFile(new URL('./fixtures/contributions-2024.html', import.meta.url), 'utf8');

test('parses the public calendar markup (real 2024 fixture)', () => {
  const days = parseCalendarHtml(fixtureHtml);
  assert.equal(days.length, 366); // leap year
  const active = days.filter((d) => d.count > 0);
  assert.deepEqual(active, [
    { date: '2024-08-05', count: 2, level: 4 },
    { date: '2024-08-06', count: 2, level: 4 },
  ]);
  assert.throws(() => parseCalendarHtml('<html></html>'), /markup not found/);
});

test('parses the GraphQL calendar shape', () => {
  const days = parseGraphqlCalendar({
    weeks: [
      { contributionDays: [{ date: '2026-01-04', contributionCount: 0, contributionLevel: 'NONE' }] },
      { contributionDays: [{ date: '2026-01-11', contributionCount: 7, contributionLevel: 'THIRD_QUARTILE' }] },
    ],
  });
  assert.deepEqual(days, [
    { date: '2026-01-04', count: 0, level: 0 },
    { date: '2026-01-11', count: 7, level: 3 },
  ]);
});

test('grid: one column per week, Sunday = row 0, cropping keeps latest weeks', () => {
  const days = parseCalendarHtml(fixtureHtml);
  const full = toGrid(days);
  assert.equal(full.cols, 53);
  const first = full.cells[0];
  assert.equal(first.date, '2024-01-01');
  assert.equal(first.row, 1); // Monday
  const aug5 = full.cells.find((c) => c.date === '2024-08-05');
  assert.equal(aug5.row, 1);
  const compact = toGrid(days, { weeks: 22 });
  assert.equal(compact.cols, 22);
  assert.ok(compact.cells.every((c) => c.col >= 0 && c.col < 22 && c.row >= 0 && c.row < 7));
  assert.equal(compact.cells.at(-1).date, '2024-12-31');
});

test('route visits every cell of the board exactly once, in order', () => {
  for (const cols of [53, 22, 1]) {
    const route = buildRoute(cols);
    const at = arrivalDistances(route);
    for (let x = 0; x < cols; x++) for (let y = 0; y < 7; y++) assert.ok(at.has(`${x},${y}`), `cell ${x},${y}`);
    assert.equal(at.size, cols * 7);
    // serpentine: row r is reached after row r-1
    for (let y = 1; y < 7; y++) assert.ok(at.get(`0,${y}`) > at.get(`0,${y - 1}`) || at.get(`${cols - 1},${y}`) > at.get(`${cols - 1},${y - 1}`));
  }
});

test('route loop seam happens inside the tunnels (off the board)', () => {
  const route = buildRoute(53);
  const start = positionAt(route, 0);
  const end = positionAt(route, route.length - 1e-9);
  assert.ok(start.x < -1, 'enters from the left tunnel');
  assert.ok(end.x > 53, 'leaves through the right tunnel');
  assert.equal(start.dir, 'right');
  assert.equal(end.dir, 'right');
});

test('frightened windows are merged and keyframes are monotonic', () => {
  const { windows, stops } = frightStops([10, 1, 2], 20);
  assert.equal(windows.length, 2);
  assert.deepEqual(windows[0], { start: 1, end: 4.6 });
  for (let i = 1; i < stops.length; i++) assert.ok(stops[i][0] >= stops[i - 1][0], 'monotonic');
  assert.ok(stops.every(([p]) => p >= 0 && p <= 100));
  assert.deepEqual(frightStops([], 20).windows, []);
});

test('pacman: one eat keyframe per real day, power pellets only for contribution days', () => {
  const days = parseCalendarHtml(fixtureHtml);
  const data = { calendar: days, asOf: 'test', stats: { contributionsLastYear: 4 } };
  const svg = pacmanBoard(data);
  checkXml(svg);
  assert.equal((svg.match(/@keyframes k\d+\{/g) || []).length, days.length);
  assert.equal((svg.match(/<g class="e"/g) || []).length, 2, 'two power pellets');
  assert.equal((svg.match(/class="fr"/g) || []).length, 4, 'frightened overlay on 4 ghosts');
  assert.match(svg, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);

  const still = pacmanBoard(data, { animated: false });
  checkXml(still);
  assert.doesNotMatch(still, /@keyframes/);
  assert.doesNotMatch(still, /animation/);
});

test('pacman with zero contributions has no frightened state and no fake activity', () => {
  const days = parseCalendarHtml(fixtureHtml).map((d) => ({ ...d, count: 0, level: 0 }));
  const svg = pacmanBoard({ calendar: days, asOf: 'test', stats: { contributionsLastYear: 0 } });
  assert.doesNotMatch(svg, /class="fr"/);
  assert.doesNotMatch(svg, /<g class="e"/);
  assert.match(svg, /0 contributions · last 12 months/);
});

test('projects block: empty state and escaping', () => {
  assert.match(projectsBlock([]), /nothing public yet/);
  const block = projectsBlock([{ name: 'site', url: 'https://github.com/x/site', description: 'a <b>|test', language: 'HTML', stars: 0, archived: false }]);
  assert.match(block, /\[site\]\(https:\/\/github\.com\/x\/site\)/);
  assert.match(block, /a \\<b\\>\\\|test/);
  assert.match(replaceBlock('a\n<!-- P:START -->\nold\n<!-- P:END -->\nb', 'P', 'new'), /START -->\nnew\n<!-- P:END/);
  assert.throws(() => replaceBlock('nothing', 'P', 'x'), /missing/);
});

test('rendering is deterministic', async () => {
  const data = JSON.parse(await readFile(new URL('../data/github.json', import.meta.url), 'utf8'));
  assert.deepEqual(renderAll(data), renderAll(data));
});
