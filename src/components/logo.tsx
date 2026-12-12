import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight text-ink">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange text-sm font-bold text-white">R</span>
      <span className="text-lg">Ringback</span>
    </Link>
  );
}
