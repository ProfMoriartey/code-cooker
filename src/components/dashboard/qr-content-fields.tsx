"use client";

import { useEffect, useState } from "react";
import { AtSign, Link2, MessageSquare, Phone, Type, Wifi, type LucideIcon } from "lucide-react";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { QrCodeType } from "~/lib/types";
import { cn } from "~/lib/utils";

export const typeMeta: Record<QrCodeType, { label: string; icon: LucideIcon }> = {
  [QrCodeType.URL]: { label: "Link", icon: Link2 },
  [QrCodeType.TEXT]: { label: "Text", icon: Type },
  [QrCodeType.WIFI]: { label: "Wi-Fi", icon: Wifi },
  [QrCodeType.EMAIL]: { label: "Email", icon: AtSign },
  [QrCodeType.PHONE]: { label: "Phone", icon: Phone },
  [QrCodeType.SMS]: { label: "Text message", icon: MessageSquare },
};

const order = [
  QrCodeType.URL,
  QrCodeType.WIFI,
  QrCodeType.TEXT,
  QrCodeType.EMAIL,
  QrCodeType.PHONE,
  QrCodeType.SMS,
];

export function TypePicker({ value, onChange }: { value: QrCodeType; onChange: (t: QrCodeType) => void }) {
  return (
    <div role="radiogroup" aria-label="What the code holds" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {order.map((t) => {
        const { label, icon: Icon } = typeMeta[t];
        const on = t === value;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(t)}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[13px] font-medium transition-colors",
              on
                ? "border-route bg-route-wash text-route-deep shadow-[inset_0_0_0_1px_var(--color-route)]"
                : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            <span className="text-center leading-tight">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-[13px] text-ink-3">{hint}</p>}
    </div>
  );
}

const wifiEscape = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

/**
 * Inputs for the chosen content type. Reports the finished string that goes
 * into the code (for example a full WIFI:… or mailto:… value).
 */
export function QrContentFields({ type, onChange }: { type: QrCodeType; onChange: (value: string) => void }) {
  const [f, setF] = useState({
    url: "",
    text: "",
    email: "",
    subject: "",
    body: "",
    phone: "",
    smsPhone: "",
    smsBody: "",
    ssid: "",
    password: "",
    security: "WPA",
    hidden: false,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    let value = "";
    switch (type) {
      case QrCodeType.URL:
        value = f.url.trim();
        break;
      case QrCodeType.TEXT:
        value = f.text;
        break;
      case QrCodeType.EMAIL: {
        if (!f.email.trim()) break;
        const q = new URLSearchParams();
        if (f.subject) q.set("subject", f.subject);
        if (f.body) q.set("body", f.body);
        const qs = q.toString().replace(/\+/g, "%20");
        value = `mailto:${f.email.trim()}${qs ? `?${qs}` : ""}`;
        break;
      }
      case QrCodeType.PHONE: {
        const n = f.phone.replace(/[^\d+]/g, "");
        value = n ? `tel:${n}` : "";
        break;
      }
      case QrCodeType.SMS: {
        const n = f.smsPhone.replace(/[^\d+]/g, "");
        value = n ? `sms:${n}${f.smsBody ? `?body=${encodeURIComponent(f.smsBody)}` : ""}` : "";
        break;
      }
      case QrCodeType.WIFI:
        value = f.ssid
          ? `WIFI:T:${f.security};S:${wifiEscape(f.ssid)};P:${f.security === "nopass" ? "" : wifiEscape(f.password)};H:${f.hidden};;`
          : "";
        break;
    }
    onChange(value);
  }, [f, type, onChange]);

  switch (type) {
    case QrCodeType.URL:
      return (
        <Field label="Link" htmlFor="qr-url" hint="We add https:// if you leave it out.">
          <Input id="qr-url" inputMode="url" placeholder="your-site.com/menu" value={f.url} onChange={(e) => set("url", e.target.value)} />
        </Field>
      );
    case QrCodeType.TEXT:
      return (
        <Field label="Text" htmlFor="qr-text" hint="Shorter text makes a simpler code that scans more easily.">
          <Textarea id="qr-text" placeholder="Anything you want people to read" value={f.text} onChange={(e) => set("text", e.target.value)} />
        </Field>
      );
    case QrCodeType.EMAIL:
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email address" htmlFor="qr-email">
            <Input id="qr-email" type="email" placeholder="hello@your-site.com" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Subject (optional)" htmlFor="qr-subject">
            <Input id="qr-subject" placeholder="Table booking" value={f.subject} onChange={(e) => set("subject", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Message (optional)" htmlFor="qr-body">
              <Textarea id="qr-body" className="min-h-20" value={f.body} onChange={(e) => set("body", e.target.value)} />
            </Field>
          </div>
        </div>
      );
    case QrCodeType.PHONE:
      return (
        <Field label="Phone number" htmlFor="qr-phone" hint="Include the country code, like +44.">
          <Input id="qr-phone" type="tel" placeholder="+1 555 0134" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
      );
    case QrCodeType.SMS:
      return (
        <div className="grid gap-4">
          <Field label="Phone number" htmlFor="qr-sms-phone">
            <Input id="qr-sms-phone" type="tel" placeholder="+1 555 0134" value={f.smsPhone} onChange={(e) => set("smsPhone", e.target.value)} />
          </Field>
          <Field label="Message (optional)" htmlFor="qr-sms-body" hint="People can edit it before they send.">
            <Textarea id="qr-sms-body" className="min-h-20" value={f.smsBody} onChange={(e) => set("smsBody", e.target.value)} />
          </Field>
        </div>
      );
    case QrCodeType.WIFI:
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Network name" htmlFor="qr-ssid">
            <Input id="qr-ssid" placeholder="Studio" autoComplete="off" value={f.ssid} onChange={(e) => set("ssid", e.target.value)} />
          </Field>
          <Field label="Security" htmlFor="qr-security">
            <select
              id="qr-security"
              value={f.security}
              onChange={(e) => set("security", e.target.value)}
              className="h-10 rounded-[10px] border border-input bg-surface px-3 text-sm text-ink outline-none focus-visible:border-route focus-visible:ring-[3px] focus-visible:ring-route/15"
            >
              <option value="WPA">WPA or WPA2 (most networks)</option>
              <option value="WEP">WEP</option>
              <option value="nopass">No password</option>
            </select>
          </Field>
          {f.security !== "nopass" && (
            <Field label="Password" htmlFor="qr-password">
              <Input id="qr-password" autoComplete="off" value={f.password} onChange={(e) => set("password", e.target.value)} />
            </Field>
          )}
          <label className="flex items-center gap-2 self-end pb-2.5 text-sm text-ink-2">
            <input type="checkbox" checked={f.hidden} onChange={(e) => set("hidden", e.target.checked)} className="size-4 accent-[var(--color-route)]" />
            Hidden network
          </label>
        </div>
      );
  }
}
