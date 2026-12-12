import { SignupForm } from "@/components/signup-form";
import { Logo } from "@/components/logo";
import { getCurrent } from "@/lib/session";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Create your account" };

export default async function SignupPage() {
  const current = await getCurrent();
  if (current?.user.business.onboardingComplete) redirect("/today");
  if (current) redirect("/onboarding");

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 py-6">
      <Logo />
      <h1 className="mt-8 font-serif text-4xl tracking-tight">Create your account</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        One login for your business. Customers and missed calls stay on this account only. Billing is not on yet, so the
        account starts as a trial.
      </p>
      <div className="mt-6">
        <SignupForm />
      </div>
      <p className="mt-6 text-sm">
        Already have a shop?{" "}
        <Link href="/login" className="font-semibold text-orange">
          Log in
        </Link>
      </p>
    </main>
  );
}
