import Link from "next/link";
import {
  comparisonLines,
  comparisonTitle,
  discoverClosing,
  discoverIntro,
  discoverTitle,
  fragranceProfiles,
} from "@/lib/fragrance-profiles";

export function DiscoverAura({ slugs }: { slugs?: string[] }) {
  const profiles = slugs?.length ? fragranceProfiles.filter((profile) => slugs.includes(profile.slug)) : fragranceProfiles;
  if (!profiles.length) return null;
  return (
    <section className="bg-navy text-ice">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="font-serif text-5xl leading-none sm:text-6xl">{discoverTitle}</h2>
        <p className="mt-5 max-w-xl text-lg leading-8 text-silver">{discoverIntro}</p>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {profiles.map((profile) => (
            <Link
              key={profile.slug}
              href={`/product/${profile.slug}`}
              className="block border border-silver/30 bg-ice p-6 text-navy shadow-[0_0_0_1px_rgba(154,123,60,0.12)] transition hover:border-gold"
            >
              <p className="text-[11px] uppercase tracking-[0.2em]">{profile.index}</p>
              <p className="mt-5 text-[11px] tracking-[0.16em] text-muted">{profile.notes}</p>
              <p className="mt-3 font-serif text-3xl leading-tight">{profile.tagline}</p>
              <p className="mt-5 text-[11px] uppercase tracking-[0.16em] text-muted">How much to spray</p>
              <p className="mt-2 text-sm leading-6 text-navy/80">{profile.spray}</p>
            </Link>
          ))}
        </div>
        <div className="mt-16 border-t border-silver/30 pt-12">
          <h3 className="font-serif text-4xl">{comparisonTitle}</h3>
          <ul className="mt-6 space-y-2 text-silver">
            {comparisonLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div className="mt-16 text-center">
          <p className="text-lg text-ice">{discoverClosing[0]}</p>
          <p className="mt-8 font-serif text-5xl">{discoverClosing[1]}</p>
          <p className="mt-4 text-[12px] tracking-[0.42em] text-silver">{discoverClosing[2]}</p>
        </div>
      </div>
    </section>
  );
}
