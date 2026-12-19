"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Copy, ExternalLink, Pencil, Plus, QrCode, Trash2 } from "lucide-react";
import { deleteMultiPageSet, getUserMultiPageSets } from "~/app/actions/multi-pages";
import DeleteConfirmationModal from "~/components/dashboard/delete-confirmation-modal";
import { PageHeader } from "~/components/dashboard/page-header";
import FeedbackDisplay from "~/components/shared/feedback-display";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { linkPageUrl } from "~/lib/site";
import { type MultiPageSet } from "~/lib/types";

/** A thumbnail of the page in its own colors. */
function Thumb({ page }: { page: MultiPageSet }) {
  return (
    <div
      className="flex h-28 flex-col items-center justify-center gap-1.5 rounded-xl border border-black/5"
      style={{ background: page.backgroundColor }}
      aria-hidden="true"
    >
      <span
        className="grid size-7 place-items-center rounded-full text-xs font-bold"
        style={{ background: page.buttonHoverColor, color: page.buttonColor }}
      >
        {page.title.charAt(0).toUpperCase()}
      </span>
      {[64, 52, 58].map((w) => (
        <span key={w} className="h-2.5 rounded-full border border-black/5" style={{ width: `${w}%`, maxWidth: 140, background: page.buttonColor }} />
      ))}
    </div>
  );
}

function Pages() {
  const params = useSearchParams();
  const [pages, setPages] = useState<MultiPageSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(params.get("saved") ? "Changes saved." : null);
  const [isError, setIsError] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<MultiPageSet | null>(null);

  useEffect(() => {
    getUserMultiPageSets()
      .then(setPages)
      .catch(() => {
        setMessage("Your link pages didn't load. Refresh the page to try again.");
        setIsError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const copy = async (page: MultiPageSet) => {
    try {
      await navigator.clipboard.writeText(linkPageUrl(page.shortCode));
      setCopiedId(page.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setMessage("Copying isn't allowed in this browser. Select the address and copy it instead.");
      setIsError(true);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const page = deleting;
    setDeleting(null);
    const result = await deleteMultiPageSet(page.id);
    if (result.success) {
      setPages((ps) => ps.filter((p) => p.id !== page.id));
      setMessage(`Deleted ${page.title}.`);
      setIsError(false);
    } else {
      setMessage(result.message);
      setIsError(true);
    }
  };

  return (
    <>
      <PageHeader
        title="Link pages"
        description={loading ? "Loading your pages" : pages.length ? `${pages.length} ${pages.length === 1 ? "page" : "pages"}.` : "Pages you publish show up here."}
        actions={
          <Button asChild>
            <Link href="/dashboard/link-pages">
              <Plus /> New link page
            </Link>
          </Button>
        }
      />

      <FeedbackDisplay message={message} isError={isError} className="mb-6" />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[250px] rounded-2xl bg-sunk" />
          ))}
        </div>
      ) : pages.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No link pages yet</h2>
          <p className="mt-1 max-w-sm text-ink-2">
            A link page holds all your links behind one short address.
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/link-pages">
              <Plus /> New link page
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pages.map((page) => (
            <article key={page.id} className="flex flex-col rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-line-strong">
              <Thumb page={page} />
              <div className="px-1 pt-3">
                <h3 className="truncate font-semibold" title={page.title}>
                  {page.title}
                </h3>
                <button
                  type="button"
                  onClick={() => void copy(page)}
                  className="mt-0.5 flex max-w-full items-center gap-1.5 truncate font-mono text-[13px] text-ink-2 hover:text-route"
                  aria-label={`Copy address for ${page.title}`}
                >
                  {copiedId === page.id ? <Check className="size-3.5 shrink-0 text-route" /> : <Copy className="size-3.5 shrink-0" />}
                  <span className="truncate">{copiedId === page.id ? "Copied" : `/m/${page.shortCode}`}</span>
                </button>
                <p className="mt-1 text-xs text-ink-3">
                  Updated {new Date(page.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="mt-3 flex gap-1 border-t border-line pt-2">
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/dashboard/saved-link-pages/${page.id}/edit`}>
                    <Pencil /> Edit
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <a href={`/m/${page.shortCode}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Open
                  </a>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/dashboard?linkPage=${page.id}`}>
                    <QrCode /> QR
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto hover:bg-danger-wash hover:text-danger"
                  onClick={() => setDeleting(page)}
                  aria-label={`Delete ${page.title}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <DeleteConfirmationModal
        isOpen={!!deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
        itemName="link page"
        consequence="Its address stops working, including for any QR codes that point to it."
      />
    </>
  );
}

export default function SavedLinkPages() {
  return (
    <Suspense>
      <Pages />
    </Suspense>
  );
}
