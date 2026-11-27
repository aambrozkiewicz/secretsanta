import { getLocale, getTranslations } from '@/lib/i18n/server';
import { Button } from '@/components/button';
export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations();
  return (
    <>
      <h1 className="text-3xl font-medium">{t.notFound}</h1>
      <p className="my-5 text-muted">{t.invalidLinkHelp}</p>
      <Button href={`/${locale}/`}>{t.home}</Button>
    </>
  );
}
