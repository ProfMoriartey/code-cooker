import { notFound } from "next/navigation";
import { getMultiPageSetById } from "~/app/actions/multi-pages";
import { EditLinkPage } from "~/components/dashboard/edit-link-page";

export const metadata = { title: "Edit link page" };

export default async function EditLinkPagePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const data = Number.isInteger(id) ? await getMultiPageSetById(id) : null;
  if (!data) notFound();

  return (
    <EditLinkPage
      pageId={data.id}
      shortCode={data.slug ?? data.shortCode}
      draft={{
        title: data.title,
        slug: data.slug,
        bio: data.bio,
        avatar: data.avatar,
        links: data.items.map((i) => ({ id: i.id, label: i.label, url: i.url, clicks: i.clickCount })),
        colors: {
          backgroundColor: data.backgroundColor,
          textColor: data.textColor,
          buttonColor: data.buttonColor,
          buttonHoverColor: data.buttonHoverColor,
        },
      }}
    />
  );
}
