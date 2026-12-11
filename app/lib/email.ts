import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email sending via SMTP (Strato). Configure in .env.local:
 *   SMTP_HOST=smtp.strato.de
 *   SMTP_USER=info@shahrestaurant.nl
 *   SMTP_PASS=<mailbox password>
 *   SMTP_FROM="Shah Restaurant <info@shahrestaurant.nl>"
 */
let transporter: Transporter | null = null;

/** A local SMTP catcher (for example Mailpit on localhost:1025) needs no credentials. */
function localSmtp(): boolean {
  return ["localhost", "127.0.0.1", "::1"].includes(process.env.SMTP_HOST ?? "");
}

export function emailEnabled(): boolean {
  return !!(process.env.RESEND_API_KEY || (process.env.SMTP_HOST && ((process.env.SMTP_USER && process.env.SMTP_PASS) || localSmtp())));
}

/** Replies from guests go to the restaurant mailbox, whatever sending service is used. */
const REPLY_TO = process.env.EMAIL_REPLY_TO || "Shah Restaurant <info@shahrestaurant.nl>";

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'" };

/** Plain-text alternative derived from the branded HTML, for clients and filters that prefer it. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(head|style|script)[\s\S]*?<\/(head|style|script)>/gi, "")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_match, href: string, label: string) => {
      const text = label.replace(/<[^>]+>/g, "").trim();
      return href.startsWith("mailto:") || text === href ? text : `${text} (${href})`;
    })
    .replace(/<\/td>\s*<td[^>]*>/gi, "  ")
    .replace(/<br\s*\/?>|<\/(p|div|tr|h1|h2|li|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, entity => ENTITIES[entity] ?? entity)
    .split("\n").map(line => line.replace(/[ \t]+/g, " ").trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n").trim();
}
function getTransporter(): Transporter {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transporter;
}

export async function sendMail(opts: { to: string; subject: string; html: string; text?: string; idempotencyKey?: string }): Promise<void> {
  const text = opts.text ?? htmlToText(opts.html);
  const from = process.env.EMAIL_FROM || process.env.SMTP_FROM || `Shah Restaurant <${process.env.SMTP_USER}>`;
  // DigitalOcean blocks SMTP ports; the Resend HTTPS API is used when configured.
  if (!from || from.includes("<undefined>")) {
    throw new Error("Email sender is not configured (set EMAIL_FROM)");
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      },
      body: JSON.stringify({ from, to: opts.to, reply_to: REPLY_TO, subject: opts.subject, html: opts.html, text }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Resend send failed (${res.status}): ${detail}`);
    }
    return;
  }
  if (!emailEnabled()) {
    throw new Error("Email delivery is not configured (set RESEND_API_KEY or SMTP credentials)");
  }
  await getTransporter().sendMail({ from, to: opts.to, replyTo: REPLY_TO, subject: opts.subject, html: opts.html, text });
}

/* ------------------------------------------------------------------ templates */

const BRAND = {
  green: "#a87f24",
  greenDark: "#8a661d",
  ink: "#201d17",
  muted: "#6e675a",
  border: "#e7e5dd",
  bg: "#fdfcf8",
};

type EmailLang = "en" | "nl" | "ru";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char] ?? char));
}

/** Shared branded email shell. Inline styles only, for wide client support. */
function layout(opts: {
  base: string;
  heading: string;
  intro: string;
  ctaText?: string;
  ctaUrl?: string;
  bodyHtml?: string;
  outro?: string;
  lang?: EmailLang;
}): string {
  const { base, heading, intro, ctaText, ctaUrl, bodyHtml, outro, lang = "en" } = opts;
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:Georgia,'Times New Roman',serif;color:${BRAND.ink};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:20px;overflow:hidden;">
        <!-- header -->
        <tr><td style="background:linear-gradient(135deg,#12100c,#31220a);padding:30px 32px;border-bottom:3px solid ${BRAND.green};">
          <div style="font-size:12px;letter-spacing:3px;color:#d4b05c;font-weight:600;text-transform:uppercase;">Amsterdam · Fine Indian Dining</div>
          <div style="font-size:24px;font-weight:900;color:#ffffff;letter-spacing:2px;">SHAH RESTAURANT</div>
        </td></tr>
        <!-- body -->
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:${BRAND.ink};">${heading}</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:24px;color:${BRAND.muted};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">${intro}</p>
          ${bodyHtml || ""}
          ${
            ctaText && ctaUrl
              ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="border-radius:999px;background:${BRAND.green};">
                  <a href="${ctaUrl}" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${ctaText}</a>
                </td></tr></table>
                <p style="margin:0 0 8px;font-size:12px;line-height:20px;color:${BRAND.muted};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">Or copy this link into your browser:<br><a href="${ctaUrl}" style="color:${BRAND.green};word-break:break-all;">${ctaUrl}</a></p>`
              : ""
          }
          ${outro ? `<p style="margin:20px 0 0;font-size:13px;line-height:22px;color:${BRAND.muted};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">${outro}</p>` : ""}
        </td></tr>
        <!-- footer -->
        <tr><td style="padding:20px 32px;border-top:1px solid ${BRAND.border};background:#fafafa;">
          <p style="margin:0;font-size:12px;line-height:20px;color:${BRAND.muted};">
            Shah Restaurant - Klaprozenweg 36a, 1032 KL Amsterdam<br>
            <a href="mailto:info@shahrestaurant.nl" style="color:${BRAND.green};">info@shahrestaurant.nl</a> · <a href="${base}" style="color:${BRAND.green};">shahrestaurant.nl</a>
          </p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:11px;color:#a8a294;">© ${new Date().getFullYear()} Shah Restaurant - Amsterdam. All rights reserved.</p>
    </td></tr>
  </table>
</body></html>`;
}

export function verificationEmail(name: string, url: string, base: string): { subject: string; html: string } {
  return {
    subject: "Confirm your email - Shah Restaurant",
    html: layout({
      base,
      heading: `Welcome, ${name}!`,
      intro:
        "Thanks for creating your Shah Restaurant account. Please confirm your email address so we can secure your account and keep you informed about your reservations and orders.",
      ctaText: "Confirm my email",
      ctaUrl: url,
      outro: "This link expires in 48 hours. If you didn't create an account, you can safely ignore this email.",
    }),
  };
}

export function passwordResetEmail(name: string, url: string, base: string): { subject: string; html: string } {
  return {
    subject: "Reset your password - Shah Restaurant",
    html: layout({
      base,
      heading: "Reset your password",
      intro: `Hi ${name}, we received a request to reset your Shah Restaurant password. Click the button below to choose a new one.`,
      ctaText: "Choose a new password",
      ctaUrl: url,
      outro: "This link expires in 1 hour. If you didn't request this, you can ignore this email - your password stays the same.",
    }),
  };
}

export function reservationEmail(data: {
  base: string;
  guestName: string;
  number: string;
  date: string;
  time: string;
  guests: number;
  note?: string;
  lang?: EmailLang;
  /** Christmas "book now, pay later": Thali Christmas Experience paid in the restaurant, drinks not included. */
  christmasLater?: { priceCents: number };
}): { subject: string; html: string } {
  const lang = data.lang ?? "en";
  const copy = lang === "ru"
    ? {
        locale: "ru-RU",
        subject: `Спасибо за бронирование в Shah Restaurant - ${data.number}`,
        heading: `Спасибо, ${escapeHtml(data.guestName)}!`,
        intro: "Спасибо, что выбрали Shah Restaurant. Ваше бронирование подтверждено. Если это время окажется недоступным, наша команда свяжется с вами и предложит другие варианты.",
        reservation: "Бронирование",
        date: "Дата",
        time: "Время",
        guests: "Гости",
        requests: "Пожелания",
        outro: "Хотите что-то изменить или отменить? Позвоните нам: +31 20 341 2995 или ответьте на это письмо, и мы всё устроим.",
      }
    : lang === "nl"
    ? {
        locale: "nl-NL",
        subject: `Bedankt voor uw reservering bij Shah Restaurant - ${data.number}`,
        heading: `Bedankt, ${escapeHtml(data.guestName)}!`,
        intro: "Wat fijn dat u voor Shah Restaurant heeft gekozen. Uw reservering is bevestigd. Als dit tijdstip toch niet mogelijk is, neemt ons team contact met u op met alternatieven.",
        reservation: "Reservering",
        date: "Datum",
        time: "Tijd",
        guests: "Gasten",
        requests: "Wensen",
        outro: "Wilt u iets wijzigen of annuleren? Bel ons via +31 20 341 2995 of beantwoord deze e-mail, dan regelen wij het graag voor u.",
      }
    : {
        locale: "en-GB",
        subject: `Thank you for your reservation at Shah Restaurant - ${data.number}`,
        heading: `Thank you, ${escapeHtml(data.guestName)}!`,
        intro: "Thank you for choosing Shah Restaurant. Your reservation is confirmed. If this time cannot be arranged, our team will contact you with alternatives.",
        reservation: "Reservation",
        date: "Date",
        time: "Time",
        guests: "Guests",
        requests: "Requests",
        outro: "Would you like to change or cancel anything? Call us at +31 20 341 2995 or reply to this email and we will gladly take care of it.",
      };
  const dateStr = new Date(`${data.date}T00:00:00`).toLocaleDateString(copy.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const bodyHtml = `
    <div style="border:1px solid ${BRAND.border};border-radius:14px;padding:20px;margin:0 0 20px;background:#fff9ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${copy.reservation}</td><td style="font-size:13px;text-align:right;font-weight:700;color:${BRAND.ink};">${data.number}</td></tr>
        <tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${copy.date}</td><td style="font-size:13px;text-align:right;font-weight:700;color:${BRAND.ink};">${dateStr}</td></tr>
        <tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${copy.time}</td><td style="font-size:13px;text-align:right;font-weight:700;color:${BRAND.ink};">${data.time}</td></tr>
        <tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${copy.guests}</td><td style="font-size:13px;text-align:right;font-weight:700;color:${BRAND.ink};">${data.guests}</td></tr>
        ${data.note ? `<tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${copy.requests}</td><td style="font-size:13px;text-align:right;color:${BRAND.ink};">${escapeHtml(data.note)}</td></tr>` : ""}
      </table>
    </div>${data.christmasLater ? christmasLaterNote(lang, data.christmasLater.priceCents, data.guests) : ""}`;
  return {
    subject: copy.subject,
    html: layout({
      base: data.base,
      heading: copy.heading,
      intro: copy.intro,
      bodyHtml,
      outro: copy.outro,
      lang,
    }),
  };
}

export function companyInvoiceEmail(data: {
  base: string;
  companyName: string;
  orderNumber: string;
  createdAt: number;
  address: string;
  postcode: string;
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  total: number;
  btw?: string;
  kvk?: string;
}): { subject: string; html: string } {
  const rows = data.items
    .map(
      (it) =>
        `<tr><td style="padding:6px 0;font-size:14px;color:${BRAND.ink};">${it.qty}× ${it.name}</td><td style="padding:6px 0;font-size:14px;text-align:right;color:${BRAND.ink};">€${(it.price * it.qty).toFixed(2)}</td></tr>`
    )
    .join("");
  const dateStr = new Date(data.createdAt).toLocaleDateString("nl-NL");
  const bodyHtml = `
    <div style="border:1px solid ${BRAND.border};border-radius:14px;padding:18px;margin:0 0 20px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="font-size:13px;color:${BRAND.muted};">Invoice</td><td style="font-size:13px;text-align:right;color:${BRAND.muted};">${data.orderNumber} · ${dateStr}</td></tr>
      </table>
      <p style="margin:10px 0 4px;font-size:14px;font-weight:700;color:${BRAND.ink};">${data.companyName}</p>
      <p style="margin:0 0 2px;font-size:13px;color:${BRAND.muted};">${data.address}, ${data.postcode}</p>
      ${data.btw ? `<p style="margin:0;font-size:13px;color:${BRAND.muted};">BTW: ${data.btw}${data.kvk ? ` · KVK: ${data.kvk}` : ""}</p>` : ""}
      <hr style="border:none;border-top:1px solid ${BRAND.border};margin:14px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
        <tr><td colspan="2" style="border-top:1px solid ${BRAND.border};padding-top:8px;"></td></tr>
        ${data.discount > 0 ? `<tr><td style="font-size:13px;color:${BRAND.muted};">Company discount</td><td style="font-size:13px;text-align:right;color:${BRAND.muted};">−€${data.discount.toFixed(2)}</td></tr>` : ""}
        <tr><td style="font-size:16px;font-weight:800;color:${BRAND.ink};padding-top:6px;">Total</td><td style="font-size:16px;font-weight:800;text-align:right;color:${BRAND.ink};padding-top:6px;">€${data.total.toFixed(2)}</td></tr>
      </table>
    </div>`;
  return {
    subject: `Invoice ${data.orderNumber} - Shah Restaurant`,
    html: layout({
      base: data.base,
      heading: "Your invoice",
      intro: `Thank you for your order, ${data.companyName}. Please find your invoice below. Per our agreement, the amount is due within 7 days of receiving your order.`,
      bodyHtml,
      outro: "Questions about this invoice? Just reply to this email and we'll help you out.",
    }),
  };
}

const PAID_ORDER_COPY: Record<EmailLang, { locale: string; order: string; paid: string; pickup: string; delivery: string; subject: (n: string) => string; heading: (name: string) => string; introDelivery: string; introPickup: string; outro: string }> = {
  nl: {
    locale: "nl-NL", order: "Bestelling", paid: "Totaal betaald", pickup: "Afhalen", delivery: "Bezorging",
    subject: n => `Bestelling ${n} ontvangen en betaald - Shah Restaurant`,
    heading: name => `Bedankt, ${name}!`,
    introDelivery: "Uw bestelling is ontvangen en betaald. Wij bereiden deze en bezorgen zo snel mogelijk. Bestelt u buiten openingstijden, dan beginnen wij zodra we weer open zijn.",
    introPickup: "Uw bestelling is ontvangen en betaald. Wij bereiden deze zodat u hem kunt afhalen. Bestelt u buiten openingstijden, dan beginnen wij zodra we weer open zijn.",
    outro: "Heeft u een vraag over uw bestelling? Beantwoord deze e-mail of bel ons via +31 20 341 2995.",
  },
  en: {
    locale: "en-IE", order: "Order", paid: "Total paid", pickup: "Pickup", delivery: "Delivery",
    subject: n => `Order ${n} received and paid - Shah Restaurant`,
    heading: name => `Thank you, ${name}!`,
    introDelivery: "Your order has been received and paid. We will prepare it and deliver it as soon as possible. If you ordered outside opening hours, we will start as soon as we open again.",
    introPickup: "Your order has been received and paid. We will prepare it for pickup. If you ordered outside opening hours, we will start as soon as we open again.",
    outro: "Any questions about your order? Reply to this email or call us at +31 20 341 2995.",
  },
  ru: {
    locale: "ru-RU", order: "Заказ", paid: "Оплачено", pickup: "Самовывоз", delivery: "Доставка",
    subject: n => `Заказ ${n} получен и оплачен - Shah Restaurant`,
    heading: name => `Спасибо, ${name}!`,
    introDelivery: "Ваш заказ получен и оплачен. Мы приготовим его и доставим как можно скорее. Если вы сделали заказ в нерабочее время, мы начнём, как только снова откроемся.",
    introPickup: "Ваш заказ получен и оплачен. Мы приготовим его к вашему приходу. Если вы сделали заказ в нерабочее время, мы начнём, как только снова откроемся.",
    outro: "Есть вопрос по заказу? Ответьте на это письмо или позвоните нам: +31 20 341 2995.",
  },
};

/** Sent once when a personal order is confirmed paid, in the language of the checkout page. */
export function paidOrderEmail(data: {
  base: string;
  customerName: string;
  orderNumber: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  fulfillment: "delivery" | "pickup";
  lang?: EmailLang;
}): { subject: string; html: string } {
  const lang = data.lang ?? "nl";
  const copy = PAID_ORDER_COPY[lang];
  const money = new Intl.NumberFormat(copy.locale, { style: "currency", currency: "EUR" });
  const rows = data.items.map((item) =>
    `<tr><td style="padding:5px 0;font-size:14px;">${item.qty}× ${escapeHtml(item.name)}</td><td style="padding:5px 0;text-align:right;font-size:14px;">${money.format(item.qty * item.price)}</td></tr>`
  ).join("");
  const bodyHtml = `<div style="border:1px solid ${BRAND.border};border-radius:14px;padding:18px;margin:0 0 20px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <p style="margin:0 0 12px;font-weight:700;">${copy.order} ${escapeHtml(data.orderNumber)}</p>
    <table role="presentation" width="100%">${rows}
      <tr><td style="border-top:1px solid ${BRAND.border};padding-top:9px;font-weight:700;">${copy.paid}</td><td style="border-top:1px solid ${BRAND.border};padding-top:9px;text-align:right;font-weight:700;">${money.format(data.total)}</td></tr>
    </table><p style="margin:12px 0 0;font-size:13px;">${data.fulfillment === "pickup" ? copy.pickup : copy.delivery}</p>
  </div>`;
  return {
    subject: copy.subject(data.orderNumber),
    html: layout({
      base: data.base,
      heading: copy.heading(escapeHtml(data.customerName)),
      intro: data.fulfillment === "delivery" ? copy.introDelivery : copy.introPickup,
      bodyHtml,
      outro: copy.outro,
      lang,
    }),
  };
}

/** Paid Christmas table: Dutch first, English below (or English only when the guest booked in English). */
export function christmasConfirmationEmail(data: {
  base: string;
  guestName: string;
  number: string;
  date: string;
  time: string;
  guests: number;
  totalCents: number;
  lang?: EmailLang;
}): { subject: string; html: string } {
  const name = escapeHtml(data.guestName);
  const money = (locale: string) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(data.totalCents / 100);
  const day = (locale: string) => new Date(`${data.date}T12:00:00Z`).toLocaleDateString(locale, { timeZone: "Europe/Amsterdam", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const card = (rows: [string, string][]) => `<div style="border:1px solid ${BRAND.border};border-radius:14px;padding:20px;margin:0 0 20px;background:#fff9ef;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([label, value]) =>
        `<tr><td style="font-size:13px;color:${BRAND.muted};padding:4px 0;">${label}</td><td style="font-size:13px;text-align:right;font-weight:700;color:${BRAND.ink};">${value}</td></tr>`).join("")}
      </table></div>`;
  const nl = card([["Reservering", data.number], ["Datum", day("nl-NL")], ["Tijd", data.time], ["Gasten", String(data.guests)], ["Menu", "Thali Christmas Experience + Christmas Cocktail"], ["Betaald", money("nl-NL")]]);
  const en = card([["Reservation", data.number], ["Date", day("en-GB")], ["Time", data.time], ["Guests", String(data.guests)], ["Menu", "Thali Christmas Experience + Christmas Cocktail"], ["Paid", money("en-GB")]]);
  const p = (text: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:${BRAND.muted};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">${text}</p>`;
  const english = `${p(`Thank you, ${name}. We have received your payment and your Christmas table is confirmed. Want to change something? Call us at +31 20 341 2995 or reply to this email.`)}${en}`;
  const bodyHtml = data.lang === "en"
    ? english
    : `${nl}${p("Wil je iets wijzigen? Bel ons op +31 20 341 2995 of beantwoord deze e-mail.")}<hr style="border:none;border-top:1px solid ${BRAND.border};margin:24px 0;">${english}`;
  return {
    subject: `${data.lang === "en" ? "Your Christmas table is confirmed" : "Je kersttafel is bevestigd · Your Christmas table is confirmed"} - ${data.number}`,
    html: layout({
      base: data.base,
      heading: data.lang === "en" ? `Merry Christmas, ${name}!` : `Fijne kerst, ${name}!`,
      intro: data.lang === "en" ? "See you at Shah Restaurant." : "Bedankt! We hebben je betaling ontvangen en je kersttafel staat vast. We zien je graag bij Shah Restaurant.",
      bodyHtml,
      lang: data.lang === "en" ? "en" : "nl",
    }),
  };
}

function christmasLaterNote(lang: EmailLang, priceCents: number, guests: number): string {
  const euro = (value: number) => new Intl.NumberFormat(lang === "nl" ? "nl-NL" : "en-GB", { style: "currency", currency: "EUR" }).format(value / 100);
  const text = lang === "nl"
    ? `<strong>Thali Christmas Experience</strong> · ${euro(priceCents)} per persoon (${euro(priceCents * guests)} voor ${guests} gasten), te betalen in het restaurant. Drankjes zijn niet inbegrepen.`
    : `<strong>Thali Christmas Experience</strong> · ${euro(priceCents)} per person (${euro(priceCents * guests)} for ${guests} guests), paid in the restaurant. Drinks are not included.`;
  return `<p style="margin:0 0 20px;padding:14px 16px;border-radius:12px;background:#fff4dc;font-size:14px;line-height:22px;color:${BRAND.ink};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">🎄 ${text}</p>`;
}
