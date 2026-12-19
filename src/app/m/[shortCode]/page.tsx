import { notFound } from "next/navigation";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";
import { LinkPageView } from "~/components/link-page/link-page-view";
import { site } from "~/lib/site";

interface PublicPageProps {
  params: Promise<{ shortCode: string }>;
}

async function getPage(shortCode: string) {
  return db.query.multiPageSets.findFirst({
    where: eq(multiPageSets.shortCode, shortCode),
    with: { items: { orderBy: [asc(multiPageItems.sortOrder)] } },
  });
}

export async function generateMetadata({ params }: PublicPageProps) {
  const page = await getPage((await params).shortCode);
  return { title: page ? { absolute: page.title } : "Page not found" };
}

export default async function PublicMultiPage({ params }: PublicPageProps) {
  const page = await getPage((await params).shortCode);
  if (!page) notFound();

  return (
    <LinkPageView
      title={page.title}
      links={page.items.map((i) => ({ label: i.label, url: i.url }))}
      colors={page}
      footer={
        <Link href="/" className="text-xs opacity-60 transition-opacity hover:opacity-100">
          Made with {site.name}
        </Link>
      }
    />
  );
}
