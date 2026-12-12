import { enterDemo } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { isDemoMode } from "@/lib/env";
import { getCurrent } from "@/lib/session";
import Link from "next/link";

export default async function HomePage() {
  const current = await getCurrent();
  const demo = isDemoMode();
  const openHref = current?.user.business.onboardingComplete ? "/today" : current ? "/onboarding" : "/signup";
  const openLabel = current?.user.business.onboardingComplete ? "Open your list" : current ? "Finish setup" : "Create your account";

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/login" className="rounded-full px-3 py-2 text-sm font-semibold">
            Log in
          </Link>
          <Link href={openHref} className="rounded-full bg-ink px-3 py-2 text-sm font-semibold text-white">
            {openLabel}
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl items-center gap-10 px-5 pt-6 pb-20 md:grid-cols-2 md:pt-12">
        <div>
          <p className="text-sm font-semibold tracking-wide text-orange uppercase">Electricians, plumbers, HVAC</p>
          <h1 className="mt-3 font-serif text-5xl leading-[0.95] tracking-tight md:text-6xl">
            Missed the call.
            <span className="block">Keep the job.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/80">
            You are on a ladder, under a sink, or in a crawlspace. Ringback catches the missed call, texts the customer
            back in your company name, and keeps them on a list until you call.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className="inline-flex h-12 items-center justify-center rounded-2xl bg-orange px-5 text-base font-semibold text-white">
              Create your account
            </Link>
            {demo ? (
              <form action={enterDemo}>
                <SubmitButton variant="ink">Try the live demo</SubmitButton>
              </form>
            ) : null}
          </div>
          {demo ? (
            <p className="mt-3 text-sm text-muted">The demo opens a sample electrical shop. No Twilio account needed.</p>
          ) : null}
        </div>

        <div className="mx-auto w-full max-w-[340px] rounded-[2rem] border border-ink/10 bg-ink p-2 shadow-[0_20px_50px_rgba(28,25,21,0.18)]">
          <div className="overflow-hidden rounded-[1.5rem] bg-paper">
            <div className="flex items-center justify-between px-4 py-3 text-xs font-semibold text-muted">
              <span>Hart Electric</span>
              <span>Example</span>
            </div>
            <div className="space-y-3 px-3 pb-4">
              <ExampleCard
                name="Dana Ruiz"
                meta="(512) 555-0121 · Emergency"
                body="The kitchen breaker keeps tripping and there is a hot smell behind the stove."
                wait="Waiting 18 min"
                tone="bg-alarm"
              />
              <ExampleCard
                name="James Ortiz"
                meta="(512) 555-0174 · High"
                body="Can you call me today? We are ready to schedule the charger."
                wait="Waiting 1 hr 14 min"
                tone="bg-amber"
              />
            </div>
          </div>
        </div>
      </main>

      <section className="border-t border-line bg-card">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-3">
          <Step n="1" title="The missed call lands" body="Give customers your Ringback number, or forward the ones you do not answer. The caller, time, and voicemail are saved to your shop only." />
          <Step n="2" title="They get a text immediately" body="Sorry we missed you — this is your company. We are on a job and will call you back shortly. Their reply lands on the same callback." />
          <Step n="3" title="You work the list" body="Emergencies first, then whoever has waited longest. Tap to call, tap to text, or snooze it until you are off the ladder." />
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12">
        <h2 className="font-serif text-3xl tracking-tight">Today, in one list</h2>
        <p className="mt-3 max-w-xl text-base leading-relaxed">
          Callbacks that are due, the jobs already on your schedule, and the to-dos you keep meaning to do. When a call
          waits past the limit you set, Ringback texts your cell.
        </p>
        <p className="mt-6 max-w-xl text-base leading-relaxed">
          Each contractor gets a separate account. Customers, calls, notes, and texts stay inside that business. Billing
          is not turned on yet — a new shop starts as a trial.
        </p>
      </section>

      <footer className="border-t border-line px-5 py-8 text-sm text-muted">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p>Ringback · for crews who still win work by phone</p>
          <Link href="/signup" className="font-semibold text-ink">
            Create your account
          </Link>
        </div>
      </footer>
    </div>
  );
}

function ExampleCard({ name, meta, body, wait, tone }: { name: string; meta: string; body: string; wait: string; tone: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-card">
      <div className={`absolute inset-y-0 left-0 w-1.5 ${tone}`} />
      <div className="py-3 pr-3 pl-4">
        <p className="font-semibold">{name}</p>
        <p className="text-xs text-muted">{meta}</p>
        <p className="mt-2 text-sm leading-snug">{body}</p>
        <p className="mt-2 text-xs font-semibold text-muted">{wait}</p>
      </div>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-orange text-sm font-bold text-white">{n}</span>
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}
