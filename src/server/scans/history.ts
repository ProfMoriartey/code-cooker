// Reads scan history for the dashboard. Server only: pages call it directly.
import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { qrCodes, qrScans } from "~/server/db/schema";
import { idSchema } from "~/server/validation";

export const HISTORY_DAYS = 90;

export type ScanBucket = {
  /** Start of the hour, as an ISO string. The browser groups hours into its own local days. */
  hour: string;
  country: string | null;
  device: "phone" | "tablet" | "computer" | null;
  count: number;
};

export type ScanHistory = {
  code: {
    id: number;
    title: string | null;
    shortCode: string | null;
    targetUrl: string | null;
    scanCount: number;
    foregroundColor: string;
    backgroundColor: string;
  };
  buckets: ScanBucket[];
  /** Scans with a row in the history table, all time. */
  recorded: number;
  firstRecordedAt: string | null;
  lastScanAt: string | null;
};

/** Scan history for one of the signed-in user's dynamic codes, or null. */
export async function getScanHistory(id: number): Promise<ScanHistory | null> {
  const session = await auth();
  if (!session?.user?.id || !idSchema.safeParse(id).success) return null;

  const code = await db.query.qrCodes.findFirst({
    where: and(eq(qrCodes.id, id), eq(qrCodes.userId, session.user.id), eq(qrCodes.isDynamic, true)),
    columns: {
      id: true,
      title: true,
      shortCode: true,
      targetUrl: true,
      scanCount: true,
      foregroundColor: true,
      backgroundColor: true,
    },
  });
  if (!code) return null;

  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000);
  const hour = sql<Date>`date_trunc('hour', ${qrScans.scannedAt})`;

  const [buckets, [totals], [last]] = await Promise.all([
    db
      .select({ hour, country: qrScans.country, device: qrScans.device, count: sql<number>`count(*)::int` })
      .from(qrScans)
      .where(and(eq(qrScans.qrCodeId, id), gte(qrScans.scannedAt, since)))
      .groupBy(hour, qrScans.country, qrScans.device)
      .orderBy(hour),
    db
      .select({ recorded: sql<number>`count(*)::int`, first: sql<Date | null>`min(${qrScans.scannedAt})` })
      .from(qrScans)
      .where(eq(qrScans.qrCodeId, id)),
    db
      .select({ at: qrScans.scannedAt })
      .from(qrScans)
      .where(eq(qrScans.qrCodeId, id))
      .orderBy(desc(qrScans.scannedAt))
      .limit(1),
  ]);

  return {
    code,
    buckets: buckets.map((b) => ({ ...b, hour: new Date(b.hour).toISOString() })),
    recorded: totals?.recorded ?? 0,
    firstRecordedAt: totals?.first ? new Date(totals.first).toISOString() : null,
    lastScanAt: last ? last.at.toISOString() : null,
  };
}
