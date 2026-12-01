import "server-only";
import { headers } from "next/headers";

/** Best guess from the request, used only to avoid rendering and hydrating both menu layouts.
    The client corrects it with matchMedia right after hydration. */
export async function desktopViewportHint(): Promise<boolean> {
  const requestHeaders = await headers();
  const mobileHint = requestHeaders.get("sec-ch-ua-mobile");
  if (mobileHint === "?1") return false;
  if (mobileHint === "?0") return true;
  return !/Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(requestHeaders.get("user-agent") ?? "");
}
