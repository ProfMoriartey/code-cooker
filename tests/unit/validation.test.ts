import { describe, expect, it } from "vitest";
import { dynamicQrInput, linkPageInput, qrUpdateInput, staticQrInput, webUrl } from "~/server/validation";
import { QrCodeType } from "~/lib/types";

const colors = { foregroundColor: "#102019", backgroundColor: "#FFF" };

describe("dynamic code destinations", () => {
  it.each(["https://example.com/menu", "http://example.com"])("accepts %s", (url) => {
    expect(webUrl.safeParse(url).success).toBe(true);
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "ftp://example.com", "example.com", ""])("rejects %s", (url) => {
    expect(webUrl.safeParse(url).success).toBe(false);
  });

  it("trims and keeps the address", () => {
    const r = dynamicQrInput.parse({ targetUrl: "  https://example.com  ", title: "", ...colors });
    expect(r.targetUrl).toBe("https://example.com");
    expect(r.title).toBeNull();
  });
});

describe("static codes", () => {
  it("requires content and a known type", () => {
    expect(staticQrInput.safeParse({ data: "", type: QrCodeType.TEXT, title: null, ...colors }).success).toBe(false);
    expect(staticQrInput.safeParse({ data: "hi", type: "bogus", title: null, ...colors }).success).toBe(false);
    expect(staticQrInput.safeParse({ data: "hi", type: QrCodeType.TEXT, title: null, ...colors }).success).toBe(true);
  });

  it("rejects colors that aren't hex", () => {
    const r = staticQrInput.safeParse({ data: "hi", type: QrCodeType.TEXT, title: null, foregroundColor: "red;}", backgroundColor: "#fff" });
    expect(r.success).toBe(false);
  });

  it("limits content to 2,000 characters", () => {
    const r = staticQrInput.safeParse({ data: "x".repeat(2001), type: QrCodeType.TEXT, title: null, ...colors });
    expect(r.success).toBe(false);
  });
});

describe("updates", () => {
  it("drops fields the client must not set", () => {
    const r = qrUpdateInput.parse({ id: 3, title: "Menu", ...colors, scanCount: 99999, shortCode: "x", isDynamic: false, userId: "someone" });
    expect(r).not.toHaveProperty("scanCount");
    expect(r).not.toHaveProperty("shortCode");
    expect(r).not.toHaveProperty("isDynamic");
    expect(r).not.toHaveProperty("userId");
  });

  it("rejects ids that aren't positive whole numbers", () => {
    for (const id of ["6 or 1=1", -1, 1.5, 0]) {
      expect(qrUpdateInput.safeParse({ id, title: null, ...colors }).success).toBe(false);
    }
  });
});

describe("logos", () => {
  const base = { data: "hi", type: QrCodeType.TEXT, title: null, ...colors };
  it("accepts small PNG, JPEG and WebP data URLs", () => {
    for (const t of ["png", "jpeg", "webp"]) {
      expect(staticQrInput.safeParse({ ...base, logo: `data:image/${t};base64,iVBORw0KGgo=` }).success).toBe(true);
    }
  });
  it("refuses SVG, remote URLs and huge images", () => {
    for (const logo of ["data:image/svg+xml;base64,PHN2Zz4=", "https://example.com/logo.png", `data:image/png;base64,${"A".repeat(200_001)}`]) {
      expect(staticQrInput.safeParse({ ...base, logo }).success).toBe(false);
    }
  });
});

describe("link pages", () => {
  const page = (links: { label: string; url: string }[]) => ({
    title: "Rivera Ceramics",
    links,
    colors: { backgroundColor: "#fff", buttonColor: "#fff", buttonHoverColor: "#0b6e4f", textColor: "#111" },
  });

  it("allows web, email and phone links", () => {
    const r = linkPageInput.safeParse(
      page([
        { label: "Shop", url: "https://example.com" },
        { label: "Email", url: "mailto:hi@example.com" },
        { label: "Call", url: "tel:+15551234" },
      ]),
    );
    expect(r.success).toBe(true);
  });

  it("refuses script links", () => {
    expect(linkPageInput.safeParse(page([{ label: "x", url: "javascript:alert(1)" }])).success).toBe(false);
  });

  it("allows at most 10 links", () => {
    const links = Array.from({ length: 11 }, (_, i) => ({ label: `L${i}`, url: "https://example.com" }));
    expect(linkPageInput.safeParse(page(links)).success).toBe(false);
  });
});
