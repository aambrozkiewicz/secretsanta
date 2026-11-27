'use client';

import { useId, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Check, Printer, Scissors } from 'lucide-react';
import { useTranslations } from './locale-provider';
import { Button } from './button';
import { Eyebrow, input } from './ui';
import {
  CardFront,
  GiftPage,
  SimpleLabel,
  StapleTag,
  giftDesigns,
  type CardSide,
  type GiftDesign,
} from './gift-artwork';

export function GiftLabels({ name }: { name: string }) {
  const t = useTranslations();
  const id = useId();
  const [design, setDesign] = useState<GiftDesign>('card');
  const [side, setSide] = useState<CardSide>('outside');
  const [message, setMessage] = useState(t.giftDefaultMessage);
  const [printReady, setPrintReady] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printFailed, setPrintFailed] = useState(false);
  const folded = design !== 'staple';
  const titles = {
    card: t.giftDesignCard,
    label: t.giftDesignLabel,
    staple: t.giftDesignStaple,
  };
  const captions = {
    card: t.giftCaptionCard,
    label: t.giftCaptionLabel,
    staple: t.giftCaptionStaple,
  };
  const instructions = {
    card: t.giftInstructionsCard,
    label: t.giftInstructionsLabel,
    staple: t.giftInstructionsStaple,
  };
  const artwork = { name, message, t };

  async function print() {
    setPrinting(true);
    setPrintFailed(false);
    try {
      await document.fonts.ready;
      flushSync(() => setPrintReady(true));
      window.print();
    } catch {
      setPrintFailed(true);
    } finally {
      setPrinting(false);
    }
  }

  return (
    <section className="gift-labels my-8 overflow-hidden rounded-xl border border-line bg-paper">
      <div className="flex items-center gap-4 p-5 sm:p-7">
        <Scissors
          className="size-5 shrink-0 text-burgundy"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-base font-medium">{t.giftTitle}</h2>
          <p className="mt-1 text-xs leading-5 text-muted">{t.giftIntro}</p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="p-5 sm:p-7">
          <fieldset>
            <legend className="mb-4 text-xs font-medium text-muted">
              {t.giftChooseDesign}
            </legend>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {giftDesigns.map((item) => (
                <label
                  key={item}
                  className="gift-design-option relative min-w-0 cursor-pointer"
                >
                  <input
                    type="radio"
                    name={`${id}-design`}
                    value={item}
                    checked={design === item}
                    onChange={() => setDesign(item)}
                    className="peer sr-only"
                  />
                  <span
                    className="gift-design-sample block overflow-hidden rounded-lg border-2 border-transparent peer-checked:border-burgundy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-burgundy"
                    aria-hidden="true"
                  >
                    <span className="gift-design-artwork">
                      {item === 'card' ? (
                        <CardFront t={t} />
                      ) : item === 'label' ? (
                        <SimpleLabel {...artwork} compact />
                      ) : (
                        <span className="gift-staple-sample">
                          <StapleTag {...artwork} compact />
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="mt-2 flex items-start justify-between gap-1 text-[11px] font-medium sm:text-xs">
                    {titles[item]}
                    <span
                      className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border ${design === item ? 'border-burgundy bg-burgundy text-white' : 'border-line'}`}
                    >
                      {design === item && (
                        <Check className="size-2.5" aria-hidden="true" />
                      )}
                    </span>
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 text-muted sm:text-[11px]">
                    {captions[item]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {design === 'card' && (
            <div className="mt-6">
              <label
                htmlFor={`${id}-message`}
                className="text-xs font-medium text-muted"
              >
                {t.giftMessageLabel}
              </label>
              <textarea
                id={`${id}-message`}
                className={input}
                rows={4}
                maxLength={240}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
              <p className="mt-2 text-right text-[11px] text-muted">
                {message.length} / 240
              </p>
            </div>
          )}
        </div>
        <div className="gift-preview-stage border-y border-line p-5 sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Eyebrow>{t.giftPreview}</Eyebrow>
            <span className="text-[11px] text-muted">
              {design === 'card'
                ? t.giftPaperCard
                : design === 'label'
                  ? t.giftPaperLabel
                  : t.giftPaperSingle}
            </span>
          </div>
          {folded && (
            <div
              className="mb-5 flex justify-center gap-1"
              role="group"
              aria-label={t.giftCardSide}
            >
              {(['outside', 'inside'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={side === item}
                  onClick={() => setSide(item)}
                  className={`rounded-full px-4 py-2 text-xs ${side === item ? 'bg-ink text-white' : 'bg-white text-muted hover:text-ink'}`}
                >
                  {item === 'outside' ? t.giftOutside : t.giftInside}
                </button>
              ))}
            </div>
          )}
          <div
            className={`gift-preview gift-preview--${design}`}
            role="img"
            aria-label={`${t.giftPreview}: ${titles[design]}, ${name}${folded ? `, ${side === 'outside' ? t.giftOutside : t.giftInside}` : ''}`}
          >
            <GiftPage design={design} side={side} {...artwork} />
          </div>
          {folded && (
            <p className="mt-3 text-center text-[10px] leading-5 text-muted">
              {design === 'label'
                ? side === 'outside'
                  ? t.giftLabelOutsideHint
                  : t.giftLabelInsideHint
                : side === 'outside'
                  ? t.giftOutsideHint
                  : t.giftInsideHint}
            </p>
          )}
        </div>
        <div className="space-y-4 p-5 sm:p-7">
          <p className="text-xs leading-6 text-ink">{instructions[design]}</p>
          <Button
            onClick={print}
            disabled={printing || (design === 'card' && !message.trim())}
            className="w-full sm:w-auto"
          >
            <Printer className="size-4" aria-hidden="true" />
            {printing ? t.giftPreparing : t.giftPrint}
          </Button>
          <p className="text-xs leading-6 text-muted">{t.giftPrintHint}</p>
          {printFailed && (
            <p role="alert" className="text-sm text-burgundy">
              {t.giftPrintFailed}
            </p>
          )}
        </div>
      </div>
      {printReady &&
        createPortal(
          <div className={`gift-print-root gift-print-root--${design}`}>
            <GiftPage design={design} side="outside" {...artwork} />
            {folded && <GiftPage design={design} side="inside" {...artwork} />}
          </div>,
          document.body,
        )}
    </section>
  );
}
