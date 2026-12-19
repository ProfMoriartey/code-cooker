import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "~/components/dashboard/page-header";
import { qrName } from "~/components/dashboard/qr-code-card";
import { ScanHistoryView } from "~/components/dashboard/scan-history";
import { Button } from "~/components/ui/button";
import { getScanHistory } from "~/server/scans/history";

export const metadata = { title: "Scan history" };

export default async function ScanHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const history = Number.isInteger(id) ? await getScanHistory(id) : null;
  if (!history) notFound();

  const { code } = history;
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link href="/dashboard/saved">
          <ArrowLeft /> QR codes
        </Link>
      </Button>
      <PageHeader
        title={qrName(code.title)}
        description={
          code.targetUrl ? (
            <a
              href={code.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 break-all underline-offset-4 hover:text-route hover:underline"
            >
              Goes to {code.targetUrl.replace(/^https?:\/\//, "")}
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : undefined
        }
      />
      <ScanHistoryView history={history} />
    </>
  );
}
