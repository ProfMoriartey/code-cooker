import {
  Facebook,
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  Twitch,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { cn } from "~/lib/utils";

export interface LinkPageColors {
  backgroundColor: string;
  textColor: string;
  buttonColor: string;
  buttonHoverColor: string;
}

export interface LinkPageLink {
  /** Saved links have an id; it's used to count clicks. */
  id?: number;
  label: string;
  url: string;
  clicks?: number;
}

export function platformIcon(url: string): LucideIcon {
  const u = url.toLowerCase();
  if (u.includes("instagram.com")) return Instagram;
  if (u.includes("facebook.com") || u.includes("fb.com")) return Facebook;
  if (u.includes("twitter.com") || u.includes("x.com")) return Twitter;
  if (u.includes("youtube.com") || u.includes("youtu.be")) return Youtube;
  if (u.includes("github.com")) return Github;
  if (u.includes("linkedin.com")) return Linkedin;
  if (u.includes("twitch.tv")) return Twitch;
  if (u.startsWith("mailto:")) return Mail;
  if (u.startsWith("tel:")) return Phone;
  return Globe;
}

/** Readable text on top of the hover color. */
function textOn(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1]!, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#ffffff";
}

interface LinkPageViewProps {
  title: string;
  links: LinkPageLink[];
  colors: LinkPageColors;
  bio?: string | null;
  /** Profile photo as a data: URL. Without one, the title's first letter is shown. */
  avatar?: string | null;
  /** Smaller type and spacing for previews inside the app. */
  compact?: boolean;
  /** Previews render spans, not live links. */
  interactive?: boolean;
  /** Index of a link to show as pressed, for demos. */
  highlight?: number | null;
  footer?: React.ReactNode;
  className?: string;
}

/**
 * The public link page. Rendered for real at /m/[code] and as the live
 * preview in the builder, so what people edit is what visitors see.
 */
export function LinkPageView({
  title,
  links,
  colors,
  bio,
  avatar,
  compact = false,
  interactive = true,
  highlight = null,
  footer,
  className,
}: LinkPageViewProps) {
  const style = {
    "--page-bg": colors.backgroundColor,
    "--page-text": colors.textColor,
    "--btn-bg": colors.buttonColor,
    "--btn-hover": colors.buttonHoverColor,
    "--btn-hover-text": textOn(colors.buttonHoverColor),
  } as React.CSSProperties;

  const initial = title.trim().charAt(0).toUpperCase() || "?";
  const visible = links.filter((l) => l.label.trim() || l.url.trim());

  return (
    <div
      style={style}
      className={cn(
        "flex flex-col items-center bg-[var(--page-bg)] text-[var(--page-text)]",
        compact ? "min-h-full px-4 pt-10 pb-6" : "min-h-screen px-5 pt-20 pb-10",
        className,
      )}
    >
      <div className={cn("flex w-full flex-col items-center", compact ? "max-w-[18rem]" : "max-w-md")}>
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            className={cn("rounded-full object-cover shadow-[0_0_0_3px_var(--btn-bg)]", compact ? "size-14" : "size-24")}
          />
        ) : (
          <div
            aria-hidden="true"
            className={cn(
              "grid place-items-center rounded-full bg-[var(--btn-hover)] font-bold text-[var(--btn-hover-text)]",
              compact ? "size-12 text-lg" : "size-20 text-3xl",
            )}
          >
            {initial}
          </div>
        )}
        <h1
          className={cn(
            "mt-4 text-center font-bold tracking-[-0.01em] text-balance",
            compact ? "text-base" : "text-2xl",
          )}
        >
          {title || "Untitled page"}
        </h1>
        {bio && (
          <p className={cn("mt-2 text-center text-pretty whitespace-pre-line opacity-80", compact ? "text-xs" : "text-[15px] leading-relaxed")}>
            {bio}
          </p>
        )}

        <ul className={cn("flex w-full flex-col", compact ? "mt-5 gap-2" : "mt-8 gap-3")}>
          {visible.map((link, i) => {
            const Icon = platformIcon(link.url);
            const cls = cn(
              "group relative flex w-full items-center justify-center rounded-2xl border border-black/[0.06] bg-[var(--btn-bg)] text-center font-medium shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-[background-color,color,transform] duration-200",
              "hover:bg-[var(--btn-hover)] hover:text-[var(--btn-hover-text)] motion-safe:hover:-translate-y-0.5",
              i === highlight && "bg-[var(--btn-hover)] text-[var(--btn-hover-text)] motion-safe:-translate-y-0.5",
              compact ? "min-h-10 px-9 py-2 text-[13px]" : "min-h-14 px-12 py-3 text-base",
            );
            const inner = (
              <>
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "absolute opacity-60 group-hover:opacity-100",
                    i === highlight && "opacity-100",
                    compact ? "left-3 size-4" : "left-4 size-5",
                  )}
                />
                <span className="truncate">{link.label || link.url}</span>
              </>
            );
            return (
              <li key={`${i}-${link.url}`}>
                {interactive ? (
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className={cls} data-link-id={link.id}>
                    {inner}
                  </a>
                ) : (
                  <span className={cls}>{inner}</span>
                )}
              </li>
            );
          })}
        </ul>

        {visible.length === 0 && (
          <p className={cn("mt-6 text-center opacity-70", compact ? "text-xs" : "text-sm")}>
            No links on this page yet.
          </p>
        )}
      </div>
      {footer && <div className="mt-auto pt-10">{footer}</div>}
    </div>
  );
}

/** A phone outline for previews. */
export function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[300px] rounded-[44px] border border-line-strong bg-[#101915] p-2.5 shadow-[0_30px_60px_-30px_rgb(16_32_25/0.45)]",
        className,
      )}
    >
      <div className="relative aspect-[9/18.5] overflow-hidden rounded-[36px] bg-surface">
        <div className="absolute top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#101915]" aria-hidden="true" />
        <div className="h-full overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
