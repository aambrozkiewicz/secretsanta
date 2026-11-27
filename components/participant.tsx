'use client';
import { useTranslations } from '@/components/locale-provider';
import { format } from '@/lib/i18n';
import { Button } from '@/components/button';
import { useEffect, useId, useState, useTransition } from 'react';
import { Gift, ArrowUpRight, MailOpen, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  markLinkOpened,
  revealRecipient,
  saveWishes,
  type ActionResult,
} from '@/lib/actions';
import { Eyebrow, Feedback, input, sheet } from './ui';
import { GiftLabels } from './gift-labels';
import { SantaWalk } from './santa-walk';
function LetterText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-8 sm:text-base">
      {text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            rel="noreferrer noopener"
            target="_blank"
            className="break-all text-burgundy underline underline-offset-4"
          >
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}
export function Participant({
  token,
  name,
  wishes,
  recipient,
  initialRevealed,
}: {
  token: string;
  name: string;
  wishes: string;
  recipient: { name: string; wishes: string };
  initialRevealed: boolean;
}) {
  const t = useTranslations();
  const tabsId = useId();
  const [tab, setTab] = useState('gift');
  const [revealed, setRevealed] = useState(initialRevealed);
  const [revealResult, setRevealResult] = useState<ActionResult>({});
  const [revealPending, startRevealTransition] = useTransition();
  const [text, setText] = useState(wishes);
  const [result, setResult] = useState<ActionResult>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  useEffect(() => {
    // Record a browser visit, rather than a server render or link preview.
    void markLinkOpened(token).catch(() => {});
  }, [token]);
  return (
    <>
      <h1 className="break-words text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">
        {format(t.greeting, { name })}
      </h1>
      <section
        className="mt-5 mb-6 flex flex-col gap-5 rounded-xl bg-[#f7eee0] p-5 sm:my-8 sm:flex-row sm:items-center sm:justify-between sm:p-7"
        aria-live="polite"
      >
        <div className="flex items-center gap-4">
          <Gift className="size-7 shrink-0 text-gold" aria-hidden="true" />
          <div className="min-w-0">
            {revealed ? (
              <>
                <p className="text-xs text-muted">{t.yourSecret}</p>
                <h2 className="mt-1 break-words text-xl font-medium">
                  {format(t.givingTo, { name: recipient.name })}
                </h2>
              </>
            ) : (
              <>
                <p className="mb-3 text-sm">{t.readyReveal}</p>
              </>
            )}
          </div>
        </div>
        {!revealed && (
          <Button
            disabled={revealPending}
            onClick={() => {
              setRevealResult({});
              startRevealTransition(async () => {
                try {
                  const result = await revealRecipient(token);
                  setRevealResult(result);
                  if (!result.error) setRevealed(true);
                } catch {
                  setRevealResult({ error: t.revealFailed });
                }
              });
            }}
          >
            {revealPending ? t.revealing : t.reveal}
          </Button>
        )}
        {revealed && (
          <Button
            onClick={() => {
              setTab('print');
              document.getElementById(`${tabsId}-print`)?.focus();
            }}
          >
            {t.prepareGiftCard}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Button>
        )}
      </section>
      <Feedback {...revealResult} />
      <div
        role="tablist"
        aria-label={t.participantTabs}
        className="my-6 grid grid-cols-3 gap-1 rounded-xl border border-line bg-paper p-1"
      >
        {[
          { key: 'gift', label: t.tabGift },
          { key: 'letter', label: t.tabLetter },
          { key: 'print', label: t.tabPrint },
        ].map(({ key, label }) => (
          <button
            key={key}
            id={`${tabsId}-${key}`}
            role="tab"
            type="button"
            aria-selected={tab === key}
            aria-controls={`${tabsId}-${key}-panel`}
            disabled={key === 'print' && !revealed}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => setTab(key)}
            onKeyDown={(event) => {
              const keys = revealed
                ? ['gift', 'letter', 'print']
                : ['gift', 'letter'];
              let next: string | undefined;
              if (event.key === 'ArrowRight')
                next = keys[(keys.indexOf(key) + 1) % keys.length];
              if (event.key === 'ArrowLeft')
                next =
                  keys[(keys.indexOf(key) + keys.length - 1) % keys.length];
              if (event.key === 'Home') next = keys[0];
              if (event.key === 'End') next = keys[keys.length - 1];
              if (next) {
                event.preventDefault();
                setTab(next);
                document.getElementById(`${tabsId}-${next}`)?.focus();
              }
            }}
            className={`rounded-lg px-2 py-3 text-xs font-medium transition-colors sm:text-sm ${tab === key ? 'bg-ink text-white' : 'text-muted hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${tabsId}-gift-panel`}
        aria-labelledby={`${tabsId}-gift`}
        hidden={tab !== 'gift'}
      >
        {revealed && (
          <div className="mb-6">
            {recipient.wishes ? (
              <div className="relative mt-7 rounded-xl border border-gold/20 bg-[#fffdf8] p-5 pt-7 shadow-[0_8px_30px_-12px_#99703940] sm:p-7 sm:pt-8">
                <div
                  className="absolute -top-4 right-5 flex size-12 rotate-6 items-center justify-center rounded-xl border-4 border-[#f7eee0] bg-burgundy text-white shadow-sm sm:right-7"
                  aria-hidden="true"
                >
                  <MailOpen className="size-6" strokeWidth={1.5} />
                </div>
                <div className="mb-5 flex items-center gap-2 border-b border-gold/15 pb-4 pr-10 text-gold">
                  <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                  <p className="break-words text-xs font-medium tracking-wide">
                    {format(t.dreamsOf, { name: recipient.name })}
                  </p>
                </div>
                <LetterText text={recipient.wishes} />
                <div
                  className="mt-6 h-1 rounded-full bg-[repeating-linear-gradient(135deg,#be363c_0px,#be363c_8px,transparent_8px,transparent_16px,#997039_16px,#997039_24px,transparent_24px,transparent_32px)] opacity-30"
                  aria-hidden="true"
                />
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-line bg-paper p-5 text-center">
                <SantaWalk />
                <p className="mx-auto max-w-md text-sm leading-6 text-muted">
                  {t.waitingLetter}
                </p>
              </div>
            )}
          </div>
        )}
        {!revealed && (
          <p className="rounded-xl border border-line bg-paper p-5 text-center text-sm leading-6 text-muted">
            {t.recipientLetterLocked}
          </p>
        )}
      </div>
      <div
        role="tabpanel"
        id={`${tabsId}-print-panel`}
        aria-labelledby={`${tabsId}-print`}
        hidden={tab !== 'print'}
      >
        {revealed && <GiftLabels name={recipient.name} />}
      </div>
      <div
        role="tabpanel"
        id={`${tabsId}-letter-panel`}
        aria-labelledby={`${tabsId}-letter`}
        hidden={tab !== 'letter'}
      >
        <section className={sheet}>
          <Eyebrow>{t.letterEyebrow}</Eyebrow>
          <h2 className="mt-3 text-2xl font-medium tracking-tight">
            {t.yourDreams}
          </h2>
          <p className="mt-3 mb-5 text-sm leading-6 text-muted">
            {t.hintSanta}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                try {
                  setResult(await saveWishes(token, text));
                  router.refresh();
                } catch {
                  setResult({
                    error: t.saveFailed,
                  });
                }
              });
            }}
          >
            <label htmlFor="wishes" className="text-xs text-muted">
              {t.wishList}
            </label>
            <textarea
              id="wishes"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={5000}
              required
              rows={6}
              disabled={pending}
              className={input}
              placeholder={t.wishesPlaceholder}
            />
            <p className="mt-2 text-right text-xs text-muted">
              {text.length} / 5000
            </p>
            <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-6 text-muted">
                {t.addLinks}
                <br />
                {t.onlySanta}
              </p>
              <Button type="submit" disabled={pending || !text.trim()}>
                {pending ? t.saving : t.saveLetter}
                <ArrowUpRight className="size-4" />
              </Button>
            </div>
          </form>
          <Feedback {...result} />
          {wishes && (
            <p className="mt-4 text-xs text-muted">{t.editableLetter}</p>
          )}
        </section>
      </div>
      <p className="mt-6 text-center text-xs leading-6 text-muted">
        {t.keepLink}
      </p>
    </>
  );
}
