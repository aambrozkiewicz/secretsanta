import { redirect } from 'next/navigation';
import { getExchange } from '@/lib/actions';
import { getLocale, getTranslations } from '@/lib/i18n/server';
import { Organizer } from '@/components/organizer';
import { CreationDecorations } from '@/components/creation-decorations';
import { PulseAnalytics } from '@/components/pulse-analytics';
import { Eyebrow } from '@/components/ui';

export default async function CreatePage() {
  const locale = await getLocale();
  if (await getExchange()) redirect(`/${locale}/`);
  const t = await getTranslations();

  return (
    <div className="create-page">
      <PulseAnalytics />
      <CreationDecorations />
      <section aria-labelledby="draw-heading" className="create-content">
        <div className="mb-8">
          <Eyebrow>{t.listEyebrow}</Eyebrow>
          <h1
            id="draw-heading"
            className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
          >
            {t.whoSanta}
          </h1>
          <p className="mt-4 text-sm text-muted">{t.minimumPeople}</p>
        </div>
        <Organizer passwordRequired={Boolean(process.env.ORGANIZER_PASSWORD)} />
        <p className="mt-7 text-center text-xs leading-6 text-muted">
          {t.lessGuessing}
          <br />
          {t.everyoneLetter}
        </p>
      </section>
    </div>
  );
}
