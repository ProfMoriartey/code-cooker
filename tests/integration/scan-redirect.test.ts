import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

// Scans are written with next/server's after(), which only works inside a
// real request. Here it runs the work straight away.
const pending: Promise<unknown>[] = [];
vi.mock("next/server", async (load) => ({
  ...(await load<typeof import("next/server")>()),
  after: (fn: () => unknown) => void pending.push(Promise.resolve(fn())),
}));

const { GET } = await import("~/app/qr/[shortCode]/route");
const { db } = await import("~/server/db");
const { qrCodes, qrScans } = await import("~/server/db/schema");
const { hasDb, owner, resetDb } = await import("./db");

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148";

async function scan(shortCode: string, headers: Record<string, string> = { "user-agent": iphone }) {
  const res = await GET(new Request(`https://detour.test/qr/${shortCode}`, { headers }), {
    params: Promise.resolve({ shortCode }),
  });
  await Promise.all(pending.splice(0));
  return res;
}

const countOf = async (id: number) => (await db.query.qrCodes.findFirst({ where: eq(qrCodes.id, id) }))!.scanCount;

describe.skipIf(!hasDb)("dynamic code redirect", () => {
  let id: number;

  beforeEach(async () => {
    await resetDb();
    const [code] = await db
      .insert(qrCodes)
      .values({ userId: owner.id, data: "abc12345", type: "url", isDynamic: true, shortCode: "abc12345", targetUrl: "https://example.com/menu" })
      .returning();
    id = code!.id;
  });

  it("sends people to the current destination and counts the scan", async () => {
    const res = await scan("abc12345", { "user-agent": iphone, "x-vercel-ip-country": "tr" });
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://example.com/menu");
    expect(await countOf(id)).toBe(1);

    const rows = await db.select().from(qrScans);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ qrCodeId: id, country: "TR", device: "phone" });
  });

  it("follows a changed destination", async () => {
    await db.update(qrCodes).set({ targetUrl: "https://example.com/new" }).where(eq(qrCodes.id, id));
    expect((await scan("abc12345")).headers.get("location")).toBe("https://example.com/new");
  });

  it("counts every one of many simultaneous scans", async () => {
    await Promise.all(Array.from({ length: 20 }, () => scan("abc12345")));
    expect(await countOf(id)).toBe(20);
    expect(await db.$count(qrScans)).toBe(20);
  });

  it("redirects link previews without counting them", async () => {
    const res = await scan("abc12345", { "user-agent": "WhatsApp/2.23.20" });
    expect(res.status).toBe(307);
    expect(await countOf(id)).toBe(0);
    expect(await db.$count(qrScans)).toBe(0);
  });

  it("shows the branded page for unknown codes", async () => {
    const res = await scan("nope0000");
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await res.text()).toContain("This code isn't active");
  });

  it("shows a notice for a paused code and doesn't count the scan", async () => {
    await db.update(qrCodes).set({ paused: true }).where(eq(qrCodes.id, id));
    const res = await scan("abc12345");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("This code is paused");
    expect(await countOf(id)).toBe(0);
  });

  it("stops after the end date, and works before it", async () => {
    await db.update(qrCodes).set({ expiresAt: new Date(Date.now() + 60_000) }).where(eq(qrCodes.id, id));
    expect((await scan("abc12345")).status).toBe(307);
    await db.update(qrCodes).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(qrCodes.id, id));
    const res = await scan("abc12345");
    expect(await res.text()).toContain("This code has ended");
    expect(await countOf(id)).toBe(1);
  });

  it("applies pause to link previews too", async () => {
    await db.update(qrCodes).set({ paused: true }).where(eq(qrCodes.id, id));
    expect((await scan("abc12345", { "user-agent": "WhatsApp/2.23.20" })).status).toBe(404);
  });

  it("never redirects to a non-web address", async () => {
    await db.update(qrCodes).set({ targetUrl: "javascript:alert(1)" }).where(eq(qrCodes.id, id));
    expect((await scan("abc12345")).status).toBe(404);
  });
});
