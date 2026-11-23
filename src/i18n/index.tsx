import React, { createContext, useContext, useEffect, useState } from 'react';
import fr from './fr';
import ar from './ar';

/*
 * Translations. The English text is the key: t('Add classroom') shows it in
 * the chosen language, falling back to English when a translation is missing.
 * Values go in {braces}: t('{n} rooms', { n: 4 }).
 *
 * Switching language redraws the whole app (see LanguageProvider), so t() can
 * be called anywhere — components, hooks, thunks — without a hook.
 */

export type Lang = 'en' | 'fr' | 'ar';
export type Dictionary = Record<string, string>;

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];

const DICTIONARIES: Record<Lang, Dictionary> = { en: {}, fr, ar };
/** Locale for dates and numbers (ar-TN keeps Western digits, as in Tunisian schools). */
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' };
export const LANGUAGE_KEY = 'language';

const isLang = (value: unknown): value is Lang => value === 'en' || value === 'fr' || value === 'ar';
const saved = (): Lang => {
  try {
    const value = localStorage.getItem(LANGUAGE_KEY);
    return isLang(value) ? value : 'en';
  } catch {
    return 'en';
  }
};

let current: Lang = saved();

export const getLanguage = () => current;
export const locale = () => LOCALES[current];

/** Translate a text into the current language, filling in {values}. */
export const t = (text: string, values?: Record<string, string | number>) => {
  const template = DICTIONARIES[current][text] ?? text;
  return values ? template.replace(/\{(\w+)\}/g, (all, name) => (name in values ? String(values[name]) : all)) : template;
};

/** Singular or plural text for a count: tn(3, '{n} room', '{n} rooms'). */
export const tn = (n: number, one: string, many: string, values?: Record<string, string | number>) =>
  t(n === 1 ? one : many, { n, ...values });

/** A date like "Mon 7 Dec" in the current language. */
export const shortDate = (date: string | Date) =>
  (typeof date === 'string' ? new Date(`${date}T00:00:00`) : date).toLocaleDateString(locale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

/** A date without the weekday, like "7 Dec", in the current language. */
export const dayMonth = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

const applyToDocument = (lang: Lang) => {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
};
applyToDocument(current);

const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({
  lang: current,
  setLang: () => undefined,
});

/** Holds the chosen language; changing it redraws everything below in that language. */
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(current);
  useEffect(() => {
    applyToDocument(lang);
    window.api?.reportLanguage?.(lang); // keeps the window's Language menu ticked right
  }, [lang]);
  // the window's Language menu
  useEffect(() => window.api?.onLanguageMenu?.((next) => isLang(next) && setLang(next)), []);
  const setLang = (next: Lang) => {
    current = next;
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // storage unavailable: the choice lasts until the app closes
    }
    setLangState(next);
  };
  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {/* key: a new language redraws every screen with its texts */}
      <React.Fragment key={lang}>{children}</React.Fragment>
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

/** Language picker (header, sign-in screen, settings). */
export const LanguageSelect: React.FC<{ className?: string }> = ({ className }) => {
  const { lang, setLang } = useLanguage();
  return (
    <select
      aria-label={t('Language')}
      value={lang}
      onChange={(e) => isLang(e.target.value) && setLang(e.target.value)}
      className={className ?? 'border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white text-gray-900'}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
};
