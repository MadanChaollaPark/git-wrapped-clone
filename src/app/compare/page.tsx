import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandLink } from "@/components/Brand";
import { CompareForm } from "@/components/Forms";
import { getWrapped } from "@/lib/stats";
import { USERNAME_RE, YEAR, type Wrapped } from "@/lib/types";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim().replace(/^@/, "");

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const a = one(sp.a), b = one(sp.b);
  return { title: a && b ? `@${a} vs @${b} – GitHub Wrapped ${YEAR}` : `Head to head – GitHub Wrapped ${YEAR}` };
}

const fmt = (n: number) => n.toLocaleString("en-US");

function User({ d, right, mock }: { d: Wrapped; right?: boolean; mock: boolean }) {
  return (
    <Link href={`/${YEAR}?u=${d.username}${mock ? "&mock=1" : ""}`} className={`cmp-user${right ? " right" : ""}`}>
      {d.avatarUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={d.avatarUrl} alt="" />
        : <span className="ini">{d.name.slice(0, 2).toUpperCase()}</span>}
      <div><b>{d.name}</b><span>@{d.username}</span></div>
    </Link>
  );
}

function Row({ label, a, b, suffix = "" }: { label: string; a: number; b: number; suffix?: string }) {
  const max = Math.max(1, a, b);
  return (
    <div className="cmp-row">
      <div className={`side left${a > b ? " win" : ""}`}>
        <b>{fmt(a)}{suffix}</b><i style={{ width: `${(a / max) * 100}%` }} />
      </div>
      <div className="label">{label}</div>
      <div className={`side${b > a ? " win" : ""}`}>
        <b>{fmt(b)}{suffix}</b><i style={{ width: `${(b / max) * 100}%` }} />
      </div>
    </div>
  );
}

async function CompareBody({ searchParams }: Props) {
  const sp = await searchParams;
  const a = one(sp.a), b = one(sp.b);
  const mock = one(sp.mock) === "1";
  const ready = USERNAME_RE.test(a) && USERNAME_RE.test(b);

  let pair: [Wrapped, Wrapped] | null = null;
  let error: string | null = null;
  if (ready) {
    try {
      pair = await Promise.all([getWrapped(a, YEAR, mock), getWrapped(b, YEAR, mock)]);
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not load GitHub data.";
    }
  }

  let verdict = "";
  if (pair) {
    const [x, y] = pair;
    const metrics: [number, number][] = [
      [x.totalCommits, y.totalCommits],
      [x.longestStreak.days, y.longestStreak.days],
      [x.activeDays, y.activeDays],
      [x.stars, y.stars],
    ];
    const wins = metrics.reduce((s, [p, q]) => s + (p > q ? 1 : p < q ? -1 : 0), 0);
    verdict = wins === 0 ? "Dead even. Rematch next year." : `@${wins > 0 ? x.username : y.username} takes ${YEAR}.`;
  }

  return (
    <>
        {!pair && <div style={{ marginTop: 10 }}><CompareForm defaultA={a} defaultB={b} mock={mock} /></div>}
        {error && <div className="err-box">{error}</div>}
        {pair && (
          <>
            <div className="cmp-head">
              <User d={pair[0]} mock={mock} />
              <div className="cmp-vs display">vs</div>
              <User d={pair[1]} right mock={mock} />
            </div>
            <Row label="Commits" a={pair[0].totalCommits} b={pair[1].totalCommits} />
            <Row label="Longest streak" a={pair[0].longestStreak.days} b={pair[1].longestStreak.days} suffix="d" />
            <Row label="Active days" a={pair[0].activeDays} b={pair[1].activeDays} />
            <Row label="Contributions" a={pair[0].totalContributions} b={pair[1].totalContributions} />
            <Row label="Stars" a={pair[0].stars} b={pair[1].stars} />
            <div className="verdict display">{verdict}</div>
            {pair.some((p) => p.source === "sample") && (
              <p className="note" style={{ marginTop: 14 }}>{mock ? "Demo data." : "Sample data. Set GITHUB_TOKEN on the server for live stats."}</p>
            )}
            <div style={{ marginTop: 40 }}>
              <div className="mono" style={{ color: "#9a9a9a", marginBottom: 6 }}>Try another pair</div>
              <CompareForm mock={mock} />
            </div>
          </>
        )}
    </>
  );
}

export default function ComparePage({ searchParams }: Props) {
  return (
    <main className="wrap">
      <nav className="nav"><BrandLink /><div className="nav-links"><Link href="/">Unwrap yours</Link></div></nav>
      <section className="cmp">
        <div className="mono" style={{ color: "var(--lime)" }}>Head to head</div>
        <h1 className="display" style={{ fontSize: "clamp(40px, 7vw, 64px)", margin: "10px 0 6px" }}>You vs a friend</h1>
        <p className="sub" style={{ color: "#bdbdbd" }}>Commits, streaks, active days and stars, side by side for {YEAR}.</p>
        <Suspense fallback={<div className="err-box mono">Loading head to head…</div>}>
          <CompareBody searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
