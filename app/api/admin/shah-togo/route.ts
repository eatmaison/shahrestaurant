import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { sql } from "../../../lib/db";
import { getCurrentUser } from "../../../lib/serverStore";
import { enforceRateLimit } from "../../../lib/rateLimit";
import { storeImage } from "../../../lib/spaces";

export const dynamic = "force-dynamic";
const reply = (data: object, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

type CatalogRow = { id: string; name: string; category: string; price: string | null; image: string | null };
const toProduct = (row: CatalogRow) => ({ ...row, price: row.price === null ? null : Number(row.price) });

export async function GET(req: NextRequest) {
  try {
    const limited = enforceRateLimit(req, "admin:togo:list", 90, 60_000);
    if (limited) return limited;
    if ((await getCurrentUser())?.role !== "admin") return reply({ error: "unauthorized" }, 401);
    const rows = await sql.query(`SELECT id, name, category, price, image
      FROM shah_togo.products WHERE brand = 'eattogo' ORDER BY sort_order, created_at, id`);
    return reply({ products: (rows as CatalogRow[]).map(toProduct) });
  } catch {
    return reply({ error: "catalogUnavailable" }, 503);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const limited = enforceRateLimit(req, "admin:togo:photo", 40, 60_000);
    if (limited) return limited;
    const origin = req.headers.get("origin");
    if (req.headers.get("sec-fetch-site") === "cross-site" ||
        (origin && new URL(origin).host !== (req.headers.get("host") ?? req.nextUrl.host))) {
      return reply({ error: "forbidden" }, 403);
    }
    if ((await getCurrentUser())?.role !== "admin") return reply({ error: "unauthorized" }, 401);
    if (!req.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "invalidInput" }, 415);
    const reader = req.body?.getReader();
    if (!reader) return reply({ error: "invalidInput" }, 400);
    const chunks: Buffer[] = [];
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_500_000) {
        await reader.cancel();
        return reply({ error: "imageTooLarge" }, 413);
      }
      chunks.push(Buffer.from(value));
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return reply({ error: "invalidInput" }, 400); }
    if (!body || Object.keys(body).sort().join(",") !== "id,image" ||
        typeof body.id !== "string" || !/^(?:v5|stg)-[a-z0-9-]{1,120}$/i.test(body.id)) {
      return reply({ error: "invalidInput" }, 400);
    }
    let image: string | null = null;
    if (body.image !== null) {
      if (typeof body.image !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.image)) {
        return reply({ error: "invalidImage" }, 400);
      }
      const input = Buffer.from(body.image.split(",")[1], "base64");
      let raster: Buffer;
      try {
        raster = await sharp(input, { limitInputPixels: 4_000_000 })
          .resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
      } catch { return reply({ error: "invalidImage" }, 400); }
      const rows = await sql`SELECT id FROM shah_togo.products WHERE id = ${body.id} AND brand = 'eattogo'`;
      if (!rows.length) return reply({ error: "notFound" }, 404);
      image = await storeImage("data:image/jpeg;base64," + raster.toString("base64"), "products") ?? null;
    }
    // Preserve every non-image field and all legacy/public catalog rows. Never delete
    // stored objects here: older rows or another storefront may still use them.
    const rows = await sql.query(`UPDATE shah_togo.products SET image = $1
      WHERE id = $2 AND brand = 'eattogo' RETURNING id, name, category, price, image`, [image, body.id]);
    return rows[0] ? reply({ product: toProduct(rows[0] as CatalogRow) }) : reply({ error: "notFound" }, 404);
  } catch {
    return reply({ error: "catalogUnavailable" }, 503);
  }
}
