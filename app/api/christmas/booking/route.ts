import { NextRequest, NextResponse } from "next/server";
import { getChristmasBooking } from "../../../lib/christmasStore";
import { enforceRateLimit } from "../../../lib/rateLimit";

export const dynamic = "force-dynamic";

/** Return page after Mollie: the private token from the URL fragment identifies the checkout. */
export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "christmas:booking", 60, 10 * 60_000);
  if (limited) return limited;
  try {
    const body = await req.json().catch(() => null) as { token?: unknown } | null;
    const booking = typeof body?.token === "string" ? await getChristmasBooking(body.token) : null;
    return booking ? NextResponse.json({ booking }, { headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ error: "notFound" }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "temporarilyUnavailable" }, { status: 503 });
  }
}
