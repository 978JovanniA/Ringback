import { logout } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "@/components/onboarding-form";
import { requireUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Set up your shop" };

export default async function OnboardingPage() {
  const current = await requireUser();
  if (current.user.business.onboardingComplete) redirect("/today");
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 py-6 pb-16">
      <div className="flex items-center justify-between">
        <Logo />
        <form action={logout}>
          <button type="submit" className="text-sm font-semibold text-muted">
            Log out
          </button>
        </form>
      </div>
      <h1 className="mt-8 font-serif text-4xl tracking-tight">Set up {current.user.name.split(" ")[0]}&apos;s shop</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">Three short steps. You can change all of this later.</p>
      <OnboardingForm
        defaults={{
          template: current.user.business.smsTemplate,
          timezone: current.user.business.timezone,
          threshold: current.user.business.reminderThresholdMinutes,
        }}
      />
    </main>
  );
}
