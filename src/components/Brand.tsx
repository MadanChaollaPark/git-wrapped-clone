import Link from "next/link";

export function BrandLink() {
  return (
    <Link href="/" className="brand" aria-label="GitHub Wrapped 2026">
      <span className="brand-mark">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
      GitHub Wrapped <span className="year-chip">2026</span>
    </Link>
  );
}
