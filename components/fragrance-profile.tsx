import { fragranceProfile } from "@/lib/fragrance-profiles";

export function FragranceProfile({ slug }: { slug: string }) {
  const profile = fragranceProfile(slug);
  if (!profile) return null;
  return (
    <section className="mt-8 max-w-xl border-t border-line pt-6">
      <p className="text-[11px] tracking-[0.16em] text-muted">{profile.notes}</p>
      <p className="mt-3 font-serif text-2xl">{profile.tagline}</p>
      {profile.paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-4 text-sm leading-6 text-ink/90">
          {paragraph}
        </p>
      ))}
      <p className="mt-4 text-sm leading-6">{profile.love}</p>
      <p className="mt-2 text-sm leading-6">{profile.personality}</p>
      <p className="mt-4 text-[11px] uppercase tracking-[0.16em] text-muted">How much to spray</p>
      <p className="mt-2 text-sm leading-6">{profile.spray}</p>
    </section>
  );
}
