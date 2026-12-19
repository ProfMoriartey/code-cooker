"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import { FormSection } from "~/components/dashboard/page-header";
import { typeMeta } from "~/components/dashboard/qr-content-fields";
import { QrStyleFields } from "~/components/dashboard/qr-style-fields";
import { qrValue } from "~/components/dashboard/qr-code-card";
import { useOrigin } from "~/components/origin-context";
import { QrActions, QrCode } from "~/components/qr/qr-code";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { QrCodeType, type QRCode } from "~/lib/types";

interface QrCodeEditFormProps {
  qrCode: QRCode;
  onSave: (updatedQrCode: QRCode) => void;
  onCancel: () => void;
  saving?: boolean;
}

export default function QrCodeEditForm({ qrCode, onSave, onCancel, saving }: QrCodeEditFormProps) {
  const [title, setTitle] = useState(qrCode.title ?? "");
  const [content, setContent] = useState(qrCode.data);
  const [targetUrl, setTargetUrl] = useState(qrCode.targetUrl ?? "");
  const [fg, setFg] = useState(qrCode.foregroundColor ?? "#000000");
  const [bg, setBg] = useState(qrCode.backgroundColor ?? "#FFFFFF");

  const origin = useOrigin();
  const preview = qrCode.isDynamic ? qrValue(qrCode, origin) : content;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let target = targetUrl.trim();
    if (qrCode.isDynamic && target && !/^https?:\/\//i.test(target)) target = `https://${target}`;
    onSave({
      ...qrCode,
      title: title.trim() || null,
      data: qrCode.isDynamic ? (qrCode.shortCode ?? "") : content,
      type: qrCode.isDynamic ? QrCodeType.URL : qrCode.type,
      targetUrl: qrCode.isDynamic ? target : null,
      foregroundColor: fg,
      backgroundColor: bg,
    });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
      <form onSubmit={handleSubmit} className="flex flex-col gap-8">
        <FormSection title="Name">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled code" aria-label="Name" />
        </FormSection>

        {qrCode.isDynamic ? (
          <FormSection
            title="Destination"
            description="Printed copies of this code start sending people here as soon as you save."
          >
            <Input
              inputMode="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              required
              aria-label="Destination link"
            />
          </FormSection>
        ) : (
          <FormSection
            title={`Content (${typeMeta[qrCode.type]?.label ?? "Text"})`}
            description="Changing this changes the pattern. Copies you've already printed keep the old content."
          >
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              className="font-mono text-sm"
              aria-label="Content"
            />
          </FormSection>
        )}

        <FormSection title="Colors">
          <QrStyleFields foreground={fg} background={bg} onForeground={setFg} onBackground={setBg} />
        </FormSection>

        <div className="flex gap-2 border-t border-line pt-6">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Saving" : "Save changes"}
          </Button>
          <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>

      <aside className="order-first lg:sticky lg:top-10 lg:order-none lg:self-start" aria-label="Preview">
        <div className="rounded-[20px] border border-line bg-surface p-5">
          <div className="rounded-2xl bg-paper p-6">
            <div className="qr-tile mx-auto w-full max-w-[180px] p-2.5 lg:max-w-[240px]" style={{ background: bg }}>
              <QrCode value={preview} foreground={fg} background={bg} />
            </div>
          </div>
          {qrCode.isDynamic && (
            <dl className="mt-5 grid gap-3 text-sm">
              <div>
                <dt className="text-ink-3">Short link</dt>
                <dd className="font-mono text-[13px] break-all">{preview}</dd>
              </div>
              <div>
                <dt className="text-ink-3">Scans so far</dt>
                <dd className="flex items-center gap-1.5 font-semibold">
                  <ScanLine className="size-4 text-route" aria-hidden="true" />
                  {qrCode.scanCount.toLocaleString()}
                </dd>
              </div>
            </dl>
          )}
          <QrActions value={preview} foreground={fg} background={bg} name={title} className="mt-5" />
        </div>
      </aside>
    </div>
  );
}
