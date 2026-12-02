"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-serif text-5xl">Something slipped.</h1>
      <button type="button" onClick={reset} className="mt-6 text-[11px] uppercase tracking-[0.18em]">
        Try again
      </button>
    </div>
  );
}
