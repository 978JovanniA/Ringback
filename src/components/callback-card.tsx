import { callerLabel, previewText } from "@/lib/callbacks";
import { formatPhone, smsHref, telHref } from "@/lib/phones";
import { formatWait } from "@/lib/time";
import Link from "next/link";
import { SnoozeMenu } from "./snooze-menu";
import { StatusPill } from "./status-pill";

type CardCallback = {
  id: string;
  callerName: string;
  callerNumber: string;
  transcription: string;
  urgency: string;
  status: string;
  calledAt: Date;
  snoozeUntil: Date | null;
  client: { name: string } | null;
  messages: { body: string }[];
};

export function CallbackCard({
  callback,
  businessName,
  threshold,
  timeZone,
  now,
}: {
  callback: CardCallback;
  businessName: string;
  threshold: number;
  timeZone: string;
  now: Date;
}) {
  const name = callerLabel(callback);
  const preview = previewText(callback);
  const minutes = Math.round((now.getTime() - callback.calledAt.getTime()) / 60000);
  const overdue = callback.status === "new" && minutes >= threshold && (!callback.snoozeUntil || callback.snoozeUntil <= now);
  const bar = callback.urgency === "emergency" ? "bg-alarm" : callback.urgency === "high" ? "bg-amber" : "bg-orange-bright";
  const textBody = `Hi, this is ${businessName}. Sorry we missed you — I am calling you back now.`;

  return (
    <article className="relative overflow-hidden rounded-2xl border border-line bg-card shadow-[0_1px_0_rgba(28,25,21,0.04)]">
      <div className={`absolute inset-y-0 left-0 w-1.5 ${bar}`} />
      <div className="py-3 pr-3 pl-4">
        <Link href={`/queue/${callback.id}`} className="block">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[17px] font-semibold tracking-tight">{name}</p>
              <p className="text-sm text-muted">{formatPhone(callback.callerNumber)}</p>
            </div>
            <StatusPill status={callback.status} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {callback.urgency === "emergency" ? (
              <span className="text-xs font-bold tracking-wide text-alarm uppercase">Emergency</span>
            ) : null}
            {callback.urgency === "high" ? (
              <span className="text-xs font-bold tracking-wide text-amber uppercase">High</span>
            ) : null}
            {callback.messages.length > 0 ? (
              <span className="text-xs font-semibold text-steel">They replied</span>
            ) : null}
          </div>
          <p className="mt-2 line-clamp-2 text-[15px] leading-snug">{preview}</p>
          <p className={`mt-2 text-sm font-semibold ${overdue ? "text-alarm" : "text-muted"}`}>
            {callback.snoozeUntil && callback.snoozeUntil > now
              ? `Snoozed until ${new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(callback.snoozeUntil)}`
              : `Waiting ${formatWait(callback.calledAt, now)}`}
          </p>
        </Link>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <a href={telHref(callback.callerNumber)} className="flex h-11 items-center justify-center rounded-xl bg-ink text-sm font-semibold text-white">
            Call
          </a>
          <a
            href={smsHref(callback.callerNumber, textBody)}
            className="flex h-11 items-center justify-center rounded-xl border border-line bg-white text-sm font-semibold"
          >
            Text
          </a>
          <SnoozeMenu id={callback.id} />
        </div>
      </div>
    </article>
  );
}
