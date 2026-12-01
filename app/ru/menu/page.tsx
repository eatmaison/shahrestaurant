import { publicMetadata } from "../../lib/seo";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import OrderExperience from "../../order/OrderExperience";
import { loadPublicCatalog } from "../../lib/publicCatalog.server";
import { desktopViewportHint } from "../../lib/viewportHint.server";
import type { MenuSearchParams } from "../../lib/menuSearch";
export const metadata = publicMetadata("menu", "ru");
export default async function Page({ searchParams }: { searchParams: Promise<MenuSearchParams> }) {
  const [, initialCatalog, initialDesktop] = await Promise.all([searchParams, loadPublicCatalog(), desktopViewportHint()]);
  return <><Breadcrumbs page="menu" locale="ru" /><OrderExperience searchParams={searchParams} initialCatalog={initialCatalog} initialDesktop={initialDesktop} /></>;
}
