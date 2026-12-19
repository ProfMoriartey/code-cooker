// Turns request headers into the little we keep about a scan. Written by Chrollo.

const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|discord|embedly|curl|wget|python-requests|httpclient|headless/i;

/** Link previews and crawlers follow links too; they aren't people scanning. */
export function isBot(userAgent: string | null) {
  return !userAgent || BOT.test(userAgent);
}

export function deviceFrom(userAgent: string | null): "phone" | "tablet" | "computer" | null {
  if (!userAgent) return null;
  if (/ipad|tablet|kindle|silk|playbook/i.test(userAgent) || (/android/i.test(userAgent) && !/mobile/i.test(userAgent)))
    return "tablet";
  if (/mobi|iphone|ipod|android|windows phone/i.test(userAgent)) return "phone";
  return "computer";
}

/** Vercel adds the visitor's country as a two-letter code. Elsewhere it's unknown. */
export function countryFrom(headers: Headers) {
  const c = headers.get("x-vercel-ip-country")?.toUpperCase();
  return c && /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null;
}
