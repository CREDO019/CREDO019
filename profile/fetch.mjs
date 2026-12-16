import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'config.json');
const outDir = path.join(__dirname, 'data');
const outPath = path.join(outDir, 'github.json');

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN found; skipping GitHub API fetch (cards will use sample data).');
  process.exit(0);
}

const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
const username = config.username;

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'CREDO019-profile-cards',
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!res.ok) {
  const body = await res.text();
  throw new Error(`GitHub GraphQL error ${res.status}: ${body}`);
}

const json = await res.json();
if (json.errors) {
  throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(json.errors)}`);
}

const user = json.data.user;
const cc = user.contributionsCollection;
const weeks = cc.contributionCalendar.weeks;
const days = weeks.flatMap((w) => w.contributionDays);

// Compute streaks
let longest = { count: 0, start: null, end: null, dates: [] };
let run = { count: 0, start: null, dates: [] };

for (const d of days) {
  if (d.contributionCount > 0) {
    if (run.count === 0) run.start = d.date;
    run.count += 1;
    run.dates.push(d.date);
    if (run.count >= longest.count) {
      longest = { count: run.count, start: run.start, end: d.date, dates: [...run.dates] };
    }
  } else {
    run = { count: 0, start: null, dates: [] };
  }
}

// Current streak (from latest day, allowing today to be 0 if yesterday > 0)
let current = { count: 0, start: null, end: null };
if (days.length > 0) {
  let idx = days.length - 1;
  if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
    idx -= 1;
  }
  if (days[idx].contributionCount > 0) {
    current.end = days[idx].date;
    while (idx >= 0 && days[idx].contributionCount > 0) {
      current.count += 1;
      current.start = days[idx].date;
      idx -= 1;
    }
  }
}

// Aggregate languages & stars
let stars = 0;
const langMap = new Map();
for (const repo of user.repositories.nodes) {
  stars += repo.stargazerCount;
  for (const edge of repo.languages.edges) {
    const prev = langMap.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, size: 0 };
    prev.size += edge.size;
    langMap.set(edge.node.name, prev);
  }
}

const totalLangBytes = [...langMap.values()].reduce((sum, l) => sum + l.size, 0);
const languages = [...langMap.values()]
  .sort((a, b) => b.size - a.size)
  .map((l) => ({
    name: l.name,
    color: l.color,
    size: l.size,
    percent: totalLangBytes > 0 ? Math.round((l.size / totalLangBytes) * 1000) / 10 : 0,
  }));

const payload = {
  fetchedAt: new Date().toISOString(),
  username,
  followers: user.followers.totalCount,
  stats: {
    commits: cc.totalCommitContributions + cc.restrictedContributionsCount,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.repositories.totalCount,
  },
  streak: {
    totalContributions: cc.contributionCalendar.totalContributions,
    current,
    longest,
    weeks,
  },
  languages,
};

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(outPath, JSON.stringify(payload, null, 2));
console.log(`Saved GitHub data for ${username} to ${outPath}`);
