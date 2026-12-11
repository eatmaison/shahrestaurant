/**
 * Campaign bodies are plain text. Two small conveniences are rendered for the HTML part:
 *  - [Button text](https://link) becomes a large call-to-action button,
 *  - any other https:// link becomes clickable.
 * Shared by the admin preview and the email sender so both look the same.
 */
const BUTTON = /\[([^\]\n]{1,80})\]\((https:\/\/[^\s)]+)\)/g;
const LINK = /(https:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** Text part: buttons become "Label: https://link". */
export function campaignPlainText(body: string) {
  return body.replace(BUTTON, (_, label: string, url: string) => `${label}: ${url}`);
}

/** HTML part (safe: everything is escaped before the button/link markup is added). */
export function campaignHtml(body: string) {
  const parts: string[] = [];
  let last = 0;
  for (const match of body.matchAll(BUTTON)) {
    parts.push(linkify(escapeHtml(body.slice(last, match.index))));
    const url = escapeHtml(match[2]);
    parts.push(`<div style="margin:22px 0;white-space:normal"><a href="${url}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#b8862f;color:#ffffff;font-weight:700;font-size:16px;text-decoration:none">${escapeHtml(match[1])}</a></div>`);
    last = (match.index ?? 0) + match[0].length;
  }
  parts.push(linkify(escapeHtml(body.slice(last))));
  return parts.join("");
}
function linkify(escaped: string) {
  return escaped.replace(LINK, url => `<a href="${url}" style="color:#9a6b1f">${url}</a>`);
}

const IMAGE_LINE = /^!\[([^\]\n]{0,120})\]\((https:\/\/[^\s)]+)\)\s*$/gm;
const SANS = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";

/**
 * Branded email in the site's look (dark header with gold, cream card, gold button).
 * `![Alt](https://image)` on its own line shows a full-width photo. Returns an HTML fragment
 * (one table) that the admin preview shows as-is and the sender wraps in a document.
 */
export function campaignBranded(body: string, footerHtml = "") {
  const images: string[] = [];
  const withMarkers = body.replace(IMAGE_LINE, (_, alt: string, url: string) => {
    images.push(`<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:14px;margin:4px 0 18px">`);
    return `\u0000IMG${images.length - 1}\u0000`;
  });
  const inner = campaignHtml(withMarkers).replace(/\u0000IMG(\d+)\u0000\n?/g, (_, index: string) => images[Number(index)] ?? "");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e7;padding:24px 10px;font-family:Georgia,'Times New Roman',serif;color:#201d17">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e7dcc4;border-radius:20px;overflow:hidden">
      <tr><td style="background:#12100c;background-image:linear-gradient(135deg,#12100c,#31220a);padding:28px 32px;border-bottom:3px solid #b8862f">
        <div style="font-size:11px;letter-spacing:3px;color:#d4b05c;font-weight:600;text-transform:uppercase;font-family:${SANS}">Amsterdam-Noord · Indian Dining</div>
        <div style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:3px;margin-top:6px">SHAH RESTAURANT</div>
      </td></tr>
      <tr><td style="padding:30px 32px 24px;white-space:pre-wrap;font-size:16px;line-height:1.6;color:#201d17">${inner}</td></tr>
      <tr><td style="padding:18px 32px;border-top:1px solid #efe6d2;background:#fbf8f1;font-family:${SANS};font-size:12px;line-height:20px;color:#6e675a">
        Shah Restaurant · Klaprozenweg 36a, 1032 KL Amsterdam · +31 20 341 2995<br>
        <a href="https://shahrestaurant.nl" style="color:#9a6b1f">shahrestaurant.nl</a> · <a href="mailto:info@shahrestaurant.nl" style="color:#9a6b1f">info@shahrestaurant.nl</a>${footerHtml ? `<br>${footerHtml}` : ""}
      </td></tr>
    </table>
  </td></tr>
</table>`;
}

/** Full HTML document for sending. */
export const campaignDocument = (subject: string, body: string, footerHtml: string) =>
  `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head><body style="margin:0;padding:0;background:#f6f1e7">${campaignBranded(body, footerHtml)}</body></html>`;

/** Text part: image lines become nothing (alt text only). */
export const campaignPlainTextWithImages = (body: string) => campaignPlainText(body.replace(IMAGE_LINE, "").replace(/^\n+/, ""));
