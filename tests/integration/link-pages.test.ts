import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

const auth = vi.fn();
vi.mock("~/server/auth", () => ({ auth }));

const { createMultiPageSet, updateMultiPageSet } = await import("~/app/actions/multi-pages");
const { POST: countClick } = await import("~/app/api/link-click/route");
const { db } = await import("~/server/db");
const { multiPageItems, multiPageSets } = await import("~/server/db/schema");
const { hasDb, owner, stranger, resetDb, sessionFor } = await import("./db");

const colors = { backgroundColor: "#FFFFFF", buttonColor: "#FFFFFF", buttonHoverColor: "#0B6E4F", textColor: "#111111" };
const links = [
  { label: "Shop", url: "https://example.com/shop" },
  { label: "Instagram", url: "https://instagram.com/rivera" },
];
const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";

const click = (body: unknown, userAgent = phone) =>
  countClick(
    new Request("https://detour.test/api/link-click", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": userAgent },
      body: JSON.stringify(body),
    }),
  );

const itemsOf = (setId: number) =>
  db.query.multiPageItems.findMany({ where: eq(multiPageItems.setId, setId), orderBy: multiPageItems.sortOrder });

describe.skipIf(!hasDb)("link pages", () => {
  beforeEach(async () => {
    await resetDb();
    auth.mockResolvedValue(sessionFor(owner));
  });

  it("saves a custom address, lowercased", async () => {
    const res = await createMultiPageSet({ title: "Rivera", slug: "Rivera-Ceramics", bio: "Stoneware", links, colors });
    expect(res).toMatchObject({ success: true, slug: "rivera-ceramics" });
  });

  it("refuses an address that another page has, or that matches a short code", async () => {
    const first = await createMultiPageSet({ title: "Rivera", slug: "rivera", links, colors });
    auth.mockResolvedValue(sessionFor(stranger));
    expect(await createMultiPageSet({ title: "Copy", slug: "rivera", links, colors })).toMatchObject({ success: false });
    expect(await createMultiPageSet({ title: "Copy", slug: first.shortCode!.toLowerCase(), links, colors })).toMatchObject({ success: false });
  });

  it("refuses reserved addresses", async () => {
    expect(await createMultiPageSet({ title: "Sneaky", slug: "dashboard", links, colors })).toMatchObject({ success: false });
  });

  it("lets a page keep its own address when saved again", async () => {
    const { id } = await createMultiPageSet({ title: "Rivera", slug: "rivera", links, colors });
    expect(await updateMultiPageSet(id!, { title: "Rivera Studio", slug: "rivera", links, colors })).toMatchObject({ success: true });
  });

  it("counts clicks only for links on the page named, and ignores bots", async () => {
    const mine = await createMultiPageSet({ title: "Rivera", links, colors });
    const theirs = await createMultiPageSet({ title: "Other", links, colors });
    const [shop] = await itemsOf(mine.id!);
    const [otherShop] = await itemsOf(theirs.id!);

    expect((await click({ page: mine.shortCode, link: shop!.id })).status).toBe(204);
    await click({ page: mine.shortCode, link: shop!.id });
    await click({ page: mine.shortCode, link: otherShop!.id }); // not on this page
    await click({ page: mine.shortCode, link: shop!.id }, "Slackbot-LinkExpanding 1.0");
    expect((await click({ page: mine.shortCode, link: "x" })).status).toBe(400);

    expect((await itemsOf(mine.id!))[0]!.clickCount).toBe(2);
    expect((await itemsOf(theirs.id!))[0]!.clickCount).toBe(0);
  });

  it("keeps click counts when links are renamed or reordered, and drops removed links", async () => {
    const { id, shortCode } = await createMultiPageSet({ title: "Rivera", links, colors });
    const [shop, insta] = await itemsOf(id!);
    await click({ page: shortCode, link: shop!.id });
    await click({ page: shortCode, link: insta!.id });
    await click({ page: shortCode, link: insta!.id });

    await updateMultiPageSet(id!, {
      title: "Rivera",
      links: [
        { id: insta!.id, label: "IG", url: "https://instagram.com/rivera" },
        { label: "New", url: "https://example.com/new" },
      ],
      colors,
    });
    const after = await itemsOf(id!);
    expect(after.map(i => [i.label, i.clickCount])).toEqual([
      ["IG", 2],
      ["New", 0],
    ]);
  });

  it("can't adopt another page's link by sending its id", async () => {
    const theirs = await createMultiPageSet({ title: "Other", links, colors });
    const [target] = await itemsOf(theirs.id!);
    auth.mockResolvedValue(sessionFor(stranger));
    const mine = await createMultiPageSet({ title: "Mine", links, colors });
    await updateMultiPageSet(mine.id!, { title: "Mine", links: [{ id: target!.id, label: "Stolen", url: "https://evil.example" }], colors });

    const row = await db.query.multiPageItems.findFirst({ where: eq(multiPageItems.id, target!.id) });
    expect(row).toMatchObject({ setId: theirs.id, label: "Shop" });
    const page = await db.query.multiPageSets.findFirst({ where: eq(multiPageSets.id, mine.id!) });
    expect(page?.title).toBe("Mine");
  });
});
