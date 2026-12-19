"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { Home, Layers, LibraryBig, LogOut, Menu, QrCode, ScanLine, X } from "lucide-react";
import { Brand } from "~/components/brand";
import { ThemeToggle } from "~/components/theme-toggle";
import { cn } from "~/lib/utils";

const groups = [
  {
    label: "Create",
    items: [
      { name: "New QR code", href: "/dashboard", icon: QrCode, exact: true },
      { name: "New link page", href: "/dashboard/link-pages", icon: Layers, exact: true },
    ],
  },
  {
    label: "Library",
    items: [
      { name: "QR codes", href: "/dashboard/saved", icon: ScanLine, exact: false },
      { name: "Link pages", href: "/dashboard/saved-link-pages", icon: LibraryBig, exact: false },
    ],
  },
];

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="px-3 pb-1.5 text-xs font-medium text-ink-3">{g.label}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const active =
                pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[15px] font-medium transition-colors",
                      active
                        ? "bg-route-wash text-route-deep"
                        : "text-ink-2 hover:bg-sunk hover:text-ink",
                    )}
                  >
                    <item.icon className="size-[18px]" aria-hidden="true" />
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Account({ session }: { session: Session | null }) {
  const user = session?.user;
  const initial = (user?.name ?? user?.email ?? "?").charAt(0).toUpperCase();
  return (
    <div className="border-t border-line pt-4">
      <div className="flex items-center gap-3 px-1">
        {user?.image ? (
          <Image src={user.image} alt="" width={36} height={36} className="size-9 rounded-full object-cover" />
        ) : (
          <span className="grid size-9 place-items-center rounded-full bg-route text-sm font-bold text-on-route" aria-hidden="true">
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{user?.name ?? "Your account"}</p>
          {user?.email && <p className="truncate text-xs text-ink-3">{user.email}</p>}
        </div>
      </div>
      <div className="mt-3 flex gap-1">
        <Link
          href="/"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm text-ink-2 hover:bg-sunk hover:text-ink"
        >
          <Home className="size-4" aria-hidden="true" /> Home
        </Link>
        <button
          type="button"
          onClick={() => void signOut({ callbackUrl: "/" })}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm text-ink-2 hover:bg-danger-wash hover:text-danger"
        >
          <LogOut className="size-4" aria-hidden="true" /> Sign out
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between px-1">
        <span className="text-xs text-ink-3">Theme</span>
        <ThemeToggle />
      </div>
    </div>
  );
}

export default function Sidebar({ session }: { session: Session | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {/* Phones: top bar with a menu. */}
      <div className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Brand href="/dashboard" />
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-10 place-items-center rounded-lg text-ink hover:bg-sunk"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" className="border-t border-line px-3 pt-4 pb-4">
            <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
            <div className="mt-6">
              <Account session={session} />
            </div>
          </nav>
        )}
      </div>

      {/* Wide screens: fixed sidebar. */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface px-3 py-5 md:flex">
        <Brand href="/dashboard" className="px-3" />
        <nav className="mt-8 flex-1" aria-label="Dashboard">
          <NavList pathname={pathname} />
        </nav>
        <Account session={session} />
      </aside>
    </>
  );
}
