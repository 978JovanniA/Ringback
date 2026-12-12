import { CallbackCard } from "@/components/callback-card";
import { SimulateCall } from "@/components/simulate-call";
import { listQueue, parseGroup, type QueueGroup } from "@/lib/callbacks";
import { isDemoMode } from "@/lib/env";
import { requireOnboarded } from "@/lib/session";
import Link from "next/link";

export const metadata = { title: "Callbacks" };

const GROUPS: { id: QueueGroup; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "snoozed", label: "Snoozed" },
  { id: "scheduled", label: "Scheduled" },
  { id: "done", label: "Done" },
];

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const current = await requireOnboarded();
  const business = current.user.business;
  const { group: raw } = await searchParams;
  const group = parseGroup(raw);
  const now = new Date();
  const rows = await listQueue(business.id, group, now);
  const showSimulate = business.isDemo || isDemoMode();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Callbacks</h1>
      <p className="mt-1 text-sm text-muted">
        {group === "open" ? `${rows.length} waiting` : `${rows.length} in this list`}
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {GROUPS.map((item) => {
          const active = item.id === group;
          return (
            <Link
              key={item.id}
              href={item.id === "open" ? "/queue" : `/queue?group=${item.id}`}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${active ? "bg-ink text-white" : "bg-card text-ink border border-line"}`}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      {showSimulate && group === "open" ? (
        <div className="mt-4">
          <SimulateCall />
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          {group === "open" ? "You are caught up. New missed calls land here." : "Nothing in this list."}
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {rows.map((callback) => (
            <CallbackCard
              key={callback.id}
              callback={callback}
              businessName={business.name}
              threshold={business.reminderThresholdMinutes}
              timeZone={business.timezone}
              now={now}
            />
          ))}
        </div>
      )}
    </div>
  );
}
