import { describe, expect, it } from "vitest";
import { countryFrom, deviceFrom, isBot } from "~/server/scans/visitor";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const ipad = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15";
const androidPhone = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36";
const androidTablet = "Mozilla/5.0 (Linux; Android 13; SM-X710) AppleWebKit/537.36 Chrome/126 Safari/537.36";
const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Safari/605.1.15";

describe("isBot", () => {
  it.each(["facebookexternalhit/1.1", "WhatsApp/2.23", "Slackbot-LinkExpanding 1.0", "Googlebot/2.1", "curl/8.0", null])(
    "treats %s as a bot",
    (ua) => expect(isBot(ua)).toBe(true),
  );
  it.each([iphone, androidPhone, mac])("treats a browser as a person", (ua) => expect(isBot(ua)).toBe(false));
});

describe("deviceFrom", () => {
  it("sorts phones, tablets and computers", () => {
    expect(deviceFrom(iphone)).toBe("phone");
    expect(deviceFrom(androidPhone)).toBe("phone");
    expect(deviceFrom(ipad)).toBe("tablet");
    expect(deviceFrom(androidTablet)).toBe("tablet");
    expect(deviceFrom(mac)).toBe("computer");
    expect(deviceFrom(null)).toBeNull();
  });
});

describe("countryFrom", () => {
  it("reads Vercel's two-letter country", () => {
    expect(countryFrom(new Headers({ "x-vercel-ip-country": "de" }))).toBe("DE");
  });
  it("ignores missing or odd values", () => {
    expect(countryFrom(new Headers())).toBeNull();
    expect(countryFrom(new Headers({ "x-vercel-ip-country": "XX" }))).toBeNull();
    expect(countryFrom(new Headers({ "x-vercel-ip-country": "<script>" }))).toBeNull();
  });
});
