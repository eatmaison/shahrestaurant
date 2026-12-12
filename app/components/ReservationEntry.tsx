"use client";

import { InitialRestaurantTime } from "../lib/useRestaurantClock";
import PageContent from "../reservations/page";

/** Keep server HTML and hydration on the same side of each Christmas booking cutoff. */
export function ReservationEntry({ initialTime }: { initialTime: string }) {
  return <InitialRestaurantTime value={initialTime}><PageContent /></InitialRestaurantTime>;
}
