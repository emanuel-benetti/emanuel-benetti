// Rewrites only the generated blocks of README.md (between HTML comment markers).
// Everything else in the README is hand-written and left untouched.

const md = (s) => String(s).replace(/([\\`*_[\]<>|])/g, '\\$1');

export function projectsBlock(projects) {
  const live = projects.filter((p) => !p.archived);
  if (live.length === 0) {
    return [
      '```console',
      '$ ls ./projects',
      'total 0',
      '# nothing public yet.',
      '# projects will be listed here as they ship.',
      '```',
    ].join('\n');
  }
  return live
    .slice(0, 6)
    .map((p) => {
      const meta = [p.language && `\`${p.language}\``, p.stars > 0 && `★ ${p.stars}`].filter(Boolean).join(' · ');
      const desc = p.description ? ` — ${md(p.description)}` : '';
      return `- **[${md(p.name)}](${p.url})**${desc}${meta ? `  \n  <sub>${meta}</sub>` : ''}`;
    })
    .join('\n');
}

export function replaceBlock(readme, name, content) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const i = readme.indexOf(start);
  const j = readme.indexOf(end);
  if (i === -1 || j === -1 || j < i) throw new Error(`README is missing the ${name} markers`);
  return `${readme.slice(0, i + start.length)}\n${content}\n${readme.slice(j)}`;
}
