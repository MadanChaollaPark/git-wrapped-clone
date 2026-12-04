"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardThemeIndex, COLOR, STYLES, THEMES, type CardStyle } from "@/lib/theme";
import { MONTHS, USERNAME_RE, WEEKDAYS, YEAR, type Wrapped } from "@/lib/types";

const fmt = (n: number) => n.toLocaleString("en-US");
const DARK_BGS = new Set([COLOR.cobalt, COLOR.ink]);

function shortDate(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  return `${MONTHS[d.getUTCMonth()].slice(0, 3).toUpperCase()} ${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Animates 0 → value once, honouring prefers-reduced-motion. */
function CountUp({ value, ms = 1400, decimals = 0 }: { value: number; ms?: number; decimals?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const dur = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = dur ? Math.min(1, (t - start) / dur) : 1;
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{decimals ? n.toFixed(decimals) : fmt(Math.round(n))}</>;
}

// ------------------------------------------------------------------ Slides

type SlideProps = { d: Wrapped };

function YearSlide() {
  return (
    <div className="slide" style={{ justifyContent: "space-between" }}>
      <div className="display" style={{ fontSize: "clamp(150px, 50vw, 200px)", lineHeight: 0.85, marginTop: 10 }}>
        <div className="pop">20</div>
        <div className="pop" style={{ animationDelay: ".2s" }}>26</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div className="lead in d3" style={{ maxWidth: 200 }}>Your year in code is ready.</div>
        <div className="mono in d4">Tap →</div>
      </div>
    </div>
  );
}

function IntroSlide({ d }: SlideProps) {
  const first = d.name.split(/\s+/)[0];
  const initials = d.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="slide">
      <div className="pop" style={{ width: 96, height: 96, borderRadius: 24, overflow: "hidden", background: COLOR.ink,
        color: COLOR.lime, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, fontWeight: 900 }}>
        {d.avatarUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={d.avatarUrl} alt="" width={96} height={96} />
          : initials}
      </div>
      <div className="display in d1" style={{ fontSize: 54, marginTop: 28 }}>Hey, {first}.</div>
      <div className="lead in d2" style={{ fontSize: 30 }}>You pushed a lot of code this year. Let&apos;s rewind it.</div>
      <div className="foot in d3">@{d.username}<br />{d.year} edition</div>
    </div>
  );
}

function StreakSlide({ d }: SlideProps) {
  const { days, start, end } = d.longestStreak;
  const squares = Math.min(days, 11);
  return (
    <div className="slide">
      <div className="kicker in">Longest streak</div>
      <div className="lead in d1">Your longest run of active days</div>
      <div className="display huge pop" style={{ color: COLOR.lime, marginTop: 6 }}><CountUp value={days} ms={1100} /></div>
      <div className="display in d2" style={{ fontSize: 40 }}>{days === 1 ? "day" : "days"}</div>
      <div className="streak-row" aria-hidden>
        {Array.from({ length: squares }, (_, i) => <i key={i} style={{ animationDelay: `${0.6 + i * 0.07}s` }} />)}
      </div>
      <div className="foot in d4">{start && `${shortDate(start)} → ${shortDate(end)}`}<br />Your best run of {d.year}</div>
    </div>
  );
}

function numberStyle(value: number, max: number) {
  const size = Math.min(max, 340 / (fmt(value).length * 0.78));
  return { "--stat-mobile": `${size / 3.9}cqw`, "--stat-max": `${size}px` } as React.CSSProperties;
}

function CommitsSlide({ d }: SlideProps) {
  const perDay = d.totalCommits / Math.max(1, d.daysInRange);
  const cloud = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    top: (i * 37) % 100, left: ((i * 53) % 110) - 10, delay: -((i * 0.7) % 9),
  })), []);
  return (
    <div className="slide">
      <div className="cloud" aria-hidden>
        {cloud.map((c, i) => <span key={i} style={{ top: `${c.top}%`, left: `${c.left}%`, animationDelay: `${c.delay}s` }}>git commit</span>)}
      </div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1 }}>
        <div className="kicker in">Total commits</div>
        <div className="display pop stat-number" style={{ ...numberStyle(d.totalCommits, 112), marginTop: 40 }}><CountUp value={d.totalCommits} /></div>
        <div className="lead in d2">Typing, clicking, shipping. That&apos;s {perDay.toFixed(1)} commits a day.</div>
        <div className="foot in d3">That&apos;s a lot of code shipped</div>
      </div>
    </div>
  );
}

function MonthSlide({ d }: SlideProps) {
  const max = Math.max(1, ...d.months);
  return (
    <div className="slide">
      <div className="kicker in">Most productive month</div>
      <div className="lead in d1">Every coder has a moment. Yours was</div>
      <div className="display pop story-month">{MONTHS[d.topMonth.index]}</div>
      <div className="lead in d2" style={{ fontSize: 20 }}>{fmt(d.topMonth.count)} contributions in {d.topMonth.days} days.</div>
      <div className="months" aria-hidden>
        {d.months.map((m, i) => (
          <div key={i} className={`col${i === d.topMonth.index ? " top" : ""}`}>
            <i className="grow" style={{ height: `${Math.max(3, (m / max) * 100)}%`, animationDelay: `${0.3 + i * 0.05}s` }} />
            <b>{MONTHS[i][0]}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function DaySlide({ d }: SlideProps) {
  const max = Math.max(1, ...d.weekdays);
  const day = WEEKDAYS[d.topDay.index];
  return (
    <div className="slide">
      <div className="kicker in">Peak performance day</div>
      <div className="lead in d1">We analysed your patterns. One day stood out.</div>
      <div className="days">
        {d.weekdays.map((c, i) => (
          <div key={i} className={`row in${i === d.topDay.index ? " top" : ""}`} style={{ animationDelay: `${0.2 + i * 0.06}s` }}>
            <span>{WEEKDAYS[i]}</span>
            <i className="growx" style={{ width: `${Math.max(4, (c / max) * 62)}%`, animationDelay: `${0.4 + i * 0.06}s` }} />
          </div>
        ))}
      </div>
      <div className="lead in d4" style={{ marginTop: "auto" }}>{fmt(d.topDay.count)} contributions on {day}s. The code just flows.</div>
    </div>
  );
}

function StarsSlide({ d }: SlideProps) {
  return (
    <div className="slide">
      <div className="kicker in">Stars</div>
      <div className="lead in d1">People noticed.</div>
      <div className="star pop" aria-hidden>★</div>
      <div className="display pop stat-number" style={{ ...numberStyle(d.stars, 120), color: COLOR.lime, animationDelay: ".15s" }}><CountUp value={d.stars} /></div>
      <div className="lead in d2">stars across your repositories.</div>
      <div className="foot in d3">Keep shipping things people love</div>
    </div>
  );
}

function LanguagesSlide({ d }: SlideProps) {
  return (
    <div className="slide">
      <div className="kicker in">Top languages</div>
      <div className="lead in d1">You speak fluent</div>
      <div className="display pop" style={{ fontSize: "clamp(48px, 15vw, 70px)", marginTop: 8, wordBreak: "break-word" }}>{d.languages[0].name}</div>
      <div className="langs">
        {d.languages.map((l, i) => (
          <div key={l.name} className={`l in d${i + 2}`}>
            <div><span>{l.name}</span><span>{l.percent}%</span></div>
            <i className="growx" style={{ width: `${Math.max(6, l.percent)}%`, background: l.color, animationDelay: `${0.4 + i * 0.15}s` }} />
          </div>
        ))}
      </div>
      <div className="foot in d5">Weighted by your commits in {d.year}</div>
    </div>
  );
}

function SummarySlide({ d, style, theme, setStyle, setTheme, replay, mock }: SlideProps & {
  style: CardStyle; theme: number; setStyle: (s: CardStyle) => void; setTheme: (t: number) => void; replay: () => void; mock: boolean;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const [retry, setRetry] = useState(0);
  const q = `u=${encodeURIComponent(d.username)}&style=${style}&theme=${theme}${mock ? "&mock=1" : ""}`;
  const src = `/api/card?${q}`;
  const previewSrc = retry ? `${src}&retry=${retry}` : src;
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/${d.year}?${q}&s=summary` : "";
  const loaded = loadedSrc === previewSrc;

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyError(false);
      setCopied(true);
    } catch { setCopyError(true); }
  }

  return (
    <div className="slide summary">
      <div className="kicker">Your {d.year} card</div>
      <div className={`card${style === "OG" ? " og" : ""}`}>
        {!loaded && <div className="ld mono">{failedSrc === previewSrc ? <button onClick={() => setRetry((i) => i + 1)}>Card failed to load. Retry →</button> : "Rendering…"}</div>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={previewSrc} src={previewSrc} alt={`@${d.username}'s ${d.year} GitHub Wrapped card`} onLoad={() => setLoadedSrc(previewSrc)} onError={() => setFailedSrc(previewSrc)} style={{ opacity: loaded ? 1 : 0 }} />
      </div>
      <div className="seg" role="group" aria-label="Card style">
        {STYLES.map((s) => <button key={s} className={s === style ? "on" : ""} aria-pressed={s === style} onClick={() => setStyle(s)}>{s}</button>)}
      </div>
      <div className="seg" role="group" aria-label="Card colour">
        {THEMES.map((t, i) => (
          <button key={t.name} className={`swatch${i === theme ? " on" : ""}`} style={{ background: t.bg }} onClick={() => setTheme(i)} aria-pressed={i === theme} aria-label={t.name} title={t.name} />
        ))}
      </div>
      <div className="actions">
        <a className="btn-lime" href={src} download={`github-wrapped-${d.year}-${d.username}.png`}>Download PNG</a>
        <button className="ghost" style={{ justifyContent: "center" }} onClick={copy}>{copied ? "Copied!" : "Copy link"}</button>
        <a className="ghost" style={{ justifyContent: "center" }} target="_blank" rel="noreferrer"
          href={`https://x.com/intent/post?text=${encodeURIComponent(`My ${d.year} on GitHub: ${fmt(d.totalCommits)} commits, ${d.longestStreak.days}-day streak.`)}&url=${encodeURIComponent(shareUrl)}`}>
          Share on X
        </a>
        <button className="ghost" style={{ justifyContent: "center" }} onClick={replay}>↺ Replay</button>
      </div>
      {copyError && <p className="note" role="alert">Clipboard unavailable. Copy this link: <input aria-label="Share link" readOnly value={shareUrl} onFocus={(e) => e.target.select()} /></p>}
      <div className="actions">
        <Link className="ghost" style={{ justifyContent: "center" }} href={`/compare?a=${encodeURIComponent(d.username)}${mock ? "&mock=1" : ""}`}>Compare with a friend</Link>
        <Link className="ghost" style={{ justifyContent: "center" }} href="/">Unwrap another</Link>
      </div>
      {d.source === "sample" && (
        <div className="note">{mock ? "Demo data." : "Sample data: set GITHUB_TOKEN on the server for live stats."}</div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Player

type Story = { id: string; bg: string; duration: number; render: () => React.ReactNode };

const LOAD_STEPS = ["Loading your profile…", "Reading your contribution history…", "Finding your most active days…", "Building your recap…"];

function Loader({ username, error }: { username: string; error: string | null }) {
  const [pct, setPct] = useState(4);
  useEffect(() => {
    const id = setInterval(() => setPct((p) => Math.min(96, p + Math.max(1, (100 - p) * 0.08))), 160);
    return () => clearInterval(id);
  }, []);
  const step = Math.min(LOAD_STEPS.length - 1, Math.floor(pct / 26));
  if (error) {
    return (
      <div className="slide loader interactive" style={{ pointerEvents: "auto" }}>
        <div className="pct" style={{ color: COLOR.pink }}>Couldn&apos;t unwrap</div>
        <div className="who display">@{username}</div>
        <div className="msg">{error}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <Link className="btn-lime" href="/">Try another</Link>
          <Link className="ghost" href={`/${YEAR}?mock=1&u=demo`}>Watch demo</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="slide loader">
      <div className="pct">Fetching {YEAR} · {Math.round(pct)}%</div>
      <div className="who display">@{username}</div>
      <div className="msg">{LOAD_STEPS[step]}</div>
      {step < LOAD_STEPS.length - 1 && <div className="next">Next up: {LOAD_STEPS[step + 1].replace("…", "").toLowerCase()}.</div>}
      <div className="track"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function StoryPlayer() {
  const params = useSearchParams();
  const rawUser = (params.get("u") ?? "").trim().replace(/^@/, "");
  const mock = params.get("mock") === "1";
  const username = USERNAME_RE.test(rawUser) ? rawUser : "";

  return <Player key={`${username}:${mock}`} username={username} mock={mock} />;
}

function Player({ username, mock }: { username: string; mock: boolean }) {
  const params = useSearchParams();
  const [data, setData] = useState<Wrapped | null>(null);
  const [error, setError] = useState<string | null>(username ? null : "Add ?u=<github-username> to the URL.");
  const [slideId, setSlideId] = useState(() => params.get("s"));
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [style, setStyle] = useState<CardStyle>(() => {
    const s = params.get("style");
    return (STYLES as readonly string[]).includes(s ?? "") ? (s as CardStyle) : "Bento";
  });
  const [theme, setTheme] = useState(() => cardThemeIndex(params.get("theme")));
  const stopped = paused || holding;
  const pausedRef = useRef(stopped);
  useEffect(() => { pausedRef.current = stopped; }, [stopped]);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!username) return;
    const ctrl = new AbortController();
    const started = Date.now();
    fetch(`/api/stats?username=${encodeURIComponent(username)}&year=${YEAR}${mock ? "&mock=1" : ""}`, { signal: ctrl.signal })
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Could not load GitHub data.");
        // Keep the loader on screen briefly so it reads as a reveal, not a flash.
        await new Promise((res) => setTimeout(res, Math.max(0, 1800 - (Date.now() - started))));
        if (!ctrl.signal.aborted) setData(json as Wrapped);
      })
      .catch((e) => { if (!ctrl.signal.aborted) setError(e.message); });
    return () => ctrl.abort();
  }, [username, mock]);

  const stories: Story[] = useMemo(() => {
    if (!data) return [];
    const s: Story[] = [
      { id: "year", bg: COLOR.lime, duration: 4000, render: () => <YearSlide /> },
      { id: "intro", bg: COLOR.green, duration: 5000, render: () => <IntroSlide d={data} /> },
      { id: "streak", bg: COLOR.cobalt, duration: 6500, render: () => <StreakSlide d={data} /> },
      { id: "commits", bg: COLOR.pink, duration: 6500, render: () => <CommitsSlide d={data} /> },
      { id: "month", bg: COLOR.tangerine, duration: 6500, render: () => <MonthSlide d={data} /> },
      { id: "day", bg: COLOR.lilac, duration: 6500, render: () => <DaySlide d={data} /> },
    ];
    if (data.stars > 0) s.push({ id: "stars", bg: COLOR.ink, duration: 6000, render: () => <StarsSlide d={data} /> });
    if (data.languages.length > 0) s.push({ id: "languages", bg: COLOR.paper, duration: 6500, render: () => <LanguagesSlide d={data} /> });
    s.push({ id: "summary", bg: COLOR.ink, duration: Infinity, render: () => null });
    return s;
  }, [data]);

  const index = Math.max(0, stories.findIndex((s) => s.id === slideId));
  const current = stories[index];
  const last = stories.length - 1;
  const go = useCallback((i: number) => setSlideId(stories[Math.max(0, Math.min(last, i))]?.id ?? null), [stories, last]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // Keep ?s= in sync without a navigation.
  useEffect(() => {
    if (!current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("s") === current.id) return;
    url.searchParams.set("s", current.id);
    window.history.replaceState(window.history.state, "", url);
  }, [current]);

  // Progress timer for the active slide.
  useEffect(() => {
    if (!current || !Number.isFinite(current.duration)) return;
    let elapsed = 0;
    let lastT = performance.now();
    let raf = 0;
    const resetClock = () => { lastT = performance.now(); };
    const tick = (t: number) => {
      if (!pausedRef.current && !document.hidden) elapsed += t - lastT;
      lastT = t;
      const p = Math.min(1, elapsed / current.duration);
      if (barRef.current) barRef.current.style.width = `${p * 100}%`;
      if (p >= 1) { next(); return; }
      raf = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", resetClock);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", resetClock);
    };
  }, [current, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("button, a, input, select, textarea")) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " " && stories[index]?.id !== "summary") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, index, stories]);

  // Press-and-hold pauses; a quick tap navigates.
  const press = useRef<{ t: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => () => { if (press.current) clearTimeout(press.current.timer); }, []);
  const cancelPress = () => {
    if (!press.current) return;
    clearTimeout(press.current.timer);
    press.current = null;
    setHolding(false);
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { t: Date.now(), timer: setTimeout(() => setHolding(true), 220) };
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>, dir: 1 | -1) => {
    if (!e.isPrimary || !press.current) return;
    const held = Date.now() - press.current.t > 220;
    cancelPress();
    if (!held) (dir === 1 ? next : prev)();
  };

  const bg = current?.bg ?? COLOR.ink;
  const fg = DARK_BGS.has(bg) ? "#FFFFFF" : COLOR.ink;
  const isSummary = current?.id === "summary";

  return (
    <div className="stage">
      <button className="side-btn prev"
        onClick={prev} disabled={!data || index === 0} aria-label="Previous screen">←</button>
      <button className="side-btn next"
        onClick={next} disabled={!data || index >= last} aria-label="Next screen">→</button>

      <div className={`phone${stopped ? " paused" : ""}`} style={{ background: bg, color: fg }}>
        {data && (
          <div className="bars" aria-hidden>
            {stories.map((s, i) => (
              <div key={s.id} className="bar" style={{ background: DARK_BGS.has(bg) ? "rgba(255,255,255,.28)" : "rgba(0,0,0,.18)" }}>
                <i
                  ref={i === index ? (el) => { barRef.current = el; } : undefined}
                  style={{ width: i < index ? "100%" : i === index && isSummary ? "100%" : i > index ? "0%" : undefined, background: fg }}
                />
              </div>
            ))}
          </div>
        )}
        <div className="chrome mono" style={{ fontSize: 10 }}>
          <Link href="/" className="tag" style={{ pointerEvents: "auto" }}><span className="sq" />GitHub Wrapped</Link>
          {data && !isSummary && (
            <button className="pill mono" style={{ fontSize: 10 }} onClick={() => setPaused((p) => !p)}>{paused ? "▶ Play" : "❚❚ Pause"}</button>
          )}
        </div>

        {!data && <Loader username={username || "?"} error={error} />}

        {data && current && !isSummary && (
          <>
            <div key={current.id} style={{ position: "absolute", inset: 0 }}>{current.render()}</div>
            <div className="tap l" onPointerDown={onDown} onPointerUp={(e) => onUp(e, -1)} onLostPointerCapture={cancelPress} aria-hidden />
            <div className="tap r" onPointerDown={onDown} onPointerUp={(e) => onUp(e, 1)} onLostPointerCapture={cancelPress} aria-hidden />
          </>
        )}

        {data && isSummary && (
          <SummarySlide d={data} style={style} theme={theme} setStyle={setStyle} setTheme={setTheme} mock={mock}
            replay={() => { setPaused(false); go(0); }} />
        )}
      </div>
    </div>
  );
}
