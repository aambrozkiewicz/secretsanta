import pl from './pl.json';
import en from './en.json';

export type Locale = 'pl' | 'en';
export type Dictionary = typeof pl;
export const dictionaries: Record<Locale, Dictionary> = { pl, en };

/** Match supported languages in browser preference order, including regional tags. */
export function detectLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage?.trim()) return 'pl';
  const languages = acceptLanguage
    .split(',')
    .map((entry) => {
      const [tag, ...parameters] = entry.trim().toLowerCase().split(';');
      const quality = parameters.find((parameter) =>
        parameter.trim().startsWith('q='),
      );
      const q = quality ? Number(quality.trim().slice(2)) : 1;
      return { language: tag.split('-')[0], q };
    })
    .filter(({ q }) => Number.isFinite(q) && q > 0 && q <= 1)
    .sort((a, b) => b.q - a.q);
  for (const { language } of languages) {
    if (language === 'pl' || language === 'en') return language;
  }
  return 'en';
}

export function storedLocale(locale: string): Locale {
  return locale === 'en' ? 'en' : 'pl';
}

export function format(
  template: string,
  values: Record<string, string | number>,
) {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}

export function isLocale(value: string | undefined): value is Locale {
  return value === 'pl' || value === 'en';
}

export function localeFromPath(pathname: string): Locale | null {
  const segment = pathname.split('/')[1];
  return isLocale(segment) ? segment : null;
}

export function localizedPath(pathname: string, locale: Locale): string {
  const path = localeFromPath(pathname) ? pathname.slice(3) : pathname;
  const localized = `/${locale}${path}`;
  return localized.endsWith('/') ? localized : `${localized}/`;
}
