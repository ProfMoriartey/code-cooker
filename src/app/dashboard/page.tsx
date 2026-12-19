import { Suspense } from "react";
import { getUserMultiPageSets } from "~/app/actions/multi-pages";
import { Generator } from "~/components/dashboard/generator";

export default async function DashboardPage() {
  const pages = await getUserMultiPageSets();
  return (
    <Suspense>
      <Generator pages={pages} />
    </Suspense>
  );
}
