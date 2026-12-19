import { Suspense } from "react";
import { getUserMultiPageSets } from "~/app/actions/multi-pages";
import { SavedLinkPages } from "~/components/dashboard/saved-link-pages";

export const metadata = { title: "Link pages" };

export default async function SavedLinkPagesPage() {
  const pages = await getUserMultiPageSets();
  return (
    <Suspense>
      <SavedLinkPages initialPages={pages} />
    </Suspense>
  );
}
