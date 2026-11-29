import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { profile, ASCII_ART } from '../scripts/profile.config.mjs';
import { terminalCard, typingTimeline, wrapEntry } from '../scripts/lib/terminal.mjs';
import { mazeWalls, buildRoute } from '../scripts/lib/pacman.mjs';
import { stackBlock } from '../scripts/generate.mjs';
import { checkXml } from './xml.mjs';

const data = JSON.parse(await readFile(new URL('../data/github.json', import.meta.url), 'utf8'));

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
    const svg = terminalCard(data, profile, ASCII_ART, { compact });
    checkXml(svg);
    assert.match(svg, new RegExp(`GitHub\.Repos</tspan><tspan fill="[^"]+">: </tspan><tspan fill="[^"]+">${data.stats.publicRepos}<`));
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
