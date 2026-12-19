# Detour: QR codes and link pages

**Create static and dynamic QR codes, track scans, and build link-in-bio pages.**

🔗 **Live demo:** [detour-vidakai.vercel.app](https://detour-vidakai.vercel.app)

Detour was called Code Cooker before. Links and QR codes made on `code-cooker.vercel.app` redirect here and keep working.

![The Detour home page: a QR code whose route switches between a menu, Instagram and a link page](docs/home.webp)

![The QR code library, with dynamic codes showing their scan counts](docs/library.webp)

## Features

- **Static QR codes** for text, URLs, email, phone, SMS and Wi-Fi credentials
- **Dynamic QR codes** that point to a short link (`/qr/[code]`), so you can change where they go after printing.
- **Scan history** for dynamic codes: scans per day, devices and countries over 7, 30 or 90 days. No IP addresses are stored, and link previews and bots aren't counted.
- **Pause or end a code:** stop a dynamic code by hand, or set the day it stops working
- **Logos** in the middle of a code, with stronger error correction so it still scans
- **Link pages:** a link-in-bio page with its own short URL (`/m/[code]`) or a custom address (`/m/your-name`), a photo, a short bio, custom colours and icons
- **Click counts** for each link on a link page, kept when you rename or reorder links
- **Share previews:** link pages unfurl in chat apps with a card in the page's own colours
- **Print sheets:** sticker sheets, table cards and A4 posters, ready for the printer
- **Dark mode** that follows your system or your choice
- **Custom colours** for the foreground and background, with a live preview, presets and a scan-contrast warning
- **Downloads** as high-resolution PNG or SVG
- **Dashboard** to save, edit and delete your QR codes and link pages
- **Sign in** with Google or GitHub (NextAuth)

## How dynamic codes work

The printed QR code holds a short URL, not the final destination. When someone scans it, a route handler looks up the code, adds one to its scan count, records the day, device type and country (from Vercel's `x-vercel-ip-country` header), and redirects to the current target. Editing the target in the dashboard changes where every printed copy points.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Auth | NextAuth.js 5 with the Drizzle adapter (Google, GitHub) |
| Data | PostgreSQL, Drizzle ORM |
| UI | Tailwind CSS 4, Radix UI, react-colorful, lucide-react |
| QR & IDs | qrcode (SVG and PNG export), nanoid |

## Run locally

```bash
pnpm install
cp .env.example .env   # database URL and OAuth credentials (see src/env.js)
pnpm db:push
pnpm dev
```

## Tests

```bash
npm test
```

Unit tests always run. The database tests (scan redirects, ownership checks) run when `TEST_DATABASE_URL` points at an empty Postgres database you don't mind being wiped:

```bash
TEST_DATABASE_URL=postgresql://postgres@localhost:5432/detour_test npm test
```

GitHub Actions runs lint, type checks and all tests on every push.

## Updating the database

Schema changes ship as migrations in `drizzle/`. After pulling, apply them to your database (production too) before deploying:

```bash
pnpm db:push
```

---

Built by **Ahmed Alhusaini** · [Vidakai Studio](https://vidakai.com) · [ahmedalhusaini.com](https://ahmedalhusaini.com)
