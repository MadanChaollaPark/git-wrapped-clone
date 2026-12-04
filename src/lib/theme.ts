export const COLOR = {
  ink: "#0B0B0B",
  paper: "#F6F4EE",
  green: "#39D353",
  lime: "#D4FF3F",
  pink: "#FF4FB0",
  cobalt: "#2E3BFF",
  tangerine: "#FF6A1F",
  lilac: "#C9B3FF",
};

/** Share-card colour themes: background, foreground, accent. */
export const THEMES = [
  { name: "Lime", bg: COLOR.lime, fg: COLOR.ink, accent: COLOR.cobalt, accentText: "#FFFFFF" },
  { name: "Cobalt", bg: COLOR.cobalt, fg: "#FFFFFF", accent: COLOR.lime, accentText: COLOR.ink },
  { name: "Pink", bg: COLOR.pink, fg: COLOR.ink, accent: "#4A053D", accentText: "#FFFFFF" },
  { name: "Ink", bg: COLOR.ink, fg: COLOR.paper, accent: COLOR.green, accentText: COLOR.ink },
  { name: "Tangerine", bg: COLOR.tangerine, fg: COLOR.ink, accent: "#451C07", accentText: COLOR.paper },
];

export const STYLES = ["Bento", "Headline", "Poster", "OG"] as const;
export type CardStyle = (typeof STYLES)[number];

export function cardThemeIndex(value: string | null) {
  return Math.abs(Math.trunc(Number(value))) % THEMES.length || 0;
}
