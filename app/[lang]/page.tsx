import { format } from '@/lib/i18n';
import { getTranslations } from '@/lib/i18n/server';
import { Button } from '@/components/button';
import { getExchange } from '@/lib/actions';
import { Organizer } from '@/components/organizer';
import { DeliveryStatus } from '@/components/delivery-status';
import { PulseAnalytics } from '@/components/pulse-analytics';
import { Eyebrow, sheet } from '@/components/ui';
import {
  Mail,
  ArrowUpRight,
  Sparkles,
  LockKeyhole,
  Check,
  Moon,
  Tag,
} from 'lucide-react';
import Image from 'next/image';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const t = await getTranslations();
  const exchange = await getExchange();
  if (exchange) {
    const sent = exchange.mail.filter((m) => m.sentAt).length;
    return (
      <div className="mx-auto max-w-3xl py-6">
        <PulseAnalytics />
        <div className="mb-8 flex items-center justify-between gap-4 sm:gap-6">
          <div className="min-w-0 flex-1">
            <Eyebrow>{t.exchangeEyebrow}</Eyebrow>
            <h1 className="mt-4 text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              {t.drawn}
            </h1>
            <p className="mt-4 text-sm leading-7 text-muted">{t.drawnIntro}</p>
          </div>
          <div
            className="gift-stage flex size-20 shrink-0 items-center justify-center sm:size-28"
            aria-hidden="true"
          >
            <Image
              src="/gift.svg"
              width={96}
              height={96}
              loading="eager"
              alt=""
              className="gift-float size-16 sm:size-20"
            />
          </div>
        </div>
        <section className={sheet}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium">{t.yourList}</h2>
            <span className="text-xs text-muted">
              {exchange.people.length} {t.peopleUnit}
            </span>
          </div>
          {exchange.people.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 border-b border-line py-4 sm:gap-4"
            >
              <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-soft text-burgundy sm:grid">
                {p.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium">{p.name}</p>
                <p className="mt-1 break-all text-xs text-muted">{p.email}</p>
              </div>
              <div className="flex w-36 shrink-0 flex-wrap justify-end gap-2 text-right text-[11px] leading-4 sm:w-auto sm:max-w-[60%] sm:text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${p.openedAt || p.revision > 0 ? 'bg-gold/10 text-gold' : 'bg-cream text-muted'}`}
                >
                  {p.openedAt || p.revision > 0 ? (
                    <Check aria-hidden="true" className="size-3.5 shrink-0" />
                  ) : (
                    <Moon aria-hidden="true" className="size-3.5 shrink-0" />
                  )}
                  {p.openedAt || p.revision > 0 ? t.opened : t.notOpened}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${p.revision > 0 ? 'bg-gold/10 text-gold' : 'bg-cream text-muted'}`}
                >
                  {p.revision > 0 ? (
                    <Check aria-hidden="true" className="size-3.5 shrink-0" />
                  ) : (
                    <Moon aria-hidden="true" className="size-3.5 shrink-0" />
                  )}
                  {p.revision > 0 ? t.letterSaved : t.letterEmpty}
                </span>
              </div>
            </div>
          ))}
          <div className="mt-6 flex items-center gap-2 text-sm justify-between flex-wrap sm:gap-4 sm:flex-nowrap">
            <div className="flex items-center gap-1.5">
              <Mail className="size-4 shrink-0 text-burgundy" />{' '}
              {format(t.sentCount, { sent, total: exchange.mail.length })}
            </div>
            <div>
              <DeliveryStatus pending={exchange.mail.length - sent} />
            </div>
          </div>
          <p className="mt-5 text-xs leading-6 text-muted">
            {t.organizerCookie}
          </p>
        </section>
      </div>
    );
  }
  return (
    <>
      <PulseAnalytics />
      <section
        aria-label={t.heroLabel}
        className="landing-page flex min-h-[calc(100dvh-4.125rem)] flex-col justify-center"
      >
        <div className="grid items-center gap-4 py-6 sm:py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:py-6">
          <div className="relative z-10">
            <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-.055em] sm:text-5xl lg:text-[40px] xl:text-5xl">
              {t.heroLine1}
              <br />
              {t.heroLine2}
              <br />
              <span className="text-burgundy">{t.heroLine3}</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
              {t.heroIntro}
            </p>
            <Button href="#wasza-lista" className="mt-5">
              {t.organize}{' '}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Button>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted">
              <LockKeyhole className="size-3.5" aria-hidden="true" />{' '}
              {t.noAccount}
            </p>
            <aside className="mt-5 flex max-w-lg items-center gap-4 rounded-2xl border border-line bg-paper p-4 sm:gap-5">
              <div
                className="relative hidden h-20 w-16 shrink-0 sm:block"
                aria-hidden="true"
              >
                <div className="absolute top-1 left-0 flex h-16 w-12 -rotate-12 items-center justify-center rounded-md border border-gold/25 bg-cream text-gold shadow-sm">
                  <Mail className="size-6" strokeWidth={1.25} />
                </div>
                <div className="absolute right-0 bottom-0 flex h-14 w-10 rotate-12 items-center justify-center rounded-md border border-burgundy/15 bg-soft text-burgundy shadow-sm">
                  <Tag className="size-5" strokeWidth={1.25} />
                </div>
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2 py-1 text-[9px] font-semibold tracking-[.14em] text-burgundy">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {t.heroPrintNew}
                </span>
                <h2 className="mt-2 text-sm font-medium tracking-tight">
                  {t.heroPrintTitle}
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  {t.heroPrintIntro}
                </p>
              </div>
            </aside>
          </div>
          <div
            className="gift-stage relative isolate mx-auto flex min-h-80 w-full max-w-md items-center justify-center sm:min-h-96 lg:min-h-[440px]"
            aria-hidden="true"
          >
            <div className="absolute size-64 rounded-full border border-gold/15 sm:size-80" />
            <div className="absolute size-80 rounded-full border border-gold/10 sm:size-96" />
            <span className="absolute top-14 left-16 text-3xl text-gold">
              ✦
            </span>
            <span className="absolute right-10 bottom-24 text-2xl text-burgundy">
              ✧
            </span>
            <span className="absolute top-24 right-12 text-sm text-gold">
              ✦
            </span>
            <Image
              src="/gift.svg"
              width={240}
              height={240}
              priority
              alt=""
              className="gift-float relative z-10 size-48 sm:size-60"
            />
            <div className="absolute top-5 right-1 rotate-6 rounded-xl border border-line bg-white px-4 py-3 text-xs shadow-sm sm:top-9">
              <span className="mr-2 text-burgundy">♥</span> {t.someoneSpecial}
            </div>
            <div className="absolute bottom-7 left-0 -rotate-6 rounded-xl border border-line bg-white px-4 py-3 text-xs shadow-sm sm:bottom-12">
              <span className="mr-2">✉</span> {t.inboxSecret}
            </div>
          </div>
        </div>
      </section>
      <section
        id="wasza-lista"
        aria-labelledby="draw-heading"
        className="rounded-[2rem] bg-[#f0f0f0] px-4 py-9 sm:px-8 sm:py-12 lg:px-12"
      >
        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <Eyebrow>{t.listEyebrow}</Eyebrow>
              <h2
                id="draw-heading"
                className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                {t.whoSanta}
              </h2>
            </div>
            <span className="text-xs text-muted">{t.minimumPeople}</span>
          </div>
          <Organizer
            passwordRequired={Boolean(process.env.ORGANIZER_PASSWORD)}
          />
          <p className="mt-6 text-center text-xs leading-6 text-muted">
            {t.lessGuessing}
            <br />
            {t.everyoneLetter}
          </p>
        </div>
      </section>
    </>
  );
}
