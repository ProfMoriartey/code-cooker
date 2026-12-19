"use client";

import { useState } from "react";
import { CalendarX, PauseCircle, ScanLine } from "lucide-react";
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

/** yyyy-mm-dd in the viewer's time zone, for date inputs. */
const toDateInput = (d: Date) => d.toLocaleDateString("en-CA");
/** The last moment of a yyyy-mm-dd day in the viewer's time zone. */
const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`);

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
  const [logo, setLogo] = useState<string | null>(qrCode.logo ?? null);
  const [paused, setPaused] = useState(!!qrCode.paused);
  const [endDate, setEndDate] = useState(qrCode.expiresAt ? toDateInput(new Date(qrCode.expiresAt)) : "");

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
      logo,
      paused: qrCode.isDynamic ? paused : false,
      expiresAt: qrCode.isDynamic && endDate ? endOfDay(endDate) : null,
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

        {qrCode.isDynamic && (
          <FormSection
            title="Availability"
            description="A paused or ended code shows a short notice instead of sending people on. You can turn it back on anytime."
          >
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-3.5 has-[:checked]:border-signal has-[:checked]:bg-signal-wash">
                <input
                  type="checkbox"
                  checked={paused}
                  onChange={(e) => setPaused(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--color-route)]"
                />
                <span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <PauseCircle className="size-4 text-ink-2" aria-hidden="true" /> Pause this code
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-2">Scans show &ldquo;This code is paused&rdquo; until you turn it back on.</span>
                </span>
              </label>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="qr-end" className="flex items-center gap-1.5 text-sm font-medium">
                  <CalendarX className="size-4 text-ink-2" aria-hidden="true" /> Stop working after
                </label>
                <div className="flex items-center gap-2">
                  <Input id="qr-end" type="date" value={endDate} min={toDateInput(new Date())} onChange={(e) => setEndDate(e.target.value)} className="w-auto" />
                  {endDate && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setEndDate("")}>
                      No end date
                    </Button>
                  )}
                </div>
                <p className="text-[13px] text-ink-3">Optional. The code stops at the end of that day, in your time zone. Good for events and offers.</p>
              </div>
            </div>
          </FormSection>
        )}

        <FormSection title="Look">
          <QrStyleFields foreground={fg} background={bg} onForeground={setFg} onBackground={setBg} logo={logo} onLogo={setLogo} />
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
              <QrCode value={preview} foreground={fg} background={bg} logo={logo} />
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
          <QrActions value={preview} foreground={fg} background={bg} name={title} logo={logo} className="mt-5" />
        </div>
      </aside>
    </div>
  );
}
