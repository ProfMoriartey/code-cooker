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
      shortCode={data.shortCode}
      draft={{
        title: data.title,
        links: data.items.map((i) => ({ label: i.label, url: i.url })),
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
