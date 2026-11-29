// Fetches real, public GitHub data for one user. No dependencies: Node >= 18 `fetch`.
//
// Contribution calendar:
//   - with GITHUB_TOKEN  -> GraphQL `contributionsCollection` (official API)
//   - without a token    -> the public calendar fragment github.com/users/<login>/contributions
// Any failure throws: the caller keeps the previous snapshot instead of writing bad data.

const API = 'https://api.github.com';
const UA = 'profile-readme-generator';

function headers(token, extra = {}) {
  const h = { 'User-Agent': UA, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...extra };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function getJson(url, token) {
  const res = await fetch(url, { headers: headers(token) });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.json();
}

async function getAllPages(url, token) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const sep = url.includes('?') ? '&' : '?';
    const batch = await getJson(`${url}${sep}per_page=100&page=${page}`, token);
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}

async function graphql(query, variables, token) {
  const res = await fetch(`${API}/graphql`, {
    method: 'POST',
    headers: headers(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GraphQL -> HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GraphQL -> ${json.errors.map((e) => e.message).join('; ')}`);
  return json.data;
}

const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

/** Normalise GraphQL calendar weeks into [{date, count, level}]. */
export function parseGraphqlCalendar(calendar) {
  const days = [];
  for (const week of calendar.weeks) {
    for (const d of week.contributionDays) {
      days.push({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 });
    }
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Parse the public calendar HTML fragment. Each day is a
 * <td data-date id data-level> whose count lives in a <tool-tip for=id>.
 */
export function parseCalendarHtml(html) {
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const text = m[2].trim();
    const n = /^([\d,]+)\s+contributions?\b/i.exec(text);
    counts.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
  }
  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = m[0];
    const id = /\bid="([^"]+)"/.exec(tag)?.[1];
    const level = Number(/\bdata-level="(\d)"/.exec(tag)?.[1] ?? 0);
    const count = counts.get(id) ?? (level > 0 ? 1 : 0);
    days.push({ date: m[1], count, level });
  }
  if (days.length === 0) throw new Error('contribution calendar markup not found (GitHub may have changed it)');
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchCalendarHtml(login, range) {
  const qs = range ? `?from=${range.from}&to=${range.to}` : '';
  const url = `https://github.com/users/${encodeURIComponent(login)}/contributions${qs}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return parseCalendarHtml(await res.text());
}

async function contributionsViaGraphql(login, token, firstYear, lastYear) {
  const years = [];
  for (let y = firstYear; y <= lastYear; y++) years.push(y);
  const yearFields = years
    .map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`)
    .join('\n');
  const data = await graphql(
    `query($login: String!) { user(login: $login) {
      contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } }
      ${yearFields}
    } }`,
    { login },
    token,
  );
  const cal = data.user.contributionsCollection.contributionCalendar;
  const allTime = years.reduce((sum, y) => sum + data.user[`y${y}`].contributionCalendar.totalContributions, 0);
  return { days: parseGraphqlCalendar(cal), lastYear: cal.totalContributions, allTime, source: 'graphql' };
}

async function contributionsViaHtml(login, firstYear, lastYear) {
  const days = await fetchCalendarHtml(login);
  let allTime = 0;
  for (let y = firstYear; y <= lastYear; y++) {
    const yearDays = await fetchCalendarHtml(login, { from: `${y}-01-01`, to: `${y}-12-31` });
    allTime += yearDays.reduce((s, d) => s + d.count, 0);
  }
  return { days, lastYear: days.reduce((s, d) => s + d.count, 0), allTime, source: 'calendar-html' };
}

/** Collect everything the profile renders. */
export async function fetchProfileData(login, { token, now = new Date() } = {}) {
  const user = await getJson(`${API}/users/${encodeURIComponent(login)}`, token);
  const repos = await getAllPages(`${API}/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed`, token);

  // Language bytes across own, non-fork public repos. The profile repo itself is
  // excluded: its only code is this generator, not a project.
  const profileRepo = login.toLowerCase();
  const languages = {};
  const projects = [];
  for (const repo of repos) {
    if (repo.fork || repo.private || repo.name.toLowerCase() === profileRepo) continue;
    projects.push({
      name: repo.name,
      url: repo.html_url,
      description: repo.description || '',
      language: repo.language || '',
      stars: repo.stargazers_count,
      archived: repo.archived,
      pushedAt: repo.pushed_at,
    });
    const langs = await getJson(repo.languages_url, token);
    for (const [lang, bytes] of Object.entries(langs)) languages[lang] = (languages[lang] || 0) + bytes;
  }

  // Public commits authored by the user (GitHub commit search, default branches).
  const search = await getJson(`${API}/search/commits?q=${encodeURIComponent(`author:${login}`)}&per_page=1`, token);

  const firstYear = new Date(user.created_at).getUTCFullYear();
  const lastYear = now.getUTCFullYear();
  let contributions;
  if (token) {
    try {
      contributions = await contributionsViaGraphql(login, token, firstYear, lastYear);
    } catch (err) {
      console.warn(`GraphQL calendar failed (${err.message}); falling back to public calendar page.`);
    }
  }
  contributions ??= await contributionsViaHtml(login, firstYear, lastYear);

  return {
    login: user.login,
    name: user.name || user.login,
    htmlUrl: user.html_url,
    createdAt: user.created_at,
    asOf: now.toISOString().slice(0, 10),
    stats: {
      publicRepos: user.public_repos,
      publicCommits: search.total_count,
      contributionsLastYear: contributions.lastYear,
      contributionsAllTime: contributions.allTime,
      firstYear,
    },
    languages,
    projects,
    calendar: contributions.days,
    calendarSource: contributions.source,
  };
}
