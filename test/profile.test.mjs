import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { profile } from '../scripts/profile.config.mjs';
import { parseMask, globeFrames } from '../scripts/lib/globe.mjs';
import { terminalCard, typingTimeline, wrapEntry, liveEntries } from '../scripts/lib/terminal.mjs';
import { mazeWalls, buildRoute } from '../scripts/lib/pacman.mjs';
import { stackBlock } from '../scripts/generate.mjs';
import { checkXml } from './xml.mjs';

const data = JSON.parse(await readFile(new URL('../data/github.json', import.meta.url), 'utf8'));
const WORLD = parseMask(await readFile(new URL('../data/world-mask.txt', import.meta.url), 'utf8'));

test('profile only claims what the owner confirmed', () => {
  const text = JSON.stringify(profile.info).toLowerCase();
  for (const word of ['nmap', 'wireshark', 'burp', 'react', 'mysql', 'database', 'expert', 'senior']) {
    assert.ok(!text.includes(word), `unexpected claim: ${word}`);
  }
  assert.match(text, /node\.js \(learning\)/);
  assert.equal(profile.phrases.length, 5);
});

test('wrapEntry never exceeds the column budget', () => {
  for (const max of [40, 57, 64]) {
    for (const [k, v] of profile.info) {
      for (const line of wrapEntry(k, v, max)) {
        const len = (line.key ? `${line.key}: ` : '  ').length + line.value.length;
        assert.ok(len <= max || !line.value.includes(' '), `${k} @${max}: ${len}`);
      }
    }
  }
});

test('typing timeline is sequential and covers every phrase', () => {
  const { slots, total } = typingTimeline(profile.phrases);
  assert.equal(slots.length, profile.phrases.length);
  let t = 0;
  for (const s of slots) {
    assert.equal(s.start, t);
    assert.ok(s.start < s.typed && s.typed < s.held && s.held < s.deleted && s.deleted < s.end);
    t = s.end;
  }
  assert.equal(total, t);
});

test('terminal card: valid, live numbers, reduced-motion still frame', () => {
  for (const compact of [false, true]) {
    const svg = terminalCard(data, profile, { globe: WORLD }, { compact });
    checkXml(svg);
    assert.match(svg, /emanuel-benetti@github/);
    assert.match(svg, /prefers-reduced-motion: reduce/);
    // first phrase visible without animation, others hidden
    assert.match(svg, /<g class="v0">/);
    for (let i = 1; i < profile.phrases.length; i++) assert.match(svg, new RegExp(`<g class="v${i}" opacity="0">`));
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});

test('maze walls never block the route', () => {
  for (const cols of [53, 22, 8]) {
    const route = buildRoute(cols);
    const turns = route.segments.filter((s) => s.dir === 'down').map((s) => ({ gap: s.from.y, col: s.from.x }));
    for (const w of mazeWalls(cols, 1337)) {
      const t = turns.find((x) => x.gap === w.gap);
      assert.ok(t.col < w.from - 1 || t.col > w.to + 1, `wall ${JSON.stringify(w)} blocks turn at ${t.col}`);
      assert.ok(w.from >= 0 && w.to <= cols - 1);
    }
  }
});

test('stack block lists every configured tile, learning ones labelled', () => {
  const block = stackBlock();
  for (const item of profile.stack) assert.ok(block.includes(`alt="${item.label}${item.learning ? ' (learning)' : ''}"`), item.label);
});

test('world mask is a full 2° grid with land and ocean', () => {
  assert.equal(WORLD.w, 180);
  assert.equal(WORLD.h, 90);
  assert.ok(WORLD.rows.every((r) => r.length === 180 && /^[#.]+$/.test(r)));
  const land = WORLD.rows.join('').split('#').length - 1;
  assert.ok(land / (180 * 90) > 0.2 && land / (180 * 90) < 0.45, 'about 30% land');
});

test('globe frames: a disc of constant size that actually rotates', () => {
  const g = globeFrames(WORLD, { cols: 50, cw: 6, lh: 11, frames: 30 });
  assert.equal(g.frames.length, 30);
  const shape = (f) => f.chars.map((l) => l.replace(/\S/g, 'x')).join('|');
  for (const f of g.frames) assert.equal(shape(f), shape(g.frames[0]), 'outline is stable');
  assert.notEqual(g.frames[0].chars.join(''), g.frames[15].chars.join(''), 'surface changes');
  assert.ok(g.frames[0].classes.join('').includes('L') && g.frames[0].classes.join('').includes('O'));
});

test('stack captions: tag:false hides only the caption, not the dashed outline', async () => {
  const { stackTile } = await import('../scripts/lib/cards.mjs');
  const { ICONS } = await import('../scripts/lib/icons.mjs');
  for (const item of profile.stack) {
    const svg = stackTile(item, ICONS);
    assert.equal(/>learning</.test(svg), Boolean(item.learning && item.tag !== false), item.label);
    assert.equal(/stroke-dasharray/.test(svg), Boolean(item.learning), item.label);
  }
});

test('GitHub lines stay hidden until the account is active (auto mode)', () => {
  const idle = { ...data, stats: { ...data.stats, contributionsLastYear: 0 } };
  const active = { ...data, stats: { ...data.stats, contributionsLastYear: 12 } };
  assert.deepEqual(liveEntries(idle, { githubStats: 'auto' }), []);
  assert.equal(liveEntries(active, { githubStats: 'auto' }).length, 4);
  assert.equal(liveEntries(idle, { githubStats: 'always' }).length, 4);
  assert.deepEqual(liveEntries(active, { githubStats: 'never' }), []);
  assert.doesNotMatch(terminalCard(idle, profile, { globe: WORLD }), /GitHub.Repos/);
  assert.match(terminalCard(active, profile, { globe: WORLD }), /GitHub.Repos/);
});
