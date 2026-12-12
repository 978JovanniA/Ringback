import {
  changeUrgency,
  markCalledBack,
  saveCaller,
  saveNote,
  scheduleJob,
  sendReply,
  setStatus,
} from "@/actions/work";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";
import { areaClass, fieldClass, labelClass } from "@/components/styles";
import { callerLabel, getCallback } from "@/lib/callbacks";
import { STATUS_LABEL, URGENCIES, type CallbackStatus } from "@/lib/constants";
import { formatPhone, smsHref, telHref } from "@/lib/phones";
import { markCallbackNotificationsRead } from "@/lib/reminders";
import { requireOnboarded } from "@/lib/session";
import { formatClock, formatWait } from "@/lib/time";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOnboarded();
  const callback = await getCallback(current.user.businessId, id);
  return { title: callback ? callerLabel(callback) : "Callback" };
}

function recordingHref(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function deliveryLabel(direction: string, status: string) {
  if (direction === "inbound") return "Received";
  if (status === "demo") return "Logged in demo";
  if (status === "failed") return "Not sent";
  return "Sent";
}

export default async function CallbackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOnboarded();
  const business = current.user.business;
  const callback = await getCallback(business.id, id);
  if (!callback) notFound();
  await markCallbackNotificationsRead(business.id, callback.id);
  const now = new Date();
  const name = callerLabel(callback);
  const audio = recordingHref(callback.voicemailUrl);
  const statuses: CallbackStatus[] = callback.status === "new" ? ["closed", "lost"] : ["new", "called_back", "closed", "lost"];
  const statusText: Record<CallbackStatus, string> = {
    ...STATUS_LABEL,
    new: "Put back on the list",
  };

  return (
    <div>
      <Link href="/queue" className="text-sm font-semibold text-muted">
        ← Callbacks
      </Link>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="text-sm text-muted">{formatPhone(callback.callerNumber)}</p>
        </div>
        <StatusPill status={callback.status} />
      </div>
      <p className="mt-2 text-sm font-semibold text-muted">Waiting {formatWait(callback.calledAt, now)}</p>
      {callback.client ? (
        <Link href={`/clients/${callback.client.id}`} className="mt-2 inline-block text-sm font-semibold text-orange">
          {callback.client.address || "Open client"}
        </Link>
      ) : (
        <form action={saveCaller} className="mt-4 space-y-2 rounded-2xl border border-line bg-card p-3">
          <p className="text-sm font-semibold">Save this number as a client</p>
          <input type="hidden" name="id" value={callback.id} />
          <input name="name" placeholder="Name" required className={fieldClass} />
          <input name="address" placeholder="Address" className={fieldClass} />
          <SubmitButton variant="quiet">Save contact</SubmitButton>
        </form>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={telHref(callback.callerNumber)} className="flex h-12 items-center justify-center rounded-2xl bg-ink text-base font-semibold text-white">
          Call
        </a>
        <a
          href={smsHref(callback.callerNumber, `Hi, this is ${business.name}. Sorry we missed you — I am calling you back now.`)}
          className="flex h-12 items-center justify-center rounded-2xl border border-line bg-card text-base font-semibold"
        >
          Text
        </a>
      </div>
      {callback.status === "new" ? (
        <form action={markCalledBack} className="mt-2">
          <input type="hidden" name="id" value={callback.id} />
          <SubmitButton variant="moss">Mark called back</SubmitButton>
        </form>
      ) : null}

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Voicemail</h2>
        <blockquote className="mt-2 rounded-2xl border border-line bg-card px-4 py-3 text-[15px] leading-relaxed">
          {callback.transcription || "No transcript yet."}
        </blockquote>
        {audio ? (
          <a href={audio} className="mt-2 inline-block text-sm font-semibold text-orange">
            Play recording
          </a>
        ) : null}
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Texts</h2>
        {callback.autoTextSentAt ? (
          <p className="mt-2 rounded-2xl bg-moss-soft px-3 py-2 text-sm font-medium text-moss">
            Auto-text logged to {formatPhone(callback.callerNumber)}.
          </p>
        ) : callback.autoTextError ? (
          <p className="mt-2 rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">
            Auto-text was not sent. {callback.autoTextError}
          </p>
        ) : null}
        <ul className="mt-3 space-y-3">
          {callback.messages.map((message) => {
            const outbound = message.direction === "outbound";
            const auto = outbound && message.body === callback.autoTextBody;
            return (
              <li key={message.id} className={outbound ? "ml-8" : "mr-8"}>
                <div className={outbound ? "rounded-2xl rounded-br-md bg-ink px-3 py-2 text-sm text-white" : "rounded-2xl rounded-bl-md border border-line bg-white px-3 py-2 text-sm"}>
                  {auto ? <p className="mb-1 text-[11px] font-semibold tracking-wide uppercase opacity-70">Auto-text</p> : null}
                  <p>{message.body}</p>
                </div>
                <p className={`mt-1 text-xs text-muted ${outbound ? "text-right" : ""}`}>
                  {deliveryLabel(message.direction, message.status)} · {formatClock(message.createdAt, business.timezone)}
                </p>
              </li>
            );
          })}
        </ul>
        <form action={sendReply} className="mt-3 space-y-2" id="text">
          <input type="hidden" name="id" value={callback.id} />
          <label className={labelClass} htmlFor="reply">
            Send a text
          </label>
          <textarea id="reply" name="body" required maxLength={480} className={areaClass} placeholder="We can be there after 4." />
          <SubmitButton variant="ink">Log text</SubmitButton>
        </form>
      </section>

      {callback.notifications.length > 0 ? (
        <p className="mt-4 text-sm text-muted">A reminder text to your cell was logged for this call.</p>
      ) : null}

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Notes</h2>
        <ul className="mt-2 space-y-2">
          {callback.notes.map((note) => (
            <li key={note.id} className="rounded-2xl border border-line bg-card px-3 py-2 text-sm">
              {note.body}
            </li>
          ))}
        </ul>
        <form action={saveNote} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={callback.id} />
          <textarea name="body" required className={areaClass} placeholder="Quoted $340. Waiting on a yes." />
          <SubmitButton variant="quiet">Add note</SubmitButton>
        </form>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Schedule</h2>
        <form action={scheduleJob} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={callback.id} />
          <input name="title" defaultValue={`Callback — ${name}`} className={fieldClass} />
          <input type="datetime-local" name="when" required className={fieldClass} />
          <p className="text-xs text-muted">Time is in your business timezone.</p>
          <SubmitButton variant="quiet">Add to the schedule</SubmitButton>
        </form>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Urgency</h2>
        <form action={changeUrgency} className="mt-2 flex gap-2">
          <input type="hidden" name="id" value={callback.id} />
          <select name="urgency" defaultValue={callback.urgency} className={fieldClass}>
            {URGENCIES.map((urgency) => (
              <option key={urgency} value={urgency}>
                {urgency}
              </option>
            ))}
          </select>
          <button type="submit" className="h-12 shrink-0 rounded-2xl bg-ink px-4 text-sm font-semibold text-white">
            Save
          </button>
        </form>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-2">
        {statuses.map((status) => (
          <form key={status} action={setStatus}>
            <input type="hidden" name="id" value={callback.id} />
            <input type="hidden" name="status" value={status} />
            <SubmitButton variant="quiet">{statusText[status]}</SubmitButton>
          </form>
        ))}
      </section>

      </div>
  );
}
