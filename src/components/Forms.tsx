"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { USERNAME_RE, YEAR } from "@/lib/types";

const clean = (s: string) => s.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/\/.*$/, "");

export function UnwrapForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = clean(value);
    if (!USERNAME_RE.test(u)) {
      setError("That doesn't look like a GitHub username.");
      return;
    }
    router.push(`/${YEAR}?u=${encodeURIComponent(u)}`);
  }

  return (
    <form onSubmit={submit}>
      <div className="unwrap">
        <span className="at">@</span>
        <input
          aria-label="GitHub username"
          placeholder="github-username"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(null); }}
        />
        <button className="btn-lime" type="submit" disabled={!value.trim()}>
          Unwrap <span className="mono">{YEAR}</span> →
        </button>
      </div>
      {error && <div className="form-error">{error}</div>}
    </form>
  );
}

export function CompareForm({ defaultA = "", defaultB = "", mock = false }: { defaultA?: string; defaultB?: string; mock?: boolean }) {
  const router = useRouter();
  const [a, setA] = useState(defaultA);
  const [b, setB] = useState(defaultB);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const x = clean(a), y = clean(b);
    if (!USERNAME_RE.test(x) || !USERNAME_RE.test(y)) {
      setError("Enter two GitHub usernames.");
      return;
    }
    const params = new URLSearchParams({ a: x, b: y });
    if (mock) params.set("mock", "1");
    router.push(`/compare?${params}`);
  }

  return (
    <form onSubmit={submit}>
      <div className="vs">
        <label className="field"><span className="at">@</span>
          <input aria-label="First username" placeholder="you" autoComplete="off" autoCapitalize="off" spellCheck={false} value={a} onChange={(e) => { setA(e.target.value); setError(null); }} />
        </label>
        <span className="x">vs</span>
        <label className="field"><span className="at">@</span>
          <input aria-label="Second username" placeholder="a-friend" autoComplete="off" autoCapitalize="off" spellCheck={false} value={b} onChange={(e) => { setB(e.target.value); setError(null); }} />
        </label>
        <button className="btn-lime" type="submit">Compare →</button>
      </div>
      {error && <div className="form-error">{error}</div>}
    </form>
  );
}

type Pulse = { total: number; recent: string[] };

export function LiveCounter({ fallback }: { fallback: string[] }) {
  const [pulse, setPulse] = useState<Pulse | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/pulse").then((r) => r.json()).then((p: Pulse) => alive && setPulse(p)).catch(() => {});
    load();
    const id = setInterval(load, 15000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const faces = pulse && pulse.recent.length >= 6 ? pulse.recent : [...(pulse?.recent ?? []), ...fallback];
  const loop = [...faces, ...faces];

  return (
    <>
      <div className="counter">
        <div className="mono" style={{ color: "#9a9a9a" }}>So far</div>
        <div className="num display">{pulse ? pulse.total.toLocaleString("en-US") : "—"}</div>
        <div className="lbl">developers wrapped their year in code</div>
      </div>
      <div className="marquee" aria-label="Recently wrapped">
        <div className="marquee-track">
          {loop.map((u, i) => (
            <a key={i} href={`https://github.com/${u}`} target="_blank" rel="noreferrer" title={`@${u}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://github.com/${u}.png?size=112`} alt={`@${u}`} loading="lazy" />
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
