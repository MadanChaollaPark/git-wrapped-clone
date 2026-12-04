import "server-only";

/** In-memory record of who was wrapped since the server started. Resets on restart. */
const g = globalThis as unknown as { __pulse?: { users: Set<string>; recent: string[] } };
const pulse = (g.__pulse ??= { users: new Set(), recent: [] });

export function recordWrap(username: string) {
  const key = username.toLowerCase();
  pulse.users.add(key);
  pulse.recent = [username, ...pulse.recent.filter((u) => u.toLowerCase() !== key)].slice(0, 20);
}

export function getPulse() {
  return { total: pulse.users.size, recent: pulse.recent };
}
