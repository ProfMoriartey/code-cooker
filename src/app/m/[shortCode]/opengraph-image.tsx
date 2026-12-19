import { ImageResponse } from "next/og";
import { site } from "~/lib/site";
import { getPublicLinkPage } from "~/server/link-pages";

export const alt = "Link page preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The image renderer reads PNG and JPEG only; a WebP photo falls back to the initial.
const drawable = (src: string | null) => (src && /^data:image\/(png|jpeg);base64,/.test(src) ? src : null);

/** The card a chat app or social site shows when someone shares a link page. */
export default async function Image({ params }: { params: Promise<{ shortCode: string }> }) {
  const page = await getPublicLinkPage((await params).shortCode);
  const bg = page?.backgroundColor ?? "#F9FAFB";
  const ink = page?.textColor ?? "#111827";
  const button = page?.buttonColor ?? "#FFFFFF";
  const accent = page?.buttonHoverColor ?? "#0B6E4F";
  const title = page?.title ?? site.name;
  const avatar = drawable(page?.avatar ?? null);
  const links = (page?.items ?? []).slice(0, 3);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: bg, color: ink, padding: 72, gap: 64, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 24 }}>
          {avatar ? (
            <img src={avatar} width={132} height={132} alt="" style={{ borderRadius: 999, objectFit: "cover" }} />
          ) : (
            <div style={{ width: 132, height: 132, borderRadius: 999, background: accent, color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, fontWeight: 700 }}>
              {title.charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ fontSize: title.length > 28 ? 60 : 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
          {page?.bio ? <div style={{ fontSize: 32, opacity: 0.72, lineHeight: 1.3 }}>{page.bio}</div> : null}
        </div>
        {links.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", width: 400, gap: 18 }}>
            {links.map((link) => (
              <div
                key={link.id}
                style={{ display: "flex", justifyContent: "center", background: button, color: ink, borderRadius: 18, padding: "26px 24px", fontSize: 28, fontWeight: 600, border: "2px solid rgba(0,0,0,0.08)" }}
              >
                {link.label.length > 24 ? `${link.label.slice(0, 23)}…` : link.label}
              </div>
            ))}
            {page && page.items.length > 3 ? (
              <div style={{ display: "flex", justifyContent: "center", fontSize: 24, opacity: 0.6 }}>+{page.items.length - 3} more</div>
            ) : null}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: 72, bottom: 40, fontSize: 22, opacity: 0.5, display: "flex" }}>{site.name}</div>
      </div>
    ),
    size,
  );
}
