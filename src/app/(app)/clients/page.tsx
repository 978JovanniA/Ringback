import { listClients } from "@/lib/clients";
import { formatPhone } from "@/lib/phones";
import { requireOnboarded } from "@/lib/session";
import { formatWait } from "@/lib/time";
import { fieldClass } from "@/components/styles";
import Link from "next/link";

export const metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const current = await requireOnboarded();
  const { q = "" } = await searchParams;
  const clients = await listClients(current.user.businessId, q);
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="mt-1 text-sm text-muted">{clients.length} on this account</p>
        </div>
        <Link href="/clients/new" className="rounded-full bg-ink px-3 py-2 text-sm font-semibold text-white">
          Add
        </Link>
      </div>
      <form className="mt-4 flex gap-2" action="/clients">
        <input name="q" defaultValue={q} placeholder="Name, phone, or address" className={fieldClass} />
        <button type="submit" className="h-12 shrink-0 rounded-2xl border border-line bg-card px-4 text-sm font-semibold">
          Search
        </button>
      </form>
      <ul className="mt-4 space-y-2">
        {clients.length === 0 ? <li className="text-sm text-muted">No clients match.</li> : null}
        {clients.map((client) => {
          const last = client.callbacks[0];
          return (
            <li key={client.id}>
              <Link href={`/clients/${client.id}`} className="block rounded-2xl border border-line bg-card px-3 py-3">
                <p className="font-semibold">{client.name}</p>
                <p className="text-sm text-muted">{formatPhone(client.phone)}</p>
                {client.address ? <p className="mt-1 text-sm text-muted">{client.address}</p> : null}
                <p className="mt-1 text-xs font-semibold text-muted">
                  {last ? `Last call · ${formatWait(last.calledAt)}` : "No calls yet"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
