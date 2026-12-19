import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

// Server actions read the signed-in user from auth(); each test picks who that is.
const auth = vi.fn();
vi.mock("~/server/auth", () => ({ auth }));

const { deleteQrCode, updateQrCode, createDynamicQrCode } = await import("~/app/actions/qr-codes");
const { deleteMultiPageSet, updateMultiPageSet, getMultiPageSetById } = await import("~/app/actions/multi-pages");
const { db } = await import("~/server/db");
const { qrCodes, multiPageSets } = await import("~/server/db/schema");
const { hasDb, owner, stranger, resetDb, sessionFor } = await import("./db");
const { QrCodeType } = await import("~/lib/types");
type QRCode = import("~/lib/types").QRCode;

const colors = { backgroundColor: "#FFFFFF", buttonColor: "#FFFFFF", buttonHoverColor: "#0B6E4F", textColor: "#111111" };

describe.skipIf(!hasDb)("ownership", () => {
  let code: QRCode;
  let pageId: number;

  beforeEach(async () => {
    await resetDb();
    auth.mockResolvedValue(sessionFor(owner));
    const created = await createDynamicQrCode({
      title: "Menu",
      targetUrl: "https://example.com/menu",
      foregroundColor: "#000000",
      backgroundColor: "#FFFFFF",
    });
    code = created.qrCode!;
    const [page] = await db.insert(multiPageSets).values({ userId: owner.id, title: "Shop", shortCode: "shop1234" }).returning();
    pageId = page!.id;
  });

  it("lets the owner edit their code, but never its scan count or short code", async () => {
    const res = await updateQrCode({ ...code, title: "Lunch menu", targetUrl: "https://example.com/lunch", scanCount: 999, shortCode: "hacked" });
    expect(res.success).toBe(true);
    const row = await db.query.qrCodes.findFirst({ where: eq(qrCodes.id, code.id) });
    expect(row).toMatchObject({ title: "Lunch menu", targetUrl: "https://example.com/lunch", scanCount: 0, shortCode: code.shortCode });
  });

  it("stops another user from editing the code", async () => {
    auth.mockResolvedValue(sessionFor(stranger));
    const res = await updateQrCode({ ...code, title: "HACKED", targetUrl: "https://evil.example" });
    expect(res.success).toBe(false);
    const row = await db.query.qrCodes.findFirst({ where: eq(qrCodes.id, code.id) });
    expect(row).toMatchObject({ title: "Menu", targetUrl: "https://example.com/menu" });
  });

  it("stops another user from deleting the code", async () => {
    auth.mockResolvedValue(sessionFor(stranger));
    expect((await deleteQrCode(code.id)).success).toBe(false);
    expect(await db.$count(qrCodes)).toBe(1);
  });

  it("stops another user from reading, editing or deleting a link page", async () => {
    auth.mockResolvedValue(sessionFor(stranger));
    expect(await getMultiPageSetById(pageId)).toBeNull();
    expect((await updateMultiPageSet(pageId, { title: "HACKED", links: [], colors })).success).toBe(false);
    expect((await deleteMultiPageSet(pageId)).success).toBe(false);
    const page = await db.query.multiPageSets.findFirst({ where: eq(multiPageSets.id, pageId) });
    expect(page?.title).toBe("Shop");
  });

  it("refuses everything when signed out", async () => {
    auth.mockResolvedValue(null);
    expect((await deleteQrCode(code.id)).success).toBe(false);
    expect((await deleteMultiPageSet(pageId)).success).toBe(false);
    expect(await db.$count(qrCodes)).toBe(1);
  });

  it("refuses unsafe destinations", async () => {
    const res = await createDynamicQrCode({ title: null, targetUrl: "javascript:alert(1)", foregroundColor: "#000000", backgroundColor: "#FFFFFF" });
    expect(res.success).toBe(false);
    const update = await updateQrCode({ ...code, type: QrCodeType.URL, targetUrl: "data:text/html,hi" });
    expect(update.success).toBe(false);
  });
});
