import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { LocaleProvider } from '@/components/locale-provider';
import { getTranslations } from '@/lib/i18n/server';
import Link from 'next/link';
import { LanguageSwitcher } from '@/components/language-switcher';
import '@fontsource/noto-sans/latin-ext-400.css';
import '@fontsource/noto-sans/latin-ext-500.css';
import '@fontsource/noto-sans/latin-ext-600.css';
import '@fontsource/noto-sans/latin-400.css';
import '@fontsource/noto-sans/latin-500.css';
import '@fontsource/noto-sans/latin-600.css';
import '../globals.css';
import Image from 'next/image';
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t.title,
    description: t.description,
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  };
}
export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ lang: string }> }>) {
  const { lang: locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations();
  return (
    <html lang={locale}>
      <body className="min-h-screen font-sans antialiased">
        <LocaleProvider locale={locale}>
          <div className="app-shell mx-auto flex min-h-screen max-w-6xl flex-col">
            <header className="mx-auto mt-3 flex w-[calc(100%-2.5rem)] max-w-3xl flex-wrap items-center justify-between gap-3 py-3 sm:w-[calc(100%-5rem)]">
              <Link
                href={`/${locale}/`}
                className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
              >
                <Image src="/gift.svg" width={30} height={30} alt="" />
                Secret Santa
              </Link>
              <div className="flex flex-wrap items-center gap-4">
                <span className="hidden text-xs text-muted sm:inline">
                  {t.tagline}
                </span>
                <LanguageSwitcher />
              </div>
            </header>
            <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-10 sm:py-10">
              {children}
            </main>
            {/* <footer className="flex flex-wrap justify-center gap-3 border-t border-line px-6 py-5 text-xs text-muted sm:px-10">
            <span>Z odrobiną świątecznej magii.</span>
          </footer> */}
          </div>
        </LocaleProvider>
      </body>
    </html>
  );
}
