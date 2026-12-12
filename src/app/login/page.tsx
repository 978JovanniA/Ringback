import { enterDemo } from "@/actions/auth";
import { LoginForm } from "@/components/login-form";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";
import { getCurrent } from "@/lib/session";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  const current = await getCurrent();
  if (current?.user.business.onboardingComplete) redirect("/today");
  if (current) redirect("/onboarding");
  const demo = isDemoMode();

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 py-6">
      <Logo />
      <h1 className="mt-8 font-serif text-4xl tracking-tight">Log in</h1>
      <p className="mt-2 text-sm text-muted">Your shop, your callbacks, nobody else&apos;s.</p>
      <div className="mt-6">
        <LoginForm />
      </div>
      {demo ? (
        <div className="mt-6 rounded-2xl border border-line bg-card p-4">
          <p className="text-sm font-semibold">Click through the sample shop</p>
          <p className="mt-1 text-sm text-muted">
            {DEMO_EMAIL} · {DEMO_PASSWORD}
          </p>
          <form action={enterDemo} className="mt-3">
            <SubmitButton variant="ink">Open the Hart Electric demo</SubmitButton>
          </form>
        </div>
      ) : null}
      <p className="mt-6 text-sm">
        New shop?{" "}
        <Link href="/signup" className="font-semibold text-orange">
          Create an account
        </Link>
      </p>
    </main>
  );
}
