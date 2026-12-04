export type Language = { name: string; color: string; percent: number };

export type Wrapped = {
  username: string;
  name: string;
  avatarUrl: string | null;
  year: number;
  /** "github" when fetched live, "sample" when generated (mock mode or no token). */
  source: "github" | "sample";
  totalCommits: number;
  totalContributions: number;
  activeDays: number;
  daysInRange: number;
  longestStreak: { days: number; start: string | null; end: string | null };
  /** Contributions per month, Jan..Dec. */
  months: number[];
  /** Contributions per weekday, Mon..Sun. */
  weekdays: number[];
  topMonth: { index: number; count: number; days: number };
  topDay: { index: number; count: number };
  stars: number;
  languages: Language[];
};

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const WEEKDAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];

export const YEAR = 2026;

export const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function isWrappedYear(year: number) {
  return Number.isInteger(year) && year >= 2008 && year <= new Date().getUTCFullYear();
}
