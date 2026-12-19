import "server-only";
import { headers } from "next/headers";

/** The site's origin for this request: NEXT_PUBLIC_APP_URL if set, else the host asked for. */
export async function requestOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : "";
}
