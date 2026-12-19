"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getMultiPageSetById, updateMultiPageSet } from "~/app/actions/multi-pages";
import { PageHeader } from "~/components/dashboard/page-header";
import { LinkPageEditor, type LinkPageDraft } from "~/components/link-page/link-page-editor";
import FeedbackDisplay from "~/components/shared/feedback-display";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";

export default function EditLinkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const pageId = parseInt(id, 10);
  const router = useRouter();
  const [draft, setDraft] = useState<LinkPageDraft | null>(null);
  const [shortCode, setShortCode] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    if (isNaN(pageId)) return setState("missing");
    void getMultiPageSetById(pageId).then((data) => {
      if (!data) return setState("missing");
      setShortCode(data.shortCode);
      setDraft({
        title: data.title,
        links: data.items.map((i) => ({ label: i.label, url: i.url })),
        colors: {
          backgroundColor: data.backgroundColor,
          textColor: data.textColor,
          buttonColor: data.buttonColor,
          buttonHoverColor: data.buttonHoverColor,
        },
      });
      setState("ready");
    });
  }, [pageId]);

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link href="/dashboard/saved-link-pages">
          <ArrowLeft /> Link pages
        </Link>
      </Button>

      {state === "loading" && <Skeleton className="h-[420px] rounded-2xl bg-sunk" />}
      {state === "missing" && (
        <FeedbackDisplay message="This page doesn't exist, or it belongs to another account." isError />
      )}
      {state === "ready" && draft && (
        <>
          <PageHeader
            title={`Edit ${draft.title}`}
            description="Changes show up for visitors as soon as you save."
            actions={
              shortCode && (
                <Button asChild variant="outline">
                  <a href={`/m/${shortCode}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Open page
                  </a>
                </Button>
              )
            }
          />
          <LinkPageEditor
            initial={draft}
            submitLabel="Save changes"
            footer={
              <Button asChild size="lg" variant="ghost">
                <Link href="/dashboard/saved-link-pages">Cancel</Link>
              </Button>
            }
            onSubmit={async (d) => {
              try {
                const res = await updateMultiPageSet(pageId, d.title, d.links, d.colors);
                if (!res.success) return { ok: false, message: res.message };
                router.push("/dashboard/saved-link-pages?saved=1");
                return { ok: true };
              } catch {
                return { ok: false, message: "Changes weren't saved. Check your connection and try again." };
              }
            }}
          />
        </>
      )}
    </>
  );
}
