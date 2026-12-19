// src/app/actions/multi-pages.ts
"use server";

import { and, asc, desc, eq } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";
import { firstIssue, idSchema, linkPageInput } from "~/server/validation";
import { type MultiPageSet } from "~/lib/types";

const generateShortCode = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 8);

type LinkPageColors = {
  backgroundColor: string;
  buttonColor: string;
  buttonHoverColor: string;
  textColor: string;
};

export async function getUserMultiPageSets(): Promise<MultiPageSet[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    const sets = await db.query.multiPageSets.findMany({
      where: eq(multiPageSets.userId, session.user.id),
      orderBy: [desc(multiPageSets.createdAt)],
    });

    return sets.map(set => ({
      ...set,
      createdAt: new Date(set.createdAt),
      updatedAt: new Date(set.updatedAt),
    })) as MultiPageSet[];
  } catch (error) {
    console.error("Error fetching multi-page sets:", error);
    return [];
  }
}

export async function createMultiPageSet(
  title: string,
  links: { label: string; url: string }[],
  colors: LinkPageColors,
) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };

  const parsed = linkPageInput.safeParse({ title, links, colors });
  if (!parsed.success) return { success: false, message: firstIssue(parsed.error) };
  const v = parsed.data;

  const shortCode = generateShortCode();

  try {
    const newSet = await db.transaction(async (tx) => {
      const [set] = await tx.insert(multiPageSets).values({
        userId: session.user.id,
        title: v.title,
        shortCode,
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
    return { success: true, message: "Page created successfully!", shortCode, id: newSet.id };
  } catch (error) {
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

// Update the title, links and colors for a page the user owns
export async function updateMultiPageSet(
  id: number,
  title: string,
  links: { label: string; url: string }[],
  colors: LinkPageColors,
) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };
  if (!idSchema.safeParse(id).success) return { success: false, message: "Page not found." };

  const parsed = linkPageInput.safeParse({ title, links, colors });
  if (!parsed.success) return { success: false, message: firstIssue(parsed.error) };
  const v = parsed.data;

  try {
    const updated = await db.transaction(async (tx) => {
      const [set] = await tx
        .update(multiPageSets)
        .set({ title: v.title, ...v.colors, updatedAt: new Date() })
        .where(and(eq(multiPageSets.id, id), eq(multiPageSets.userId, session.user.id)))
        .returning({ id: multiPageSets.id });
      if (!set) return false;

      await tx.delete(multiPageItems).where(eq(multiPageItems.setId, id));
      if (v.links.length > 0) {
        await tx.insert(multiPageItems).values(
          v.links.map((link, index) => ({ setId: id, label: link.label, url: link.url, sortOrder: index })),
        );
      }
      return true;
    });

    if (!updated) return { success: false, message: "Page not found." };
    return { success: true, message: "Page updated successfully!" };
  } catch (error) {
    console.error("Database error updating multi-page set:", error);
    return { success: false, message: "Changes weren't saved. Try again." };
  }
}
