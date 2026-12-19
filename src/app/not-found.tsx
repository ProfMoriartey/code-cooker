import Link from "next/link";
import { Brand } from "~/components/brand";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 py-16 text-ink">
      <div className="flex max-w-md flex-col items-center text-center">
        <Brand />
        <span className="mt-10 rounded-md bg-signal px-3 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-ink uppercase">
          Wrong turn
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-[-0.01em] text-balance">
          There&apos;s nothing at this address
        </h1>
        <p className="mt-3 leading-relaxed text-pretty text-ink-2">
          The page may have been deleted, or the link was mistyped. Check the address, or head back to the start.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center rounded-lg bg-route px-5 font-semibold text-on-route transition-colors hover:bg-route-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Go to Detour
        </Link>
      </div>
    </main>
  );
}
