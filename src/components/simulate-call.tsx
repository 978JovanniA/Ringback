"use client";

import { simulateMissedCall } from "@/actions/work";
import { SIM_PRESETS } from "@/lib/presets";
import { useState } from "react";
import { SubmitButton } from "./submit-button";
import { areaClass, fieldClass, labelClass } from "./styles";

export function SimulateCall() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 w-full rounded-2xl border border-dashed border-orange bg-orange-soft text-sm font-semibold text-orange"
      >
        Simulate a missed call
      </button>
      {open ? (
        <div className="fixed inset-0 z-40">
          <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Close" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[85vh] max-w-lg overflow-y-auto rounded-t-3xl bg-paper px-4 pt-4 pb-8">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
            <h2 className="text-xl font-semibold">Simulate a missed call</h2>
            <p className="mt-1 text-sm text-muted">Logs the call and the auto-text. Nothing is sent to a real phone.</p>
            <div className="mt-4 space-y-2">
              {SIM_PRESETS.map((preset) => (
                <form key={preset.id} action={simulateMissedCall}>
                  <input type="hidden" name="preset" value={preset.id} />
                  <SubmitButton variant="card" pendingLabel="Logging the call…">
                    <span className="block text-base font-semibold">{preset.label}</span>
                    <span className="mt-0.5 block text-sm font-normal text-muted">{preset.detail}</span>
                  </SubmitButton>
                </form>
              ))}
            </div>
            <form action={simulateMissedCall} className="mt-4 space-y-3 border-t border-line pt-4">
              <p className="text-sm font-semibold">Or type one</p>
              <label className={labelClass} htmlFor="sim-phone">
                Phone
              </label>
              <input id="sim-phone" name="phone" inputMode="tel" placeholder="512-555-0100" className={fieldClass} />
              <label className={labelClass} htmlFor="sim-name">
                Name, if you have it
              </label>
              <input id="sim-name" name="name" className={fieldClass} />
              <label className={labelClass} htmlFor="sim-note">
                Voicemail
              </label>
              <textarea id="sim-note" name="transcription" className={areaClass} />
              <label className={labelClass} htmlFor="sim-reply">
                Their text reply
              </label>
              <textarea id="sim-reply" name="reply" className={areaClass} />
              <SubmitButton pendingLabel="Logging the call…">Log this call</SubmitButton>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
