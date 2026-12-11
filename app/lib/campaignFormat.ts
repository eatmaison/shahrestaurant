/**
 * Campaign bodies are plain text. A few small conveniences are rendered for the HTML part:
 *  - [Button text](https://link) becomes a large call-to-action button,
 *  - any other https:// link becomes clickable,
 *  - ![Alt](https://image) on its own line is a photo (the first one becomes the wide photo under the header),
 *  - "# Title" and "## Subtitle" on their own line are headings,
 *  - "[kerst]" as the very first line switches on the Christmas design.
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
export function campaignHtml(body: string, buttonColor = "#b8862f") {
  const parts: string[] = [];
  let last = 0;
  for (const match of body.matchAll(BUTTON)) {
    parts.push(linkify(escapeHtml(body.slice(last, match.index))));
    const url = escapeHtml(match[2]);
    parts.push(`<div style="margin:22px 0;white-space:normal"><a href="${url}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:${buttonColor};color:#ffffff;font-weight:700;font-size:16px;text-decoration:none">${escapeHtml(match[1])}</a></div>`);
    last = (match.index ?? 0) + match[0].length;
  }
  parts.push(linkify(escapeHtml(body.slice(last))));
  return parts.join("");
}
function linkify(escaped: string) {
  return escaped.replace(LINK, url => `<a href="${url}" style="color:#9a6b1f">${url}</a>`);
}

const IMAGE_LINE = /^!\[([^\]\n]{0,120})\]\((https:\/\/[^\s)]+)\)[^\S\n]*$/gm;
const FIRST_IMAGE = /^\s*!\[([^\]\n]{0,120})\]\((https:\/\/[^\s)]+)\)[^\S\n]*\n*/;
const THEME_LINE = /^\s*\[kerst\][^\S\n]*\n?/i;
const HEADING_LINE = /^(#{1,2}) +(\S.*)$/gm;
const DIVIDER_LINE = /^[\u2500\u2014]{6,}[^\S\n]*$/gm;
const SANS = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";

const THEMES = {
  default: {
    page: "background:#f6f1e7", pageColor: "#f6f1e7", card: "#ffffff", border: "#e7dcc4", ink: "#201d17", heading: "#201d17", button: "#b8862f",
    header: "background:#12100c;background-image:linear-gradient(135deg,#12100c,#31220a);padding:28px 32px;border-bottom:3px solid #b8862f",
    footer: "border-top:1px solid #efe6d2;background:#fbf8f1;color:#6e675a", footerLink: "#9a6b1f",
  },
  // Christmas: night-teal page with a light snow pattern, warm cream card, gold lines and a cranberry button.
  kerst: {
    page: "background:#0b2e33;background-image:radial-gradient(#ffffff59 1.6px,transparent 2.2px),radial-gradient(#ffffff38 1.1px,transparent 1.7px);background-size:92px 92px,58px 58px;background-position:0 0,31px 43px",
    pageColor: "#0b2e33", card: "#fffaf0", border: "#c9a24a", ink: "#201d17", heading: "#0f3d3a", button: "#a3262a",
    header: "background:#082326;background-image:linear-gradient(135deg,#082326,#11484b);padding:26px 32px 24px;border-bottom:3px solid #c9a24a;text-align:center",
    footer: "background:#0f3a3d;color:#d9cfb8", footerLink: "#e2c37a",
  },
} as const;

/** The design a body asks for: "[kerst]" on the first line, otherwise the standard one. */
export const campaignTheme = (body: string) => THEME_LINE.test(body) ? "kerst" as const : "default" as const;

/**
 * Branded email in the site's look (dark header with gold, light card, large button).
 * Returns an HTML fragment (one table) that the admin preview shows as-is and the sender wraps in a document.
 */
export function campaignBranded(body: string, footerHtml = "") {
  const kerst = campaignTheme(body) === "kerst";
  const theme = THEMES[kerst ? "kerst" : "default"];
  let text = body.replace(THEME_LINE, "");
  // A photo that opens the email runs edge to edge under the header.
  let hero = "";
  text = text.replace(FIRST_IMAGE, (_, alt: string, url: string) => {
    hero = `<tr><td style="padding:0;font-size:0;line-height:0"><img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>`;
    return "";
  });
  const blocks: string[] = [];
  const block = (html: string) => `\u0000B${blocks.push(html) - 1}\u0000`;
  const ornament = `<div style="white-space:normal;text-align:center;color:#b8862f;font-size:13px;letter-spacing:10px;line-height:1;margin:2px 0 4px">&#10022;&nbsp;&#10022;&nbsp;&#10022;</div>`;
  text = text
    .replace(IMAGE_LINE, (_, alt: string, url: string) => block(`<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:14px;margin:4px 0 18px">`))
    .replace(HEADING_LINE, (_, level: string, title: string) => block(level.length === 1
      ? `<div style="white-space:normal;font-size:${kerst ? 30 : 25}px;line-height:1.2;font-weight:700;color:${theme.heading};${kerst ? "text-align:center;" : ""}margin:4px 0 8px">${escapeHtml(title)}</div>${kerst ? ornament : ""}`
      : `<div style="white-space:normal;font-size:19px;line-height:1.35;font-weight:700;color:${theme.heading};margin:6px 0 0">${escapeHtml(title)}</div>`));
  if (kerst) text = text.replace(DIVIDER_LINE, () => block(`<div style="white-space:normal;border-top:1px solid #e3d3a8;margin:10px 0 14px;font-size:0;line-height:0">&nbsp;</div>`));
  const inner = campaignHtml(text, theme.button).replace(/\u0000B(\d+)\u0000\n?/g, (_, index: string) => blocks[Number(index)] ?? "");
  const header = kerst
    ? `<div style="font-size:14px;letter-spacing:12px;color:#e2c37a;line-height:1">&#10052;&nbsp;&#10022;&nbsp;&#10052;</div>
        <div style="font-size:27px;font-weight:700;color:#ffffff;letter-spacing:4px;margin-top:10px">SHAH RESTAURANT</div>
        <div style="font-size:11px;letter-spacing:3px;color:#e2c37a;font-weight:600;text-transform:uppercase;font-family:${SANS};margin-top:6px">Amsterdam-Noord · Indian Dining</div>`
    : `<div style="font-size:11px;letter-spacing:3px;color:#d4b05c;font-weight:600;text-transform:uppercase;font-family:${SANS}">Amsterdam-Noord · Indian Dining</div>
        <div style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:3px;margin-top:6px">SHAH RESTAURANT</div>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${theme.page};padding:24px 10px;font-family:Georgia,'Times New Roman',serif;color:${theme.ink}">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${theme.card};border:1px solid ${theme.border};border-radius:20px;overflow:hidden">
      <tr><td style="${theme.header}">
        ${header}
      </td></tr>
      ${hero}
      <tr><td style="padding:30px 32px 24px;white-space:pre-wrap;font-size:16px;line-height:1.6;color:${theme.ink}">${inner}</td></tr>
      <tr><td style="padding:18px 32px;${theme.footer};font-family:${SANS};font-size:12px;line-height:20px">
        Shah Restaurant · Klaprozenweg 36a, 1032 KL Amsterdam · +31 20 341 2995<br>
        <a href="https://shahrestaurant.nl" style="color:${theme.footerLink}">shahrestaurant.nl</a> · <a href="mailto:info@shahrestaurant.nl" style="color:${theme.footerLink}">info@shahrestaurant.nl</a>${footerHtml ? `<br>${footerHtml}` : ""}
      </td></tr>
    </table>
  </td></tr>
</table>`;
}

/** Full HTML document for sending. */
export const campaignDocument = (subject: string, body: string, footerHtml: string) =>
  `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head><body style="margin:0;padding:0;background:${THEMES[campaignTheme(body)].pageColor}">${campaignBranded(body, footerHtml)}</body></html>`;

/** Text part: the design line, photos and heading marks are left out. */
export const campaignPlainTextWithImages = (body: string) => campaignPlainText(body.replace(THEME_LINE, "").replace(IMAGE_LINE, "").replace(HEADING_LINE, "$2").replace(/^\n+/, ""));
