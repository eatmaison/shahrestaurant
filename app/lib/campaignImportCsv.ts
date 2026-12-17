/**
 * Reads a guest list exported from a booking system (CSV, comma or semicolon separated, or
 * tab separated when copied from Excel). The first row must name the columns. Recognised:
 * Email, Name or First Name + Last Name, Phone / Phone number, and optionally
 * Origin restaurant and Language, which are kept as a short note.
 */
export type ImportedContact = { name?: string; email: string; phone?: string; note?: string };

function parseRows(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === separator) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(cell => cell.trim()));
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
const clean = (value: string | undefined, max: number) => (value ?? "").replace(/\s+/g, " ").trim().slice(0, max) || undefined;

export function parseContactList(text: string): { contacts: ImportedContact[]; skipped: number } {
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const separator = ["\t", ";", ","].map(s => [s, firstLine.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const [header = [], ...rows] = parseRows(text.replace(/^\uFEFF/, ""), separator);
  const names = header.map(h => h.trim().toLowerCase());
  const col = (...options: string[]) => names.findIndex(n => options.includes(n));
  const email = col("email", "e-mail", "email address", "e-mailadres");
  const full = col("name", "naam", "full name");
  const first = col("first name", "firstname", "voornaam");
  const last = col("last name", "lastname", "achternaam");
  const phone = col("phone number", "phone", "telefoon", "mobile");
  const origin = col("origin restaurant", "restaurant");
  const language = col("language", "taal");
  if (email < 0) return { contacts: [], skipped: rows.length };
  const seen = new Set<string>();
  const contacts: ImportedContact[] = [];
  let skipped = 0;
  for (const row of rows) {
    const address = (row[email] ?? "").trim().toLowerCase();
    if (!EMAIL.test(address) || address.length > 254 || seen.has(address)) { skipped++; continue; }
    seen.add(address);
    const name = full >= 0 ? row[full] : [first >= 0 ? row[first] : "", last >= 0 ? row[last] : ""].join(" ");
    const tel = (phone >= 0 ? row[phone] ?? "" : "").replace(/[^+0-9 ()./-]/g, "");
    const note = [origin >= 0 && clean(row[origin], 80), language >= 0 && clean(row[language], 20)].filter(Boolean).join(" · ");
    contacts.push({ email: address, name: clean(name, 100), phone: clean(tel, 30), note: clean(note, 300) });
  }
  return { contacts, skipped };
}
