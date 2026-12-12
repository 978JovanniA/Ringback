"use client";

import { saveSettings } from "@/actions/business";
import { SubmitButton } from "@/components/submit-button";
import { areaClass, fieldClass, labelClass } from "@/components/styles";
import { THRESHOLDS, TIMEZONES, TRADES } from "@/lib/constants";
import { useActionState, useState } from "react";

export function SettingsForm({
  defaults,
}: {
  defaults: {
    ownerName: string;
    email: string;
    name: string;
    trade: string;
    phone: string;
    timezone: string;
    template: string;
    threshold: number;
    twilioNumber: string;
    plan: string;
  };
}) {
  const [state, action] = useActionState(saveSettings, {});
  const [name, setName] = useState(defaults.name);
  const [template, setTemplate] = useState(defaults.template);
  const preview = template.replaceAll("{business}", name.trim() || "your business");

  return (
    <form action={action} className="mt-4 space-y-4">
      {state.error ? <p className="rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">{state.error}</p> : null}
      {state.ok ? <p className="rounded-2xl bg-moss-soft px-3 py-2 text-sm font-medium text-moss">Saved.</p> : null}
      <p className="text-sm text-muted">
        Plan: {defaults.plan === "trial" ? "Trial" : defaults.plan}. Billing is not turned on, so nothing is charged.
      </p>
      <div>
        <label className={labelClass} htmlFor="ownerName">
          Your name
        </label>
        <input id="ownerName" name="ownerName" defaultValue={defaults.ownerName} className={fieldClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="email">
          Email
        </label>
        <input id="email" value={defaults.email} readOnly className={`${fieldClass} text-muted`} />
      </div>
      <div>
        <label className={labelClass} htmlFor="name">
          Business name
        </label>
        <input id="name" name="name" value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="trade">
          Trade
        </label>
        <select id="trade" name="trade" defaultValue={defaults.trade} className={fieldClass}>
          {TRADES.map((trade) => (
            <option key={trade.id} value={trade.id}>
              {trade.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass} htmlFor="phone">
          Your cell
        </label>
        <input id="phone" name="phone" defaultValue={defaults.phone} inputMode="tel" className={fieldClass} />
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
      <div>
        <label className={labelClass} htmlFor="template">
          Auto-text
        </label>
        <textarea id="template" name="template" value={template} onChange={(event) => setTemplate(event.target.value)} className={areaClass} />
        <p className="mt-2 rounded-2xl bg-ink px-3 py-2 text-sm text-white">{preview}</p>
      </div>
      <fieldset>
        <legend className={labelClass}>Reminder after</legend>
        <div className="grid grid-cols-3 gap-2">
          {THRESHOLDS.map((minutes) => (
            <label
              key={minutes}
              className="flex h-11 items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange has-[:checked]:text-white"
            >
              <input type="radio" name="threshold" value={minutes} defaultChecked={minutes === defaults.threshold} className="sr-only" />
              {minutes < 60 ? `${minutes} min` : `${minutes / 60} hr`}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className={labelClass} htmlFor="twilioNumber">
          Twilio number
        </label>
        <input id="twilioNumber" name="twilioNumber" defaultValue={defaults.twilioNumber} inputMode="tel" className={fieldClass} />
        <p className="mt-1 text-xs text-muted">Leave blank to disconnect. Calls to this number route only to this business.</p>
      </div>
      <SubmitButton>Save settings</SubmitButton>
    </form>
  );
}
