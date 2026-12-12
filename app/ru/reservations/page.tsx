import { publicMetadata } from "../../lib/seo";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { ReservationEntry } from "../../components/ReservationEntry";
import { amsterdamDateTime } from "../../lib/restaurantClock";
export const metadata = publicMetadata("reservations", "ru");
export default function Page() { return <><Breadcrumbs page="reservations" locale="ru" /><ReservationEntry initialTime={amsterdamDateTime()} /></>; }
