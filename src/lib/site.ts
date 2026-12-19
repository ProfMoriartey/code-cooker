// The product name lives here so a rename is a one-line change.
export const site = {
  name: "Detour",
  descriptor: "QR codes and link pages",
  description:
    "A free, open-source QR code maker. Make static and dynamic QR codes, count scans, and build link pages.",
  repoUrl: "https://github.com/ProfMoriartey/code-cooker",
  author: { name: "Ahmed Alhusaini", url: "https://ahmedalhusaini.com" },
} as const;

/** Absolute origin for short links (/qr/…, /m/…). */
export function appOrigin(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL;
  const origin =
    fromEnv ?? (typeof window !== "undefined" ? window.location.origin : "");
  return origin.endsWith("/") ? origin.slice(0, -1) : origin;
}

export const linkPageUrl = (shortCode: string, origin = appOrigin()) => `${origin}/m/${shortCode}`;
export const dynamicQrUrl = (shortCode: string, origin = appOrigin()) => `${origin}/qr/${shortCode}`;
