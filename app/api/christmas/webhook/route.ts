import { NextRequest, NextResponse } from "next/server";
import { reconcileChristmasPayment } from "../../../lib/christmasStore";

// Mollie posts a form-encoded `id=tr_xxx` whenever the payment status changes.
export async function POST(req: NextRequest) {
  try {
    const id = (await req.formData()).get("id");
    if (typeof id !== "string") return NextResponse.json({ error: "Missing payment ID" }, { status: 400 });
    await reconcileChristmasPayment(id);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[christmas] webhook needs retry", error);
    return NextResponse.json({ error: "Payment processing requires retry" }, { status: 503 });
  }
}
