"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { amsterdamDateTime } from "./restaurantClock";

/** Only routes with time-sensitive server content need to seed the clock. */
export const InitialRestaurantTime = createContext("");

export function useRestaurantClock(): string {
  const initialTime = useContext(InitialRestaurantTime);
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    let active = true;
    const update = () => { if (active && !document.hidden) setNow(amsterdamDateTime()); };
    queueMicrotask(update);
    const interval = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => { active = false; window.clearInterval(interval); document.removeEventListener("visibilitychange", update); };
  }, []);
  return now;
}
