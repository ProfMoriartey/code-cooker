import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { PrintSheet } from "~/components/qr/print-sheet";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { qrCodes } from "~/server/db/schema";
import { type QRCode } from "~/lib/types";

export const metadata = { title: "Print" };

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/signin?callbackUrl=/print/${encodeURIComponent(raw)}`);

  const id = Number(raw);
  const code = Number.isInteger(id) && id > 0
    ? await db.query.qrCodes.findFirst({ where: and(eq(qrCodes.id, id), eq(qrCodes.userId, session.user.id)) })
    : undefined;
  if (!code) notFound();

  return <PrintSheet code={code as QRCode} />;
}
