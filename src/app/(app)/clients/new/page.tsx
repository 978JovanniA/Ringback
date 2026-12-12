import { createCustomer } from "@/actions/work";
import { fieldClass, labelClass, areaClass } from "@/components/styles";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";

export const metadata = { title: "New client" };

export default async function NewClientPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div>
      <Link href="/clients" className="text-sm font-semibold text-muted">
        ← Clients
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">New client</h1>
      {error ? <p className="mt-3 rounded-2xl bg-alarm-soft px-3 py-2 text-sm text-alarm">{error}</p> : null}
      <form action={createCustomer} className="mt-4 space-y-3">
        <div>
          <label className={labelClass} htmlFor="name">
            Name
          </label>
          <input id="name" name="name" required className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="phone">
            Phone
          </label>
          <input id="phone" name="phone" inputMode="tel" required className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="address">
            Address
          </label>
          <input id="address" name="address" className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="notes">
            Notes
          </label>
          <textarea id="notes" name="notes" className={areaClass} />
        </div>
        <SubmitButton>Save client</SubmitButton>
      </form>
    </div>
  );
}
