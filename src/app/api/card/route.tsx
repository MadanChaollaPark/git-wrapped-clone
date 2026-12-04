import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import type { ReactNode } from "react";
import { getWrapped } from "@/lib/stats";
import { STYLES, THEMES, type CardStyle } from "@/lib/theme";
import { MONTHS, USERNAME_RE, WEEKDAYS, YEAR, type Wrapped } from "@/lib/types";

let fontCache: Promise<ArrayBuffer | null> | null = null;

/** Archivo Black as TTF (Satori cannot read woff2). Falls back to the built-in font. */
function loadFont() {
  fontCache ??= (async () => {
    try {
      const css = await (await fetch("https://fonts.googleapis.com/css2?family=Archivo+Black")).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
      if (!url) return null;
      return await (await fetch(url)).arrayBuffer();
    } catch {
      return null;
    }
  })();
  return fontCache;
}

const fmt = (n: number) => n.toLocaleString("en-US");

function avatar(d: Wrapped, size: number, fg: string, bg: string) {
  if (d.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`${d.avatarUrl}${d.avatarUrl.includes("?") ? "&" : "?"}s=240`} width={size} height={size}
        style={{ borderRadius: size / 2, border: `4px solid ${fg}` }} alt="" />
    );
  }
  const initials = d.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div style={{ width: size, height: size, borderRadius: size / 2, background: fg, color: bg,
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.4 }}>{initials}</div>
  );
}

function tile({ label, value, sub, bg, fg, grow = 1 }: { label: string; value: string; sub?: string; bg: string; fg: string; grow?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: grow,
      flexBasis: 0, background: bg, color: fg, borderRadius: 36, padding: 36 }}>
      <div style={{ fontSize: 26, letterSpacing: 2, textTransform: "uppercase", opacity: 0.75 }}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 88, lineHeight: 1 }}>{value}</div>
        {sub ? <div style={{ fontSize: 28, marginTop: 8, opacity: 0.8 }}>{sub}</div> : null}
      </div>
    </div>
  );
}

function card(d: Wrapped, style: CardStyle, t: (typeof THEMES)[number]): { node: ReactNode; w: number; h: number } {
  const lang = d.languages[0]?.name ?? "—";
  const footer = (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, opacity: 0.8 }}>
      <span>{`GITHUB WRAPPED ${d.year}`}</span>
      <span>{`@${d.username}`}</span>
    </div>
  );

  if (style === "OG") {
    return {
      w: 1200, h: 630,
      node: (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%",
          height: "100%", background: t.bg, color: t.fg, padding: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {avatar(d, 120, t.fg, t.bg)}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 64 }}>{d.name}</div>
              <div style={{ fontSize: 30, opacity: 0.75 }}>{`@${d.username} · ${d.year} in code`}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 56 }}>
            {[["Commits", fmt(d.totalCommits)], ["Streak", `${d.longestStreak.days}d`], ["Stars", fmt(d.stars)], ["Top lang", lang]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 24, letterSpacing: 2, textTransform: "uppercase", opacity: 0.7 }}>{k}</div>
                <div style={{ fontSize: 72, color: t.accent }}>{v}</div>
              </div>
            ))}
          </div>
          {footer}
        </div>
      ),
    };
  }


  if (style === "Headline") {
    return {
      w: 1080, h: 1350,
      node: (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: t.bg, color: t.fg, padding: 64, gap: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {avatar(d, 110, t.fg, t.bg)}
            <div style={{ fontSize: 44 }}>{`@${d.username}`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 48 }}>I shipped</div>
            <div style={{ fontSize: 260, lineHeight: 0.9, color: t.accent }}>{fmt(d.totalCommits)}</div>
            <div style={{ fontSize: 72, lineHeight: 1 }}>{`commits in ${d.year}.`}</div>
            <div style={{ fontSize: 36, marginTop: 40, opacity: 0.85 }}>
              {`${d.longestStreak.days}-day streak · ${MONTHS[d.topMonth.index]} was my month · mostly ${lang}`}
            </div>
          </div>
          {footer}
        </div>
      ),
    };
  }

  if (style === "Poster") {
    return {
      w: 1080, h: 1350,
      node: (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: t.bg, color: t.fg, padding: 64, gap: 32 }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 0.8 }}>
            <div style={{ fontSize: 340, color: t.accent }}>{String(d.year).slice(0, 2)}</div>
            <div style={{ fontSize: 340 }}>{String(d.year).slice(2)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 40 }}>
            {[
              ["Commits", fmt(d.totalCommits)],
              ["Longest streak", `${d.longestStreak.days} days`],
              ["Best month", MONTHS[d.topMonth.index]],
              ["Best day", WEEKDAYS[d.topDay.index]],
              ["Stars", fmt(d.stars)],
              ["Top language", lang],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", borderBottom: `3px solid ${t.fg}`, paddingBottom: 10 }}>
                <span>{k}</span><span>{v}</span>
              </div>
            ))}
          </div>
          {footer}
        </div>
      ),
    };
  }

  // Bento
  const dark = "rgba(0,0,0,0.14)";
  return {
    w: 1080, h: 1350,
    node: (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: t.bg, color: t.fg, padding: 64, gap: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {avatar(d, 110, t.fg, t.bg)}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 50 }}>{d.name}</div>
            <div style={{ fontSize: 28, opacity: 0.75 }}>{`@${d.username} · my ${d.year} in code`}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, flexGrow: 1 }}>
          <div style={{ display: "flex", gap: 24, flexGrow: 1 }}>
            {tile({ label: "Commits", value: fmt(d.totalCommits), sub: `${(d.totalCommits / Math.max(1, d.daysInRange)).toFixed(1)} a day`, bg: t.fg, fg: t.bg, grow: 3 })}
            {tile({ label: "Streak", value: `${d.longestStreak.days}`, sub: "days", bg: dark, fg: t.fg, grow: 2 })}
          </div>
          <div style={{ display: "flex", gap: 24, flexGrow: 1 }}>
            {tile({ label: "Best month", value: MONTHS[d.topMonth.index].slice(0, 3), sub: `${fmt(d.topMonth.count)} contributions`, bg: dark, fg: t.fg, grow: 2 })}
            {tile({ label: "Best day", value: WEEKDAYS[d.topDay.index].slice(0, 3), sub: `${fmt(d.topDay.count)} contributions`, bg: t.accent, fg: t.bg === t.accent ? t.fg : "#0B0B0B", grow: 3 })}
          </div>
          <div style={{ display: "flex", gap: 24, flexGrow: 1 }}>
            {tile({ label: "Stars", value: fmt(d.stars), bg: dark, fg: t.fg })}
            {tile({ label: "Top language", value: lang, sub: d.languages.slice(1).map((l) => l.name).join(" · "), bg: dark, fg: t.fg, grow: 2 })}
          </div>
        </div>
        {footer}
      </div>
    ),
  };
}

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const username = (p.get("u") ?? "").trim();
  if (!USERNAME_RE.test(username)) return new Response("Bad username", { status: 400 });
  const style = (STYLES as readonly string[]).includes(p.get("style") ?? "") ? (p.get("style") as CardStyle) : "Bento";
  const theme = THEMES[Math.abs(Number(p.get("theme") ?? 0)) % THEMES.length] ?? THEMES[0];

  let data: Wrapped;
  try {
    data = await getWrapped(username, Number(p.get("year") ?? YEAR), p.get("mock") === "1");
  } catch (e) {
    return new Response(e instanceof Error ? e.message : "Error", { status: 404 });
  }

  const font = await loadFont();
  const { node, w, h } = card(data, style, theme);
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", fontFamily: font ? "Archivo Black" : undefined }}>{node}</div>,
    {
      width: w,
      height: h,
      fonts: font ? [{ name: "Archivo Black", data: font, weight: 400, style: "normal" }] : undefined,
      headers: { "Cache-Control": "public, s-maxage=3600" },
    },
  );
}
