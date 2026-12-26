import { classNames } from "@/lib/format";

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={classNames("h-8 w-8", className)} aria-hidden="true">
      <path d="M32 5 L56 54 H45.5 L32 23.5 L18.5 54 H8 Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" />
      <path d="M32 18.5 L44.5 50 H38.2 L32 34.5 L25.8 50 H19.5 Z" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className, mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={classNames("inline-flex items-center gap-2.5", className)} data-no-translate="true">
      {mark ? <Mark className="h-7 w-7" /> : null}
      <span className="text-[15px] font-medium tracking-[0.42em]">AURA</span>
    </span>
  );
}
