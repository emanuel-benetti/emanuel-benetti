// Checks on the committed files: SVG safety/compatibility with GitHub's <img>
// sandbox, README links and asset paths, and the workflow configuration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { checkXml } from './xml.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFile(new URL(p, root), 'utf8');
const exists = (p) => access(new URL(p, root)).then(() => true, () => false);

const svgs = [
  ...(await readdir(new URL('assets/', root))).filter((f) => f.endsWith('.svg')),
  ...(await readdir(new URL('assets/stack/', root))).filter((f) => f.endsWith('.svg')).map((f) => `stack/${f}`),
];

test('every SVG is well-formed and safe for GitHub <img> rendering', async () => {
  assert.ok(svgs.length >= 26);
  for (const f of svgs) {
    const s = await read(`assets/${f}`);
    assert.doesNotThrow(() => checkXml(s), f);
    assert.match(s, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${f}: root + namespace`);
    assert.match(s, /<title id="t">[^<]+<\/title>/, `${f}: accessible title`);
    assert.doesNotMatch(s, /<script|<foreignObject|javascript:|on\w+="/i, `${f}: no script`);
    // <img> SVGs cannot load anything external; only the xmlns URL may appear.
    const urls = s.match(/https?:\/\/[^\s"')]+/g) || [];
    assert.deepEqual(urls.filter((u) => u !== 'http://www.w3.org/2000/svg'), [], `${f}: no external resources`);
    assert.doesNotMatch(s, /@import|url\(http/i, `${f}: no external CSS`);
    assert.doesNotMatch(s, /NaN|undefined|Infinity/, `${f}: no broken numbers`);
    assert.ok(Buffer.byteLength(s) < 300_000, `${f}: size`);
    if (/@keyframes/.test(s)) assert.match(s, /prefers-reduced-motion: reduce/, `${f}: honours reduced motion`);
  }
});

test('README: exact social links', async () => {
  const md = await read('README.md');
  for (const url of [
    'https://github.com/emanuel-benetti',
    'https://www.instagram.com/emanuelzinnx_/',
    'https://discord.com/users/1120799417625235487',
  ]) {
    assert.ok(md.includes(`<a href="${url}">`), url);
  }
  // never publish an email address
  assert.doesNotMatch(md, /mailto:|@gmail.com/i);
  // no leftovers from the old README
  assert.doesNotMatch(md, /instagram\.com\/emanuelbenetti0205|discord\.gg\/|github-readme-stats/);
});

test('README: every referenced asset exists', async () => {
  const md = await read('README.md');
  const local = [...md.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((m) => m[1]);
  const raw = [...md.matchAll(/https:\/\/raw\.githubusercontent\.com\/emanuel-benetti\/emanuel-benetti\/main\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(local.length > 10 && raw.length >= 5);
  for (const p of [...local, ...raw]) assert.ok(await exists(p), p);
  for (const m of md.matchAll(/<img [^>]*>/g)) assert.match(m[0], /alt="[^"]+"/, `alt text: ${m[0]}`);
});

test('README: sections and generated block', async () => {
  const md = await read('README.md');
  for (const h of ['whoami', 'stack', 'security', 'stats', 'activity', 'projects', 'now']) {
    assert.ok(md.includes(`### \`<${h} />\``), h);
  }
  assert.ok(md.includes('Learning how things are built, and how they break.'));
  assert.ok(md.indexOf('<!-- PROJECTS:START -->') < md.indexOf('<!-- PROJECTS:END -->'));
  assert.ok(md.indexOf('<!-- STACK:START -->') < md.indexOf('<!-- STACK:END -->'));
  assert.ok(md.lastIndexOf('assets/pacman.svg') > md.indexOf('### `<now />`'), 'Pac-Man at the end');
});

test('workflow: schedule, manual trigger, minimal permissions, no loops', async () => {
  const wf = await read('.github/workflows/update-profile.yml');
  assert.match(wf, /schedule:\s*\n\s*- cron: '[^']+'/);
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /permissions:\s*\n\s*contents: write/);
  assert.doesNotMatch(wf, /write-all|pull_request_target/);
  assert.match(wf, /GITHUB_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.doesNotMatch(wf, /echo[^\n]*(secrets|TOKEN)/i, 'never prints the token');
  // generated paths must not retrigger the push trigger
  const paths = wf.split('paths:')[1].split('\n\n')[0].replace(/#.*$/gm, '');
  assert.doesNotMatch(paths, /assets|data|README/);
  assert.match(wf, /\[skip ci\]/);
});
