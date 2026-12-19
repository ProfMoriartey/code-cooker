"use client";

import * as React from "react";
import { HexColorPicker } from "react-colorful";
import { cn } from "~/lib/utils";
import { normalizeHex } from "~/lib/color";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";

interface ColorPickerInputProps {
  color: string;
  onChange: (color: string) => void;
  className?: string;
  name?: string;
  id?: string;
  label?: string;
}

/** A swatch that opens a picker, beside a hex field that accepts typing. */
export function ColorPickerInput({ color, onChange, className, name, id, label }: ColorPickerInputProps) {
  const [draft, setDraft] = React.useState(color);
  const autoId = React.useId();
  const inputId = id ?? autoId;

  React.useEffect(() => setDraft(color), [color]);

  const commit = (value: string) => {
    const hex = normalizeHex(value);
    if (hex) onChange(hex);
    else setDraft(color);
  };

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="flex h-10 items-center gap-2 rounded-[10px] border border-input bg-surface pr-1 pl-1.5 focus-within:border-route focus-within:ring-[3px] focus-within:ring-route/15">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="size-7 shrink-0 rounded-md border border-black/10 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)]"
              style={{ backgroundColor: color }}
              aria-label={`Pick ${label?.toLowerCase() ?? "color"}, currently ${color}`}
            />
          </PopoverTrigger>
          <PopoverContent className="w-auto rounded-xl p-2" align="start">
            <HexColorPicker color={color} onChange={(c) => onChange(c.toUpperCase())} />
          </PopoverContent>
        </Popover>
        <input
          id={inputId}
          type="text"
          inputMode="text"
          spellCheck={false}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex && e.target.value.replace("#", "").length === 6) onChange(hex);
          }}
          onBlur={(e) => commit(e.target.value)}
          className="w-full min-w-0 bg-transparent font-mono text-sm text-ink uppercase outline-none"
          maxLength={7}
          aria-label={label ? undefined : "Hex color"}
        />
        {name && <input type="hidden" name={name} value={color} />}
      </div>
    </div>
  );
}
