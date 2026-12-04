import "server-only";

import { Language, Wrapped } from "./types";

type Day = { date: string; count: number };

/** Monday = 0 … Sunday = 6, from a YYYY-MM-DD string (UTC). */
function weekdayIndex(date: string) {
  return (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Derive streaks, month and weekday totals from a daily contribution calendar. */
export function summarizeDays(days: Day[], year: number) {
  const inYear = days
    .filter((d) => d.date.startsWith(String(year)))
    .sort((a, b) => a.date.localeCompare(b.date));

  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  let activeDays = 0;
  let best = { days: 0, start: null as string | null, end: null as string | null };
  let runLen = 0;
  let runStart: string | null = null;
  let prev: string | null = null;

  for (const d of inYear) {
    months[Number(d.date.slice(5, 7)) - 1] += d.count;
    weekdays[weekdayIndex(d.date)] += d.count;
    if (d.count > 0) {
      activeDays++;
      const contiguous =
        prev !== null &&
        Date.parse(d.date) - Date.parse(prev) === 86_400_000 &&
        runLen > 0;
      if (contiguous) runLen++;
      else {
        runLen = 1;
        runStart = d.date;
      }
      if (runLen > best.days) best = { days: runLen, start: runStart, end: d.date };
    } else {
      runLen = 0;
    }
    prev = d.date;
  }

  const topMonthIndex = months.indexOf(Math.max(...months));
  const topDayIndex = weekdays.indexOf(Math.max(...weekdays));

  return {
    months,
    weekdays,
    activeDays,
    daysInRange: inYear.length,
    longestStreak: best,
    topMonth: {
      index: topMonthIndex,
      count: months[topMonthIndex],
      days: daysInMonth(year, topMonthIndex),
    },
    topDay: { index: topDayIndex, count: weekdays[topDayIndex] },
  };
}

function toLanguages(weights: Map<string, { color: string; w: number }>): Language[] {
  const total = [...weights.values()].reduce((s, v) => s + v.w, 0);
  if (!total) return [];
  return [...weights.entries()]
    .sort((a, b) => b[1].w - a[1].w)
    .slice(0, 3)
    .map(([name, v]) => ({ name, color: v.color, percent: Math.round((v.w / total) * 100) }));
}

// ---------------------------------------------------------------- GitHub

const QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      avatarUrl
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
        commitContributionsByRepository(maxRepositories: 50) {
          repository { primaryLanguage { name color } }
          contributions { totalCount }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false,
                   orderBy: { field: STARGAZERS, direction: DESC }) {
        nodes { stargazerCount primaryLanguage { name color } }
      }
    }
  }
`;

type GqlUser = {
  login: string;
  name: string | null;
  avatarUrl: string;
  contributionsCollection: {
    totalCommitContributions: number;
    restrictedContributionsCount: number;
    contributionCalendar: {
      totalContributions: number;
      weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
    };
    commitContributionsByRepository: {
      repository: { primaryLanguage: { name: string; color: string | null } | null };
      contributions: { totalCount: number };
    }[];
  };
  repositories: {
    nodes: { stargazerCount: number; primaryLanguage: { name: string; color: string | null } | null }[];
  };
};

export class StatsError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function fetchGithubWrapped(username: string, year: number, token: string): Promise<Wrapped> {
  const now = new Date();
  const from = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const to = end > now ? now : end;
  if (from > now) throw new StatsError(`${year} has not started yet.`, 400);

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "git-wrapped-clone",
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: username, from: from.toISOString(), to: to.toISOString() },
    }),
    next: { revalidate: 3600 },
  });

  if (res.status === 401) throw new StatsError("GitHub token is invalid.", 500);
  if (!res.ok) throw new StatsError(`GitHub API error (${res.status}).`, 502);
  const json = (await res.json()) as { data?: { user: GqlUser | null }; errors?: { type?: string; message: string }[] };
  const user = json.data?.user;
  if (!user) {
    const notFound = json.errors?.some((e) => e.type === "NOT_FOUND") ?? true;
    throw new StatsError(notFound ? `No GitHub user called @${username}.` : "GitHub API error.", notFound ? 404 : 502);
  }

  const cc = user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
  );
  const summary = summarizeDays(days, year);

  const weights = new Map<string, { color: string; w: number }>();
  const commitsInRepos = cc.commitContributionsByRepository.reduce((s, r) => s + r.contributions.totalCount, 0);
  if (commitsInRepos >= 3) {
    for (const r of cc.commitContributionsByRepository) {
      const lang = r.repository.primaryLanguage;
      if (!lang) continue;
      const cur = weights.get(lang.name) ?? { color: lang.color ?? "#888", w: 0 };
      cur.w += r.contributions.totalCount;
      weights.set(lang.name, cur);
    }
  }
  if (weights.size === 0) {
    for (const r of user.repositories.nodes) {
      if (!r.primaryLanguage) continue;
      const cur = weights.get(r.primaryLanguage.name) ?? { color: r.primaryLanguage.color ?? "#888", w: 0 };
      cur.w += 1;
      weights.set(r.primaryLanguage.name, cur);
    }
  }

  return {
    username: user.login,
    name: user.name || user.login,
    avatarUrl: user.avatarUrl,
    year,
    source: "github",
    totalCommits: cc.totalCommitContributions + cc.restrictedContributionsCount,
    totalContributions: cc.contributionCalendar.totalContributions,
    stars: user.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0),
    languages: toLanguages(weights),
    ...summary,
  };
}

// ---------------------------------------------------------------- Sample data

function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLE_LANGS = [
  { name: "TypeScript", color: "#3178c6" },
  { name: "Python", color: "#3572A5" },
  { name: "Go", color: "#00ADD8" },
  { name: "Rust", color: "#dea584" },
  { name: "JavaScript", color: "#f1e05a" },
  { name: "Swift", color: "#F05138" },
  { name: "C++", color: "#f34b7d" },
];

/** Deterministic, plausible stats for a username. Used by ?mock=1 and when no GITHUB_TOKEN is set. */
export function sampleWrapped(username: string, year: number): Wrapped {
  const rand = seeded(username.toLowerCase() + year);
  const days: Day[] = [];
  const intensity = 2 + rand() * 4;
  const hotMonth = Math.floor(rand() * 12);
  const streakStart = 30 + Math.floor(rand() * 200);
  const streakLen = 12 + Math.floor(rand() * 40);
  for (let i = 0; i < 365; i++) {
    const d = new Date(Date.UTC(year, 0, 1 + i));
    if (d.getUTCFullYear() !== year || d.getTime() > Date.now()) break;
    const wd = (d.getUTCDay() + 6) % 7;
    const inStreak = i >= streakStart && i < streakStart + streakLen;
    const weekend = wd >= 5;
    const hot = d.getUTCMonth() === hotMonth ? 1.8 : 1;
    const active = inStreak || rand() < (weekend ? 0.35 : 0.7);
    const count = active ? Math.max(1, Math.round(rand() * intensity * hot * (weekend ? 0.6 : 1) + (wd === 1 ? 2 : 0))) : 0;
    days.push({ date: d.toISOString().slice(0, 10), count });
  }
  const summary = summarizeDays(days, year);
  const total = days.reduce((s, d) => s + d.count, 0);

  const pool = [...SAMPLE_LANGS].sort(() => rand() - 0.5).slice(0, 3);
  const w = [50 + rand() * 30, 10 + rand() * 20, 5 + rand() * 10];
  const weights = new Map(pool.map((l, i) => [l.name, { color: l.color, w: w[i] }]));

  const isDemo = username.toLowerCase() === "demo";
  return {
    username,
    name: isDemo ? "Gabriel Pineda" : username,
    avatarUrl: isDemo ? null : `https://github.com/${encodeURIComponent(username)}.png`,
    year,
    source: "sample",
    totalCommits: Math.round(total * 0.85),
    totalContributions: total,
    stars: Math.round(rand() * rand() * 900),
    languages: toLanguages(weights),
    ...summary,
  };
}

/** Live data when a token is configured, otherwise (or with mock) deterministic sample data. */
export async function getWrapped(username: string, year: number, mock: boolean): Promise<Wrapped> {
  const token = process.env.GITHUB_TOKEN;
  if (mock || !token) return sampleWrapped(username, year);
  return fetchGithubWrapped(username, year, token);
}
