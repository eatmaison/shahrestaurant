// Local check of the guest confirmation emails (order + reservation, NL/EN/RU).
// A tiny SMTP catcher on 127.0.0.1:2525 receives them through the real sendMail;
// nothing leaves this machine. Run: node scripts/test-confirmation-emails.mts [out.eml]
import net from "node:net";
import fs from "node:fs";
const out = process.argv[2] ?? "confirmation-emails.eml";
const messages: string[] = [];
const server = net.createServer(socket => {
  let data = false, buf = "";
  socket.write("220 local-catcher\r\n");
  socket.on("data", chunk => {
    buf += chunk.toString("utf8");
    if (data) {
      const end = buf.indexOf("\r\n.\r\n");
      if (end >= 0) { messages.push(buf.slice(0, end)); buf = buf.slice(end + 5); data = false; socket.write("250 queued\r\n"); }
      return;
    }
    let i;
    while ((i = buf.indexOf("\r\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === "EHLO" || cmd === "HELO") socket.write("250-local\r\n250 8BITMIME\r\n");
      else if (cmd === "DATA") { data = true; socket.write("354 go\r\n"); break; }
      else if (cmd === "QUIT") { socket.write("221 bye\r\n"); socket.end(); }
      else socket.write("250 ok\r\n");
    }
  });
});
await new Promise<void>(r => server.listen(2525, "127.0.0.1", () => r()));
process.env.SMTP_HOST = "127.0.0.1"; process.env.SMTP_PORT = "2525"; delete process.env.SMTP_USER; delete process.env.SMTP_PASS; delete process.env.RESEND_API_KEY;
process.env.EMAIL_FROM = "Shah Restaurant <info@shahrestaurant.nl>";
const email = await import(new URL("../app/lib/email.ts", import.meta.url).href);
const items = [{ name: "Butter Chicken", qty: 2, price: 26 }, { name: "Garlic Naan", qty: 1, price: 4.5 }];
for (const lang of ["nl", "en", "ru"] as const) {
  const order = email.paidOrderEmail({ base: "https://shahrestaurant.nl", customerName: "Test Gast", orderNumber: "SH-1042", items, total: 56.5, fulfillment: "pickup", lang });
  await email.sendMail({ to: "guest@example.test", ...order });
  const res = email.reservationEmail({ base: "https://shahrestaurant.nl", guestName: "Test Gast", number: "R-2077", date: "2026-12-12", time: "19:00", guests: 4, note: "Kinderstoel", lang });
  await email.sendMail({ to: "guest@example.test", ...res });
}
fs.writeFileSync(out, messages.join("\n\n=====MESSAGE=====\n\n"));
console.log("captured", messages.length, "messages");
server.close();
