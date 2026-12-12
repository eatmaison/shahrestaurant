import { publicMetadata } from "../../lib/seo";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { ReservationEntry } from "../../components/ReservationEntry";
import { amsterdamDateTime } from "../../lib/restaurantClock";
export const metadata = publicMetadata("reservations", "en");
export default function Page() { return <><Breadcrumbs page="reservations" locale="en" /><ReservationEntry initialTime={amsterdamDateTime()} /></>; }
