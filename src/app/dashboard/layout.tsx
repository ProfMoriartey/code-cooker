"use client";

import { type ReactNode, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Sidebar from "~/components/dashboard/sidebar";
import { BrandMark } from "~/components/brand";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/signin?callbackUrl=/dashboard");
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      <main className="grid min-h-screen place-items-center bg-paper">
        <div className="flex flex-col items-center gap-3 text-ink-2" role="status">
          <BrandMark className="size-8 animate-pulse text-route" />
          <p className="text-sm">{status === "loading" ? "Opening your dashboard" : "Taking you to sign in"}</p>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <Sidebar session={session} />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto w-full max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}
