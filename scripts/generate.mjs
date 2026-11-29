#!/usr/bin/env node
// Regenerates every SVG in assets/ and the generated blocks of README.md.
//
//   node scripts/generate.mjs            fetch live data from GitHub, then render
//   node scripts/generate.mjs --offline  re-render from data/github.json (no network)
//
// Env: GITHUB_TOKEN (optional locally, provided by Actions), PROFILE_LOGIN.
// The token is only ever sent to api.github.com and is never written anywhere.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchProfileData } from './lib/github.mjs';
import { hero, heroCompact, socialChip, stackTile, statsCard, languagesCard, calendar } from './lib/cards.mjs';
import { terminalCard } from './lib/terminal.mjs';
import { ICONS } from './lib/icons.mjs';
import { profile, ASCII_ART, ASCII_RAMP } from './profile.config.mjs';
import { pacmanBoard } from './lib/pacman.mjs';
import { projectsBlock, replaceBlock } from './lib/readme.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOGIN = process.env.PROFILE_LOGIN || 'emanuel-benetti';

export function stackSlug(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** README markup for the stack tiles (kept in sync with profile.config.mjs). */
export function stackBlock() {
  const tile = (i) => `  <img src="./assets/stack/${stackSlug(i.label)}.svg" width="88" alt="${i.label}${i.learning ? ' (learning)' : ''}">`;
  const rows = [];
  for (let k = 0; k < profile.stack.length; k += 6) rows.push(profile.stack.slice(k, k + 6));
  const html = rows.map((r) => `<p align="center">\n${r.map(tile).join('\n')}\n</p>`).join('\n');
  const legend = profile.stack.some((i) => i.learning)
    ? '\n<p align="center"><sub>Dashed outline = currently learning / exploring.</sub></p>'
    : '';
  return `${html}${legend}`;
}

export function renderAll(data) {
  const name = profile.name || data.name;
  const out = {
    'assets/hero.svg': hero({ name, tagline: profile.tagline }),
    'assets/hero-compact.svg': heroCompact({ name, tagline: profile.tagline }),
    'assets/terminal.svg': terminalCard(data, profile, ASCII_ART, { ramp: ASCII_RAMP }),
    'assets/terminal-compact.svg': terminalCard(data, profile, ASCII_ART, { compact: true, ramp: ASCII_RAMP }),
    'assets/social-github.svg': socialChip('github', 'github'),
    'assets/social-instagram.svg': socialChip('instagram', 'instagram'),
    'assets/social-discord.svg': socialChip('discord', 'discord'),
    'assets/stats.svg': statsCard(data),
    'assets/languages.svg': languagesCard(data),
    'assets/contributions.svg': calendar(data),
    'assets/contributions-compact.svg': calendar(data, { compact: true }),
    'assets/pacman.svg': pacmanBoard(data),
    'assets/pacman-compact.svg': pacmanBoard(data, { compact: true }),
    'assets/pacman-static.svg': pacmanBoard(data, { animated: false }),
    'assets/pacman-compact-static.svg': pacmanBoard(data, { compact: true, animated: false }),
  };
  profile.stack.forEach((item, i) => {
    out[`assets/stack/${stackSlug(item.label)}.svg`] = stackTile(item, ICONS, i);
  });
  return out;
}

async function writeIfChanged(rel, content) {
  const file = join(ROOT, rel);
  const before = await readFile(file, 'utf8').catch(() => null);
  if (before === content) return false;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
  return true;
}

async function main() {
  const offline = process.argv.includes('--offline');
  const snapshot = join(ROOT, 'data/github.json');

  let data;
  if (offline) {
    data = JSON.parse(await readFile(snapshot, 'utf8'));
  } else {
    data = await fetchProfileData(LOGIN, { token: process.env.GITHUB_TOKEN || undefined });
    await writeIfChanged('data/github.json', `${JSON.stringify(data, null, 2)}\n`);
  }

  const changed = [];
  for (const [rel, svg] of Object.entries(renderAll(data))) {
    if (await writeIfChanged(rel, svg)) changed.push(rel);
  }

  const readmePath = join(ROOT, 'README.md');
  const readme = await readFile(readmePath, 'utf8');
  let next = replaceBlock(readme, 'PROJECTS', projectsBlock(data.projects));
  next = replaceBlock(next, 'STACK', stackBlock());
  if (next !== readme) {
    await writeFile(readmePath, next);
    changed.push('README.md');
  }

  const s = data.stats;
  console.log(
    `${data.login}: repos=${s.publicRepos} commits=${s.publicCommits} contributions(12m)=${s.contributionsLastYear} ` +
      `contributions(all)=${s.contributionsAllTime} calendar=${data.calendarSource} days=${data.calendar.length}`,
  );
  console.log(changed.length ? `updated: ${changed.join(', ')}` : 'no changes');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`generation failed: ${err.message}`);
    process.exit(1);
  });
}
