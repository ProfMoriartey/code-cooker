// src/app/actions/multi-pages.ts
"use server";

import { and, asc, desc, eq, inArray, ne, notInArray, or, sql } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";
import { firstIssue, idSchema, linkPageInput } from "~/server/validation";
import { type MultiPageSet } from "~/lib/types";

const generateShortCode = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 8);

export type LinkPageColors = {
  backgroundColor: string;
  buttonColor: string;
  buttonHoverColor: string;
  textColor: string;
};

/** What the editor sends. Links keep their id so click counts survive edits. */
export type LinkPageDraftInput = {
  title: string;
  slug?: string | null;
  bio?: string | null;
  avatar?: string | null;
  links: { id?: number; label: string; url: string }[];
  colors: LinkPageColors;
};

const TAKEN = "That address is taken. Try another.";

/** True when another page already answers at /m/<slug>, by custom address or short code. */
async function addressTaken(slug: string, exceptId?: number) {
  const clash = await db.query.multiPageSets.findFirst({
    where: and(
      or(eq(multiPageSets.slug, slug), sql`lower(${multiPageSets.shortCode}) = ${slug}`),
      exceptId ? ne(multiPageSets.id, exceptId) : undefined,
    ),
    columns: { id: true },
  });
  return !!clash;
}

const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && "code" in e && e.code === "23505";

export async function getUserMultiPageSets(): Promise<MultiPageSet[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    const sets = await db.query.multiPageSets.findMany({
      where: eq(multiPageSets.userId, session.user.id),
      orderBy: [desc(multiPageSets.createdAt)],
    });
    // Click totals per page, in one grouped query.
    const totals = await db
      .select({ setId: multiPageItems.setId, clicks: sql<number>`coalesce(sum(${multiPageItems.clickCount}), 0)::int` })
      .from(multiPageItems)
      .innerJoin(multiPageSets, eq(multiPageItems.setId, multiPageSets.id))
      .where(eq(multiPageSets.userId, session.user.id))
      .groupBy(multiPageItems.setId);
    const clicksBySet = new Map(totals.map(t => [t.setId, t.clicks]));

    return sets.map(set => ({
      ...set,
      clicks: clicksBySet.get(set.id) ?? 0,
      createdAt: new Date(set.createdAt),
      updatedAt: new Date(set.updatedAt),
    })) as MultiPageSet[];
  } catch (error) {
    console.error("Error fetching multi-page sets:", error);
    return [];
  }
}

export async function createMultiPageSet(draft: LinkPageDraftInput) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };

  const parsed = linkPageInput.safeParse(draft);
  if (!parsed.success) return { success: false, message: firstIssue(parsed.error) };
  const v = parsed.data;
  if (v.slug && (await addressTaken(v.slug))) return { success: false, message: TAKEN };

  const shortCode = generateShortCode();

  try {
    const newSet = await db.transaction(async (tx) => {
      const [set] = await tx.insert(multiPageSets).values({
        userId: session.user.id,
        title: v.title,
        shortCode,
        slug: v.slug ?? null,
        bio: v.bio,
        avatar: v.avatar ?? null,
        ...v.colors,
      }).returning();
      if (!set) return null;

      if (v.links.length > 0) {
        await tx.insert(multiPageItems).values(
          v.links.map((link, index) => ({ setId: set.id, label: link.label, url: link.url, sortOrder: index })),
        );
      }
      return set;
    });

    if (!newSet) return { success: false, message: "Failed to create the page." };
    return { success: true, message: "Page created successfully!", shortCode, slug: newSet.slug, id: newSet.id };
  } catch (error) {
    if (isUniqueViolation(error)) return { success: false, message: TAKEN };
    console.error("Database error creating multi-page set:", error);
    return { success: false, message: "The page wasn't saved. Try again." };
  }
}

export async function deleteMultiPageSet(id: number) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };
  if (!idSchema.safeParse(id).success) return { success: false, message: "Page not found." };

  try {
    // Only the owner's row can match.
    const result = await db
      .delete(multiPageSets)
      .where(and(eq(multiPageSets.id, id), eq(multiPageSets.userId, session.user.id)))
      .returning({ id: multiPageSets.id });

    if (result.length === 0) return { success: false, message: "Page not found." };
    return { success: true, message: "Page deleted successfully!" };
  } catch (error: unknown) {
    console.error("Database error deleting multi-page set:", error);
    return { success: false, message: "The page wasn't deleted. Try again." };
  }
}

// Fetch a single page by its ID for the edit form
export async function getMultiPageSetById(id: number) {
  const session = await auth();
  if (!session?.user?.id) return null;
  if (!idSchema.safeParse(id).success) return null;

  try {
    const set = await db.query.multiPageSets.findFirst({
      where: and(eq(multiPageSets.id, id), eq(multiPageSets.userId, session.user.id)),
      with: {
        items: {
          orderBy: [asc(multiPageItems.sortOrder)],
        },
      },
    });
    return set ?? null;
  } catch (error) {
    console.error("Error fetching multi-page set:", error);
    return null;
  }
}

// Update a page the user owns. Existing links are updated in place, so their click counts stay.
export async function updateMultiPageSet(id: number, draft: LinkPageDraftInput) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };
  if (!idSchema.safeParse(id).success) return { success: false, message: "Page not found." };

  const parsed = linkPageInput.safeParse(draft);
  if (!parsed.success) return { success: false, message: firstIssue(parsed.error) };
  const v = parsed.data;
  if (v.slug && (await addressTaken(v.slug, id))) return { success: false, message: TAKEN };

  try {
    const updated = await db.transaction(async (tx) => {
      const [set] = await tx
        .update(multiPageSets)
        .set({ title: v.title, slug: v.slug ?? null, bio: v.bio, avatar: v.avatar ?? null, ...v.colors, updatedAt: new Date() })
        .where(and(eq(multiPageSets.id, id), eq(multiPageSets.userId, session.user.id)))
        .returning({ id: multiPageSets.id });
      if (!set) return false;

      // Only ids that already belong to this page count as existing links.
      const sent = v.links.flatMap((l) => (l.id ? [l.id] : []));
      const owned = sent.length
        ? (await tx.select({ id: multiPageItems.id }).from(multiPageItems).where(and(eq(multiPageItems.setId, id), inArray(multiPageItems.id, sent)))).map((r) => r.id)
        : [];
      await tx
        .delete(multiPageItems)
        .where(and(eq(multiPageItems.setId, id), owned.length ? notInArray(multiPageItems.id, owned) : undefined));

      for (const [index, link] of v.links.entries()) {
        if (link.id && owned.includes(link.id)) {
          await tx
            .update(multiPageItems)
            .set({ label: link.label, url: link.url, sortOrder: index })
            .where(and(eq(multiPageItems.id, link.id), eq(multiPageItems.setId, id)));
        } else {
          await tx.insert(multiPageItems).values({ setId: id, label: link.label, url: link.url, sortOrder: index });
        }
      }
      return true;
    });

    if (!updated) return { success: false, message: "Page not found." };
    return { success: true, message: "Page updated successfully!" };
  } catch (error) {
    if (isUniqueViolation(error)) return { success: false, message: TAKEN };
    console.error("Database error updating multi-page set:", error);
    return { success: false, message: "Changes weren't saved. Try again." };
  }
}
