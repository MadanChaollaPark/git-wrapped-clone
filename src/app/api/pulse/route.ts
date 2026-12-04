import { connection } from "next/server";
import { getPulse } from "@/lib/pulse";

export async function GET() {
  await connection(); // per-request: the counter changes at runtime
  return Response.json(getPulse(), { headers: { "Cache-Control": "no-store" } });
}
