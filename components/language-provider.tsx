"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY, languageMeta, parseLanguage, type LanguageCode } from "@/lib/i18n/languages";
import { translateText } from "@/lib/i18n/translate";

type LanguageValue = {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (english: string) => string;
};

const LanguageContext = createContext<LanguageValue | null>(null);
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readStoredLanguage(fallback: LanguageCode) {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored) return parseLanguage(stored);
  } catch {
    /* ignore private mode */
  }
  const cookie = document.cookie.match(/(?:^|; )aura\.lang=([^;]+)/)?.[1];
  return parseLanguage(cookie || fallback);
}

function persist(lang: LanguageCode) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    /* ignore quota / private mode */
  }
  document.cookie = `${LANGUAGE_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  const meta = languageMeta(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = meta.dir;
  document.documentElement.dataset.lang = lang;
  emit();
}

export function LanguageProvider({ children, initial = "en" }: { children: ReactNode; initial?: LanguageCode }) {
  const lang = useSyncExternalStore(
    subscribe,
    () => readStoredLanguage(initial),
    () => initial,
  );

  const setLang = useCallback((next: LanguageCode) => {
    persist(next);
  }, []);

  const value = useMemo<LanguageValue>(
    () => ({
      lang,
      setLang,
      t: (english: string) => translateText(lang, english),
    }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("Language context is missing.");
  return value;
}
