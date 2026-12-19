"use client";

import { TriangleAlert } from "lucide-react";
import { ImageField } from "~/components/dashboard/image-field";
import { ColorPickerInput } from "~/components/ui/color-picker-input";
import { qrPresets, scanWarning } from "~/lib/color";
import { cn } from "~/lib/utils";

interface QrStyleFieldsProps {
  foreground: string;
  background: string;
  onForeground: (c: string) => void;
  onBackground: (c: string) => void;
  /** Leave out to hide the logo picker. */
  logo?: string | null;
  onLogo?: (logo: string | null) => void;
}

export function QrStyleFields({ foreground, background, onForeground, onBackground, logo, onLogo }: QrStyleFieldsProps) {
  const warning = scanWarning(foreground, background);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Color presets">
        {qrPresets.map((p) => {
          const on = p.fg === foreground.toUpperCase() && p.bg === background.toUpperCase();
          return (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                onForeground(p.fg);
                onBackground(p.bg);
              }}
              aria-pressed={on}
              className={cn(
                "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[13px] font-medium transition-colors",
                on ? "border-route bg-route-wash text-route-deep" : "border-line bg-surface text-ink-2 hover:border-line-strong",
              )}
            >
              <span
                className="grid size-6 place-items-center rounded-full border border-black/10"
                style={{ background: p.bg }}
                aria-hidden="true"
              >
                <span className="size-2.5 rounded-[3px]" style={{ background: p.fg }} />
              </span>
              {p.name}
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ColorPickerInput label="Code color" color={foreground} onChange={onForeground} />
        <ColorPickerInput label="Background" color={background} onChange={onBackground} />
      </div>
      {warning && (
        <p className="flex items-start gap-2 rounded-xl bg-signal-wash px-3 py-2.5 text-sm text-signal-ink" role="status">
          <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
          {warning}
        </p>
      )}
      {onLogo && (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Logo in the middle</span>
          <ImageField
            value={logo ?? null}
            onChange={onLogo}
            maxPx={256}
            addLabel="Add logo"
            hint="Optional. A simple logo works best. Codes with a logo use stronger error correction so they still scan; test one before printing."
          />
        </div>
      )}
    </div>
  );
}
