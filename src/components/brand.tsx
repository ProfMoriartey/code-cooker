import Link from "next/link";
import { cn } from "~/lib/utils";
import { site } from "~/lib/site";

/** A sign plate pointing right, with a QR finder square on it, on a post. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-6 shrink-0", className)}
    >
      <rect x="5.2" y="11" width="2.4" height="12" rx="0.6" fill="currentColor" opacity="0.55" />
      <path d="M2 2.5h15.2l4.8 5.25-4.8 5.25H2a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1Z" fill="currentColor" />
      <rect x="3.6" y="4.4" width="6.2" height="6.2" rx="1.1" fill="none" stroke="#fff" strokeWidth="1.5" />
      <rect x="5.7" y="6.5" width="2" height="2" rx="0.4" fill="#fff" />
      <rect x="11.6" y="6.6" width="1.8" height="1.8" rx="0.4" fill="#fff" opacity="0.85" />
    </svg>
  );
}

export function Brand({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      rel={href === "/" ? "home" : undefined}
      className={cn(
        "inline-flex items-center gap-2 rounded-md text-[1.0625rem] font-bold tracking-[-0.01em] text-ink",
        className,
      )}
    >
      <BrandMark className="text-route" />
      {site.name}
    </Link>
  );
}
