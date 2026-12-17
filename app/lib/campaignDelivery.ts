import { createHash } from "node:crypto";
import { campaignEmail } from "./campaignContacts";
import { campaignDocument, campaignPlainTextWithImages, escapeHtml as escape } from "./campaignFormat";

const origin = "https://shahrestaurant.nl";
export function campaignSender() {
  const sender = process.env.SHAH_CAMPAIGN_FROM;
  return process.env.SHAH_CAMPAIGN_EMAIL_ENABLED === "true" && process.env.RESEND_API_KEY &&
    sender && campaignEmail.safeParse(sender).success && sender.toLowerCase().endsWith("@shahrestaurant.nl") ? sender : null;
}
export type ProviderHold = { status: number; name: string; message: string };
export async function deliverCampaign(input: { campaign: string; id: string; email: string; token: string; subject: string; body: string }, from: string, onHold?: (hold: ProviderHold) => void) {
  const url = origin + "/email/unsubscribe?token=" + encodeURIComponent(input.token);
  const oneClick = origin + "/api/email/unsubscribe?token=" + encodeURIComponent(input.token);
  const footer = "Shah Restaurant\nKlaprozenweg 36a, Amsterdam\nAfmelden / Unsubscribe: " + url;
  const key = createHash("sha256").update(input.campaign + ":" + input.id).digest("hex");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", signal: AbortSignal.timeout(12000),
    headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": "shah-campaign-" + key },
    body: JSON.stringify({
      from: "Shah Restaurant <" + from + ">", to: [input.email], subject: input.subject,
      text: campaignPlainTextWithImages(input.body) + "\n\n" + footer,
      html: campaignDocument(input.subject, input.body, '<a href="' + escape(url) + '" style="color:#9a6b1f">Afmelden / Unsubscribe</a>'),
      headers: { "List-Unsubscribe": "<" + oneClick + ">", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  if ([401, 402, 403, 429].includes(response.status)) {
    // Keep the email pending and tell the admin exactly what the provider said (quota, rate limit, key, domain).
    const detail = await response.json().catch(() => null) as { name?: unknown; message?: unknown } | null;
    onHold?.({
      status: response.status,
      name: typeof detail?.name === "string" ? detail.name.slice(0, 60) : "",
      message: typeof detail?.message === "string" ? detail.message.slice(0, 300) : "",
    });
    return "deferred" as const;
  }
  if (!response.ok) return response.status >= 500 || response.status === 409 || response.status === 408 ? "uncertain" : "not_sent";
  const result = await response.json() as { id?: unknown };
  return typeof result.id === "string" && result.id ? "accepted" : "uncertain";
}

/** One test email to a single address (admin review). No campaign record, no unsubscribe token. */
export async function deliverCampaignTest(input: { email: string; subject: string; body: string }, from: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", signal: AbortSignal.timeout(12000),
    headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Shah Restaurant <" + from + ">", to: [input.email], subject: "[TEST] " + input.subject,
      text: campaignPlainTextWithImages(input.body) + "\n\nShah Restaurant\nKlaprozenweg 36a, Amsterdam\nAfmelden / Unsubscribe: (personal link in the real email)",
      html: campaignDocument(input.subject, input.body, '<span style="color:#9a6b1f;text-decoration:underline">Afmelden / Unsubscribe</span> <em>(test: personal link in the real email)</em>'),
    }),
  });
  return response.ok;
}
