import type { Metadata } from "next";
import ChristmasReturn from "./ChristmasReturn";

export const metadata: Metadata = { title: "Kerstreservering · Shah Restaurant", robots: { index: false, follow: false } };
export default function Page() { return <ChristmasReturn />; }
