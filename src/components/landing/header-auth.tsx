"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Button } from "~/components/ui/button";

/** Sign in, or a way back to the dashboard once signed in. */
export function HeaderAuth({ size = "default" }: { size?: "default" | "lg" }) {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  return (
    <Button asChild size={size}>
      <Link href={signedIn ? "/dashboard" : "/signin"}>
        {signedIn ? "Open dashboard" : size === "lg" ? "Sign in to start" : "Sign in"}
      </Link>
    </Button>
  );
}
