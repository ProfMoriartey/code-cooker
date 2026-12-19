"use client";

import { QrActions, QrCode } from "~/components/qr/qr-code";
import type { QrCodeType } from "~/lib/types";

interface QRCodeDisplayProps {
  initialData: string;
  initialType?: QrCodeType;
  size?: number;
  foregroundColor?: string;
  backgroundColor?: string;
  name?: string | null;
  showActions?: boolean;
}

/** A printed tile with the code, plus download and copy buttons. */
export function QRCodeDisplay({
  initialData,
  size = 220,
  foregroundColor = "#000000",
  backgroundColor = "#FFFFFF",
  name,
  showActions = true,
}: QRCodeDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="qr-tile" style={{ width: size }}>
        <QrCode value={initialData} foreground={foregroundColor} background={backgroundColor} />
      </div>
      {showActions && (
        <QrActions
          value={initialData}
          foreground={foregroundColor}
          background={backgroundColor}
          name={name}
          className="justify-center"
        />
      )}
    </div>
  );
}
