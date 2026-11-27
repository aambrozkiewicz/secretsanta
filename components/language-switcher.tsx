'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { localizedPath } from '@/lib/i18n';
import { useLocale } from './locale-provider';

export function LanguageSwitcher() {
  const pathname = usePathname();
  const locale = useLocale();
  return (
    <nav
      aria-label={locale === 'pl' ? 'Język' : 'Language'}
      className="flex items-center gap-2 text-xs"
    >
      {(['pl', 'en'] as const).map((language) => (
        <Link
          key={language}
          href={localizedPath(pathname, language)}
          hrefLang={language}
          lang={language}
          aria-label={language === 'pl' ? 'Polski' : 'English'}
          aria-current={language === locale ? 'page' : undefined}
          className={`rounded-md px-2 py-1.5 ${language === locale ? 'bg-soft font-semibold text-burgundy' : 'text-muted hover:text-burgundy'}`}
        >
          {language.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
