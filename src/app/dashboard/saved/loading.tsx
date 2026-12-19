import { Skeleton } from "~/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-3 h-9 w-48 rounded-lg bg-sunk" />
      <Skeleton className="mb-8 h-5 w-72 rounded-lg bg-sunk" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[150px] rounded-2xl bg-sunk" />
        ))}
      </div>
    </div>
  );
}
