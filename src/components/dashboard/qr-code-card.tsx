import Link from "next/link";
import { ChevronRight, Eye, Pencil, ScanLine, Trash2 } from "lucide-react";
import { QrCode } from "~/components/qr/qr-code";
import { typeMeta } from "~/components/dashboard/qr-content-fields";
import { Button } from "~/components/ui/button";
import { dynamicQrUrl } from "~/lib/site";
import { useOrigin } from "~/components/origin-context";
import { type QRCode } from "~/lib/types";

/** What a static code holds, in words people recognise. */
export function describeContent(qr: QRCode) {
  const d = qr.data;
  if (d.startsWith("WIFI:")) return `Network: ${/S:((?:\\.|[^;])*)/.exec(d)?.[1]?.replace(/\\(.)/g, "$1") ?? "Unknown"}`;
  if (d.startsWith("mailto:")) return d.slice(7).split("?")[0] ?? d;
  if (d.startsWith("tel:")) return d.slice(4);
  if (d.startsWith("sms:")) return d.slice(4).split("?")[0] ?? d;
  return d;
}

/** Saved titles can be empty strings; show a readable name instead. */
export const qrName = (title: string | null | undefined, fallback = "Untitled code") =>
  title?.trim() ? title : fallback;

/** Whether a dynamic code currently redirects. */
export function codeStatus(qr: Pick<QRCode, "paused" | "expiresAt">): "Live" | "Paused" | "Ended" {
  if (qr.paused) return "Paused";
  if (qr.expiresAt && new Date(qr.expiresAt) <= new Date()) return "Ended";
  return "Live";
}

export const qrValue = (qr: QRCode, origin?: string) =>
  qr.isDynamic && qr.shortCode ? dynamicQrUrl(qr.shortCode, origin) : qr.data;

type QrCodeCardProps = {
  qrCode: QRCode;
  onDelete: (id: number) => void;
  onEdit: (qrCode: QRCode) => void;
  onView: (qrCode: QRCode) => void;
};

export default function QrCodeCard({ qrCode, onDelete, onEdit, onView }: QrCodeCardProps) {
  const meta = typeMeta[qrCode.type] ?? typeMeta.text;
  const name = qrName(qrCode.title);
  const origin = useOrigin();
  const status = codeStatus(qrCode);
  return (
    <article className="group flex gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <button
        type="button"
        onClick={() => onView(qrCode)}
        className="w-[88px] shrink-0 self-start rounded-lg border border-line p-1.5"
        style={{ background: qrCode.backgroundColor }}
        aria-label={`Open ${name}`}
      >
        <QrCode value={qrValue(qrCode, origin)} foreground={qrCode.foregroundColor} background={qrCode.backgroundColor} logo={qrCode.logo} label="" />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-semibold">{name}</h3>
          {qrCode.isDynamic && (
            <span
              className={
                status === "Live"
                  ? "shrink-0 rounded-full bg-route-wash px-2 py-0.5 text-xs font-medium text-route-deep"
                  : "shrink-0 rounded-full bg-signal-wash px-2 py-0.5 text-xs font-medium text-signal-ink"
              }
            >
              {status === "Live" ? "Dynamic" : status}
            </span>
          )}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-3">
          <meta.icon className="size-3.5" aria-hidden="true" />
          {qrCode.isDynamic ? "Link" : meta.label}
        </p>

        {qrCode.isDynamic ? (
          <div className="mt-2 space-y-1 text-sm">
            <a
              href={qrCode.targetUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-ink-2 underline-offset-4 hover:text-route hover:underline"
            >
              {qrCode.targetUrl?.replace(/^https?:\/\//, "")}
            </a>
            <Link
              href={`/dashboard/saved/${qrCode.id}`}
              className="inline-flex items-center gap-1.5 rounded-sm font-medium text-ink underline-offset-4 hover:text-route hover:underline"
            >
              <ScanLine className="size-3.5 text-route" aria-hidden="true" />
              {qrCode.scanCount.toLocaleString()} {qrCode.scanCount === 1 ? "scan" : "scans"}
              <span className="sr-only">, see scan history for {name}</span>
              <ChevronRight className="size-3.5 text-ink-3" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <p className="mt-2 line-clamp-2 text-sm break-all text-ink-2">{describeContent(qrCode)}</p>
        )}

        <div className="mt-auto flex gap-1 pt-3">
          <Button variant="ghost" size="sm" onClick={() => onView(qrCode)}>
            <Eye /> Open
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onEdit(qrCode)}>
            <Pencil /> Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto hover:bg-danger-wash hover:text-danger"
            onClick={() => onDelete(qrCode.id)}
            aria-label={`Delete ${name}`}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </article>
  );
}
