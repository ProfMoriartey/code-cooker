"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Printer, ScanLine, Search } from "lucide-react";
import { updateQrCode } from "~/app/actions/qr-codes";
import DeleteConfirmationModal from "~/components/dashboard/delete-confirmation-modal";
import { PageHeader } from "~/components/dashboard/page-header";
import { useOrigin } from "~/components/origin-context";
import QrCodeCard, { codeStatus, describeContent, qrName, qrValue } from "~/components/dashboard/qr-code-card";
import QrCodeEditForm from "~/components/dashboard/qr-code-edit-form";
import { QrActions, QrCode } from "~/components/qr/qr-code";
import FeedbackDisplay from "~/components/shared/feedback-display";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { useQrCodeDeletion } from "~/hooks/use-qr-code-deletion";
import { type QRCode } from "~/lib/types";
import { cn } from "~/lib/utils";

type Filter = "all" | "static" | "dynamic";

export function SavedQrCodes({ initialCodes }: { initialCodes: QRCode[] }) {
  const [codes, setCodes] = useState<QRCode[]>(initialCodes);
  const origin = useOrigin();
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [editing, setEditing] = useState<QRCode | null>(null);
  const [viewing, setViewing] = useState<QRCode | null>(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const { isDeleteModalOpen, handleDeleteTrigger, confirmDelete, cancelDelete } = useQrCodeDeletion({
    setFeedbackMessage,
    setIsError,
    setUserQrCodes: setCodes,
  });


  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return codes.filter((c) => {
      if (filter === "static" && c.isDynamic) return false;
      if (filter === "dynamic" && !c.isDynamic) return false;
      if (!q) return true;
      return [c.title, c.targetUrl, describeContent(c)].some((v) => v?.toLowerCase().includes(q));
    });
  }, [codes, query, filter]);

  const totalScans = codes.reduce((n, c) => n + (c.isDynamic ? c.scanCount : 0), 0);
  const dynamicCount = codes.filter((c) => c.isDynamic).length;

  const handleSaveEdit = async (updated: QRCode) => {
    setSaving(true);
    setFeedbackMessage(null);
    try {
      const result = await updateQrCode(updated);
      if (result.success) {
        setCodes((prev) => prev.map((qr) => (qr.id === updated.id ? updated : qr)));
        setFeedbackMessage(`Saved changes to ${qrName(updated.title, "your code")}.`);
        setIsError(false);
        setEditing(null);
      } else {
        setFeedbackMessage(result.message ?? "Changes weren't saved. Try again.");
        setIsError(true);
      }
    } catch {
      setFeedbackMessage("Changes weren't saved. Check your connection and try again.");
      setIsError(true);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <>
        <Button variant="ghost" size="sm" className="-ml-2 mb-4" onClick={() => setEditing(null)}>
          <ArrowLeft /> QR codes
        </Button>
        <PageHeader title={`Edit ${qrName(editing.title, "code")}`} />
        {isError && <FeedbackDisplay message={feedbackMessage} isError className="mb-6" />}
        <QrCodeEditForm qrCode={editing} onSave={handleSaveEdit} onCancel={() => setEditing(null)} saving={saving} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="QR codes"
        description={
          codes.length === 0
              ? "Codes you save show up here."
              : `${codes.length} ${codes.length === 1 ? "code" : "codes"}${
                  dynamicCount ? `, ${totalScans.toLocaleString()} scans across your dynamic codes` : ""
                }.`
        }
        actions={
          <Button asChild>
            <Link href="/dashboard">
              <Plus /> New QR code
            </Link>
          </Button>
        }
      />

      <FeedbackDisplay message={feedbackMessage} isError={isError} className="mb-6" />

      {codes.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name or content"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search QR codes"
              className="h-10 w-full rounded-[10px] border border-input bg-surface pr-3 pl-9 text-sm outline-none focus-visible:border-route focus-visible:ring-[3px] focus-visible:ring-route/15"
            />
          </div>
          <div role="radiogroup" aria-label="Show" className="inline-flex rounded-[10px] border border-line bg-surface p-1">
            {(["all", "static", "dynamic"] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-md px-3 py-1 text-sm font-medium capitalize transition-colors",
                  filter === f ? "bg-sunk text-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {codes.length === 0 ? (
        <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-16 text-center">
          <div className="w-24">
            <QrCode value="" />
          </div>
          <h2 className="mt-5 text-lg font-semibold">No QR codes yet</h2>
          <p className="mt-1 max-w-sm text-ink-2">Make your first one. It takes about a minute.</p>
          <Button asChild className="mt-6">
            <Link href="/dashboard">
              <Plus /> New QR code
            </Link>
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-12 text-center text-ink-2">No codes match that search.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((qr) => (
            <QrCodeCard
              key={qr.id}
              qrCode={qr}
              onDelete={handleDeleteTrigger}
              onEdit={(c) => {
                setFeedbackMessage(null);
                setEditing(c);
              }}
              onView={setViewing}
            />
          ))}
        </div>
      )}

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
        itemName="QR code"
        consequence="It's removed from your library. If it's a dynamic code, printed copies stop working."
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="rounded-[20px] sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{qrName(viewing?.title)}</DialogTitle>
            <DialogDescription>
              {!viewing?.isDynamic
                ? "Static code"
                : codeStatus(viewing) === "Live"
                  ? viewing.expiresAt
                    ? `Dynamic code, ends ${new Date(viewing.expiresAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
                    : "Dynamic code"
                  : `Dynamic code, ${codeStatus(viewing).toLowerCase()}. Scans show a notice instead of redirecting.`}
            </DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="flex flex-col gap-5">
              <div className="rounded-2xl bg-paper p-6">
                <div className="qr-tile mx-auto w-full max-w-[240px] p-2.5" style={{ background: viewing.backgroundColor }}>
                  <QrCode value={qrValue(viewing, origin)} foreground={viewing.foregroundColor} background={viewing.backgroundColor} logo={viewing.logo} />
                </div>
              </div>
              {viewing.isDynamic ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-ink-3">Goes to</dt>
                  <dd className="truncate">{viewing.targetUrl}</dd>
                  <dt className="text-ink-3">Short link</dt>
                  <dd className="truncate font-mono text-[13px]">{qrValue(viewing, origin)}</dd>
                  <dt className="text-ink-3">Scans</dt>
                  <dd className="flex items-center gap-1.5 font-semibold">
                    <ScanLine className="size-4 text-route" aria-hidden="true" />
                    {viewing.scanCount.toLocaleString()}
                    <Link
                      href={`/dashboard/saved/${viewing.id}`}
                      className="ml-auto text-sm font-medium text-route underline-offset-4 hover:underline"
                    >
                      Scan history
                    </Link>
                  </dd>
                </dl>
              ) : (
                <p className="text-sm break-all text-ink-2">{describeContent(viewing)}</p>
              )}
              <Button asChild variant="outline">
                <Link href={`/print/${viewing.id}`}>
                  <Printer /> Print sheet
                </Link>
              </Button>
              <QrActions
                value={qrValue(viewing, origin)}
                foreground={viewing.foregroundColor}
                background={viewing.backgroundColor}
                logo={viewing.logo}
                name={viewing.title}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
