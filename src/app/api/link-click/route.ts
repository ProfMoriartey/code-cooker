import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";
import { isBot } from "~/server/scans/visitor";

const body = z.object({ page: z.string().min(1).max(40), link: z.number().int().positive() });

// Adds one to a link's click count. The link must belong to the page named,
// so a stray id can't bump someone else's numbers.
export async function POST(request: Request) {
  if (isBot(request.headers.get("user-agent"))) return new NextResponse(null, { status: 204 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { page, link } = parsed.data;

  try {
    await db
      .update(multiPageItems)
      .set({ clickCount: sql`${multiPageItems.clickCount} + 1` })
      .where(
        and(
          eq(multiPageItems.id, link),
          sql`${multiPageItems.setId} = (select ${multiPageSets.id} from ${multiPageSets} where ${multiPageSets.shortCode} = ${page})`,
        ),
      );
  } catch (error) {
    console.error("Couldn't count link click:", error);
  }
  return new NextResponse(null, { status: 204 });
}
