"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "../../providers";
import { fetchJSON } from "../../lib/clientFetch";
import type { CampaignSummary, EmailContact } from "../../lib/campaignContacts";
import { campaignBranded } from "../../lib/campaignFormat";
import { CHRISTMAS_FORK_INVITATION, CHRISTMAS_INVITATION, FORK_CLIENTS_TAG } from "../../lib/christmas";
import { parseContactList } from "../../lib/campaignImportCsv";
import admin from "../admin.module.css";
import css from "./email.module.css";

type Directory = {
  items: EmailContact[]; total: number; eligible: string[]; campaigns: CampaignSummary[]; sendingEnabled: boolean;
  tags: { tag: string; count: number }[];
};
type Draft = { id: string; subject: string; body: string; recipients: string[]; action: "create" };

const messages = {
  en: {
    directory: "Customer directory", search: "Search name, email, phone or address", searchButton: "Search",
    customers: "contacts", chosen: "selected recipients", selectAll: "Select all eligible in these results",
    clear: "Clear selection", only: "Subscribers only", name: "Name", address: "Address", phone: "Phone", source: "Source", permission: "Email permission",
    account: "Account", order: "Order", reservation: "Reservation", allowed: "Subscribed", blocked: "Unsubscribed", unknown: "No consent recorded",
    addConsent: "Record consent", empty: "No contacts match your search.", setup: "Email workspace setup is required. Apply the Shah admin email migration.",
    noSender: "Sending is disabled until the restaurant’s email sender is configured.",
    previous: "Previous", next: "Next", compose: "Compose email", subject: "Subject", text: "Message (plain text)",
    review: "Preview email", send: "Confirm and send", cancel: "Back to editing",
    footer: "A Shah Restaurant footer and a personal unsubscribe link will be added to each email.", privacy: "Emails are sent individually. Only selected subscribers can receive this email.",
    history: "Campaign history", resume: "Resume pending emails", pause: "Pause after current email", paused: "Paused. You can resume from campaign history.",
    pending: "Pending", sending: "In progress", accepted: "Accepted by provider", notSent: "Not sent", uncertainty: "Unconfirmed",
    explaining: "Unconfirmed emails will not be retried automatically. Check the provider before sending again.",
    done: "Campaign processed. See the result below.", failed: "Could not complete the action. Refresh the list and check campaign history before retrying.",
    changed: "The selected audience changed. Review the updated contacts before sending.",
    proof: "Where and when did this customer explicitly agree to receive Shah marketing emails? Do not include sensitive information.",
    declaration: "I have evidence that this person gave explicit consent for Shah email marketing.",
    savePermission: "Save consent", close: "Close", reload: "Refresh contacts",
    withEmail: "Show only contacts with email", manual: "Added by admin", existing: "Existing contact (unsubscribe link included)",
    selectPage: "Select all on this page", addTitle: "Add contact", addHint: "Enter an email, a phone number or both.",
    email: "Email", note: "Note (optional)", add: "Add contact", added: "Contact added.", remove: "Remove",
    removeConfirm: "Remove this contact you added?", template: "Use template: Christmas 24 + 25 December (€ 45)",
    testTo: "Send a test to", testSend: "Send test email", testSent: "Test email sent. Check the inbox (and spam folder).", testPreview: "Preview",
    templateHint: "Write [Button text](https://link) on its own line to show a button in the email.",
    chooseFirst: "Select recipients in the table above first.",
    tagFilter: "Tag", allTags: "All contacts", importTitle: "Import list",
    importHint: "Choose a CSV file (or paste rows copied from Excel). The first row must name the columns; an Email column is required, Name / First Name / Last Name and Phone number are optional.",
    importTag: "Tag for these contacts", importFile: "CSV file", importPaste: "…or paste the rows here",
    importRead: "contacts read", importSkipped: "rows skipped (no valid email or duplicate)", importButton: "Import contacts",
    importDone: "Import finished: {added} added, {same} were already in this tag.",
    forkTemplate: "Use template: Christmas for former Tandoor Company / The Maison guests",
  },
  nl: {
    directory: "Klantcontacten", search: "Zoek op naam, e-mail, telefoon of adres", searchButton: "Zoeken",
    customers: "contacten", chosen: "geselecteerde ontvangers", selectAll: "Selecteer alle abonnees in deze resultaten",
    clear: "Selectie wissen", only: "Alleen abonnees", name: "Naam", address: "Adres", phone: "Telefoon", source: "Bron", permission: "E-mailtoestemming",
    account: "Account", order: "Bestelling", reservation: "Reservering", allowed: "Geabonneerd", blocked: "Afgemeld", unknown: "Geen toestemming vastgelegd",
    addConsent: "Toestemming vastleggen", empty: "Geen contacten gevonden.", setup: "Voer de Shah-migratie voor de e-mailwerkruimte uit.",
    noSender: "Verzenden is uitgeschakeld totdat de afzender is ingesteld.",
    previous: "Vorige", next: "Volgende", compose: "E-mail opstellen", subject: "Onderwerp", text: "Bericht (platte tekst)",
    review: "Voorbeeld bekijken", send: "Bevestigen en verzenden", cancel: "Terug naar bewerken",
    footer: "Elke e-mail krijgt een Shah Restaurant-voettekst en een persoonlijke afmeldlink.", privacy: "E-mails worden apart verstuurd, alleen naar geselecteerde abonnees.",
    history: "Verzendgeschiedenis", resume: "Openstaande e-mails hervatten", pause: "Pauzeren na huidige e-mail", paused: "Gepauzeerd. Hervat via de verzendgeschiedenis.",
    pending: "Openstaand", sending: "Bezig", accepted: "Aanvaard door mailprovider", notSent: "Niet verzonden", uncertainty: "Onbevestigd",
    explaining: "Onbevestigde e-mails worden niet automatisch opnieuw verstuurd. Controleer eerst de mailprovider.",
    done: "Campagne verwerkt. Bekijk hieronder het resultaat.", failed: "De actie is niet voltooid. Vernieuw en controleer de verzendgeschiedenis voordat je opnieuw probeert.",
    changed: "De selectie is veranderd. Controleer de bijgewerkte contacten.",
    proof: "Waar en wanneer gaf de klant expliciet toestemming voor Shah-reclame per e-mail? Vermeld geen gevoelige gegevens.",
    declaration: "Ik kan aantonen dat deze persoon expliciet toestemming gaf voor Shah-marketingmails.",
    savePermission: "Toestemming opslaan", close: "Sluiten", reload: "Contacten vernieuwen",
    withEmail: "Alleen contacten met e-mail", manual: "Handmatig toegevoegd", existing: "Bestaand contact (met afmeldlink)",
    selectPage: "Alles op deze pagina selecteren", addTitle: "Contact toevoegen", addHint: "Vul een e-mailadres, telefoonnummer of beide in.",
    email: "E-mail", note: "Notitie (optioneel)", add: "Contact toevoegen", added: "Contact toegevoegd.", remove: "Verwijderen",
    removeConfirm: "Dit handmatig toegevoegde contact verwijderen?", template: "Sjabloon gebruiken: kerst 24 + 25 december (€ 45)",
    testTo: "Test versturen naar", testSend: "Testmail versturen", testSent: "Testmail verstuurd. Kijk in de inbox (en de spammap).", testPreview: "Voorbeeld",
    templateHint: "Zet [Knoptekst](https://link) op een eigen regel om een knop in de e-mail te tonen.",
    chooseFirst: "Selecteer eerst ontvangers in de tabel hierboven.",
    tagFilter: "Label", allTags: "Alle contacten", importTitle: "Lijst importeren",
    importHint: "Kies een CSV-bestand (of plak rijen uit Excel). De eerste rij noemt de kolommen; een kolom Email is verplicht, Name / First Name / Last Name en Phone number zijn optioneel.",
    importTag: "Label voor deze contacten", importFile: "CSV-bestand", importPaste: "…of plak de rijen hier",
    importRead: "contacten gelezen", importSkipped: "rijen overgeslagen (geen geldig e-mailadres of dubbel)", importButton: "Contacten importeren",
    importDone: "Import klaar: {added} toegevoegd, {same} hadden dit label al.",
    forkTemplate: "Sjabloon gebruiken: kerst voor oud-gasten van The Tandoor Company / The Maison",
  },
};

export default function AdminEmail() {
  const { lang } = useLang();
  const t = messages[lang === "nl" ? "nl" : "en"];
  const [data, setData] = useState<Directory | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [only, setOnly] = useState(false);
  const [withEmail, setWithEmail] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [directoryReady, setDirectoryReady] = useState(false);
  const pageCheckbox = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [adding, setAdding] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", phone: "", note: "" });
  const [historyFilter, setHistoryFilter] = useState(false);
  const [active, setActive] = useState<CampaignSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [tag, setTag] = useState("");
  const [importing, setImporting] = useState(false);
  const [importTag, setImportTag] = useState(FORK_CLIENTS_TAG);
  const [importText, setImportText] = useState("");
  const run = useRef(false);
  const pause = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, page: String(page), subscribed: only ? "1" : "0", withEmail: withEmail ? "1" : "0", tag });
    fetchJSON<Directory & { error?: string }>("/api/admin/email?" + params, { signal: controller.signal, cache: "no-store" }).then(({ response, data }) => {
      if (controller.signal.aborted) return;
      if (!response.ok) { setDirectoryReady(false); setProblem(data.error === "migration_required" ? t.setup : t.failed); return; }
      setData(data);
      setDirectoryReady(true);
    }).catch(() => { if (!controller.signal.aborted) { setDirectoryReady(false); setProblem(t.failed); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, page, only, withEmail, tag, refresh, t.failed, t.setup]);

  useEffect(() => () => { pause.current = true; }, []);

  function reload() { setLoading(true); setRefresh(x => x + 1); }
  const canEmail = (c: EmailContact) => !!c.email && !c.optedOut;
  function select(email: string) {
    setSelected(old => { const next = new Set(old); if (next.has(email)) next.delete(email); else next.add(email); return next; });
  }
  const pageEmails = (data?.items ?? []).filter(canEmail).map(c => c.email as string);
  const pageAllSelected = pageEmails.length > 0 && pageEmails.every(email => selected.has(email));
  const partialPage = !pageAllSelected && pageEmails.some(email => selected.has(email));
  useEffect(() => { if (pageCheckbox.current) pageCheckbox.current.indeterminate = partialPage; }, [partialPage]);
  function togglePage() {
    setSelected(old => {
      const next = new Set(old);
      for (const email of pageEmails) { if (pageAllSelected) next.delete(email); else next.add(email); }
      return next;
    });
  }
  async function post(input: object) {
    return await fetchJSON<{ campaign?: CampaignSummary; error?: string; provider?: { status: number; name: string; message: string } | null }>("/api/admin/email", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    }, 30_000);
  }
  async function simpleAction(input: object, success = "") {
    if (run.current) return false;
    run.current = true;
    setBusy(true);
    setProblem("");
    try {
      const { response } = await post(input);
      if (!response.ok) throw new Error();
      setProblem(success);
      reload();
      return true;
    } catch { setProblem(t.failed); return false; }
    finally { run.current = false; setBusy(false); }
  }
  async function addContact() {
    const input = { action: "addContact", name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim(), note: contact.note.trim() };
    if (!input.email && !input.phone) { setProblem(t.addHint); return; }
    if (await simpleAction(input, t.added)) setContact({ name: "", email: "", phone: "", note: "" });
  }
  const parsedImport = importText.trim() ? parseContactList(importText) : null;
  async function importList() {
    if (!parsedImport?.contacts.length || !importTag.trim() || run.current) return;
    run.current = true;
    setBusy(true);
    setProblem("");
    try {
      let added = 0, received = 0;
      for (let i = 0; i < parsedImport.contacts.length; i += 1000) {
        const { response, data } = await fetchJSON<{ added?: number; received?: number }>("/api/admin/email", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "import", tag: importTag.trim(), contacts: parsedImport.contacts.slice(i, i + 1000) }),
        }, 60_000);
        if (!response.ok) throw new Error();
        added += data.added ?? 0; received += data.received ?? 0;
      }
      setProblem(t.importDone.replace("{added}", String(added)).replace("{same}", String(received - added)));
      setImportText("");
      setImporting(false);
      setTag(importTag.trim());
      filterChanged();
    } catch { setProblem(t.failed); }
    finally { run.current = false; setBusy(false); reload(); }
  }
  async function sendCampaign(campaign: Draft | CampaignSummary) {
    if (run.current) return;
    run.current = true;
    pause.current = false;
    setBusy(true);
    setProblem("");
    try {
      let current: CampaignSummary;
      if ("action" in campaign) {
        const { response, data } = await post(campaign);
        if (response.status === 409) { setDraft(null); setSelected(new Set()); setProblem(t.changed); return; }
        if (!response.ok || !data.campaign) throw new Error();
        current = data.campaign;
        setDraft(null);
        setSelected(new Set());
        setSubject("");
        setBody("");
      } else current = campaign;
      setActive(current);
      let waits = 0;
      while (current.pending > 0 && !pause.current) {
        const { response, data } = await post({ action: "dispatch", id: current.id });
        if (response.status === 503 && data.provider) {
          // Too many emails per second: wait and try again. Any other hold (quota, key, domain) stops with the reason.
          if (data.provider.name === "rate_limit_exceeded" && waits++ < 10) { await new Promise(resolve => setTimeout(resolve, 2500)); continue; }
          setProblem(providerHold(data.provider));
          return;
        }
        if (!response.ok || !data.campaign) throw new Error();
        waits = 0;
        current = data.campaign;
        setActive(current);
        if (current.pending > 0) await new Promise(resolve => setTimeout(resolve, 650));
      }
      setProblem(current.pending > 0 ? t.paused : t.done);
    } catch { setProblem(t.failed); }
    finally { setBusy(false); run.current = false; reload(); }
  }
  function providerHold(hold: { status: number; name: string; message: string }) {
    const known: Record<string, string> = nl ? {
      daily_quota_exceeded: "Resend heeft de daglimiet bereikt (gratis abonnement: 100 e-mails per dag, telt opnieuw vanaf 01:00 Amsterdamse tijd). De overige e-mails blijven openstaand: hervat ze morgen of verhoog het Resend-abonnement.",
      monthly_quota_exceeded: "Resend heeft de maandlimiet bereikt. De overige e-mails blijven openstaand: verhoog het Resend-abonnement of hervat volgende maand.",
      rate_limit_exceeded: "Resend krijgt te veel verzoeken per seconde. Wacht een minuut en hervat.",
    } : {
      daily_quota_exceeded: "Resend reached its daily limit (free plan: 100 emails per day, resets at 01:00 Amsterdam time). The rest stay pending: resume tomorrow or upgrade the Resend plan.",
      monthly_quota_exceeded: "Resend reached its monthly limit. The rest stay pending: upgrade the Resend plan or resume next month.",
      rate_limit_exceeded: "Resend is receiving too many requests per second. Wait a minute and resume.",
    };
    return (known[hold.name] ?? (nl ? "Resend heeft het verzenden geweigerd." : "Resend refused to send.")) +
      ` (Resend ${hold.status}${hold.name ? " " + hold.name : ""}${hold.message ? ": " + hold.message : ""})`;
  }
  const choosing = !busy && !draft && !loading && directoryReady;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 40));
  const stats = (c: CampaignSummary) => <span className={css.statusLine}>
    {t.pending}: {c.pending} · {t.sending}: {c.sending} · {t.accepted}: {c.accepted} · {t.notSent}: {c.notSent} · {t.uncertainty}: {c.uncertain}
  </span>;
  const campaigns = (data?.campaigns ?? []).filter(c => !historyFilter || c.pending > 0 || c.sending > 0 || c.uncertain > 0);
  const button = admin.button;
  const filterChanged = () => { setPage(0); setSelected(new Set()); setLoading(true); };
  const nl = lang === "nl";
  const resetSearch = () => { setSearch(""); setQuery(""); filterChanged(); reload(); };
  return <div className={css.workspace}>
    <nav className={css.shortcuts} aria-label={nl ? "E-mailonderdelen" : "Email sections"}>
      <a href="#email-directory">{t.directory}</a><a href="#email-compose">{t.compose}</a><a href="#email-history">{t.history}</a>
    </nav>
    <p role="status" className={css.statusLine}>{problem}</p>
    {data && !data.sendingEnabled && <p className={css.notice}>{t.noSender}</p>}
    <section className={css.panel} aria-labelledby="email-directory">
      <h2 id="email-directory">{t.directory}</h2>
      <form className={css.actions} onSubmit={event => { event.preventDefault(); if (query !== search.trim()) filterChanged(); setPage(0); setQuery(search.trim()); reload(); }}>
        <input className={css.search} type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} maxLength={160} />
        <button className={button} disabled={busy || !!draft}>{t.searchButton}</button>
        {(search || query) && <button type="button" className={button} onClick={resetSearch} disabled={busy || !!draft}>{nl ? "Zoekopdracht wissen" : "Clear search"}</button>}
        <label><input type="checkbox" checked={withEmail} disabled={busy || !!draft} onChange={event => { setWithEmail(event.target.checked); filterChanged(); }} /> {t.withEmail}</label>
        <label><input type="checkbox" checked={only} disabled={busy || !!draft} onChange={event => { setOnly(event.target.checked); filterChanged(); }} /> {t.only}</label>
        <button type="button" className={button} onClick={reload} disabled={busy}>{t.reload}</button>
        {!!data?.tags.length && <label>{t.tagFilter}
          <select value={tag} disabled={busy || !!draft} onChange={event => { setTag(event.target.value); filterChanged(); }}>
            <option value="">{t.allTags}</option>
            {data.tags.map(item => <option key={item.tag} value={item.tag}>{item.tag} ({item.count})</option>)}
          </select></label>}
        <button type="button" className={button} aria-expanded={importing} onClick={() => setImporting(value => !value)} disabled={busy}>{t.importTitle}</button>
        <button type="button" className={button} aria-expanded={adding} aria-controls={adding ? "email-add-contact" : undefined} onClick={() => setAdding(value => !value)} disabled={busy}>{t.addTitle}</button>
      </form>
      {adding && <form id="email-add-contact" className={css.addForm} onSubmit={event => { event.preventDefault(); void addContact(); }}>
        <p>{t.addHint}</p>
        <label>{t.name}<input maxLength={100} value={contact.name} onChange={event => setContact({ ...contact, name: event.target.value })} autoComplete="off" /></label>
        <label>{t.email}<input type="email" maxLength={254} value={contact.email} onChange={event => setContact({ ...contact, email: event.target.value })} autoComplete="off" /></label>
        <label>{t.phone}<input type="tel" maxLength={30} value={contact.phone} onChange={event => setContact({ ...contact, phone: event.target.value })} autoComplete="off" /></label>
        <label>{t.note}<input maxLength={300} value={contact.note} onChange={event => setContact({ ...contact, note: event.target.value })} autoComplete="off" /></label>
        <div className={css.actions}>
          <button className={button + " " + admin.primary} disabled={busy || (!contact.email.trim() && !contact.phone.trim())}>{t.add}</button>
          <button type="button" className={button} disabled={busy} onClick={() => setAdding(false)}>{t.close}</button>
        </div>
      </form>}
      {importing && <form className={css.addForm} onSubmit={event => { event.preventDefault(); void importList(); }}>
        <p>{t.importHint}</p>
        <label>{t.importTag}<input maxLength={60} value={importTag} onChange={event => setImportTag(event.target.value)} autoComplete="off" /></label>
        <label>{t.importFile}<input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={event => {
          const file = event.target.files?.[0];
          if (file) void file.text().then(setImportText);
        }} /></label>
        <label className={css.wide}>{t.importPaste}<textarea rows={4} value={importText} onChange={event => setImportText(event.target.value)} /></label>
        {parsedImport && <p><strong>{parsedImport.contacts.length}</strong> {t.importRead}{parsedImport.skipped ? ` · ${parsedImport.skipped} ${t.importSkipped}` : ""}</p>}
        <div className={css.actions}>
          <button className={button + " " + admin.primary} disabled={busy || !parsedImport?.contacts.length || !importTag.trim()}>{t.importButton}</button>
          <button type="button" className={button} disabled={busy} onClick={() => setImporting(false)}>{t.close}</button>
        </div>
      </form>}
      <div className={css.actions}>
        <span><strong>{data?.total ?? 0}</strong> {t.customers} · <strong>{selected.size}</strong> {t.chosen}</span>
        <button className={button} type="button" disabled={!choosing || !data?.eligible.length} onClick={() => setSelected(new Set(data?.eligible ?? []))}>{t.selectAll} ({data?.eligible.length ?? 0})</button>
        <button className={button} type="button" disabled={!choosing || !selected.size} onClick={() => setSelected(new Set())}>{t.clear}</button>
      </div>
      <div className={css.tableWrap} role="region" aria-labelledby="email-directory" aria-busy={loading} tabIndex={0}>
        <table>
          <thead><tr>
            <th scope="col"><input ref={pageCheckbox} type="checkbox" aria-label={t.selectPage} title={t.selectPage} disabled={!choosing || !pageEmails.length} checked={pageAllSelected} onChange={togglePage} /></th>
            <th scope="col">{t.name}</th><th scope="col">{t.email}</th><th scope="col">{t.phone}</th><th scope="col">{t.address}</th><th scope="col">{t.source}</th><th scope="col">{t.permission}</th>
          </tr></thead>
          <tbody>{data?.items.map(contact => <tr key={contact.key} className={contact.email && selected.has(contact.email) ? css.selectedRow : undefined}>
            <td><input type="checkbox" aria-label={contact.email ?? contact.name ?? t.permission} disabled={!choosing || !canEmail(contact)}
              checked={!!contact.email && selected.has(contact.email)} onChange={() => contact.email && select(contact.email)} /></td>
            <td>{contact.name}</td><td>{contact.email}</td><td>{contact.phone}</td><td>{contact.address}</td>
            <td>{contact.sources.map(source => t[source]).join(", ")}
              {contact.tags?.map(item => <span key={item} className={css.tag}>{item}</span>)}
              {contact.manualId && <button type="button" className={button} disabled={busy}
                onClick={() => { if (window.confirm(t.removeConfirm)) void simpleAction({ action: "deleteContact", id: contact.manualId }); }}>{t.remove}</button>}</td>
            <td>{contact.optedOut ? <span className={css.permission} data-permission="blocked">{t.blocked}</span> : contact.permissionId ? <span className={css.permission} data-permission="allowed">{t.allowed}</span> : contact.email ? <span className={css.permission} data-permission="unknown">{t.existing}</span> : "—"}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {loading && <p role="status">{nl ? "Contacten laden..." : "Loading contacts..."}</p>}
      {!loading && directoryReady && data?.items.length === 0 && <p>{t.empty}</p>}
      <div className={css.actions}>
        <button type="button" className={button} disabled={page === 0 || loading || busy} onClick={() => { setLoading(true); setPage(page - 1); }}>{t.previous}</button>
        <span aria-live="polite">{nl ? "Pagina" : "Page"} {page + 1} / {pages}</span>
        <button type="button" className={button} disabled={page + 1 >= pages || loading || busy} onClick={() => { setLoading(true); setPage(page + 1); }}>{t.next}</button>
      </div>
    </section>
    <section className={css.panel} aria-labelledby="email-compose">
      <h2 id="email-compose">{t.compose}</h2>
      {draft ? <div className={css.form}>
        <strong>{draft.subject}</strong>
        <div className={css.preview} dangerouslySetInnerHTML={{ __html: campaignBranded(draft.body) }} />
        <p>{draft.recipients.length} {t.chosen}. {t.privacy} {t.footer}</p>
        <div className={css.actions}>
          <button type="button" className={button + " " + admin.primary} disabled={busy || !data?.sendingEnabled} onClick={() => void sendCampaign(draft)}>{t.send}</button>
          <button type="button" className={button} disabled={busy} onClick={() => setDraft(null)}>{t.cancel}</button>
        </div>
      </div> : <form className={css.form} onSubmit={event => {
        event.preventDefault();
        if (choosing && selected.size && subject.trim() && body.trim() && !run.current) setDraft({ action: "create", id: crypto.randomUUID(), subject: subject.trim(), body: body.trim(), recipients: [...selected] });
      }}>
        <div className={css.actions}>
          <button type="button" className={button} disabled={busy} onClick={() => { setSubject(CHRISTMAS_INVITATION.subject); setBody(CHRISTMAS_INVITATION.body); }}>{t.template}</button>
          <button type="button" className={button} disabled={busy} onClick={() => { setSubject(CHRISTMAS_FORK_INVITATION.subject); setBody(CHRISTMAS_FORK_INVITATION.body); }}>{t.forkTemplate}</button>
        </div>
        <label><span className={css.fieldTitle}>{t.subject}<small aria-hidden="true">{subject.length} / 160</small></span><input required maxLength={160} value={subject} disabled={busy} onChange={event => setSubject(event.target.value)} /></label>
        <label><span className={css.fieldTitle}>{t.text}<small aria-hidden="true">{body.length} / 12000</small></span><textarea required maxLength={12000} rows={14} value={body} disabled={busy} onChange={event => setBody(event.target.value)} /></label>
        <small>{t.templateHint} ![Foto](https://…) = {lang === "nl" ? "foto over de volle breedte" : "full-width photo"}. # = {lang === "nl" ? "titel" : "title"}, ## = {lang === "nl" ? "tussenkop" : "subtitle"}. [kerst] {lang === "nl" ? "op de eerste regel = kerstontwerp" : "on the first line = Christmas design"}.</small>
        <div className={css.actions}>
          <label>{t.testTo} <input type="email" value={testTo} disabled={busy} placeholder="naam@example.com" onChange={event => setTestTo(event.target.value)} /></label>
          <button type="button" className={button} disabled={busy || !data?.sendingEnabled || !testTo.trim() || !subject.trim() || !body.trim()}
            onClick={() => void simpleAction({ action: "test", email: testTo.trim(), subject: subject.trim(), body: body.trim() }, t.testSent)}>{t.testSend}</button>
        </div>
        {body.trim() && <details><summary>{t.testPreview}</summary><div className={css.preview} dangerouslySetInnerHTML={{ __html: campaignBranded(body) }} /></details>}
        <div className={css.actions}><button className={button} disabled={!choosing || !selected.size || !subject.trim() || !body.trim()}>{t.review}</button>
          <span>{selected.size ? `${selected.size} ${t.chosen}` : t.chooseFirst}</span></div>
      </form>}
    </section>
    <section className={css.panel} aria-labelledby="email-history">
      <h2 id="email-history">{t.history}</h2>
      {!loading && directoryReady && !active && data?.campaigns.length === 0 && <p>{nl ? "Nog geen campagnes." : "No campaigns yet."}</p>}
      {active && <div className={css.actions} role="status"><strong>{active.subject}</strong>{stats(active)}
        {busy && <button type="button" className={button} onClick={() => { pause.current = true; }}>{t.pause}</button>}</div>}
      {!!data?.campaigns.length && <label className={css.historyFilter}><input type="checkbox" checked={historyFilter} onChange={event => setHistoryFilter(event.target.checked)} />{nl ? "Alleen openstaand of onbevestigd" : "Only pending or unconfirmed campaigns"}</label>}
      {historyFilter && campaigns.length === 0 && <p>{nl ? "Geen openstaande of onbevestigde campagnes." : "No pending or unconfirmed campaigns."}</p>}
      {campaigns.map(c => <div key={c.id} className={css.history}>
        <strong>{c.subject}</strong><time dateTime={c.createdAt}>{new Date(c.createdAt).toLocaleString(lang === "nl" ? "nl-NL" : "en-GB", { timeZone: "Europe/Amsterdam" })}</time>{stats(c)}
        {c.uncertain > 0 && <small>{t.explaining}</small>}
        {c.pending > 0 && <button type="button" className={button} disabled={busy || !!draft || !data?.sendingEnabled} onClick={() => void sendCampaign(c)}>{t.resume}</button>}
      </div>)}
    </section>
  </div>;
}
