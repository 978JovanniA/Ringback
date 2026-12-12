"use client";

import { completeOnboarding } from "@/actions/business";
import { SubmitButton } from "@/components/submit-button";
import { areaClass, fieldClass, labelClass, quietButton } from "@/components/styles";
import { THRESHOLDS, TIMEZONES, TRADES } from "@/lib/constants";
import { useActionState, useState } from "react";

export function OnboardingForm({
  defaults,
}: {
  defaults: { template: string; timezone: string; threshold: number };
}) {
  const [state, action] = useActionState(completeOnboarding, {});
  const [name, setName] = useState("");
  const [template, setTemplate] = useState(defaults.template);
  const preview = template.replaceAll("{business}", name.trim() || "your business");

  return (
    <form action={action} className="mt-6 space-y-8">
      {state.error ? <p className="rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">{state.error}</p> : null}

      <section>
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">1 · Your business</p>
        <div className="mt-3 space-y-3">
          <div>
            <label className={labelClass} htmlFor="name">
              Business name
            </label>
            <input id="name" name="name" value={name} onChange={(event) => setName(event.target.value)} required className={fieldClass} />
          </div>
          <fieldset>
            <legend className={labelClass}>Trade</legend>
            <div className="grid grid-cols-2 gap-2">
              {TRADES.map((trade) => (
                <label key={trade.id} className="flex h-12 items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange has-[:checked]:text-white">
                  <input type="radio" name="trade" value={trade.id} defaultChecked={trade.id === "electrician"} className="sr-only" />
                  {trade.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className={labelClass} htmlFor="phone">
              Your cell, for reminders
            </label>
            <input id="phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="512-555-0148" required className={fieldClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="timezone">
              Timezone
            </label>
            <select id="timezone" name="timezone" defaultValue={defaults.timezone} className={fieldClass}>
              {TIMEZONES.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section>
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">2 · The text they get</p>
        <label className={`${labelClass} mt-3`} htmlFor="template">
          Auto-text. Use {"{business}"} for your company name.
        </label>
        <textarea id="template" name="template" value={template} onChange={(event) => setTemplate(event.target.value)} className={areaClass} />
        <div className="mt-3 ml-8 rounded-2xl rounded-br-md bg-ink px-3 py-2 text-sm text-white">{preview}</div>
        <fieldset className="mt-4">
          <legend className={labelClass}>Remind me when a callback has waited</legend>
          <div className="grid grid-cols-3 gap-2">
            {THRESHOLDS.map((minutes) => (
              <label key={minutes} className="flex h-11 items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange has-[:checked]:text-white">
                <input type="radio" name="threshold" value={minutes} defaultChecked={minutes === defaults.threshold} className="sr-only" />
                {minutes < 60 ? `${minutes} min` : `${minutes / 60} hr`}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section>
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">3 · Your Twilio number</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Put this number on the truck and the website, or ask your carrier to forward calls when you do not answer.
          iPhone Call Forwarding sends every call, not only the missed ones. Incoming calls are matched to this number
          so they land on your account only.
        </p>
        <label className={`${labelClass} mt-3`} htmlFor="twilioNumber">
          Twilio number
        </label>
        <input id="twilioNumber" name="twilioNumber" inputMode="tel" placeholder="512-555-0199" className={fieldClass} />
      </section>

      <div className="space-y-2">
        <SubmitButton>Open my callback list</SubmitButton>
        <button type="submit" name="skipTwilio" value="1" className={quietButton}>
          Skip the number for now
        </button>
      </div>
    </form>
  );
}
