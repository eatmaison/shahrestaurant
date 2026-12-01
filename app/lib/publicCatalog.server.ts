import "server-only";
import { neon } from "@neondatabase/serverless";
import { readCatalogSnapshot } from "./catalogSnapshot";
import type { PublicCatalogSnapshot } from "./publicCatalogTypes";

/** The first-paint menu needs what the cards show and what search matches. Rich "read more"
    descriptions (the largest field) arrive with the full catalogue from /api/bootstrap right
    after hydration, so they are left out of the HTML payload. */
function forFirstPaint(snapshot: PublicCatalogSnapshot | null): PublicCatalogSnapshot | null {
  if (!snapshot) return null;
  return {
    brands: snapshot.brands,
    products: snapshot.products.map(({ detailedDescription: _detailed, groupId: _group, ...card }) => {
      void _detailed; void _group;
      return card;
    }),
  };
}

/** Never imports the schema/bootstrap/session modules or initializes an empty database. */
export async function loadPublicCatalog(): Promise<PublicCatalogSnapshot | null> {
  return forFirstPaint(await readPublicCatalog());
}

async function readPublicCatalog(): Promise<PublicCatalogSnapshot | null> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  try {
    const url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return null;
    return await readCatalogSnapshot(async (queries, signal) => {
      const sql = neon(connectionString);
      return sql.transaction(queries.map(query => sql.query(query.text, [...query.params])), {
        readOnly: true,
        isolationLevel: "RepeatableRead",
        fetchOptions: { signal, cache: "no-store" },
      });
    });
  } catch {
    return null;
  }
}
