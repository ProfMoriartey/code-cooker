import Link from "next/link";
import {
  AtSign,
  Github,
  Link2,
  MessageSquare,
  Phone,
  Type,
  Wifi,
} from "lucide-react";
import { Brand } from "~/components/brand";
import { HeaderAuth } from "~/components/landing/header-auth";
import { RouteDemo } from "~/components/landing/route-demo";
import { LinkPageView, PhoneFrame } from "~/components/link-page/link-page-view";
import { QrCode } from "~/components/qr/qr-code";
import { Button } from "~/components/ui/button";
import { site } from "~/lib/site";

const contentTypes = [
  { icon: Link2, name: "Link", example: "https://your-site.com" },
  { icon: Wifi, name: "Wi-Fi", example: "Network, password, security" },
  { icon: AtSign, name: "Email", example: "hello@your-site.com" },
  { icon: Phone, name: "Phone", example: "+1 555 0134" },
  { icon: MessageSquare, name: "Text message", example: "Number and a prefilled message" },
  { icon: Type, name: "Plain text", example: "Anything up to a few hundred words" },
];

const stickers = [
  { fg: "#102019", bg: "#FFFFFF", rotate: "-4deg", value: "https://example.com/menu" },
  { fg: "#FFFFFF", bg: "#0B6E4F", rotate: "3deg", value: "WIFI:S:Studio;T:WPA;P:example;H:false;" },
  { fg: "#5A2A0C", bg: "#F2B705", rotate: "-1deg", value: "mailto:hello@example.com" },
];

const examplePage = {
  title: "Rivera Ceramics",
  links: [
    { label: "Shop the new glazes", url: "https://example.com/shop" },
    { label: "Instagram", url: "https://instagram.com/example" },
    { label: "Studio tours on YouTube", url: "https://youtube.com/@example" },
    { label: "Email the studio", url: "mailto:hello@example.com" },
  ],
  colors: {
    backgroundColor: "#EFE9DE",
    textColor: "#2B211A",
    buttonColor: "#FFFFFF",
    buttonHoverColor: "#0B6E4F",
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Brand />
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost">
            <a href={site.repoUrl} target="_blank" rel="noopener noreferrer">
              <Github />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </Button>
          <HeaderAuth />
        </nav>
      </header>

      <main>
        {/* Opening: what it is, and the one thing that makes it different. */}
        <section className="mx-auto grid w-full max-w-[1200px] items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:pt-16 lg:pb-28">
          <div className="max-w-xl">
            <h1 className="text-[2.6rem] leading-[1.04] font-bold tracking-[-0.03em] text-balance sm:text-6xl lg:text-[4.1rem]">
              QR codes and link pages you can change anytime.
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-2">
              {site.name} is a free, open-source QR code maker. Point a code at a link, a Wi-Fi
              network or a phone number, change where it goes after it&apos;s printed, and see how
              often it&apos;s scanned.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <HeaderAuth size="lg" />
              <Button asChild size="lg" variant="outline">
                <a href={site.repoUrl} target="_blank" rel="noopener noreferrer">
                  <Github /> View the code
                </a>
              </Button>
            </div>
            <p className="mt-4 text-sm text-ink-3">Sign in with Google or GitHub.</p>
          </div>
          <RouteDemo />
        </section>

        {/* Static codes: the range of content, and the colors. */}
        <section className="border-t border-line bg-surface">
          <div className="mx-auto grid w-full max-w-[1200px] gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-28">
            <div className="order-2 flex justify-center lg:order-1" aria-hidden="true">
              <div className="relative flex items-end">
                {stickers.map((s, i) => (
                  <div
                    key={s.value}
                    className="qr-tile w-[30vw] max-w-[170px] p-2"
                    style={{
                      rotate: s.rotate,
                      marginLeft: i === 0 ? 0 : "-1.25rem",
                      marginBottom: i === 1 ? "2.5rem" : 0,
                      zIndex: i === 1 ? 2 : 1,
                      background: s.bg,
                    }}
                  >
                    <QrCode value={s.value} foreground={s.fg} background={s.bg} />
                  </div>
                ))}
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-3xl leading-tight font-bold tracking-[-0.02em] text-balance sm:text-[2.6rem]">
                Anything a phone can open, in your colors.
              </h2>
              <p className="mt-4 max-w-lg text-lg text-ink-2">
                Pick what the code holds, choose a foreground and background, and download it as PNG
                or SVG for print.
              </p>
              <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {contentTypes.map(({ icon: Icon, name, example }) => (
                  <li key={name} className="flex gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-route-wash text-route">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold">{name}</span>
                      <span className="block text-sm text-ink-2">{example}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Link pages. */}
        <section className="mx-auto grid w-full max-w-[1200px] items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20 lg:py-28">
          <div>
            <h2 className="text-3xl leading-tight font-bold tracking-[-0.02em] text-balance sm:text-[2.6rem]">
              One link that holds all your other links.
            </h2>
            <p className="mt-4 max-w-xl text-lg text-ink-2">
              Build a simple page with up to ten links, set its colors, and share its short
              address. Put it in your bio, or point a dynamic QR code at it so one printed code
              leads to everything.
            </p>
            <dl className="mt-10 grid max-w-xl gap-6 sm:grid-cols-2">
              <div>
                <dt className="font-semibold">Its own short address</dt>
                <dd className="mt-1 text-ink-2">
                  Every page lives at <span className="font-mono text-[0.92em] text-ink">/m/</span>{" "}
                  plus a short code.
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Icons that match</dt>
                <dd className="mt-1 text-ink-2">
                  Instagram, YouTube, GitHub, LinkedIn and email links get their own icons.
                </dd>
              </div>
            </dl>
          </div>
          <PhoneFrame>
            <LinkPageView {...examplePage} compact interactive={false} />
          </PhoneFrame>
        </section>

        {/* Close. */}
        <section className="bg-route text-on-route">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-5 py-20 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-24">
            <div className="max-w-2xl">
              <h2 className="text-3xl leading-tight font-bold tracking-[-0.02em] text-balance sm:text-5xl">
                Free to use. Open to read, change and host yourself.
              </h2>
              <p className="mt-4 max-w-xl text-lg text-on-route/80">
                The whole app is on GitHub: Next.js, Postgres and Auth.js. Run your own copy, or
                sign in and start making codes here.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-surface text-route-deep shadow-none hover:bg-route-wash">
                <Link href="/signin">Sign in to start</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-on-route/40 bg-transparent text-on-route hover:border-on-route hover:bg-on-route/10"
              >
                <a href={site.repoUrl} target="_blank" rel="noopener noreferrer">
                  <Github /> View on GitHub
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-5 py-8 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Brand className="text-[15px]" />
        <p>
          Built by{" "}
          <a href={site.author.url} className="font-medium text-ink underline-offset-4 hover:underline">
            {site.author.name}
          </a>
          . Open source on{" "}
          <a href={site.repoUrl} className="font-medium text-ink underline-offset-4 hover:underline">
            GitHub
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
