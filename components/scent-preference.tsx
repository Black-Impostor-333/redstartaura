"use client";

import { useState, useSyncExternalStore } from "react";
import {
  STRENGTH_CHOICES,
  TASTE_CHOICES,
  parseScentPreference,
  preferenceSummary,
  scentPreferenceSnapshot,
  subscribeScentPreference,
  writeStoredPreference,
  type ScentPreference,
  type StrengthId,
  type TasteId,
} from "@/lib/scent-preference";

function clientReady() {
  return true;
}

function serverReady() {
  return false;
}

function serverPreference() {
  return null;
}

export function useScentPreference() {
  const ready = useSyncExternalStore(subscribeScentPreference, clientReady, serverReady);
  const raw = useSyncExternalStore(subscribeScentPreference, scentPreferenceSnapshot, serverPreference);
  const preference = (() => {
    try {
      return parseScentPreference(JSON.parse(raw || "null"));
    } catch {
      return null;
    }
  })();
  const [editing, setEditing] = useState(false);

  function save(next: ScentPreference) {
    writeStoredPreference(next);
    setEditing(false);
  }

  const answered = Boolean(preference) && !editing;

  return { ready, preference, editing, setEditing, save, answered };
}

export function ScentPreferenceQuiz({
  preference,
  onSave,
  onCancel,
}: {
  preference: ScentPreference | null;
  onSave: (preference: ScentPreference) => void;
  onCancel?: () => void;
}) {
  const [strength, setStrength] = useState<StrengthId | "">(preference?.strength ?? "");
  const [tastes, setTastes] = useState<TasteId[]>(preference?.tastes ?? []);

  function toggleTaste(id: TasteId) {
    setTastes((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  const canSave = Boolean(strength) && tastes.length > 0;

  return (
    <section id="scent-preference" className="scent-quiz scent-quiz-panel scroll-mt-32 border border-line bg-paper p-5 sm:p-8" aria-labelledby="scent-preference-title">
      <p className="eyebrow text-gold">Before the bottles</p>
      <h2 id="scent-preference-title" className="mt-3 max-w-xl font-serif text-4xl leading-none sm:text-5xl">
        What kind of perfume do you like?
      </h2>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
        Two short answers. Then the house shows the bottles that fit, instead of every option at once.
      </p>

      <fieldset className="mt-8">
        <legend className="text-[11px] uppercase tracking-[0.18em] text-muted">Strength</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {STRENGTH_CHOICES.map((choice) => {
            const active = strength === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                className={`mood-chip ${active ? "is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setStrength(choice.id)}
              >
                {choice.label}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted">
          {STRENGTH_CHOICES.find((choice) => choice.id === strength)?.hint ?? "Mild, or strong."}
        </p>
      </fieldset>

      <fieldset className="mt-8">
        <legend className="text-[11px] uppercase tracking-[0.18em] text-muted">Taste in scent</legend>
        <p className="mt-2 text-sm text-muted">Choose one or more. These follow the families already on the AURA bottles.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TASTE_CHOICES.map((choice) => {
            const active = tastes.includes(choice.id);
            return (
              <button
                key={choice.id}
                type="button"
                className={`mood-chip ${active ? "is-active" : ""}`}
                aria-pressed={active}
                onClick={() => toggleTaste(choice.id)}
              >
                {choice.label}
              </button>
            );
          })}
        </div>
        <ul className="mt-3 space-y-1 text-sm text-muted">
          {TASTE_CHOICES.filter((choice) => tastes.includes(choice.id)).map((choice) => (
            <li key={choice.id}>
              {choice.label}: {choice.hint}
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          className="inline-flex min-h-11 items-center bg-navy px-5 text-[11px] uppercase tracking-[0.22em] text-ice disabled:opacity-40"
          disabled={!canSave}
          onClick={() => {
            if (!strength || !tastes.length) return;
            onSave({ strength, tastes });
          }}
        >
          Show matching perfumes
        </button>
        {onCancel ? (
          <button type="button" className="inline-flex min-h-11 items-center px-2 text-[11px] uppercase tracking-[0.2em] text-muted" onClick={onCancel}>
            Keep current answers
          </button>
        ) : null}
      </div>
    </section>
  );
}

export function ScentPreferenceBar({
  preference,
  onChange,
}: {
  preference: ScentPreference;
  onChange: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-paper px-4 py-3">
      <p className="text-sm text-muted">
        Showing bottles for <span className="text-ink">{preferenceSummary(preference)}</span>
      </p>
      <button type="button" className="text-[11px] uppercase tracking-[0.2em] text-navy underline" onClick={onChange}>
        Change scent answers
      </button>
    </div>
  );
}
