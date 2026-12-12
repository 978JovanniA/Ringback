import { logout } from "@/actions/auth";
import { resetDemo } from "@/actions/business";
import { SettingsForm } from "@/components/settings-form";
import { formatPhone } from "@/lib/phones";
import { isDemoMode } from "@/lib/env";
import { requireOnboarded } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const current = await requireOnboarded();
  const business = current.user.business;
  const plan = business.subscription?.plan ?? "trial";
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <SettingsForm
        defaults={{
          ownerName: current.user.name,
          email: current.user.email,
          name: business.name,
          trade: business.trade,
          phone: current.user.phone ? formatPhone(current.user.phone) : "",
          timezone: business.timezone,
          template: business.smsTemplate,
          threshold: business.reminderThresholdMinutes,
          twilioNumber: business.twilioNumber ? formatPhone(business.twilioNumber) : "",
          plan,
        }}
      />
      {business.isDemo && isDemoMode() ? (
        <form action={resetDemo} className="mt-6">
          <button type="submit" className="text-sm font-semibold text-muted">
            Reset sample calls and clients
          </button>
        </form>
      ) : null}
      <form action={logout} className="mt-4">
        <button type="submit" className="text-sm font-semibold text-alarm">
          Log out
        </button>
      </form>
    </div>
  );
}
