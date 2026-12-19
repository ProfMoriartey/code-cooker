import "~/styles/globals.css";
import { Figtree, JetBrains_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { SessionProvider } from "next-auth/react";
import { OriginProvider } from "~/components/origin-context";
import { auth } from "~/server/auth";
import { requestOrigin } from "~/server/origin";
import { site } from "~/lib/site";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500"],
  display: "swap",
});

export const metadata = {
  title: { default: `${site.name}: ${site.descriptor}`, template: `%s · ${site.name}` },
  description: site.description,
  icons: [{ rel: "icon", url: "/favicon.svg", type: "image/svg+xml" }],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const theme = (await cookies()).get("theme")?.value;
  const origin = await requestOrigin();

  return (
    <html
      lang="en"
      data-theme={theme === "light" || theme === "dark" ? theme : "system"}
      className={`${figtree.variable} ${jetbrains.variable}`}
    >
      <body className="font-sans">
        <SessionProvider session={session}>
          <OriginProvider origin={origin}>{children}</OriginProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
