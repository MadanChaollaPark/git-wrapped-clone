import { NextRequest } from "next/server";
import { recordWrap } from "@/lib/pulse";
import { getWrapped, StatsError } from "@/lib/stats";
import { USERNAME_RE, YEAR } from "@/lib/types";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const username = (params.get("username") ?? "").trim().replace(/^@/, "");
  const year = Number(params.get("year") ?? YEAR);
  const mock = params.get("mock") === "1";

  if (!USERNAME_RE.test(username)) {
    return Response.json({ error: "That doesn't look like a GitHub username." }, { status: 400 });
  }
  if (!Number.isInteger(year) || year < 2008 || year > new Date().getUTCFullYear()) {
    return Response.json({ error: "Invalid year." }, { status: 400 });
  }

  try {
    const data = await getWrapped(username, year, mock);
    if (!mock) recordWrap(data.username);
    return Response.json(data, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (e) {
    const status = e instanceof StatsError ? e.status : 500;
    const message = e instanceof Error ? e.message : "Could not load GitHub data.";
    return Response.json({ error: message }, { status });
  }
}
