import { NextRequest, NextResponse } from "next/server";
import { beginChristmasCheckout, ChristmasError } from "../../../lib/christmasStore";
import { christmasAvailability } from "../../../lib/christmasSeats";
import { publicOrigin } from "../../../lib/serverStore";
import { enforceRateLimit } from "../../../lib/rateLimit";

export const dynamic = "force-dynamic";

/** Free places per Christmas evening (for the reservation form). */
export async function GET() {
  try {
    return NextResponse.json({ available: await christmasAvailability() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "temporarilyUnavailable" }, { status: 503 });
  }
}

/** Starts a Mollie payment. The table is only booked once the payment is paid. */
export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "christmas:checkout", 10, 10 * 60_000);
  if (limited) return limited;
  try {
    return NextResponse.json(await beginChristmasCheckout(await req.json().catch(() => null), publicOrigin(req)));
  } catch (error) {
    if (error instanceof ChristmasError) return NextResponse.json({ error: error.code }, { status: error.status });
    console.error("[christmas] checkout failed", error);
    return NextResponse.json({ error: "temporarilyUnavailable" }, { status: 500 });
  }
}
