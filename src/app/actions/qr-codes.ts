// src/app/actions/qr-codes.ts
"use server";

import { and, eq } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { qrCodes } from "~/server/db/schema";
import {
  dynamicQrInput,
  firstIssue,
  idSchema,
  qrUpdateInput,
  staticQrInput,
  webUrl,
} from "~/server/validation";
import { QrCodeType, type QRCode } from "~/lib/types";

interface CreateStaticQrCodeInput {
  data: string;
  type: QrCodeType;
  title: string | null;
  foregroundColor: string;
  backgroundColor: string;
  logo?: string | null;
}

interface CreateDynamicQrCodeInput {
  title: string | null;
  targetUrl: string;
  foregroundColor: string;
  backgroundColor: string;
  logo?: string | null;
}

const generateShortCode = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 8);

export async function createQrCode(input: CreateStaticQrCodeInput) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Not authenticated.", details: null, qrCode: null };

  const parsed = staticQrInput.safeParse(input);
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error), details: null, qrCode: null };
  const v = parsed.data;

  try {
    const [newQrCode] = await db.insert(qrCodes).values({
      userId: session.user.id,
      data: v.data,
      type: v.type,
      title: v.title,
      foregroundColor: v.foregroundColor,
      backgroundColor: v.backgroundColor,
      logo: v.logo ?? null,
      isDynamic: false,
      shortCode: null,
      targetUrl: null,
      scanCount: 0,
    }).returning();

    if (!newQrCode) return { success: false, error: "Failed to create QR code.", details: null, qrCode: null };

    const resultQrCode: QRCode = {
      ...newQrCode,
      createdAt: new Date(newQrCode.createdAt),
    } as QRCode;

    return { success: true, qrCode: resultQrCode, error: null, details: null };
  } catch (error: unknown) {
    console.error("Database error creating static QR code:", error);
    return { success: false, error: "The code wasn't saved. Try again.", details: null, qrCode: null };
  }
}

export async function createDynamicQrCode(input: CreateDynamicQrCodeInput) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Not authenticated.", qrCode: null };

  const parsed = dynamicQrInput.safeParse(input);
  if (!parsed.success) return { success: false, error: firstIssue(parsed.error), qrCode: null };
  const v = parsed.data;

  const shortCode = generateShortCode();

  try {
    const [newQrCode] = await db.insert(qrCodes).values({
      userId: session.user.id,
      data: shortCode,
      type: QrCodeType.URL,
      title: v.title,
      foregroundColor: v.foregroundColor,
      backgroundColor: v.backgroundColor,
      logo: v.logo ?? null,
      isDynamic: true,
      shortCode: shortCode,
      targetUrl: v.targetUrl,
      scanCount: 0,
    }).returning();

    if (!newQrCode) return { success: false, error: "Failed to create dynamic QR code.", qrCode: null };

    const resultQrCode: QRCode = {
      ...newQrCode,
      createdAt: new Date(newQrCode.createdAt),
    } as QRCode;

    return { success: true, qrCode: resultQrCode, error: null };
  } catch (error: unknown) {
    console.error("Database error creating dynamic QR code:", error);
    return { success: false, error: "The code wasn't saved. Try again.", qrCode: null };
  }
}

export async function getUserQrCodes(): Promise<QRCode[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    const codes = await db.query.qrCodes.findMany({
      where: eq(qrCodes.userId, session.user.id),
      orderBy: (table, { desc: orderByDesc }) => [orderByDesc(table.createdAt)],
    });

    return codes.map(qr => ({
      ...qr,
      createdAt: new Date(qr.createdAt),
    })) as QRCode[];
  } catch (error) {
    console.error("Error fetching user QR codes:", error);
    return [];
  }
}

export async function deleteQrCode(id: number) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };
  if (!idSchema.safeParse(id).success) return { success: false, message: "QR code not found." };

  try {
    // Only the owner's row can match.
    const result = await db
      .delete(qrCodes)
      .where(and(eq(qrCodes.id, id), eq(qrCodes.userId, session.user.id)))
      .returning({ id: qrCodes.id });
    if (result.length === 0) return { success: false, message: "QR code not found." };
    return { success: true, message: "QR code deleted." };
  } catch (error: unknown) {
    console.error("Database error deleting QR code:", error);
    return { success: false, message: "The code wasn't deleted. Try again." };
  }
}

export async function updateQrCode(updatedQrCode: QRCode) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, message: "Not authenticated." };

  const parsed = qrUpdateInput.safeParse(updatedQrCode);
  if (!parsed.success) return { success: false, message: firstIssue(parsed.error) };
  const v = parsed.data;
  const owned = and(eq(qrCodes.id, v.id), eq(qrCodes.userId, session.user.id));

  try {
    const existing = await db.query.qrCodes.findFirst({ where: owned });
    if (!existing) return { success: false, message: "QR code not found." };

    // isDynamic, shortCode and scanCount never come from the client.
    const changes: Partial<typeof qrCodes.$inferInsert> = {
      title: v.title,
      foregroundColor: v.foregroundColor,
      backgroundColor: v.backgroundColor,
      updatedAt: new Date(),
    };
    if (v.logo !== undefined) changes.logo = v.logo;

    if (existing.isDynamic) {
      const target = webUrl.safeParse(v.targetUrl ?? "");
      if (!target.success) return { success: false, message: firstIssue(target.error) };
      changes.targetUrl = target.data;
      if (v.paused !== undefined) changes.paused = v.paused;
      if (v.expiresAt !== undefined) changes.expiresAt = v.expiresAt;
    } else {
      if (!v.data) return { success: false, message: "Add something for the code to hold." };
      changes.data = v.data;
      if (v.type) changes.type = v.type;
    }

    const result = await db.update(qrCodes).set(changes).where(owned).returning({ id: qrCodes.id });
    if (result.length === 0) return { success: false, message: "QR code not found." };
    return { success: true, message: "QR code updated." };
  } catch (error: unknown) {
    console.error("Database error updating QR code:", error);
    return { success: false, message: "Changes weren't saved. Try again." };
  }
}
