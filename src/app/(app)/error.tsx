"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-10">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">This page did not load. Your calls are still saved.</p>
      <button type="button" onClick={() => reset()} className="mt-4 h-11 rounded-2xl bg-ink px-4 text-sm font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
