"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { qrName, qrValue } from "~/components/dashboard/qr-code-card";
import { useOrigin } from "~/components/origin-context";
import { QrCode } from "~/components/qr/qr-code";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { type QRCode } from "~/lib/types";
import { cn } from "~/lib/utils";

// Print layouts, sized in real units so a printed code comes out the size it says.
const layouts = {
  stickers: { name: "Sticker sheet", hint: "12 codes, 4 cm each, to cut out" },
  card: { name: "Table card", hint: "A 10 × 15 cm card with a 7 cm code" },
  poster: { name: "A4 poster", hint: "One 14 cm code with a big heading" },
} as const;
type Layout = keyof typeof layouts;

export function PrintSheet({ code }: { code: QRCode }) {
  const origin = useOrigin();
  const value = qrValue(code, origin);
  const [layout, setLayout] = useState<Layout>("card");
  const [heading, setHeading] = useState(qrName(code.title, ""));
  const [caption, setCaption] = useState("Scan with your phone camera");

  const qr = (size: string) => (
    <div style={{ width: size, height: size, background: code.backgroundColor }} className="p-[2mm]">
      <QrCode value={value} foreground={code.foregroundColor} background={code.backgroundColor} logo={code.logo} className="rounded-none" label="" />
    </div>
  );

  return (
    <div className="min-h-screen bg-sunk print:bg-white">
      <style>{`@page { size: A4 portrait; margin: 12mm; } @media print { html, body { background: #fff; } }`}</style>

      <div className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
              <Link href="/dashboard/saved">
                <ArrowLeft /> QR codes
              </Link>
            </Button>
            <div role="radiogroup" aria-label="Layout" className="flex flex-wrap gap-2">
              {(Object.keys(layouts) as Layout[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={layout === k}
                  onClick={() => setLayout(k)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    layout === k ? "border-route bg-route-wash text-route-deep" : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <span className="block font-semibold">{layouts[k].name}</span>
                  <span className="block text-xs text-ink-2">{layouts[k].hint}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:w-[420px]">
            <label className="text-sm">
              <span className="mb-1 block text-ink-2">Heading</span>
              <Input value={heading} onChange={(e) => setHeading(e.target.value)} placeholder="Optional" />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-ink-2">Caption</span>
              <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Optional" />
            </label>
          </div>
          <Button size="lg" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </div>
      </div>

      {/* The sheet: an A4 page on screen, the real page when printed. */}
      <div className="px-4 py-8 print:p-0">
        <div className="mx-auto w-[186mm] max-w-full bg-white text-black shadow-lg print:w-auto print:shadow-none">
          <div className="flex min-h-[273mm] flex-col items-center justify-center p-[8mm] print:min-h-0 print:p-0">
            {layout === "stickers" && (
              <div className="grid grid-cols-3 gap-x-[10mm] gap-y-[6mm]">
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} className="flex flex-col items-center gap-[1.5mm] rounded-[2mm] border border-dashed border-black/25 p-[3mm] print:break-inside-avoid">
                    {qr("40mm")}
                    {heading && <p className="max-w-[40mm] truncate text-center text-[9pt] font-semibold">{heading}</p>}
                  </div>
                ))}
              </div>
            )}

            {layout === "card" && (
              <div className="flex h-[150mm] w-[100mm] flex-col items-center justify-center gap-[5mm] rounded-[3mm] border border-dashed border-black/30 p-[8mm] text-center">
                {heading && <p className="text-[18pt] leading-tight font-bold">{heading}</p>}
                {qr("70mm")}
                {caption && <p className="text-[11pt] text-black/70">{caption}</p>}
              </div>
            )}

            {layout === "poster" && (
              <div className="flex flex-col items-center gap-[10mm] text-center">
                {heading && <p className="max-w-[160mm] text-[36pt] leading-[1.1] font-bold tracking-tight">{heading}</p>}
                {qr("140mm")}
                {caption && <p className="max-w-[160mm] text-[16pt] text-black/70">{caption}</p>}
              </div>
            )}
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-xl text-center text-sm text-ink-2 print:hidden">
          Print at 100% scale (&ldquo;Actual size&rdquo;) so the codes come out the sizes shown. Dashed lines are cutting guides.
        </p>
      </div>
    </div>
  );
}
