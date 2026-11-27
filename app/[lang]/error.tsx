'use client';
import { useTranslations } from '@/components/locale-provider';
import { Button } from '@/components/button';
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <>
      <h1 className="text-3xl font-medium">{t.errorHeading}</h1>
      <p className="my-5 text-muted">{t.errorHelp}</p>
      <Button onClick={reset}>{t.tryAgain}</Button>
    </>
  );
}
