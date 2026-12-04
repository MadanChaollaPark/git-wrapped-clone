# GitHub Wrapped 2026

An unofficial GitHub year-in-review app built with Next.js 16. Enter a GitHub username to see an animated recap, download a share card, or compare two profiles.

## Features

- Story slides for the year, profile, longest streak, commits, busiest month and weekday, stars, languages, and summary.
- Auto-advancing progress bars, tap and arrow-key navigation, Space to pause, press-and-hold pause, replay, and `?s=` slide links.
- Bento, Headline, and Poster cards at 1080 × 1350, plus an OG card at 1200 × 630. All four export as PNG.
- Five colour themes, PNG downloads, copyable summary links, and sharing on X.
- Responsive landing page, featured profiles, and username comparisons.
- Server-side GitHub GraphQL data, deterministic sample data, and an in-memory recent-wrap counter.

## Setup

Use Node.js 20.9 or newer.

```sh
npm install
```

Create `.env.local` in the project root and set `GITHUB_TOKEN` to a GitHub personal access token with `read:user` and `public_repo` scopes.

```dotenv
GITHUB_TOKEN=your_personal_access_token
```

Keep the token server-side. `.env*` files are ignored by Git. Without a token, the app serves sample data. Add `mock=1` to explicitly request sample data even when a token is configured. A configured invalid token returns an error rather than silently substituting samples.

```sh
npm run dev
```

Open http://localhost:3000. Try `/2026?mock=1&u=demo`, `/2026?u=torvalds&s=summary`, or `/compare?a=torvalds&b=gaearon`.

## Commands

```sh
npm run dev          # Development server
npm run lint         # ESLint
npx tsc --noEmit      # TypeScript check
npm run build        # Production build
npm start            # Production server (build first)
```

Run a local production server on port 3456 after building.

```sh
npm run build
PORT=3456 npm start
```

Restart the actual `next-server` process after rebuilding so an earlier server does not continue serving stale code. Cache Components are enabled; request-dependent page content lives inside Suspense boundaries.

## API

All endpoints use GET.

| Endpoint | Parameters | Response |
| --- | --- | --- |
| `/api/stats?username=torvalds&year=2026&mock=1` | Requires `username`. Accepts `year` (defaults to 2026) and `mock=1`. | JSON profile, source (`github` or `sample`), commits, contributions, streak, monthly and weekday totals, stars and languages. Invalid input returns 400. Missing users return 404. |
| `/api/card?u=demo&style=Bento&theme=1&mock=1` | Requires `u`. Accepts `style=Bento\|Headline\|Poster\|OG`, `theme=0..4`, `year` and `mock=1`. | PNG. Defaults to Bento and Lime. Theme indices 0 through 4 select Lime, Cobalt, Pink, Ink and Tangerine. |
| `/api/pulse` | None | Uncached JSON `{ "total": 0, "recent": [] }`. Counts unique non-mock wraps in the current server process and resets on restart. |

GitHub results and cards use one-hour cache lifetimes. Stats cover the selected year through today. Stars count the current totals across up to 100 non-fork owned repositories. Languages use commit weights for up to 50 repositories, with repository languages as the fallback. Cards use the bundled Archivo Black typeface under the SIL Open Font License.

## Disclaimer

This is an unofficial clone for demonstration and learning. It is not affiliated with, endorsed by, or operated by git-wrapped.com or GitHub.
