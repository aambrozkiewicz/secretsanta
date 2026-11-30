'use client';
import { useLocale, useTranslations } from '@/components/locale-provider';
import { format } from '@/lib/i18n';
import { Button } from '@/components/button';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Plus, X } from 'lucide-react';
import { createExchange, type ActionResult } from '@/lib/actions';
import { trackEvent } from '@/lib/analytics';
import { Feedback, input, sheet } from './ui';
type Person = { name: string; email: string };
export function Organizer({ passwordRequired }: { passwordRequired: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [people, setPeople] = useState<Person[]>([]);
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name')).trim(),
      email = String(data.get('email')).trim().toLowerCase();
    if (!name) {
      setResult({ error: t.nameRequired });
      return;
    }
    if (people.some((p) => p.email === email)) {
      setResult({ error: t.duplicateEmail });
      return;
    }
    setPeople([...people, { name, email }]);
    trackEvent('participant_added', { participant_count: people.length + 1 });
    setResult({});
    setConfirming(false);
    form.reset();
    form.querySelector('input')?.focus();
  }
  function draw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    trackEvent('draw_submitted', { participant_count: people.length });
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const response = await createExchange(
          people,
          String(data.get('password') || ''),
        );
        setResult(response);
        if (response.success) router.push(`/${locale}/`);
      } catch {
        setResult({
          error: t.drawFailed,
        });
      }
    });
  }
  return (
    <section className={sheet}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-medium">{t.yourList}</h2>
        <span className="text-xs text-muted">
          {people.length} / 50 {t.peopleUnit}
        </span>
      </div>
      {!people.length && (
        <p className="border-b border-line py-5 text-sm text-muted">
          {t.emptyList}
        </p>
      )}
      {people.map((p) => (
        <div
          key={p.email}
          className="flex flex-wrap items-center gap-3 border-b border-line py-3"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-burgundy">
            {p.name[0]}
          </span>
          <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <p className="break-words text-sm">{p.name}</p>
            <p className="break-all text-xs text-muted">{p.email}</p>
          </div>
          <Button
            disabled={pending}
            type="button"
            aria-label={format(t.remove, { name: p.name })}
            iconOnly
            onClick={() => {
              setPeople(people.filter((x) => x.email !== p.email));
              setConfirming(false);
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      ))}
      {people.length < 50 && (
        <form
          onSubmit={add}
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
        >
          <label className="text-xs text-muted">
            {t.name}
            <input
              name="name"
              placeholder={t.namePlaceholder}
              maxLength={60}
              required
              disabled={pending}
              className={input}
              autoComplete="given-name"
            />
          </label>
          <label className="text-xs text-muted">
            {t.email}
            <input
              name="email"
              type="email"
              placeholder="ola@example.com"
              maxLength={254}
              required
              disabled={pending}
              className={input}
              autoComplete="email"
            />
          </label>
          <Button type="submit" disabled={pending}>
            {t.add} <Plus className="size-4" />
          </Button>
        </form>
      )}
      <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-6 text-muted">
          {t.privateLink}
          <br />
          {t.noSelf}
        </p>
        <Button
          type="button"
          disabled={people.length < 2 || pending}

          onClick={() => {
            setConfirming(true);
            setResult({});
          }}
        >
          {t.continueDraw} <ArrowUpRight className="size-4" />
        </Button>
      </div>
      {confirming && (
        <form onSubmit={draw} className="mt-6 rounded-lg bg-cream p-5">
          <h3 className="font-medium">{t.completeList}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            {format(t.drawConfirmation, { count: people.length })}
          </p>
          {passwordRequired && (
            <label className="mt-4 block text-xs text-muted">
              {t.password}
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
                className={input}
                disabled={pending}
              />
            </label>
          )}
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              required
              className="mt-1 accent-burgundy"
              disabled={pending}
            />
            {t.confirmList}
          </label>
          <Button
            type="submit"
            className="mt-5 w-full sm:w-auto"
            disabled={pending}
          >
            {pending ? t.drawing : t.drawAndSend}
            <ArrowUpRight className="size-4" />
          </Button>
        </form>
      )}
      <Feedback {...result} />
    </section>
  );
}
