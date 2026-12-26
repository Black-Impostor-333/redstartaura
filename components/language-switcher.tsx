"use client";

import { LANGUAGES } from "@/lib/i18n/languages";
import { useLanguage } from "@/components/language-provider";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <label className={`language-switcher ${compact ? "is-compact" : ""}`} data-no-translate="true">
      <span className={compact ? "sr-only" : "language-switcher-label"}>{t("Language")}</span>
      <select
        aria-label={t("Choose a language")}
        value={lang}
        onChange={(event) => setLang(event.target.value as typeof lang)}
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.native}
          </option>
        ))}
      </select>
    </label>
  );
}
