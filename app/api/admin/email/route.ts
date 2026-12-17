import { z } from "zod";
import type { NextRequest } from "next/server";
import { eventAdminId } from "../../../lib/eventAccess";
import { stockJson as json, readStockPayload, sameOriginJson, stockDatabaseCode } from "../../../lib/stockRequest";
import { campaignAction } from "../../../lib/campaignContacts";
import { addExtraContact, campaignSummaries, contactTags, importExtraContacts, claimCampaignRecipient, createCampaign, deleteExtraContact, loadCampaignDirectory, permissionStillActive, recordPermission, setDelivery } from "../../../lib/campaignStore";
import { type ProviderHold, campaignSender, deliverCampaign, deliverCampaignTest } from "../../../lib/campaignDelivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const adminFor = (request: NextRequest) => eventAdminId(request.cookies.get("etg_session")?.value);
function unavailable(error: unknown) {
  return json({ error: stockDatabaseCode(error) === "42P01" ? "migration_required" : "unavailable" }, 503);
}
export async function GET(request: NextRequest) {
  if (!await adminFor(request)) return json({ error: "forbidden" }, 403);
  try {
    const params = request.nextUrl.searchParams;
    const search = (params.get("q") || "").trim().slice(0, 160);
    const page = z.coerce.number().int().min(0).max(100_000).safeParse(params.get("page") ?? 0);
    if (!page.success) return json({ error: "invalid_input" }, 400);
    const tag = (params.get("tag") || "").trim().slice(0, 60);
    const [directory, campaigns, tags] = await Promise.all([
      loadCampaignDirectory(search, page.data, params.get("subscribed") === "1", params.get("withEmail") !== "0", tag),
      campaignSummaries(),
      contactTags(),
    ]);
    return json({ ...directory, campaigns, tags, sendingEnabled: !!campaignSender() });
  } catch (error) { return unavailable(error); }
}

export async function POST(request: NextRequest) {
  const admin = await adminFor(request);
  if (!admin || !request.headers.get("origin") || !sameOriginJson(request)) return json({ error: "forbidden" }, 403);
  try {
    const parsed = campaignAction.safeParse(await readStockPayload(request, 860_000));
    if (!parsed.success) return json({ error: "invalid_input" }, 400);
    const action = parsed.data;
    if (action.action === "consent") {
      return await recordPermission(action.email, action.evidence, admin) ? json({ ok: true }) : json({ error: "permission_not_added" }, 409);
    }
    if (action.action === "addContact") { await addExtraContact(action, admin); return json({ ok: true }); }
    if (action.action === "import") return json({ ok: true, ...await importExtraContacts(action, admin) });
    if (action.action === "deleteContact") { await deleteExtraContact(action.id); return json({ ok: true }); }
    const sender = campaignSender();
    if (!sender) return json({ error: "sender_not_configured" }, 503);
    if (action.action === "test") {
      return await deliverCampaignTest(action, sender) ? json({ ok: true }) : json({ error: "provider_unavailable" }, 503);
    }
    if (action.action === "create") {
      if (!await createCampaign(action, admin)) return json({ error: "audience_changed" }, 409);
    } else {
      const row = await claimCampaignRecipient(action.id);
      if (row) {
        let status: "not_sent" | "accepted" | "uncertain" | "deferred" = "not_sent";
        let hold: ProviderHold | null = null;
        if (row.allowed && await permissionStillActive(row.id)) {
          try { status = await deliverCampaign({ ...row, campaign: action.id }, sender, reason => { hold = reason; }); }
          catch { status = "uncertain"; } // Never automatically resend after an ambiguous provider response.
        }
        await setDelivery(action.id, row.id, status === "deferred" ? "pending" : status);
        if (status === "deferred") return json({ error: "provider_unavailable", provider: hold }, 503);
      }
    }
    const [campaign] = await campaignSummaries(action.id);
    return campaign ? json({ campaign }) : json({ error: "not_found" }, 404);
  } catch (error) { return unavailable(error); }
}
