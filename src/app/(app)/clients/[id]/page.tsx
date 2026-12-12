import { saveClient } from "@/actions/today";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";
import { areaClass, fieldClass, labelClass } from "@/components/styles";
import { getClient } from "@/lib/clients";
import { callerLabel } from "@/lib/callbacks";
import { formatPhone, mapsHref, smsHref, telHref } from "@/lib/phones";
import { requireOnboarded } from "@/lib/session";
import { formatWhen } from "@/lib/time";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOnboarded();
  const client = await getClient(current.user.businessId, id);
  return { title: client?.name ?? "Client" };
}

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await requireOnboarded();
  const business = current.user.business;
  const client = await getClient(business.id, id);
  if (!client) notFound();
  const now = new Date();

  return (
    <div>
      <Link href="/clients" className="text-sm font-semibold text-muted">
        ← Clients
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">{client.name}</h1>
      <p className="text-sm text-muted">{formatPhone(client.phone)}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={telHref(client.phone)} className="flex h-12 items-center justify-center rounded-2xl bg-ink text-base font-semibold text-white">
          Call
        </a>
        <a
          href={smsHref(client.phone)}
          className="flex h-12 items-center justify-center rounded-2xl border border-line bg-card text-base font-semibold"
        >
          Text
        </a>
      </div>
      {client.address ? (
        <a href={mapsHref(client.address)} className="mt-3 block text-sm font-semibold text-orange" target="_blank" rel="noreferrer">
          {client.address}
        </a>
      ) : null}

      <form action={saveClient} className="mt-5 space-y-3">
        <input type="hidden" name="id" value={client.id} />
        <div>
          <label className={labelClass} htmlFor="name">
            Name
          </label>
          <input id="name" name="name" defaultValue={client.name} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="address">
            Address
          </label>
          <input id="address" name="address" defaultValue={client.address} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="notes">
            Notes
          </label>
          <textarea id="notes" name="notes" defaultValue={client.notes} className={areaClass} />
        </div>
        <SubmitButton variant="quiet">Save</SubmitButton>
      </form>

      <section className="mt-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Calls and notes</h2>
        {client.callbacks.length === 0 ? <p className="mt-2 text-sm text-muted">No calls yet.</p> : null}
        <ul className="mt-2 space-y-2">
          {client.callbacks.map((callback) => (
            <li key={callback.id}>
              <Link href={`/queue/${callback.id}`} className="block rounded-2xl border border-line bg-card px-3 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{formatWhen(callback.calledAt, business.timezone, now)}</p>
                  <StatusPill status={callback.status} />
                </div>
                <p className="mt-2 line-clamp-2 text-sm">{callback.transcription || callerLabel(callback)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
