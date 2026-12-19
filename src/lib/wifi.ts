/** Escapes the characters the Wi-Fi QR format treats as separators. */
export const wifiEscape = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

/** The text a phone reads to join a network: WIFI:T:WPA;S:name;P:password;H:false;; */
export function wifiPayload(n: { ssid: string; password: string; security: string; hidden: boolean }) {
  if (!n.ssid) return "";
  const password = n.security === "nopass" ? "" : wifiEscape(n.password);
  return `WIFI:T:${n.security};S:${wifiEscape(n.ssid)};P:${password};H:${n.hidden};;`;
}
