"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Plus, QrCode } from "lucide-react";
import { createMultiPageSet } from "~/app/actions/multi-pages";
import { PageHeader } from "~/components/dashboard/page-header";
import { LinkPageEditor } from "~/components/link-page/link-page-editor";
import { Button } from "~/components/ui/button";
import { useOrigin } from "~/components/origin-context";
import { linkPageUrl } from "~/lib/site";

export default function LinkPagesBuilder() {
  const [created, setCreated] = useState<{ id?: number; shortCode: string; title: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const origin = useOrigin();
  const [key, setKey] = useState(0);

  if (created) {
    const url = linkPageUrl(created.shortCode, origin);
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-route-wash text-route">
          <Check className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-[-0.02em]">{created.title} is live</h1>
        <p className="mt-2 text-ink-2">Share this address, or point a QR code at it.</p>
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4 text-left">
          <span className="min-w-0 flex-1 truncate font-mono text-sm">{url}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard.writeText(url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              });
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {created.id && (
            <Button asChild>
              <Link href={`/dashboard?linkPage=${created.id}`}>
                <QrCode /> Make a QR code for it
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Open page
            </a>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCreated(null);
              setKey((k) => k + 1);
            }}
          >
            <Plus /> Make another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="New link page"
        description="One short address that holds all your links. Use it in your bio or behind a QR code."
      />
      <LinkPageEditor
        key={key}
        submitLabel="Publish page"
        onSubmit={async (d) => {
          try {
            const res = await createMultiPageSet(d.title, d.links, d.colors);
            if (!res.success || !res.shortCode) return { ok: false, message: res.message };
            setCreated({ id: res.id, shortCode: res.shortCode, title: d.title });
            return { ok: true };
          } catch {
            return { ok: false, message: "The page wasn't saved. Check your connection and try again." };
          }
        }}
      />
    </>
  );
}
