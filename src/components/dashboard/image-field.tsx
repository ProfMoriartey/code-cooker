"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { shrinkImage } from "~/lib/image";
import { cn } from "~/lib/utils";

/** Pick, preview and remove a small image (QR logo or profile photo). */
export function ImageField({
  value,
  onChange,
  maxPx,
  square,
  addLabel,
  hint,
  round,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  maxPx: number;
  square?: boolean;
  addLabel: string;
  hint?: string;
  round?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      onChange(await shrinkImage(file, maxPx, { square }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That image couldn't be used.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt=""
            className={cn("size-14 shrink-0 border border-line bg-surface object-contain p-1", round ? "rounded-full object-cover p-0" : "rounded-lg")}
          />
        )}
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus /> {busy ? "Preparing…" : value ? "Replace" : addLabel}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} className="hover:bg-danger-wash hover:text-danger">
            <Trash2 /> Remove
          </Button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
      </div>
      {error ? (
        <p className="text-[13px] text-danger" role="alert">{error}</p>
      ) : (
        hint && <p className="text-[13px] text-ink-3">{hint}</p>
      )}
    </div>
  );
}
