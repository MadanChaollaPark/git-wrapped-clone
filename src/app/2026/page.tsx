import type { Metadata } from "next";
import { Suspense } from "react";
import StoryPlayer from "@/components/StoryPlayer";
import { USERNAME_RE } from "@/lib/types";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const u = one(sp.u).trim();
  if (!USERNAME_RE.test(u)) return { title: "GitHub Wrapped 2026" };
  const q = new URLSearchParams({ u, style: "OG", theme: one(sp.theme) || "0" });
  if (one(sp.mock) === "1") q.set("mock", "1");
  const title = `@${u}'s GitHub Wrapped 2026 – their year in code`;
  return {
    title,
    openGraph: { title, images: [{ url: `/api/card?${q}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, images: [`/api/card?${q}`] },
  };
}

export default function WrappedPage() {
  return (
    <Suspense fallback={<div className="stage" />}>
      <StoryPlayer />
    </Suspense>
  );
}
