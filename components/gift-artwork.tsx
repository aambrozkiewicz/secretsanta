import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { Dictionary } from '@/lib/i18n';

export const giftDesigns = ['card', 'label', 'staple'] as const;
export type GiftDesign = (typeof giftDesigns)[number];
export type CardSide = 'outside' | 'inside';
type ArtworkProps = { name: string; message: string; t: Dictionary };

function FittedCopy({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const copy = ref.current;
    if (!copy) return;
    let cancelled = false;
    function fit() {
      if (!copy || cancelled) return;
      const available = copy.clientHeight;
      if (!available) return;
      let scale = 1;
      for (let attempt = 0; attempt < 8; attempt++) {
        copy.style.setProperty('--gift-copy-scale', String(scale));
        const first = copy.firstElementChild?.getBoundingClientRect();
        const last = copy.lastElementChild?.getBoundingClientRect();
        if (!first || !last) break;
        const used = last.bottom - first.top;
        if (used <= available + 0.5) break;
        scale *= Math.min(0.95, available / used);
      }
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(copy);
    void document.fonts.ready.then(fit);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [children]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

function Star({ x, y, size = 8 }: { x: number; y: number; size?: number }) {
  return (
    <path
      d={`M${x} ${y - size}q0 ${size} ${size} ${size}q-${size} 0-${size} ${size}q0-${size}-${size}-${size}q${size} 0 ${size}-${size}Z`}
      fill="currentColor"
    />
  );
}

/** Original vector artwork keeps both the full-size card and reduced labels crisp. */
function ChristmasTree() {
  return (
    <svg
      viewBox="0 0 300 300"
      fill="none"
      aria-hidden="true"
      className="gift-tree"
    >
      <g color="#b28b4b">
        <Star x={150} y={24} size={13} />
        <Star x={54} y={92} size={5} />
        <Star x={248} y={164} size={7} />
        <Star x={74} y={212} size={4} />
      </g>
      <path d="M146 235h9v38h-9z" fill="#9a7452" />
      <path
        d="M150 44c-9 28-29 41-49 57l21-1c-17 28-34 46-55 61l30-3c-14 28-33 53-56 73 61 21 157 22 218 0-25-20-43-44-58-73l31 3c-22-17-42-38-55-61l23 1c-23-18-39-37-50-57Z"
        fill="#245846"
      />
      <path
        d="M150 45c-2 52-2 120 0 200 38 1 77-4 109-14-25-20-43-44-58-73l31 3c-22-17-42-38-55-61l23 1c-23-18-39-37-50-57Z"
        fill="#194535"
      />
      <g stroke="#c7d4b8" strokeWidth="1.3" strokeLinecap="round" opacity=".65">
        <path d="m144 81-18 15m16 9-31 24m31 2-41 32m41 2-56 43m68-120 17 13m-16 9 31 25m-30 1 43 32m-42 2 54 41" />
      </g>
      <path
        d="M124 94q29 24 55 30m-80 30q49 38 114 39"
        stroke="#dfc896"
        strokeWidth="2"
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      <g fill="#bd4250">
        <circle cx="139" cy="119" r="7" />
        <circle cx="179" cy="158" r="9" />
        <circle cx="109" cy="205" r="8" />
        <circle cx="205" cy="225" r="6" />
      </g>
      <g fill="#ead6ac">
        <circle cx="164" cy="91" r="4" />
        <circle cx="117" cy="156" r="5" />
        <circle cx="154" cy="211" r="6" />
      </g>
      <path d="M126 278h49" stroke="#b28b4b" strokeWidth="1.2" />
      <g transform="translate(62 240)">
        <path d="M0 9h34v28H0z" fill="#bf4650" />
        <path d="M14 9h5v28h-5zM-2 7h38v6H-2z" fill="#e5cfa7" />
        <path
          d="M17 8C-5 8 5-12 17 8c22 0 12-20 0 0Z"
          stroke="#bf4650"
          strokeWidth="2"
        />
      </g>
      <g transform="translate(205 254)">
        <path d="M0 6h25v23H0z" fill="#d9c69c" />
        <path d="M10 6h4v23h-4zM-2 4h29v5H-2z" fill="#426d56" />
        <path
          d="M12 5C-4 4 3-9 12 5c16 0 9-14 0 0Z"
          stroke="#426d56"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

function Bow({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`gift-bow ${className}`}
      viewBox="-12 -18 124 100"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M49 30C-13-12 6-14 46 20 76-15 115-3 52 31M44 29C34 44 23 52 12 56l3-13-12 1c16-6 27-12 36-21M55 28c7 12 15 25 29 30l-14 1-2 11C55 57 51 43 50 34" />
        <ellipse cx="49" cy="27" rx="6" ry="7" />
      </g>
    </svg>
  );
}

function Name({ name }: { name: string }) {
  const length = Array.from(name).length;
  const size = length > 48 ? 8 : length > 28 ? 10 : length > 18 ? 13 : 18;
  return (
    <p
      className="gift-recipient"
      style={{ '--gift-name-size': `${size}cqw` } as CSSProperties}
    >
      {name}
    </p>
  );
}

export function CardFront({ t }: { t: Dictionary }) {
  return (
    <div className="gift-card-panel gift-card-front">
      <p className="gift-card-eyebrow">{t.giftFrontEyebrow}</p>
      <ChristmasTree />
      <p className="gift-front-title">{t.giftFrontTitle}</p>
      <p className="gift-front-footer">
        {t.giftFrontFooter}
        <br />
        {t.giftEdition}
      </p>
    </div>
  );
}

export function CardSpread({
  side,
  name,
  message,
  t,
}: ArtworkProps & { side: CardSide }) {
  return (
    <div className={`gift-card-spread gift-card-spread--${side}`}>
      {side === 'outside' ? (
        <>
          <div className="gift-card-panel gift-card-back">
            <div className="gift-back-colophon">
              <Bow />
              <p>Secret Santa</p>
              <p>
                {t.giftBackNote}
                <br />
                {t.giftEdition}
              </p>
            </div>
          </div>
          <CardFront t={t} />
        </>
      ) : (
        <>
          <div className="gift-card-panel gift-card-inner-left">
            <Bow />
          </div>
          <div className="gift-card-panel gift-card-inscription">
            <FittedCopy className="gift-inscription-copy">
              <p className="gift-artwork-eyebrow">{t.giftFor}</p>
              <Name name={name} />
              <span className="gift-small-rule" />
              <p className="gift-card-message">{message}</p>
              <p className="gift-card-signature">{t.giftFrom}</p>
            </FittedCopy>
          </div>
        </>
      )}
      <span className="gift-fold-guide" aria-hidden="true" />
    </div>
  );
}

function LabelHole({ t }: { t: Dictionary }) {
  return (
    <span className="gift-label-hole" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <circle
          cx="12"
          cy="12"
          r="11"
          stroke="currentColor"
          strokeDasharray="2 2"
        />
        <path d="M8 12h8m-4-4v8" stroke="currentColor" />
      </svg>
      <span className="gift-label-hole-note">{t.giftHoleMark}</span>
    </span>
  );
}

function LabelCover({
  t,
  compact = false,
}: {
  t: Dictionary;
  compact?: boolean;
}) {
  return (
    <div
      className={`gift-label-cover${compact ? ' gift-label-cover--compact' : ''}`}
    >
      {compact && <span className="gift-label-frame" aria-hidden="true" />}
      <LabelHole t={t} />
      <Bow />
      <p className="gift-label-cover-title">
        Secret
        <br />
        Santa
      </p>
      <p className="gift-label-greeting">
        {t.giftGreeting}
        <br />
        <span className="gift-edition">{t.giftEdition}</span>
      </p>
    </div>
  );
}

export function SimpleLabel({
  name,
  t,
  compact = false,
  side = 'outside',
}: Pick<ArtworkProps, 'name' | 't'> & { compact?: boolean; side?: CardSide }) {
  if (compact) return <LabelCover t={t} compact />;
  const inscription = (
    <div className="gift-simple-label">
      <LabelHole t={t} />
      <Bow />
      <FittedCopy className="gift-label-copy">
        <p className="gift-artwork-eyebrow">{t.giftFor}</p>
        <Name name={name} />
        <span className="gift-small-rule" />
        <p className="gift-label-signature">{t.giftFrom}</p>
      </FittedCopy>
      <p className="gift-label-greeting">
        {t.giftGreeting}
        <br />
        <span className="gift-edition">{t.giftEdition}</span>
      </p>
    </div>
  );
  return (
    <div className="gift-label-spread">
      <div className="gift-label-panels">
        <div className="gift-label-back">
          <LabelHole t={t} />
          {side === 'outside' ? (
            <div className="gift-back-colophon">
              <Bow />
              <p>Secret Santa</p>
              <p>
                {t.giftBackNote}
                <br />
                {t.giftEdition}
              </p>
            </div>
          ) : (
            <Bow className="gift-label-inner-bow" />
          )}
        </div>
        {side === 'outside' ? <LabelCover t={t} /> : inscription}
        <span className="gift-fold-guide" aria-hidden="true" />
      </div>
      <span className="gift-label-frame" aria-hidden="true" />
    </div>
  );
}

export function StapleTag({
  name,
  t,
  compact = false,
}: Pick<ArtworkProps, 'name' | 't'> & { compact?: boolean }) {
  return (
    <div
      className={`gift-staple-tag${compact ? ' gift-staple-tag--compact' : ''}`}
    >
      <svg
        className="gift-staple-outline"
        viewBox={compact ? '0 79 220 297' : '0 0 220 510'}
        fill="none"
        aria-hidden="true"
      >
        <path
          d={
            compact
              ? 'M5 80h210v295H5Z'
              : 'M170 80V5h35v75h10v295h-10v130h-35V375H5V80Z'
          }
          fill="#fff"
          stroke="#7e877d"
          strokeWidth=".8"
        />
        <path
          d="M5 255h210"
          stroke="#7e877d"
          strokeWidth=".8"
          strokeDasharray="3 3"
        />
        {!compact && (
          <>
            <path
              d="M177 464h21m-21-3v6m21-6v6"
              stroke="#9b3440"
              strokeWidth="1.2"
            />
            <path d="M177 46h21" stroke="#9b3440" strokeWidth="1.2" />
            <path d="M177 43v6m21-6v6" stroke="#9b3440" strokeWidth=".8" />
          </>
        )}
        <g stroke="#b7444b" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M96 301h28v23H96z" fill="#fcf1ed" />
          <path d="M93 296h34v6H93z" fill="#fcf1ed" />
          <path d="M107 296h6v28h-6z" fill="#b7444b" />
          <path d="M110 295c-24 0-17-19-5-9l5 9c24 0 17-19 5-9Z" />
        </g>
      </svg>
      <p className="gift-staple-edition">{t.giftEdition}</p>
      {!compact && <p className="gift-staple-mark">{t.giftStapleMark}</p>}
      <FittedCopy className="gift-staple-copy">
        <p className="gift-artwork-eyebrow">{t.giftFor}</p>
        <Name name={name} />
        <p className="gift-label-signature">{t.giftFrom}</p>
      </FittedCopy>
      <p className="gift-staple-greeting">{t.giftGreeting}</p>
    </div>
  );
}

export function GiftPage({
  design,
  side = 'outside',
  ...props
}: ArtworkProps & { design: GiftDesign; side?: CardSide }) {
  return (
    <div className={`gift-paper gift-paper--${design}`}>
      {design === 'card' ? (
        <CardSpread side={side} {...props} />
      ) : design === 'label' ? (
        <div className="gift-label-placement">
          <SimpleLabel side={side} {...props} />
        </div>
      ) : (
        <div className="gift-staple-placement">
          <StapleTag {...props} />
        </div>
      )}
    </div>
  );
}
