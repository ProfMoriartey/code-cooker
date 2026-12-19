import { type ReactNode } from "react";
import { redirect } from "next/navigation";
import Sidebar from "~/components/dashboard/sidebar";
import { auth } from "~/server/auth";

// Checked on the server, so the dashboard renders in one pass instead of
// waiting for the browser to ask who is signed in.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/dashboard");

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <Sidebar session={session} />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto w-full max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}
