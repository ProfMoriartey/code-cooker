"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { updateMultiPageSet } from "~/app/actions/multi-pages";
import { PageHeader } from "~/components/dashboard/page-header";
import { LinkPageEditor, type LinkPageDraft } from "~/components/link-page/link-page-editor";
import { Button } from "~/components/ui/button";

export function EditLinkPage({ pageId, shortCode, draft }: { pageId: number; shortCode: string; draft: LinkPageDraft }) {
  const router = useRouter();
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link href="/dashboard/saved-link-pages">
          <ArrowLeft /> Link pages
        </Link>
      </Button>
      <PageHeader
        title={`Edit ${draft.title}`}
        description="Changes show up for visitors as soon as you save."
        actions={
          <Button asChild variant="outline">
            <a href={`/m/${shortCode}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Open page
            </a>
          </Button>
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
            router.refresh();
            return { ok: true };
          } catch {
            return { ok: false, message: "Changes weren't saved. Check your connection and try again." };
          }
        }}
      />
    </>
  );
}
