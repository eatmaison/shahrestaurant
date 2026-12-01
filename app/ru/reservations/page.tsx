import { publicMetadata } from "../../lib/seo";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import PageContent from "../../reservations/page";
export const metadata = publicMetadata("reservations", "ru");
export default function Page() { return <><Breadcrumbs page="reservations" locale="ru" /><PageContent /></>; }
