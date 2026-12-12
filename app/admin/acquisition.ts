import type { RecentVisitor } from "../lib/types";
import { amsterdamDateKey, shiftCalendarDate } from "../lib/adminMetrics";
import { getLocalizedRoute, type SiteLocale } from "../lib/locale";
import { normalizeVisitorSource, observedPublicPath, OBSERVATION_RETENTION_DAYS, type VisitorObservation, type VisitorSource } from "../lib/visitorSignals";

export const channels = ["search", "social", "campaign", "referral", "unknown"] as const;
export const sections = ["home", "menu", "christmas", "reservations", "events", "other"] as const;
export type Channel = VisitorSource["kind"];
export type Section = typeof sections[number];
export type Signal = VisitorObservation["classification"];
export type Dimension = "channel" | "search" | "social" | "referral" | "campaign" | "medium" | "source" | "page" | "language";
export type Sort = "volume" | "reservation" | "christmas" | "interaction" | "name";
export type Filters = {
  basis: "first" | "last"; period: "today" | "24h" | "7d" | "retained";
  audience: "all" | "guest" | "user"; signal: "exclude" | "all" | Signal;
  channel: "all" | Channel; section: "all" | Section; language: "all" | SiteLocale;
  engine: string; date: string;
};
export const initialFilters: Filters = { basis: "last", period: "24h", audience: "all", signal: "exclude", channel: "all", section: "all", language: "all", engine: "", date: "" };

const dayMs = 86400000;
type Context = {
  first: string; last: string; first24h: boolean; last24h: boolean; audience: "user" | "guest";
  channel: Channel; engine: string; network: string; page: string; section: Section; language: SiteLocale | "";
  signal: Signal; source: string; campaign: string; medium: string; host: string; partialTag: boolean;
};

function destination(raw: string): Pick<Context, "section" | "page" | "language"> {
  const page = observedPublicPath(raw);
  const route = page && getLocalizedRoute(page);
  if (!route || !page) return { section: "other", page: "", language: "" };
  const key = route.key;
  const section = key === "menu" || key === "christmas" || key === "reservations" || key === "home" ? key : "events";
  return { section, page, language: route.locale };
}

// The register already supplies at most one latest observation per account or
// anonymous browser. Never join these to orders, names, sessions or reservations.
export function acquisitionSnapshot(visitors: readonly RecentVisitor[], at: number) {
  const contexts: Context[] = [];
  let invalidDates = 0, expired = 0, hiddenPaths = 0;
  for (const { observation: observation, recordKind, role, kind } of visitors) {
    if (!observation || recordKind || role === "admin") continue;
    const { firstObservedAt: first, lastObservedAt: last, source, classification } = observation;
    if (!Number.isFinite(first) || !Number.isFinite(last) || first <= 0 || last < first || last > at) {
      invalidDates++; continue;
    }
    if (first <= at - OBSERVATION_RETENTION_DAYS * dayMs) { expired++; continue; }
    // A caller-supplied "Google" string is never evidence of a search referrer.
    const normalized = normalizeVisitorSource({
      source: source?.kind === "campaign" ? source.label : undefined,
      referrerHost: source?.referrerHost, campaign: source?.campaign, medium: source?.medium,
    });
    const target = destination(observation.lastPath);
    if (!target.page) hiddenPaths++;
    const tagged = normalized.kind === "campaign";
    const sourceSlug = tagged ? normalized.label : "";
    const campaign = normalized.campaign ?? "", medium = normalized.medium ?? "";
    contexts.push({
      first: amsterdamDateKey(first), last: amsterdamDateKey(last), first24h: first > at - dayMs, last24h: last > at - dayMs,
      audience: kind, channel: normalized.kind, ...target,
      signal: classification === "possible-automation" || classification === "interaction-reported" ? classification : "unknown",
      engine: normalized.kind === "search" ? normalized.label : "",
      network: normalized.kind === "social" ? normalized.label : "",
      source: sourceSlug, campaign, medium,
      host: normalized.kind === "referral" ? normalized.referrerHost?.replace(/^www\./, "") ?? "" : "",
      partialTag: Boolean(sourceSlug || campaign || medium) && !(sourceSlug && campaign && medium),
    });
  }
  return { contexts, at, invalidDates, expired, hiddenPaths };
}

type Counts = { count: number; interaction: number; reservation: number; christmas: number; search: number; google: number; unknown: number; partialTag: number; automation: number };
const blankCounts = (): Counts => ({ count: 0, interaction: 0, reservation: 0, christmas: 0, search: 0, google: 0, unknown: 0, partialTag: 0, automation: 0 });
function add(group: Counts, context: Context) {
  group.count++;
  if (context.signal === "interaction-reported") group.interaction++;
  if (context.signal === "possible-automation") group.automation++;
  if (context.section === "reservations") group.reservation++;
  if (context.section === "christmas") group.christmas++;
  if (context.channel === "search") group.search++;
  if (context.engine === "Google") group.google++;
  if (context.channel === "unknown") group.unknown++;
  if (context.partialTag) group.partialTag++;
}

export function selectAcquisition(snapshot: ReturnType<typeof acquisitionSnapshot>, filter: Filters) {
  const { contexts, at } = snapshot;
  const today = amsterdamDateKey(at);
  const start = filter.period === "retained" ? amsterdamDateKey(at - OBSERVATION_RETENTION_DAYS * dayMs)
    : filter.period === "24h" ? amsterdamDateKey(at - dayMs)
    : filter.period === "7d" ? shiftCalendarDate(today, -6) : today;
  const calendar = new Map<string, Counts>();
  for (let date = start; date <= today; date = shiftCalendarDate(date, 1)) calendar.set(date, blankCounts());
  const selected: Context[] = [], totals = blankCounts();
  let excludedAutomation = 0;
  const activeDate = calendar.has(filter.date) ? filter.date : "";
  for (const context of contexts) {
    const date = context[filter.basis];
    if (date < start || (filter.period === "24h" && !(filter.basis === "first" ? context.first24h : context.last24h))) continue;
    if (filter.audience !== "all" && context.audience !== filter.audience) continue;
    if (filter.channel !== "all" && context.channel !== filter.channel) continue;
    if (filter.section !== "all" && context.section !== filter.section) continue;
    if (filter.language !== "all" && context.language !== filter.language) continue;
    if (filter.engine && context.engine !== filter.engine) continue;
    if (filter.signal === "exclude") {
      if (context.signal === "possible-automation") {
        if (!activeDate || activeDate === date) excludedAutomation++;
        continue;
      }
    } else if (filter.signal !== "all" && context.signal !== filter.signal) continue;
    add(calendar.get(date)!, context);
    if (activeDate && date !== activeDate) continue;
    selected.push(context);
    add(totals, context);
  }
  return { selected, totals, excludedAutomation, activeDate, start, today, days: [...calendar].map(([date, counts]) => ({ date, ...counts })) };
}

// Display only repeated normalized campaign or external host labels. Never
// render a raw referral URL, query string, account field or low-volume tag.
function keyFor(row: Context, group: Dimension) {
  switch (group) {
    case "search": return row.engine;
    case "social": return row.network;
    case "referral": return row.host;
    default: return row[group];
  }
}

export function rankAcquisition(rows: readonly Context[], group: Dimension, sort: Sort) {
  const restricted = group === "campaign" || group === "source" || group === "medium" || group === "referral";
  const frequencies = new Map<string, number>();
  for (const row of rows) {
    const value = keyFor(row, group);
    if (value) frequencies.set(value, (frequencies.get(value) ?? 0) + 1);
  }
  const buckets = new Map<string, Counts>();
  let total = 0;
  for (const row of rows) {
    const raw = keyFor(row, group);
    if (!raw) continue;
    const hidden = restricted && (frequencies.get(raw)! < 3 || /[0-9]{6,}|[a-f0-9]{12,}/i.test(raw) || raw.length > 64);
    const key = hidden ? "" : raw;
    const counts = buckets.get(key) ?? blankCounts();
    add(counts, row); buckets.set(key, counts); total++;
  }
  const ranked = [...buckets].map(([key, counts]) => ({ key, ...counts })).sort((a, b) => {
    if (sort === "name") return a.key.localeCompare(b.key);
    const score = sort === "volume" ? "count" : sort;
    return b[score] - a[score] || b.count - a.count || a.key.localeCompare(b.key);
  });
  return { ranked, total };
}
