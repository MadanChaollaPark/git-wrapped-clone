import Link from "next/link";
import { BrandLink } from "@/components/Brand";
import { CompareForm, LiveCounter, UnwrapForm } from "@/components/Forms";
import { YEAR } from "@/lib/types";

const FEATURED = [
  { u: "torvalds", blurb: "Creator of Linux and git", style: "Bento", theme: 0 },
  { u: "yyx990803", blurb: "Creator of Vue.js", style: "Headline", theme: 1 },
  { u: "sindresorhus", blurb: "Maintainer of a thousand packages", style: "Poster", theme: 2 },
  { u: "gaearon", blurb: "Co-author of Redux, React core", style: "Headline", theme: 3 },
  { u: "taylorotwell", blurb: "Creator of Laravel", style: "Bento", theme: 4 },
  { u: "levelsio", blurb: "Maker of Nomad List and Photo AI", style: "Poster", theme: 0 },
];

const TILES = [
  { top: 10, left: 170, size: 150, bg: "var(--lime)", r: "6deg", label: "20" },
  { top: 120, left: 30, size: 120, bg: "var(--pink)", r: "-8deg", label: "26" },
  { top: 190, left: 190, size: 110, bg: "var(--cobalt)", r: "10deg", label: "★" },
  { top: 20, left: 40, size: 70, bg: "var(--tangerine)", r: "-4deg", label: "" },
  { top: 270, left: 90, size: 60, bg: "var(--lilac)", r: "12deg", label: "" },
];

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <div className="topbar">
          <span><span className="dot" />Developers are unwrapping right now</span>
          <span className="hide-sm mono">Open source clone</span>
        </div>
        <nav className="nav">
          <BrandLink />
          <div className="nav-links">
            <Link href="/compare">Compare</Link>
            <Link href={`/${YEAR}?mock=1&u=demo`} className="hide-sm">Demo</Link>
          </div>
        </nav>

        <section className="hero">
          <div>
            <h1 className="display">Your year<span>in code.</span></h1>
            <p>Type a GitHub username. We replay your {YEAR} as a story: commits, streaks, stars, languages. Then you get a card to share.</p>
            <UnwrapForm />
            <div className="hero-links">
              <Link href={`/${YEAR}?mock=1&u=demo`}>Watch a demo →</Link>
              <Link href="/compare">Head to head →</Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden>
            {TILES.map((t, i) => (
              <div key={i} className="tile float display"
                style={{ top: t.top, left: t.left, width: t.size, height: t.size, background: t.bg,
                  transform: `rotate(${t.r})`, ["--r" as string]: t.r, animationDelay: `${i * 0.7}s`,
                  fontSize: t.size * 0.45, color: t.bg === "var(--cobalt)" ? "var(--lime)" : "var(--ink)" }}>
                {t.label}
              </div>
            ))}
          </div>
        </section>
      </div>

      <LiveCounter fallback={FEATURED.map((f) => f.u)} />

      <div className="wrap">
        <section className="section">
          <div className="mono" style={{ color: "var(--lime)" }}>Examples</div>
          <h2 className="display">Featured profiles</h2>
          <p className="sub">Their {YEAR} cards in 4 styles and 5 colours, made from public GitHub data. Tap one to watch the full story.</p>
          <div className="featured">
            {FEATURED.map((f) => (
              <Link key={f.u} href={`/${YEAR}?u=${f.u}&theme=${f.theme}&style=${f.style}`} className="feat">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/card?u=${f.u}&style=${f.style}&theme=${f.theme}`} alt={`@${f.u}'s ${YEAR} GitHub Wrapped card`} loading="lazy" />
                <div className="meta"><b>@{f.u}</b><span>{f.blurb} · {f.style} style</span></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="mono" style={{ color: "var(--lime)" }}>Head to head</div>
          <h2 className="display">You vs a friend</h2>
          <p className="sub">Put your {YEAR} next to a friend&apos;s. Commits, streaks, active days and stars.</p>
          <CompareForm />
        </section>

        <footer className="footer">
          <span>© {YEAR} GitHub Wrapped clone · Not affiliated with GitHub</span>
          <nav>
            <Link href={`/${YEAR}?mock=1&u=demo`}>Demo</Link>
            <Link href="/compare">Compare</Link>
            <a href="https://docs.github.com/en/graphql" target="_blank" rel="noreferrer">GitHub GraphQL</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
