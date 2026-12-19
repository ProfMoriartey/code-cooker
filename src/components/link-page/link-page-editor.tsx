"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, MousePointerClick, Plus, Trash2 } from "lucide-react";
import { ImageField } from "~/components/dashboard/image-field";
import { useOrigin } from "~/components/origin-context";
import { Textarea } from "~/components/ui/textarea";
import { FormSection } from "~/components/dashboard/page-header";
import {
  LinkPageView,
  PhoneFrame,
  platformIcon,
  type LinkPageColors,
  type LinkPageLink,
} from "~/components/link-page/link-page-view";
import FeedbackDisplay from "~/components/shared/feedback-display";
import { Button } from "~/components/ui/button";
import { ColorPickerInput } from "~/components/ui/color-picker-input";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";

export const MAX_LINKS = 10;

export const defaultColors: LinkPageColors = {
  backgroundColor: "#F9FAFB",
  textColor: "#111827",
  buttonColor: "#FFFFFF",
  buttonHoverColor: "#4F46E5",
};

const themes: { name: string; colors: LinkPageColors }[] = [
  { name: "Paper", colors: defaultColors },
  { name: "Clay", colors: { backgroundColor: "#EFE9DE", textColor: "#2B211A", buttonColor: "#FFFFFF", buttonHoverColor: "#0B6E4F" } },
  { name: "Night", colors: { backgroundColor: "#14171C", textColor: "#F3F4F6", buttonColor: "#232831", buttonHoverColor: "#F2B705" } },
  { name: "Forest", colors: { backgroundColor: "#0B3D2E", textColor: "#F1F7F4", buttonColor: "#145A44", buttonHoverColor: "#E3F0EA" } },
  { name: "Sky", colors: { backgroundColor: "#E6F0FF", textColor: "#13254A", buttonColor: "#FFFFFF", buttonHoverColor: "#1D3F8F" } },
  { name: "Blush", colors: { backgroundColor: "#FCE8EC", textColor: "#4A1626", buttonColor: "#FFFFFF", buttonHoverColor: "#B4234A" } },
];

/** Adds https:// to bare addresses. Leaves mailto: and tel: alone. */
function normalizeUrl(url: string) {
  const u = url.trim();
  if (!u || /^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return `mailto:${u}`;
  return `https://${u}`;
}

export interface LinkPageDraft {
  title: string;
  slug: string | null;
  bio: string | null;
  avatar: string | null;
  links: LinkPageLink[];
  colors: LinkPageColors;
}

/** Lowercase letters, numbers and hyphens, as people type. */
const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-/, "").slice(0, 40);

interface LinkPageEditorProps {
  initial?: LinkPageDraft;
  submitLabel: string;
  onSubmit: (draft: LinkPageDraft) => Promise<{ ok: boolean; message?: string }>;
  footer?: React.ReactNode;
}

export function LinkPageEditor({ initial, submitLabel, onSubmit, footer }: LinkPageEditorProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [links, setLinks] = useState<LinkPageLink[]>(
    initial?.links.length ? initial.links : [{ label: "", url: "" }],
  );
  const [colors, setColors] = useState<LinkPageColors>(initial?.colors ?? defaultColors);
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [avatar, setAvatar] = useState<string | null>(initial?.avatar ?? null);
  const host = useOrigin().replace(/^https?:\/\//, "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (i: number, field: keyof LinkPageLink, value: string) =>
    setLinks((ls) => ls.map((l, j) => (j === i ? { ...l, [field]: value } : l)));
  const move = (i: number, d: -1 | 1) =>
    setLinks((ls) => {
      const next = [...ls];
      const [item] = next.splice(i, 1);
      next.splice(i + d, 0, item!);
      return next;
    });
  const setColor = (k: keyof LinkPageColors) => (v: string) => setColors((c) => ({ ...c, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Give the page a title. It shows at the top of the page.");
    const clean = links
      .map((l) => ({ id: l.id, label: l.label.trim(), url: normalizeUrl(l.url) }))
      .filter((l) => l.label || l.url);
    const missing = clean.find((l) => !l.url);
    if (missing) return setError(`Add a web address for "${missing.label}", or remove that link.`);
    setBusy(true);
    const res = await onSubmit({
      title: title.trim(),
      links: clean.map((l) => ({ id: l.id, label: l.label || l.url.replace(/^(https?:\/\/|mailto:|tel:)/, ""), url: l.url })),
      colors,
      slug: slug.replace(/-+$/, "") || null,
      bio: bio.trim() || null,
      avatar,
    });
    setBusy(false);
    if (!res.ok) setError(res.message ?? "The page wasn't saved. Try again.");
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <form onSubmit={submit} className="flex flex-col gap-8">
        <FormSection title="Title" description="Your name, brand or what the page is for.">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Rivera Ceramics" aria-label="Page title" />
        </FormSection>

        <FormSection title="Address" description="Optional. A short, readable address for your bio or to say out loud.">
          <div className="flex items-center overflow-hidden rounded-[10px] border border-input bg-surface focus-within:border-route focus-within:ring-[3px] focus-within:ring-route/15">
            <span className="shrink-0 border-r border-line bg-paper px-3 py-2 font-mono text-[13px] text-ink-3">{host}/m/</span>
            <input
              value={slug}
              onChange={(e) => setSlug(toSlug(e.target.value))}
              placeholder="rivera-ceramics"
              aria-label="Custom address"
              className="h-10 min-w-0 flex-1 bg-transparent px-3 font-mono text-[13px] outline-none"
            />
          </div>
          <p className="mt-1.5 text-[13px] text-ink-3">
            The page&apos;s original short address keeps working too. QR codes made in Detour point to that one, so changing this later won&apos;t break printed codes.
          </p>
        </FormSection>

        <FormSection title="Profile" description="Optional. Shown at the top of the page.">
          <div className="flex flex-col gap-4">
            <ImageField value={avatar} onChange={setAvatar} maxPx={256} square round addLabel="Add photo" hint="A square crop of your photo or logo." />
            <div className="flex flex-col gap-1.5">
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 160))}
                placeholder="Handmade stoneware from Lisbon. Studio open Saturdays."
                aria-label="Bio"
                rows={2}
              />
              <span className="self-end text-xs text-ink-3">{bio.length}/160</span>
            </div>
          </div>
        </FormSection>

        <FormSection title="Links" description={`Up to ${MAX_LINKS}. They appear in this order.`}>
          <ol className="flex flex-col gap-2">
            {links.map((link, i) => {
              const Icon = platformIcon(normalizeUrl(link.url));
              return (
                <li key={i} className="flex items-start gap-2 rounded-xl border border-line bg-surface p-2.5">
                  <span className="mt-2.5 grid size-6 shrink-0 place-items-center text-ink-3" aria-hidden="true">
                    <Icon className="size-[18px]" />
                  </span>
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    {link.clicks !== undefined && (
                      <span className="flex items-center gap-1 text-xs text-ink-3 sm:col-span-2 sm:order-last">
                        <MousePointerClick className="size-3.5" aria-hidden="true" />
                        {link.clicks.toLocaleString()} {link.clicks === 1 ? "click" : "clicks"}
                      </span>
                    )}
                    <Input
                      value={link.label}
                      onChange={(e) => update(i, "label", e.target.value)}
                      placeholder="Label, like Instagram"
                      aria-label={`Link ${i + 1} label`}
                    />
                    <Input
                      value={link.url}
                      inputMode="url"
                      onChange={(e) => update(i, "url", e.target.value)}
                      placeholder="instagram.com/you"
                      aria-label={`Link ${i + 1} address`}
                    />
                  </div>
                  <div className="flex shrink-0 flex-col sm:flex-row">
                    <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move link ${i + 1} up`}>
                      <ArrowUp />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={i === links.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move link ${i + 1} down`}
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setLinks((ls) => ls.filter((_, j) => j !== i))}
                      className="hover:bg-danger-wash hover:text-danger"
                      aria-label={`Remove link ${i + 1}`}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={links.length >= MAX_LINKS}
              onClick={() => setLinks((ls) => [...ls, { label: "", url: "" }])}
            >
              <Plus /> Add link
            </Button>
            <span className="text-sm text-ink-3">
              {links.length} of {MAX_LINKS}
            </span>
          </div>
        </FormSection>

        <FormSection title="Colors">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Themes">
            {themes.map((t) => {
              const on = (Object.keys(t.colors) as (keyof LinkPageColors)[]).every(
                (k) => t.colors[k].toUpperCase() === colors[k].toUpperCase(),
              );
              return (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setColors(t.colors)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[13px] font-medium transition-colors",
                    on ? "border-route bg-route-wash text-route-deep" : "border-line bg-surface text-ink-2 hover:border-line-strong",
                  )}
                >
                  <span
                    className="flex size-6 items-center justify-center gap-0.5 rounded-full border border-black/10"
                    style={{ background: t.colors.backgroundColor }}
                    aria-hidden="true"
                  >
                    <span className="h-2.5 w-1.5 rounded-sm" style={{ background: t.colors.buttonColor }} />
                    <span className="h-2.5 w-1.5 rounded-sm" style={{ background: t.colors.buttonHoverColor }} />
                  </span>
                  {t.name}
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ColorPickerInput label="Background" color={colors.backgroundColor} onChange={setColor("backgroundColor")} />
            <ColorPickerInput label="Text" color={colors.textColor} onChange={setColor("textColor")} />
            <ColorPickerInput label="Buttons" color={colors.buttonColor} onChange={setColor("buttonColor")} />
            <ColorPickerInput label="Buttons on hover" color={colors.buttonHoverColor} onChange={setColor("buttonHoverColor")} />
          </div>
        </FormSection>

        <div className="flex flex-col gap-3 border-t border-line pt-6">
          <FeedbackDisplay message={error} isError />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg" disabled={busy}>
              {busy ? "Saving" : submitLabel}
            </Button>
            {footer}
          </div>
        </div>
      </form>

      <aside className="lg:sticky lg:top-10 lg:self-start" aria-label="Preview">
        <p className="mb-3 text-center text-sm text-ink-2">Preview. Hover a button to see its hover color.</p>
        <PhoneFrame>
          <LinkPageView title={title} links={links} colors={colors} bio={bio} avatar={avatar} compact interactive={false} />
        </PhoneFrame>
      </aside>
    </div>
  );
}
