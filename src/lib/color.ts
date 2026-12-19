// Color helpers for QR codes and link pages. Written by Chrollo.

export const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(input: string): string | null {
  let v = input.trim();
  if (!v.startsWith("#")) v = `#${v}`;
  if (!HEX.test(v)) return null;
  if (v.length === 4) v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return v.toUpperCase();
}

function luminance(hex: string) {
  const n = normalizeHex(hex);
  if (!n) return 1;
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

export function contrastRatio(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1! + 0.05) / (l2! + 0.05);
}

/** A short warning when a code may be hard to scan, or null when it's fine. */
export function scanWarning(fg: string, bg: string): string | null {
  if (contrastRatio(fg, bg) < 3) {
    return "Low contrast. Some phones may not read this code. Try a darker code color or a lighter background.";
  }
  if (luminance(fg) > luminance(bg)) {
    return "Light code on a dark background. Most phones read this, but some older scanners don't.";
  }
  return null;
}

export const qrPresets = [
  { name: "Classic", fg: "#000000", bg: "#FFFFFF" },
  { name: "Route green", fg: "#0B6E4F", bg: "#FFFFFF" },
  { name: "Navy", fg: "#1D3F8F", bg: "#F4F7FF" },
  { name: "Plum", fg: "#5B21B6", bg: "#FFFFFF" },
  { name: "Amber", fg: "#4A2508", bg: "#F2B705" },
  { name: "Mint", fg: "#102019", bg: "#D9F0E5" },
] as const;
