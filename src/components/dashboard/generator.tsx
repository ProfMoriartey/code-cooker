"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Layers, Plus, RefreshCw } from "lucide-react";
import { FormSection, PageHeader } from "~/components/dashboard/page-header";
import { QrContentFields, TypePicker } from "~/components/dashboard/qr-content-fields";
import { QrStyleFields } from "~/components/dashboard/qr-style-fields";
import { QrActions, QrCode } from "~/components/qr/qr-code";
import FeedbackDisplay from "~/components/shared/feedback-display";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useQrCodeGenerator } from "~/hooks/use-qr-code-generator";
import { formatQrCodeData } from "~/lib/qr-code-formatter";
import { useOrigin } from "~/components/origin-context";
import { dynamicQrUrl, linkPageUrl } from "~/lib/site";
import { QrCodeType, type MultiPageSet } from "~/lib/types";
import { cn } from "~/lib/utils";

type Saved = { value: string; title: string | null; fg: string; bg: string; dynamic: boolean; logo: string | null };

function KindToggle({ dynamic, onChange }: { dynamic: boolean; onChange: (d: boolean) => void }) {
  const options = [
    { value: false, name: "Static", text: "The content is printed into the code. It can't change later." },
    { value: true, name: "Dynamic", text: "The code holds a short link. Change where it goes anytime and count scans." },
  ];
  return (
    <div role="radiogroup" aria-label="Kind of code" className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => {
        const on = o.value === dynamic;
        return (
          <button
            key={o.name}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex gap-3 rounded-xl border p-3.5 text-left transition-colors",
              on ? "border-route bg-route-wash shadow-[inset_0_0_0_1px_var(--color-route)]" : "border-line bg-surface hover:border-line-strong",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-2",
                on ? "border-route bg-route" : "border-line-strong",
              )}
              aria-hidden="true"
            >
              {on && <span className="size-1.5 rounded-full bg-on-route" />}
            </span>
            <span>
              <span className={cn("block font-semibold", on && "text-route-deep")}>{o.name}</span>
              <span className="mt-0.5 block text-sm text-ink-2">{o.text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Generator({ pages }: { pages: MultiPageSet[] }) {
  const params = useSearchParams();
  const origin = useOrigin();
  const { feedbackMessage, isError, setFeedbackMessage, foregroundColor, setForegroundColor, backgroundColor, setBackgroundColor, generateQrCode } =
    useQrCodeGenerator();

  const [formKey, setFormKey] = useState(0);
  const [dynamic, setDynamic] = useState(false);
  const [type, setType] = useState<QrCodeType>(QrCodeType.URL);
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [pageId, setPageId] = useState<string>("");
  const [logo, setLogo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    const wanted = params.get("linkPage");
    const page = wanted ? pages.find((s) => String(s.id) === wanted) : undefined;
    if (page) {
      setDynamic(true);
      setPageId(String(page.id));
      setTargetUrl(linkPageUrl(page.shortCode, origin));
      setTitle(page.title);
    }
  }, [params, pages, origin]);

  // Any edit after saving starts a new code.
  useEffect(() => {
    if (saved) setSaved(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, dynamic, targetUrl, foregroundColor, backgroundColor, logo]);

  const preview = dynamic ? "" : content ? (formatQrCodeData(content, type).formattedData ?? "") : "";
  const shown = saved?.value ?? preview;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("foregroundColor", foregroundColor);
    fd.set("backgroundColor", backgroundColor);
    fd.set("isDynamic", String(dynamic));
    if (logo) fd.set("logo", logo);
    if (dynamic) fd.set("targetUrl", targetUrl.trim());
    else {
      fd.set("data", content);
      fd.set("type", type);
    }
    setSaving(true);
    const created = await generateQrCode(fd);
    setSaving(false);
    if (!created) return;
    setFeedbackMessage(null);
    setSaved({
      value: created.isDynamic && created.shortCode ? dynamicQrUrl(created.shortCode, origin) : created.data,
      title: created.title,
      fg: foregroundColor,
      bg: backgroundColor,
      dynamic: created.isDynamic,
      logo: created.logo ?? null,
    });
  };

  const startOver = () => {
    setSaved(null);
    setContent("");
    setTitle("");
    setTargetUrl("");
    setPageId("");
    setLogo(null);
    setFormKey((k) => k + 1);
  };

  const canSave = dynamic ? targetUrl.trim().length > 0 : content.trim().length > 0;

  return (
    <>
      <PageHeader
        title="New QR code"
        description="Choose what the code holds, style it, and save it to your library."
      />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <form key={formKey} onSubmit={onSubmit} className="flex flex-col gap-8">
          <FormSection title="Kind">
            <KindToggle dynamic={dynamic} onChange={setDynamic} />
          </FormSection>

          {dynamic ? (
            <FormSection title="Destination" description="Where people land when they scan. You can change it later.">
              <div className="flex flex-col gap-4">
                {pages.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="qr-link-page" className="text-sm font-medium">
                      Send to one of your link pages
                    </label>
                    <select
                      id="qr-link-page"
                      value={pageId}
                      onChange={(e) => {
                        setPageId(e.target.value);
                        const page = pages.find((p) => String(p.id) === e.target.value);
                        setTargetUrl(page ? linkPageUrl(page.shortCode, origin) : "");
                        if (page && !title) setTitle(page.title);
                      }}
                      className="h-10 rounded-[10px] border border-input bg-surface px-3 text-sm outline-none focus-visible:border-route focus-visible:ring-[3px] focus-visible:ring-route/15"
                    >
                      <option value="">No, I&apos;ll type a link</option>
                      {pages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="qr-target" className="text-sm font-medium">
                    Link
                  </label>
                  <Input
                    id="qr-target"
                    inputMode="url"
                    placeholder="your-site.com/spring-menu"
                    value={targetUrl}
                    onChange={(e) => {
                      setTargetUrl(e.target.value);
                      setPageId("");
                    }}
                  />
                </div>
              </div>
            </FormSection>
          ) : (
            <FormSection title="Content">
              <div className="flex flex-col gap-5">
                <TypePicker value={type} onChange={setType} />
                <QrContentFields type={type} onChange={setContent} />
              </div>
            </FormSection>
          )}

          <FormSection title="Look">
            <QrStyleFields
              foreground={foregroundColor}
              background={backgroundColor}
              onForeground={setForegroundColor}
              onBackground={setBackgroundColor}
              logo={logo}
              onLogo={setLogo}
            />
          </FormSection>

          <FormSection title="Name" description="Only you see this. It helps you find the code later.">
            <Input id="qr-title" placeholder="Spring menu, table cards" value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormSection>

          <div className="flex flex-col gap-3 border-t border-line pt-6">
            <FeedbackDisplay message={isError ? feedbackMessage : null} isError />
            <Button type="submit" size="lg" disabled={!canSave || saving || !!saved} className="sm:self-start">
              {saving ? "Saving" : saved ? "Saved" : "Save QR code"}
            </Button>
          </div>
        </form>

        <aside className="order-first lg:sticky lg:top-10 lg:order-none lg:self-start" aria-label="Preview">
          <div className="rounded-[20px] border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{saved ? "Saved" : "Preview"}</h2>
              {saved && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-route">
                  <Check className="size-4" aria-hidden="true" /> In your library
                </span>
              )}
            </div>
            <div className="mt-4 rounded-2xl bg-paper p-6">
              <div className="qr-tile mx-auto w-full max-w-[180px] p-2.5 lg:max-w-[240px]" style={{ background: saved?.bg ?? backgroundColor }}>
                <QrCode value={shown} foreground={saved?.fg ?? foregroundColor} background={saved?.bg ?? backgroundColor} logo={saved ? saved.logo : logo} />
              </div>
            </div>

            {saved ? (
              <div className="mt-5 flex flex-col gap-4">
                {saved.dynamic && (
                  <p className="text-sm text-ink-2">
                    Short link: <span className="font-mono text-[13px] break-all text-ink">{saved.value}</span>
                  </p>
                )}
                <QrActions value={saved.value} foreground={saved.fg} background={saved.bg} name={saved.title} logo={saved.logo} />
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button type="button" variant="outline" size="sm" onClick={startOver}>
                    <Plus /> Make another
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/dashboard/saved">See all QR codes</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-2">
                {dynamic ? (
                  <>
                    <RefreshCw className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
                    A dynamic code holds a short link that&apos;s made when you save, so it appears here after saving.
                  </>
                ) : shown ? (
                  "This is exactly what will print. Save it to download."
                ) : (
                  "Your code appears here as you type."
                )}
              </p>
            )}
          </div>
          {pages.length === 0 && dynamic && (
            <p className="mt-4 flex items-start gap-2 text-sm text-ink-2">
              <Layers className="mt-0.5 size-4 shrink-0 text-route" aria-hidden="true" />
              <span>
                Want one code for several links?{" "}
                <Link href="/dashboard/link-pages" className="font-medium text-route underline-offset-4 hover:underline">
                  Make a link page
                </Link>{" "}
                first, then point this code at it.
              </span>
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

