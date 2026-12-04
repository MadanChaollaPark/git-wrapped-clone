import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { connection, type NextRequest } from "next/server";
import type { ReactNode } from "react";
import { getWrapped, StatsError } from "@/lib/stats";
import { cardThemeIndex, STYLES, THEMES, type CardStyle } from "@/lib/theme";
import { isWrappedYear, MONTHS, USERNAME_RE, WEEKDAYS, YEAR, type Wrapped } from "@/lib/types";

const archivoBlack = readFile(join(process.cwd(), "assets/fonts/ArchivoBlack-Regular.ttf"));

const fmt = (n: number) => n.toLocaleString("en-US");
// Reserve enough width for Archivo Black's wide digits and long language names.
const fit = (value: string, max: number, width: number) => Math.min(max, Math.floor(width / (value.length * 0.82)));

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

function tile({ label, value, sub, bg, fg }: { label: string; value: string; sub?: string; bg: string; fg: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1,
      flexBasis: 0, minWidth: 0, minHeight: 0, background: bg, color: fg, borderRadius: 36, padding: 36 }}>
      <div style={{ fontSize: 26, letterSpacing: 2, textTransform: "uppercase", opacity: 0.75 }}>{label}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: fit(value, 88, 390), lineHeight: 1.1 }}>{value}</div>
        {sub ? <div style={{ fontSize: 26, marginTop: 8, opacity: 0.8 }}>{sub}</div> : null}
      </div>
    </div>
  );
}

function card(d: Wrapped, style: CardStyle, t: (typeof THEMES)[number]): { node: ReactNode; w: number; h: number } {
  const lang = d.languages[0]?.name ?? "—";
  const handle = `@${d.username}`;
  const footer = (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, opacity: 0.8, flexShrink: 0, gap: 24 }}>
      <span>{`GITHUB WRAPPED ${d.year}`}</span>
      <span style={{ fontSize: fit(handle, 26, 510) }}>{handle}</span>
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
              <div style={{ fontSize: fit(d.name, 64, 920), maxWidth: 920 }}>{d.name}</div>
              <div style={{ fontSize: 30, opacity: 0.75 }}>{`@${d.username} · ${d.year} in code`}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 32 }}>
            {[["Commits", fmt(d.totalCommits)], ["Streak", `${d.longestStreak.days}d`], ["Stars", fmt(d.stars)], ["Top lang", lang]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 24, letterSpacing: 2, textTransform: "uppercase", opacity: 0.7 }}>{k}</div>
                <div style={{ fontSize: fit(v, 72, 240), color: t.accent }}>{v}</div>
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
            <div style={{ fontSize: fit(handle, 44, 818) }}>{handle}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 48 }}>I shipped</div>
            <div style={{ fontSize: fit(fmt(d.totalCommits), 260, 950), lineHeight: 1.1, color: t.accent }}>{fmt(d.totalCommits)}</div>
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
            <div style={{ fontSize: 300, color: t.accent }}>{String(d.year).slice(0, 2)}</div>
            <div style={{ fontSize: 300 }}>{String(d.year).slice(2)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, fontSize: 38, flexShrink: 0 }}>
            {[
              ["Commits", fmt(d.totalCommits)],
              ["Longest streak", `${d.longestStreak.days} days`],
              ["Best month", MONTHS[d.topMonth.index]],
              ["Best day", WEEKDAYS[d.topDay.index]],
              ["Stars", fmt(d.stars)],
              ["Top language", lang],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 28, height: 70, borderBottom: `3px solid ${t.fg}` }}>
                <span style={{ flexShrink: 0 }}>{k}</span><span style={{ textAlign: "right", fontSize: fit(v, 38, 460) }}>{v}</span>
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
            <div style={{ fontSize: fit(d.name, 50, 818), maxWidth: 818 }}>{d.name}</div>
            <div style={{ fontSize: 28, opacity: 0.75 }}>{`@${d.username} · my ${d.year} in code`}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, flexGrow: 1, minHeight: 0 }}>
          <div style={{ display: "flex", gap: 24, flexGrow: 1, flexBasis: 0, minHeight: 0 }}>
            {tile({ label: "Commits", value: fmt(d.totalCommits), sub: `${(d.totalCommits / Math.max(1, d.daysInRange)).toFixed(1)} a day`, bg: t.fg, fg: t.bg })}
            {tile({ label: "Streak", value: `${d.longestStreak.days}`, sub: "days", bg: dark, fg: t.fg })}
          </div>
          <div style={{ display: "flex", gap: 24, flexGrow: 1, flexBasis: 0, minHeight: 0 }}>
            {tile({ label: "Best month", value: MONTHS[d.topMonth.index].slice(0, 3), sub: `${fmt(d.topMonth.count)} contributions`, bg: dark, fg: t.fg })}
            {tile({ label: "Best day", value: WEEKDAYS[d.topDay.index].slice(0, 3), sub: `${fmt(d.topDay.count)} contributions`, bg: t.accent, fg: t.accentText })}
          </div>
          <div style={{ display: "flex", gap: 24, flexGrow: 1, flexBasis: 0, minHeight: 0 }}>
            {tile({ label: "Stars", value: fmt(d.stars), bg: dark, fg: t.fg })}
            {tile({ label: "Top language", value: lang, sub: d.languages.slice(1).map((l) => l.name).join(" · "), bg: dark, fg: t.fg })}
          </div>
        </div>
        {footer}
      </div>
    ),
  };
}

export async function GET(request: NextRequest) {
  await connection();
  const p = request.nextUrl.searchParams;
  const username = (p.get("u") ?? "").trim();
  if (!USERNAME_RE.test(username)) return new Response("Bad username", { status: 400 });
  const year = Number(p.get("year") ?? YEAR);
  if (!isWrappedYear(year)) return new Response("Invalid year", { status: 400 });
  const style = (STYLES as readonly string[]).includes(p.get("style") ?? "") ? (p.get("style") as CardStyle) : "Bento";
  const theme = THEMES[cardThemeIndex(p.get("theme"))];

  let data: Wrapped;
  try {
    data = await getWrapped(username, year, p.get("mock") === "1");
  } catch (e) {
    return new Response(e instanceof StatsError ? e.message : "Could not load GitHub data.", {
      status: e instanceof StatsError ? e.status : 500,
    });
  }

  const font = await archivoBlack;
  const { node, w, h } = card(data, style, theme);
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", fontFamily: "Archivo Black" }}>{node}</div>,
    {
      width: w,
      height: h,
      fonts: [{ name: "Archivo Black", data: font, weight: 400, style: "normal" }],
      headers: { "Cache-Control": "public, s-maxage=3600" },
    },
  );
}
