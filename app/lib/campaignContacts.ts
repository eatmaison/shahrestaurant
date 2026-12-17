import { z } from "zod";

export const campaignEmail = z.email().max(254).transform(value => value.toLowerCase());
export const campaignConsent = z.strictObject({
  action: z.literal("consent"), email: campaignEmail, evidence: z.string().trim().min(12).max(500),
  confirmed: z.literal(true),
});
export const campaignDraft = z.strictObject({
  action: z.literal("create"), id: z.uuid(), subject: z.string().trim().min(1).max(160).refine(s => !/[\r\n\u0000]/.test(s)),
  body: z.string().trim().min(1).max(12000).refine(s => !s.includes("\u0000")),
  // Recipients are chosen by email address; contacts that unsubscribed are refused on the server.
  recipients: z.array(campaignEmail).min(1).max(20_000).refine(list => list.length === new Set(list).size),
});
export const campaignDispatch = z.strictObject({ action: z.literal("dispatch"), id: z.uuid() });
const optionalText = (max: number) => z.string().trim().max(max).optional().transform(value => value || null);
export const campaignAddContact = z.strictObject({
  action: z.literal("addContact"),
  name: optionalText(100),
  email: z.union([campaignEmail, z.literal("")]).optional().transform(value => value || null),
  phone: z.string().trim().max(30).regex(/^[+0-9 ()./-]*$/).optional().transform(value => value || null),
  note: optionalText(300),
}).refine(contact => contact.email || (contact.phone && contact.phone.replace(/\D/g, "").length >= 6), { message: "Email or phone required" });
/** Many contacts at once (for example a guest list exported from another booking system), all under one tag. */
export const campaignImport = z.strictObject({
  action: z.literal("import"),
  tag: z.string().trim().min(1).max(60).refine(s => !/[\r\n\u0000]/.test(s)),
  contacts: z.array(z.strictObject({
    name: optionalText(100),
    email: campaignEmail,
    phone: z.string().trim().max(30).regex(/^[+0-9 ()./-]*$/).optional().transform(value => value || null),
    note: optionalText(300),
  })).min(1).max(5000),
});
export const campaignDeleteContact = z.strictObject({ action: z.literal("deleteContact"), id: z.uuid() });
/** A single test email to one address, so the admin can review the real email before sending a campaign. */
export const campaignTest = z.strictObject({
  action: z.literal("test"), email: campaignEmail,
  subject: z.string().trim().min(1).max(160).refine(s => !/[\r\n\u0000]/.test(s)),
  body: z.string().trim().min(1).max(12000).refine(s => !s.includes("\u0000")),
});
export const campaignAction = z.union([campaignConsent, campaignDraft, campaignDispatch, campaignAddContact, campaignDeleteContact, campaignTest, campaignImport]);

export type EmailContact = {
  key: string; name: string | null; email: string | null; phone: string | null; address: string | null;
  sources: ("account" | "order" | "reservation" | "manual")[];
  /** Tags of imported contacts, for example "Fork clients #1". */
  tags: string[];
  /** Id of the admin-added row, when this contact was added by hand (lets the admin remove it). */
  manualId: string | null;
  permissionId: string | null; optedOut: boolean;
};
export type CampaignSummary = {
  id: string; subject: string; createdAt: string; pending: number; sending: number;
  accepted: number; notSent: number; uncertain: number;
};
