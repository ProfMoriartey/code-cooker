import "server-only";
import { cache } from "react";
import { asc, eq, or } from "drizzle-orm";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";

/**
 * A public page by its short code or custom address. Cached per request, so the
 * page, its metadata and its share image share one query.
 */
export const getPublicLinkPage = cache(async (address: string) => {
  if (!address || address.length > 40) return undefined;
  return db.query.multiPageSets.findFirst({
    where: or(eq(multiPageSets.shortCode, address), eq(multiPageSets.slug, address.toLowerCase())),
    with: { items: { orderBy: [asc(multiPageItems.sortOrder)] } },
  });
});
