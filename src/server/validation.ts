// Input checks for server actions. Server actions are public endpoints:
// anything a browser can send, an attacker can send too, so every action
// validates its input here instead of trusting the form. Written by Chrollo.
import { z } from "zod";
import { QrCodeType } from "~/lib/types";

const hasProtocol = (value: string, allowed: string[]) => {
  try {
    return allowed.includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

/** A small uploaded image, already resized in the browser. SVG isn't accepted: it can carry scripts. */
export const imageDataUrl = z
  .string()
  .max(200_000, "That image is too large. Try a smaller one.")
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/, "Use a PNG, JPG or WebP image.");

export const idSchema = z.number({ message: "That item wasn't found." }).int().positive();

export const hexColor = z
  .string()
  .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Colors must be hex values like #0B6E4F.");

const title = z
  .string()
  .trim()
  .max(255, "Names can be up to 255 characters.")
  .nullable()
  .transform((t) => (t && t.length > 0 ? t : null));

/** Where a dynamic code may send people: ordinary web pages only. */
export const webUrl = z
  .string()
  .trim()
  .max(2048, "That link is too long.")
  .refine((v) => hasProtocol(v, ["http:", "https:"]), "Use a web address that starts with http:// or https://.");

/** Link page buttons may also open email and phone apps. */
export const linkUrl = z
  .string()
  .trim()
  .max(2048, "That link is too long.")
  .refine(
    (v) => hasProtocol(v, ["http:", "https:", "mailto:", "tel:"]),
    "Links must be web addresses, email (mailto:) or phone (tel:) links.",
  );

export const staticQrInput = z.object({
  data: z.string().min(1, "Add something for the code to hold.").max(2000, "That's too much for one QR code. Keep it under 2,000 characters."),
  type: z.nativeEnum(QrCodeType),
  title,
  foregroundColor: hexColor,
  backgroundColor: hexColor,
  logo: imageDataUrl.nullish(),
});

export const dynamicQrInput = z.object({
  targetUrl: webUrl,
  title,
  foregroundColor: hexColor,
  backgroundColor: hexColor,
  logo: imageDataUrl.nullish(),
});

/** The only fields an owner may change. Scan counts and short codes are never taken from the client. */
export const qrUpdateInput = z.object({
  id: idSchema,
  title,
  data: z.string().max(2000).optional(),
  type: z.nativeEnum(QrCodeType).optional(),
  targetUrl: z.string().nullable().optional(),
  foregroundColor: hexColor,
  backgroundColor: hexColor,
  logo: imageDataUrl.nullish(),
  paused: z.boolean().optional(),
  expiresAt: z.date({ message: "Pick a valid end date." }).nullish(),
});

/** Words that would read as part of the app rather than someone's page. */
const RESERVED_SLUGS = new Set(["new", "edit", "admin", "api", "app", "dashboard", "signin", "login", "settings", "help", "about", "detour", "qr", "m"]);

/** A custom link page address: /m/<slug>. Lowercase letters, numbers and single hyphens. */
export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Addresses need at least 3 characters.")
  .max(40, "Addresses can be up to 40 characters.")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens, like rivera-ceramics.")
  .refine((s) => !RESERVED_SLUGS.has(s), "That address is reserved. Try another.");

export const linkPageInput = z.object({
  title: z.string().trim().min(1, "Give the page a title.").max(255, "Titles can be up to 255 characters."),
  slug: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), slugSchema.nullish()),
  bio: z
    .string()
    .trim()
    .max(160, "Keep the bio to 160 characters.")
    .nullish()
    .transform((b) => (b && b.length > 0 ? b : null)),
  avatar: imageDataUrl.nullish(),
  links: z
    .array(
      z.object({
        id: idSchema.optional(),
        label: z.string().trim().min(1, "Every link needs a label.").max(255, "Labels can be up to 255 characters."),
        url: linkUrl,
      }),
    )
    .max(10, "You can add up to 10 links."),
  colors: z.object({
    backgroundColor: hexColor,
    buttonColor: hexColor,
    buttonHoverColor: hexColor,
    textColor: hexColor,
  }),
});

/** The first readable problem in a failed parse. */
export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Some of the details aren't valid.";
}
