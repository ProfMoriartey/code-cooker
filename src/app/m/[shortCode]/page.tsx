import { notFound } from "next/navigation";
import Link from "next/link";
import { asc, eq, or } from "drizzle-orm";
import { db } from "~/server/db";
import { multiPageItems, multiPageSets } from "~/server/db/schema";
import { LinkClickTracker } from "~/components/link-page/link-click-tracker";
import { LinkPageView } from "~/components/link-page/link-page-view";
import { site } from "~/lib/site";

interface PublicPageProps {
  params: Promise<{ shortCode: string }>;
}

/** A page answers at its short code and, if it has one, its custom address. */
async function getPage(address: string) {
  if (!address || address.length > 40) return undefined;
  return db.query.multiPageSets.findFirst({
    where: or(eq(multiPageSets.shortCode, address), eq(multiPageSets.slug, address.toLowerCase())),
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
    <>
      <LinkPageView
        title={page.title}
        bio={page.bio}
        avatar={page.avatar}
        links={page.items.map((i) => ({ id: i.id, label: i.label, url: i.url }))}
        colors={page}
        footer={
          <Link href="/" className="text-xs opacity-60 transition-opacity hover:opacity-100">
            Made with {site.name}
          </Link>
        }
      />
      <LinkClickTracker page={page.shortCode} />
    </>
  );
}
