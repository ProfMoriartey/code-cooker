import Link from "next/link";
import { redirect } from "next/navigation";
import { Github } from "lucide-react";
import { BrandMark } from "~/components/brand";
import { Button } from "~/components/ui/button";
import { auth, signIn } from "~/server/auth";
import { site } from "~/lib/site";

export const metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  OAuthAccountNotLinked:
    "That email is already linked to the other sign-in option. Use the one you signed up with.",
  AccessDenied: "Sign-in was cancelled. Try again when you're ready.",
  Configuration:
    "That sign-in option isn't working right now. Try the other option, or try again later.",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const redirectTo = callbackUrl?.startsWith("/") ? callbackUrl : "/dashboard";

  const session = await auth();
  if (session?.user) redirect(redirectTo);

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 py-16 text-ink">
      <div className="w-full max-w-sm">
        <Link href="/" rel="home" className="inline-flex rounded-md" aria-label={`${site.name} home`}>
          <BrandMark className="h-9 w-[69px] text-route" />
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-[-0.02em]">Sign in to {site.name}</h1>
        <p className="mt-2 text-ink-2">
          New here? Signing in creates your account. Your QR codes and link pages are saved to it.
        </p>

        {error && (
          <p role="alert" className="mt-6 rounded-lg bg-danger-wash px-3 py-2.5 text-sm text-danger">
            {errors[error] ?? "Sign-in didn't work. Try again, or use the other option."}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3">
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo });
            }}
          >
            <Button type="submit" variant="outline" size="lg" className="w-full">
              <GoogleMark /> Continue with Google
            </Button>
          </form>
          <form
            action={async () => {
              "use server";
              await signIn("github", { redirectTo });
            }}
          >
            <Button type="submit" size="lg" className="w-full bg-ink text-on-ink hover:bg-ink/90">
              <Github /> Continue with GitHub
            </Button>
          </form>
        </div>

        <p className="mt-8 text-sm text-ink-3">
          <Link href="/" className="underline-offset-4 hover:text-ink hover:underline">
            Back to the home page
          </Link>
        </p>
      </div>
    </main>
  );
}
