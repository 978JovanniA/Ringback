import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-5 py-16">
      <h1 className="font-serif text-4xl tracking-tight">That page is not here</h1>
      <Link href="/" className="mt-6 inline-block font-semibold text-orange">
        Back to Ringback
      </Link>
    </main>
  );
}
