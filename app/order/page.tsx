import OrderExperience from "./OrderExperience";
import { loadPublicCatalog } from "../lib/publicCatalog.server";
import { desktopViewportHint } from "../lib/viewportHint.server";
import type { MenuSearchParams } from "../lib/menuSearch";

export default async function Page({ searchParams }: { searchParams: Promise<MenuSearchParams> }) {
  const [, initialCatalog, initialDesktop] = await Promise.all([searchParams, loadPublicCatalog(), desktopViewportHint()]);
  return <OrderExperience searchParams={searchParams} initialCatalog={initialCatalog} initialDesktop={initialDesktop} />;
}
