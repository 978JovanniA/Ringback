import { countOpen } from "@/lib/callbacks";
import { tradeLabel } from "@/lib/constants";
import { twilioConfigured } from "@/lib/env";
import { requireOnboarded } from "@/lib/session";
import { TabBar } from "./tab-bar";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const current = await requireOnboarded();
  const business = current.user.business;
  const openCount = await countOpen(business.id);
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold leading-tight">{business.name || "Your business"}</p>
              <p className="text-sm text-muted">{tradeLabel(business.trade)}</p>
            </div>
            {business.isDemo ? (
              <span className="shrink-0 rounded-full bg-amber-soft px-2.5 py-1 text-xs font-semibold text-amber">Demo</span>
            ) : null}
          </div>
          {!twilioConfigured() ? (
            <p className="mt-2 text-xs leading-snug text-muted">
              Twilio is not connected on this server. Texts are logged in the app so you can walk the full flow.
            </p>
          ) : null}
        </header>
        <div className="flex-1 px-4 pt-4 pb-28">{children}</div>
      </div>
      <TabBar count={openCount} />
    </div>
  );
}
