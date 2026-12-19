import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { LinkClickTracker } from "~/components/link-page/link-click-tracker";
import { LinkPageView } from "~/components/link-page/link-page-view";
import { site } from "~/lib/site";
import { getPublicLinkPage as getPage } from "~/server/link-pages";
import { requestOrigin } from "~/server/origin";

interface PublicPageProps {
  params: Promise<{ shortCode: string }>;
}

/** A page answers at its short code and, if it has one, its custom address. */
export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const page = await getPage((await params).shortCode);
  if (!page) return { title: "Page not found" };

  const description = page.bio ?? `Links from ${page.title}`;
  const url = `/m/${page.slug ?? page.shortCode}`;
  // The share image comes from opengraph-image.tsx next to this file.
  return {
    metadataBase: new URL((await requestOrigin()) || "http://localhost:3000"),
    title: { absolute: page.title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", title: page.title, description, url, siteName: site.name },
    twitter: { card: "summary_large_image", title: page.title, description },
  };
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
