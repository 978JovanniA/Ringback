import { SimulateCall } from "@/components/simulate-call";
import { addTodo, dismissNotification, toggleAppointment, toggleTodo } from "@/actions/today";
import { CallbackCard } from "@/components/callback-card";
import { fieldClass } from "@/components/styles";
import { isDemoMode } from "@/lib/env";
import { requireOnboarded } from "@/lib/session";
import { runReminders } from "@/lib/reminders";
import { todayBoard } from "@/lib/today";
import { formatClock, formatDayHeading, zonedDayRange } from "@/lib/time";
import Link from "next/link";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const current = await requireOnboarded();
  const business = current.user.business;
  const now = new Date();
  await runReminders(now, business.id);
  const board = await todayBoard(business.id, business.timezone, now);
  const range = zonedDayRange(business.timezone, now);
  const showSimulate = business.isDemo || isDemoMode();

  return (
    <div>
      <p className="text-sm font-medium text-muted">{formatDayHeading(now, business.timezone)}</p>
      <h1 className="text-2xl font-semibold tracking-tight">Today</h1>

      {board.notifications.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {board.notifications.map((note) => (
            <li key={note.id} className="flex items-start gap-2 rounded-2xl bg-amber-soft px-3 py-3">
              <Link href={note.callbackId ? `/queue/${note.callbackId}` : "/queue"} className="flex-1 text-sm font-medium text-amber">
                {note.body}
              </Link>
              <form action={dismissNotification}>
                <input type="hidden" name="id" value={note.id} />
                <button type="submit" className="text-xs font-semibold text-amber">
                  Dismiss
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Call back</h2>
        {board.callbacks.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing is waiting. New missed calls show up here.</p>
        ) : (
          <div className="mt-2 space-y-3">
            {board.callbacks.map((callback) => (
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
      </section>

      {board.snoozed.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Snoozed later today</h2>
          <div className="mt-2 space-y-3">
            {board.snoozed.map((callback) => (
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
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">On the schedule</h2>
        {board.appointments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No jobs booked today.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {board.appointments.map((job) => (
              <li key={job.id} className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3">
                <p className="w-16 shrink-0 text-sm font-semibold">{formatClock(job.startsAt, business.timezone)}</p>
                <div className="min-w-0 flex-1">
                  <p className={job.status === "done" ? "font-semibold text-muted line-through" : "font-semibold"}>{job.title}</p>
                  {job.client ? (
                    <Link href={`/clients/${job.client.id}`} className="text-sm text-muted">
                      {job.client.name}
                    </Link>
                  ) : null}
                  {job.address ? <p className="text-sm text-muted">{job.address}</p> : null}
                </div>
                <form action={toggleAppointment}>
                  <input type="hidden" name="id" value={job.id} />
                  <button type="submit" className="text-sm font-semibold text-orange">
                    {job.status === "done" ? "Undo" : "Done"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">To-dos</h2>
        <ul className="mt-2 space-y-2">
          {board.todos.length === 0 ? <li className="text-sm text-muted">The list is clear.</li> : null}
          {board.todos.map((todo) => {
            const late = todo.dueAt ? todo.dueAt < range.start : false;
            return (
              <li key={todo.id}>
                <form action={toggleTodo} className="flex items-center gap-3 rounded-2xl border border-line bg-card px-3 py-3">
                  <input type="hidden" name="id" value={todo.id} />
                  <button type="submit" className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line" aria-label={`Mark ${todo.title} done`}>
                    <span className="sr-only">Done</span>
                  </button>
                  <span className="text-sm font-medium">
                    {todo.title}
                    {late ? <span className="ml-2 text-xs font-semibold text-alarm">Overdue</span> : null}
                  </span>
                </form>
              </li>
            );
          })}
        </ul>
        <form action={addTodo} className="mt-3 flex gap-2">
          <input name="title" placeholder="Add a to-do" className={fieldClass} />
          <button type="submit" className="h-12 shrink-0 rounded-2xl bg-ink px-4 text-sm font-semibold text-white">
            Add
          </button>
        </form>
      </section>

      {showSimulate ? (
        <div className="mt-6">
          <SimulateCall />
        </div>
      ) : null}
    </div>
  );
}
