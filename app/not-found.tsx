import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="eyebrow text-muted">404</p>
      <h1 className="mt-3 font-serif text-6xl">This page has left the room.</h1>
      <Link href="/shop" className="mt-8 inline-flex min-h-11 items-center bg-navy px-5 text-[11px] uppercase tracking-[0.22em] text-ice">
        Explore the collection
      </Link>
    </div>
  );
}
