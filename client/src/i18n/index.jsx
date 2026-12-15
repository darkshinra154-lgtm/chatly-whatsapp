import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import ar from './ar.json';
import languages from './languages.json';

const STORAGE_KEY = 'chatly-lang';
const RTL = new Set(Object.entries(languages).filter(([, l]) => l.rtl).map(([code]) => code));

const localeModules = import.meta.glob('../locales/*.json');

/** Mutable module state so plain (non-React) modules such as utils/format.js can call t(). */
let currentDict = ar;
let currentLang = 'ar';
const listeners = new Set();

function toLocaleTag(lang) {
  if (languages[lang]) return lang;
  const base = lang.split('-')[0];
  return Object.keys(languages).find((l) => l.split('-')[0] === base) || 'ar';
}

function detectDeviceLanguage() {
  const candidates = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [];
  for (const c of candidates) {
    if (!c) continue;
    const tag = toLocaleTag(c);
    if (tag === c || Object.keys(languages).some((l) => l.split('-')[0] === tag.split('-')[0])) return tag;
  }
  return 'ar'; // Arabic is the primary language
}

export function t(key, vars) {
  let s = currentDict[key] ?? ar[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function currentLocale() {
  return currentLang;
}

export function availableLanguages() {
  const codes = new Set(['ar', ...Object.keys(localeModules).map((p) => p.match(/([^/]+)\.json$/)?.[1]).filter(Boolean)]);
  return [...codes].sort((a, b) => (a === 'ar' ? -1 : b === 'ar' ? 1 : a.localeCompare(b)));
}

export function languageNativeName(code) {
  return languages[code]?.native || code;
}

async function loadDict(lang) {
  if (lang === 'ar') return ar;
  const loader = localeModules[`../locales/${lang}.json`];
  if (!loader) return ar;
  try {
    const mod = await loader();
    return { ...ar, ...mod.default };
  } catch {
    return ar;
  }
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || detectDeviceLanguage();
    } catch {
      return detectDeviceLanguage();
    }
  });
  const [dict, setDict] = useState(currentDict);

  useEffect(() => {
    let alive = true;
    loadDict(lang).then((d) => {
      if (!alive) return;
      currentDict = d;
      currentLang = lang;
      setDict(d);
      listeners.forEach((fn) => fn());
    });
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
    return () => {
      alive = false;
    };
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (key, vars) => {
        let s = dict[key] ?? ar[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
      },
      dir: RTL.has(lang) ? 'rtl' : 'ltr',
      languages: availableLanguages(),
      nativeName: (code) => languageNativeName(code),
    }),
    [lang, dict]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/** Re-renders the component when the language changes (for plain t() usage). */
export function useT() {
  const { t: translate, lang } = useLanguage();
  return useCallback(translate, [lang]);
}

export { languages as LANGUAGE_CATALOG };
