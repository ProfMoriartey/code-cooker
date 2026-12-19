import { describe, expect, it } from "vitest";
import { formatQrCodeData } from "~/lib/qr-code-formatter";
import { QrCodeType } from "~/lib/types";
import { wifiPayload } from "~/lib/wifi";

describe("wifiPayload", () => {
  it("escapes separators in the network name and password", () => {
    expect(wifiPayload({ ssid: "Studio; 5G", password: "pa:ss", security: "WPA", hidden: false })).toBe(
      "WIFI:T:WPA;S:Studio\\; 5G;P:pa\\:ss;H:false;;",
    );
  });
  it("leaves the password out of open networks", () => {
    expect(wifiPayload({ ssid: "Cafe", password: "ignored", security: "nopass", hidden: true })).toBe("WIFI:T:nopass;S:Cafe;P:;H:true;;");
  });
  it("returns nothing without a network name", () => {
    expect(wifiPayload({ ssid: "", password: "x", security: "WPA", hidden: false })).toBe("");
  });
});

describe("formatQrCodeData", () => {
  it("keeps values the form already formatted", () => {
    for (const [value, type] of [
      ["WIFI:T:WPA;S:a;P:b;H:false;;", QrCodeType.WIFI],
      ["mailto:hi@example.com?subject=Hi", QrCodeType.EMAIL],
      ["tel:+15551234", QrCodeType.PHONE],
      ["sms:+15551234?body=hi", QrCodeType.SMS],
    ] as const) {
      expect(formatQrCodeData(value, type).formattedData).toBe(value);
    }
  });
  it("adds the scheme to bare values", () => {
    expect(formatQrCodeData("hi@example.com", QrCodeType.EMAIL).formattedData).toBe("mailto:hi@example.com");
    expect(formatQrCodeData("(555) 123-4567", QrCodeType.PHONE).formattedData).toBe("tel:5551234567");
  });
});
