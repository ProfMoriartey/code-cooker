// src/app/qr/[shortCode]/route.ts
import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "~/server/db";
import { qrCodes } from "~/server/db/schema";

const isWebUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

/** A small standalone page for scans that lead nowhere, styled like the rest of Detour. */
function notFoundPage() {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>This code isn't active · Detour</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F5F6F2;color:#102019;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;padding:24px;box-sizing:border-box}
  main{max-width:26rem;text-align:center}
  .sign{display:inline-block;background:#F2B705;color:#102019;font:600 12px/1 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;padding:8px 12px;border-radius:6px}
  h1{font-size:28px;line-height:1.2;margin:20px 0 12px;letter-spacing:-.01em}
  p{color:#4A5A52;line-height:1.55;margin:0 0 24px}
  a{display:inline-block;background:#0B6E4F;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px}
  a:focus-visible{outline:2px solid #102019;outline-offset:3px}
</style>
</head>
<body>
<main>
  <span class="sign">Road closed</span>
  <h1>This code isn't active</h1>
  <p>The QR code you scanned doesn't lead anywhere right now. It may have been deleted, or the link was mistyped.</p>
  <a href="/">Go to Detour</a>
</main>
</body>
</html>`;
  return new NextResponse(html, {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

// Redirects a dynamic QR code scan to its current destination.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ shortCode: string }> },
) {
  const { shortCode } = await params;
  if (!shortCode || shortCode.length > 32) return notFoundPage();

  try {
    // Count the scan and read the destination in one statement, so
    // simultaneous scans can't overwrite each other's count.
    const [entry] = await db
      .update(qrCodes)
      .set({ scanCount: sql`${qrCodes.scanCount} + 1` })
      .where(and(eq(qrCodes.shortCode, shortCode), eq(qrCodes.isDynamic, true)))
      .returning({ targetUrl: qrCodes.targetUrl });

    if (!entry?.targetUrl || !isWebUrl(entry.targetUrl)) return notFoundPage();

    return NextResponse.redirect(entry.targetUrl, {
      status: 307,
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    console.error(`Error handling dynamic QR code redirect for ${shortCode}:`, error);
    return new NextResponse("Something went wrong. Try scanning again.", { status: 500 });
  }
}
