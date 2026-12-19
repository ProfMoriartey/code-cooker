"use client";

import { useMemo, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

const MARGIN = 2;

/** plate: the clear square in the middle that holds a logo, in module units. */
type Matrix = { size: number; path: string; plate: { x: number; size: number } | null };

/** Share of the code's width a logo may cover. Level H error correction recovers up to 30% damage. */
const LOGO_SHARE = 0.24;

function buildMatrix(value: string, withLogo = false): Matrix | null {
  if (!value) return null;
  try {
    const qr = QRCode.create(value, { errorCorrectionLevel: withLogo ? "H" : "M" });
    const { size, data } = qr.modules;
    let plate: Matrix["plate"] = null;
    if (withLogo) {
      let p = Math.round(size * LOGO_SHARE);
      if ((size - p) % 2) p += 1; // keep it centred on the module grid
      plate = { x: (size - p) / 2, size: p };
    }
    const covered = (x: number, y: number) =>
      plate !== null && x >= plate.x && x < plate.x + plate.size && y >= plate.x && y < plate.x + plate.size;
    let path = "";
    for (let y = 0; y < size; y++) {
      let x = 0;
      while (x < size) {
        if (!data[y * size + x] || covered(x, y)) {
          x++;
          continue;
        }
        const start = x;
        while (x < size && data[y * size + x] && !covered(x, y)) x++;
        path += `M${start + MARGIN} ${y + MARGIN}h${x - start}v1h-${x - start}z`;
      }
    }
    return { size: size + MARGIN * 2, path, plate: plate && { x: plate.x + MARGIN, size: plate.size } };
  } catch {
    return null;
  }
}

export function useQrMatrix(value: string, withLogo = false) {
  return useMemo(() => buildMatrix(value, withLogo), [value, withLogo]);
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function logoMarkup(m: Matrix, bg: string, logo: string) {
  if (!m.plate) return "";
  const { x, size } = m.plate;
  const pad = size * 0.08;
  return `<rect x="${x}" y="${x}" width="${size}" height="${size}" rx="${size * 0.18}" fill="${bg}"/><image href="${escapeAttr(logo)}" x="${x + pad}" y="${x + pad}" width="${size - pad * 2}" height="${size - pad * 2}" preserveAspectRatio="xMidYMid meet"/>`;
}

function svgMarkup(m: Matrix, fg: string, bg: string, logo?: string | null) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.size} ${m.size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path d="${m.path}" fill="${fg}"/>${logo ? logoMarkup(m, bg, logo) : ""}</svg>`;
}

async function pngBlob(m: Matrix, fg: string, bg: string, logo?: string | null, px = 1024) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup(m, fg, bg, logo))}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, px, px);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No image"))), "image/png"),
  );
}

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "qr-code";

interface QrCodeProps {
  value: string;
  foreground?: string;
  background?: string;
  className?: string;
  label?: string;
  /** A data: URL drawn in the middle of the code. */
  logo?: string | null;
}

/** The code itself, drawn as crisp SVG so it stays sharp at any size. */
export function QrCode({
  value,
  foreground = "#000000",
  background = "#FFFFFF",
  className,
  label,
  logo,
}: QrCodeProps) {
  const m = useQrMatrix(value, !!logo);
  if (!m) {
    return (
      <div
        className={cn("grid aspect-square place-items-center rounded-md bg-sunk", className)}
        role="img"
        aria-label="No QR code yet"
      >
        <EmptyCode />
      </div>
    );
  }
  return (
    <svg
      viewBox={`0 0 ${m.size} ${m.size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label ?? `QR code for ${value}`}
      className={cn("block aspect-square w-full rounded-md", className)}
    >
      <rect width="100%" height="100%" fill={background} />
      <path d={m.path} fill={foreground} />
      {logo && m.plate && (
        <>
          <rect x={m.plate.x} y={m.plate.x} width={m.plate.size} height={m.plate.size} rx={m.plate.size * 0.18} fill={background} />
          <image
            href={logo}
            x={m.plate.x + m.plate.size * 0.08}
            y={m.plate.x + m.plate.size * 0.08}
            width={m.plate.size * 0.84}
            height={m.plate.size * 0.84}
            preserveAspectRatio="xMidYMid meet"
          />
        </>
      )}
    </svg>
  );
}

/** A faint placeholder shaped like a code, used before there is content. */
function EmptyCode() {
  return (
    <svg viewBox="0 0 29 29" className="size-3/5 text-line-strong" aria-hidden="true">
      {[
        [2, 2],
        [20, 2],
        [2, 20],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} fill="none" stroke="currentColor">
          <rect x={x! + 0.5} y={y! + 0.5} width="6" height="6" strokeWidth="1" />
          <rect x={x! + 2} y={y! + 2} width="3" height="3" fill="currentColor" stroke="none" />
        </g>
      ))}
      <path
        d="M11 3h2v2h-2zM14 5h3v2h-3zM11 9h2v3h-2zM15 11h2v2h-2zM20 11h2v2h-2zM24 12h2v3h-2zM11 15h3v2h-3zM17 16h2v2h-2zM21 17h3v2h-3zM12 21h2v3h-2zM16 22h3v2h-3zM22 22h2v2h-2zM25 25h2v2h-2zM12 25h2v2h-2zM19 25h2v2h-2z"
        fill="currentColor"
      />
    </svg>
  );
}

interface QrActionsProps {
  value: string;
  foreground: string;
  background: string;
  name?: string | null;
  className?: string;
  logo?: string | null;
}

/** Download as PNG or SVG, or copy the image. */
export function QrActions({ value, foreground, background, name, className, logo }: QrActionsProps) {
  const m = useQrMatrix(value, !!logo);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const file = slug(name ?? "qr-code");

  if (!m) return null;

  const copy = async () => {
    try {
      const blob = await pngBlob(m, foreground, background, logo);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button
        type="button"
        onClick={async () => save(await pngBlob(m, foreground, background, logo), `${file}.png`)}
      >
        <Download /> PNG
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          save(new Blob([svgMarkup(m, foreground, background, logo)], { type: "image/svg+xml" }), `${file}.svg`)
        }
      >
        <Download /> SVG
      </Button>
      <Button type="button" variant="ghost" onClick={copy} aria-live="polite">
        {status === "copied" ? <Check className="text-route" /> : <Copy />}
        {status === "copied" ? "Copied" : status === "failed" ? "Copy not allowed" : "Copy image"}
      </Button>
    </div>
  );
}
