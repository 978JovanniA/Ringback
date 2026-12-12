"use client";

import { useFormStatus } from "react-dom";

const variants = {
  primary: "h-12 w-full rounded-2xl bg-orange px-4 text-base font-semibold text-white",
  moss: "h-12 w-full rounded-2xl bg-moss px-4 text-base font-semibold text-white",
  quiet: "h-12 w-full rounded-2xl border border-line bg-card px-4 text-base font-semibold text-ink",
  ink: "h-12 w-full rounded-2xl bg-ink px-4 text-base font-semibold text-white",
  card: "w-full flex-col items-start rounded-2xl border border-line bg-white px-3 py-3 text-left",
} as const;

export function SubmitButton({
  children,
  pendingLabel = "Working…",
  variant = "primary",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: keyof typeof variants;
}) {
  const { pending } = useFormStatus();
  const layout = variant === "card" ? "flex" : "inline-flex items-center justify-center";
  return (
    <button type="submit" disabled={pending} className={`${layout} disabled:opacity-60 ${variants[variant]}`}>
      {pending ? pendingLabel : children}
    </button>
  );
}
