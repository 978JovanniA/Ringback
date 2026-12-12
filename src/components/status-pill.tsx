import { isStatus, STATUS_LABEL } from "@/lib/constants";

export function StatusPill({ status }: { status: string }) {
  const label = isStatus(status) ? STATUS_LABEL[status] : status;
  const tone =
    status === "new"
      ? "bg-amber-soft text-amber"
      : status === "scheduled"
        ? "bg-steel-soft text-steel"
        : status === "lost"
          ? "bg-alarm-soft text-alarm"
          : "bg-moss-soft text-moss";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}
