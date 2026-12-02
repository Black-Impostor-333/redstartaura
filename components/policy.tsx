import type { ReactNode } from "react";

export function Policy({ title, lede, children }: { title: string; lede: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="eyebrow text-muted">AURA</p>
      <h1 className="mt-3 font-serif text-6xl leading-none">{title}</h1>
      <p className="mt-5 text-lg leading-8 text-muted">{lede}</p>
      <div className="mt-10 space-y-6 text-sm leading-7">{children}</div>
    </article>
  );
}
