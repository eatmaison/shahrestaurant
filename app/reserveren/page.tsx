import { publicMetadata } from "../lib/seo";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { ReservationEntry } from "../components/ReservationEntry";
import { amsterdamDateTime } from "../lib/restaurantClock";
export const metadata = publicMetadata("reservations", "nl");
export default function Page() { return <><Breadcrumbs page="reservations" locale="nl" /><ReservationEntry initialTime={amsterdamDateTime()} /></>; }
