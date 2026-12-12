"use client";

import { snooze } from "@/actions/work";
import { useState } from "react";
import { SubmitButton } from "./submit-button";

const PRESETS = [
  ["30", "30 min"],
  ["60", "1 hour"],
  ["180", "3 hours"],
  ["tomorrow", "Tomorrow 8 AM"],
] as const;

export function SnoozeMenu({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-full items-center justify-center rounded-xl border border-line bg-card text-sm font-semibold"
        aria-expanded={open}
      >
        Snooze
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-44 rounded-2xl border border-line bg-card p-2 shadow-lg">
          {PRESETS.map(([value, label]) => (
            <form key={value} action={snooze} className="mb-1 last:mb-0">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="preset" value={value} />
              <SubmitButton variant="quiet">{label}</SubmitButton>
            </form>
          ))}
        </div>
      ) : null}
    </div>
  );
}
