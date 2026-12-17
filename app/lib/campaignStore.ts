import { sql } from "./db";
import { amsterdamOrderSQL } from "./amsterdamOrders.server";
import { SITE_ID } from "./data";
import { type CampaignSummary, type EmailContact, campaignAddContact, campaignDraft, campaignImport } from "./campaignContacts";
import type { z } from "zod";

// Contacts the admin adds by hand (email, phone or both). Created on first use so the
// email workspace keeps working without a separate migration step.
const EXTRA_CONTACTS_DDL = `CREATE TABLE IF NOT EXISTS shah_email_extra_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text CHECK (name IS NULL OR length(name) <= 100),
  email text CHECK (email IS NULL OR (email = lower(btrim(email)) AND length(email) BETWEEN 3 AND 254)),
  phone text CHECK (phone IS NULL OR length(phone) <= 30),
  note text CHECK (note IS NULL OR length(note) <= 300),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
)`;
// A tag (for example "Fork clients #1") marks a group of imported contacts so the admin can filter them.
const EXTRA_CONTACTS_TAG_DDL = `ALTER TABLE shah_email_extra_contacts
  ADD COLUMN IF NOT EXISTS tag text CHECK (tag IS NULL OR length(tag) BETWEEN 1 AND 60)`;
let extraReady: Promise<void> | null = null;
export function ensureExtraContacts() {
  extraReady ??= sql.query(EXTRA_CONTACTS_DDL).then(() => sql.query(EXTRA_CONTACTS_TAG_DDL)).then(() => undefined, error => { extraReady = null; throw error; });
  return extraReady;
}

// This shared address book never uses Utrecht or unconfirmed orders as contact sources.
const contacts = `
WITH shah_orders AS (
  SELECT o.id,o.user_id,o.customer_name,o.customer_email,o.phone,o.address,o.postcode,o.fulfillment,o.created_at
  FROM orders o WHERE o.paid IS TRUE AND ${amsterdamOrderSQL} AND EXISTS (
    SELECT 1 FROM order_items i WHERE i.order_id=o.id AND i.brand=$1
  )
), shah_reservations AS (
  SELECT id,user_id,guest_name,email,phone,created_at FROM reservations WHERE site=$1
), site_accounts AS (
  SELECT u.* FROM users u WHERE u.role='user' AND (
    u.last_seen_site=$1 OR u.id IN (SELECT user_id FROM shah_orders UNION SELECT user_id FROM shah_reservations)
  )
), source_rows AS (
  SELECT 'account' AS source, id, id AS user_id, email, name,
    phone, concat_ws(' ', nullif(btrim(address),''), nullif(btrim(postcode),'')) AS address, created_at AS observed, NULL::text AS tag
  FROM site_accounts
  UNION ALL
  SELECT 'order', o.id, o.user_id, coalesce(nullif(btrim(o.customer_email),''),u.email),
    o.customer_name,o.phone,CASE WHEN o.fulfillment='delivery'
      THEN concat_ws(' ',nullif(btrim(o.address),''),nullif(btrim(o.postcode),'')) END,o.created_at,NULL
  FROM shah_orders o LEFT JOIN site_accounts u ON u.id=o.user_id
  UNION ALL
  SELECT 'reservation', r.id,r.user_id,coalesce(nullif(btrim(r.email),''),u.email),r.guest_name,r.phone,NULL,r.created_at,NULL
  FROM shah_reservations r LEFT JOIN site_accounts u ON u.id=r.user_id
  UNION ALL
  SELECT 'manual', x.id, NULL, x.email, x.name, x.phone, NULL, x.created_at, x.tag
  FROM shah_email_extra_contacts x
), normalized AS (
  SELECT *, nullif(lower(btrim(email)),'') AS email_key FROM source_rows
), keyed AS (
  SELECT *, coalesce('email:'||email_key,'account:'||user_id,'row:'||source||':'||id) AS key
  FROM normalized
), merged AS (
  SELECT key, max(email_key) AS email,
    (array_agg(nullif(btrim(name),'') ORDER BY (source='account') DESC,observed DESC,id) FILTER (WHERE nullif(btrim(name),'') IS NOT NULL))[1] AS name,
    (array_agg(nullif(btrim(phone),'') ORDER BY observed DESC,id) FILTER (WHERE nullif(btrim(phone),'') IS NOT NULL))[1] AS phone,
    (array_agg(nullif(btrim(address),'') ORDER BY observed DESC,id) FILTER (WHERE nullif(btrim(address),'') IS NOT NULL))[1] AS address,
    array_agg(DISTINCT source ORDER BY source) AS sources,
    coalesce(array_agg(DISTINCT tag ORDER BY tag) FILTER (WHERE tag IS NOT NULL),'{}') AS tags,
    (array_agg(id::text ORDER BY observed DESC) FILTER (WHERE source='manual'))[1] AS "manualId"
  FROM keyed GROUP BY key
), directory AS (
  SELECT m.*, CASE WHEN p.revoked_at IS NULL THEN p.id END AS "permissionId",
    (p.revoked_at IS NOT NULL) AS "optedOut"
  FROM merged m LEFT JOIN shah_email_permissions p USING(email)
)`;

export const CONTACT_PAGE_SIZE = 40;
export async function loadCampaignDirectory(search: string, page: number, subscribed: boolean, emailOnly: boolean, tag = "") {
  await ensureExtraContacts();
  const rows = await sql.query(contacts + `, filtered AS (
    SELECT * FROM directory WHERE (NOT $4::boolean OR "permissionId" IS NOT NULL)
    AND (NOT $5::boolean OR email IS NOT NULL)
    AND ($6 = '' OR $6 = ANY(tags))
    AND ($2 = '' OR strpos(lower(concat_ws(' ',name,email,phone,address,array_to_string(tags,' '))),lower($2)) > 0)
  ), paged AS (
    SELECT * FROM filtered ORDER BY lower(coalesce(name,email,'')),key LIMIT 40 OFFSET $3
  )
  SELECT (SELECT count(*)::int FROM filtered) AS total,
    coalesce((SELECT json_agg(paged ORDER BY lower(coalesce(name,email,'')),key) FROM paged),'[]') AS items,
    coalesce((SELECT json_agg(email ORDER BY email) FROM filtered WHERE email IS NOT NULL AND NOT "optedOut"),'[]') AS eligible
  `, [SITE_ID, search, page * CONTACT_PAGE_SIZE, subscribed, emailOnly, tag]);
  return rows[0] as { items: EmailContact[]; total: number; eligible: string[] };
}

export async function addExtraContact(input: z.infer<typeof campaignAddContact>, admin: string) {
  await ensureExtraContacts();
  await sql.query("INSERT INTO shah_email_extra_contacts(name,email,phone,note,created_by) VALUES ($1,$2,$3,$4,$5)",
    [input.name, input.email, input.phone, input.note, admin]);
}
/** Tags in use, with how many imported contacts carry each one (for the filter). */
export async function contactTags() {
  await ensureExtraContacts();
  return await sql.query(`SELECT tag, count(DISTINCT coalesce(email, phone))::int AS count FROM shah_email_extra_contacts
    WHERE tag IS NOT NULL GROUP BY tag ORDER BY min(created_at), tag`) as { tag: string; count: number }[];
}
/**
 * Adds a list of contacts under one tag. An address that already carries this tag is skipped,
 * so importing the same file twice adds nothing new.
 */
export async function importExtraContacts(input: z.infer<typeof campaignImport>, admin: string) {
  await ensureExtraContacts();
  const rows = await sql.query(`WITH incoming AS (
      SELECT DISTINCT ON (c.email) c.name, c.email, c.phone, c.note
      FROM jsonb_to_recordset($1::jsonb) AS c(name text, email text, phone text, note text) ORDER BY c.email
    ), added AS (
      INSERT INTO shah_email_extra_contacts(name,email,phone,note,tag,created_by)
      SELECT i.name, i.email, i.phone, i.note, $2, $3 FROM incoming i
      WHERE NOT EXISTS (SELECT 1 FROM shah_email_extra_contacts x WHERE x.email=i.email AND x.tag=$2)
      RETURNING 1
    ) SELECT (SELECT count(*)::int FROM added) AS added, (SELECT count(*)::int FROM incoming) AS received`,
  [JSON.stringify(input.contacts), input.tag, admin]);
  return rows[0] as { added: number; received: number };
}
export async function deleteExtraContact(id: string) {
  await ensureExtraContacts();
  await sql.query("DELETE FROM shah_email_extra_contacts WHERE id=$1", [id]);
}

export async function recordPermission(email: string, evidence: string, admin: string) {
  await ensureExtraContacts();
  const rows = await sql.query(contacts + `
    INSERT INTO shah_email_permissions(email,evidence,granted_by)
    SELECT $2,$3,$4 FROM merged WHERE email=$2
    ON CONFLICT(email) DO NOTHING RETURNING id
  `, [SITE_ID, email, evidence, admin]);
  return rows.length === 1;
}

const summary = `
  SELECT c.id,c.subject,c.created_at AS "createdAt",
    count(*) FILTER (WHERE d.status='pending')::int AS pending,
    count(*) FILTER (WHERE d.status='sending' AND d.updated_at>=now()-interval '2 minutes')::int AS sending,
    count(*) FILTER (WHERE d.status='accepted')::int AS accepted,
    count(*) FILTER (WHERE d.status='not_sent')::int AS "notSent",
    count(*) FILTER (WHERE d.status='uncertain' OR (d.status='sending' AND d.updated_at<now()-interval '2 minutes'))::int AS uncertain
  FROM shah_email_campaigns c LEFT JOIN shah_email_deliveries d ON d.campaign_id=c.id
`;
export async function campaignSummaries(id?: string) {
  return await sql.query(summary + (id ? ' WHERE c.id=$1' : '') +
    ' GROUP BY c.id ORDER BY c.created_at DESC,c.id LIMIT 15', id ? [id] : []) as CampaignSummary[];
}

/**
 * Queues a campaign for the chosen email addresses. Known Shah contacts (customers, guests and
 * contacts the admin added) without a permission row get one now, so each email carries a
 * personal unsubscribe link; anyone who unsubscribed is never queued (the request is refused).
 */
export async function createCampaign(input: z.infer<typeof campaignDraft>, admin: string) {
  await ensureExtraContacts();
  await sql.query(contacts + `
    INSERT INTO shah_email_permissions(email,evidence,granted_by)
    SELECT m.email,'Existing Shah contact (' || array_to_string(m.sources, ', ') || '), selected by admin for an email campaign',$3
    FROM merged m WHERE m.email = ANY($2::text[])
    ON CONFLICT(email) DO NOTHING
  `, [SITE_ID, input.recipients, admin]);
  const rows = await sql.query(contacts + `, eligible AS (
      SELECT "permissionId" AS id FROM directory WHERE email=ANY($5::text[]) AND "permissionId" IS NOT NULL
    ), inserted AS (
      INSERT INTO shah_email_campaigns(id,subject,body,created_by)
      SELECT $2,$3,$4,$6 WHERE (SELECT count(*) FROM eligible)=cardinality($5::text[])
      ON CONFLICT(id) DO NOTHING RETURNING id
    ), queued AS (
      INSERT INTO shah_email_deliveries(campaign_id,permission_id)
      SELECT inserted.id,eligible.id FROM inserted CROSS JOIN eligible RETURNING permission_id
    )
    SELECT (SELECT count(*)::int FROM queued) AS added,
      EXISTS(SELECT 1 FROM shah_email_campaigns c WHERE c.id=$2 AND c.subject=$3 AND c.body=$4 AND c.created_by=$6
        AND (SELECT count(*) FROM shah_email_deliveries d WHERE d.campaign_id=c.id)=cardinality($5::text[])) AS existing
  `, [SITE_ID, input.id, input.subject, input.body, input.recipients, admin]);
  return rows[0]?.added === input.recipients.length || rows[0]?.existing === true;
}

type Claimed = { id: string; email: string; token: string; subject: string; body: string; allowed: boolean };
export async function claimCampaignRecipient(id: string): Promise<Claimed | undefined> {
  const rows = await sql.query(`WITH next AS (
    SELECT campaign_id,permission_id FROM shah_email_deliveries
    WHERE campaign_id=$1 AND status='pending' ORDER BY permission_id LIMIT 1 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE shah_email_deliveries d SET status='sending',updated_at=now()
      FROM next n WHERE d.campaign_id=n.campaign_id AND d.permission_id=n.permission_id RETURNING d.permission_id
  )
  SELECT p.id,p.email,p.unsubscribe_token AS token,c.subject,c.body,
    (p.revoked_at IS NULL) AS allowed
  FROM claimed k JOIN shah_email_permissions p ON p.id=k.permission_id CROSS JOIN shah_email_campaigns c WHERE c.id=$1
  `, [id]);
  return rows[0] as Claimed | undefined;
}
export async function permissionStillActive(id: string) {
  const result = await sql.query('SELECT 1 FROM shah_email_permissions WHERE id=$1 AND revoked_at IS NULL', [id]);
  return result.length === 1;
}
export async function setDelivery(campaign: string, permission: string, status: "accepted" | "not_sent" | "uncertain" | "pending") {
  await sql.query("UPDATE shah_email_deliveries SET status=$3,updated_at=now() WHERE campaign_id=$1 AND permission_id=$2 AND status='sending'", [campaign, permission, status]);
}
export async function unsubscribe(token: string) {
  await sql.query('UPDATE shah_email_permissions SET revoked_at=now() WHERE unsubscribe_token=$1 AND revoked_at IS NULL',[token]);
}
