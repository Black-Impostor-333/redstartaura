"use client";

const TENTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function formatRating(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function DecimalStars({
  id,
  value,
  onChange,
  label,
}: {
  id: string;
  value: number | null;
  onChange: (value: number) => void;
  label: string;
}) {
  const shown = value ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="decimal-stars" role="radiogroup" aria-label={label} id={id}>
          {[1, 2, 3, 4, 5].map((star) => (
            <span key={star} className="decimal-star">
              <span className="decimal-star-glyph" aria-hidden="true">
                ★
              </span>
              <span className="decimal-star-fill" style={{ width: `${Math.max(0, Math.min(1, shown - (star - 1))) * 100}%` }} aria-hidden="true">
                ★
              </span>
              {TENTHS.map((tenth) => {
                const rating = Number(((star - 1) + tenth / 10).toFixed(1));
                const selected = value === rating;
                return (
                  <button
                    key={rating}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${formatRating(rating)} out of 5`}
                    className="decimal-star-hit"
                    style={{ left: `${(tenth - 1) * 10}%` }}
                    onClick={() => onChange(rating)}
                  />
                );
              })}
            </span>
          ))}
        </div>
        <p className="text-sm tabular-nums text-muted">{value ? `${formatRating(value)} / 5` : "Tap a star, including tenths such as 4.1, 4.2, or 4.5"}</p>
      </div>
    </div>
  );
}
