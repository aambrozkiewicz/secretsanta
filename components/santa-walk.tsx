import { useId } from 'react';
import styles from './santa-walk.module.css';

/** Santa walks in place while a repeating landscape and his footprints pass by. */
export function SantaWalk() {
  const trailId = useId();

  return (
    <svg
      viewBox="0 0 480 190"
      className={styles.scene}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={trailId}>
          <rect x="0" y="135" width="245" height="30" />
        </clipPath>
      </defs>

      <g className={styles.landscape}>
        {[0, 480].map((offset) => (
          <g key={offset} transform={`translate(${offset} 0)`}>
            <path
              d="M0 127Q72 30 169 71T338 59Q428 55 480 127Z"
              fill="#f1f6f7"
            />
            <g fill="#cbdcd5">
              <path d="m97 64-17 27h9l-17 27h49l-17-27h9Z" />
              <path d="m382 81-13 21h7l-14 22h40l-14-22h7Z" />
            </g>
            <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
              <path d="m87 83 10-16 10 16m267 15 8-13 8 13" />
            </g>
            <path d="M0 139q80-18 160-4t160-2 160 6v41H0Z" fill="#edf3f5" />
            <path
              d="M17 161q54-9 108-1m239 2q49-6 91-1"
              fill="none"
              stroke="#dce7eb"
              strokeLinecap="round"
            />
            <g fill="#fff" stroke="#dce7eb" strokeWidth=".6">
              <circle cx="62" cy="52" r="2" />
              <circle cx="155" cy="32" r="2.5" />
              <circle cx="241" cy="65" r="2" />
              <circle cx="327" cy="30" r="2.5" />
              <circle cx="419" cy="64" r="2" />
            </g>
          </g>
        ))}
      </g>

      <g clipPath={`url(#${trailId})`}>
        <g className={styles.trail} fill="#aabec8">
          {Array.from({ length: 13 }, (_, index) => (
            <g
              key={index}
              transform={`translate(${-45 + index * 29} ${index % 2 ? 154 : 146}) rotate(${index % 2 ? 14 : -14})`}
            >
              <ellipse rx="6" ry="2.8" />
              <ellipse cx="-8" rx="2" ry="2.3" />
            </g>
          ))}
        </g>
      </g>

      <g className={styles.walker}>
        <ellipse cx="45" cy="149" rx="29" ry="4" fill="#b8cbd3" opacity=".3" />
        <g className={styles.backLeg}>
          <path
            d="m37 119-2 22"
            stroke="#a92f36"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path d="M29 138h13v6h8q5 0 5 6H28Z" fill="#343d3d" />
          <path d="M29 137h13" stroke="#fffdf8" strokeWidth="5" />
        </g>
        <g className={styles.frontLeg}>
          <path
            d="m51 119 2 22"
            stroke="#be363c"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path d="M47 138h13v6h8q5 0 5 6H46Z" fill="#343d3d" />
          <path d="M47 137h13" stroke="#fffdf8" strokeWidth="5" />
        </g>

        <g className={styles.body}>
          <g className={styles.sack}>
            <path
              d="m20 72-7-13 17 3-2 12c33 21 17 48-8 46S-8 88 20 72Z"
              fill="#997039"
            />
            <path
              d="M9 91q-7 15 8 20m2-39 10 2"
              fill="none"
              stroke="#c39b62"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <path
            d="M35 77c-13 5-17 24-14 44h47c3-24-6-42-19-44Z"
            fill="#be363c"
          />
          <path d="M23 109h44v7H23Z" fill="#343d3d" />
          <rect
            x="43"
            y="108"
            width="11"
            height="9"
            rx="1"
            fill="none"
            stroke="#e3be76"
            strokeWidth="3"
          />
          <path
            d="M23 122h43"
            stroke="#fffdf8"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <g className={styles.arm}>
            <path
              d="m52 86 9 16 13-5"
              fill="none"
              stroke="#a92f36"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path d="m70 94 3 7" stroke="#fffdf8" strokeWidth="6" />
            <ellipse
              cx="78"
              cy="96"
              rx="7"
              ry="5"
              fill="#245846"
              transform="rotate(-18 78 96)"
            />
          </g>
          <circle cx="48" cy="62" r="19" fill="#f0c5a5" />
          <path
            d="M31 61c-5 7-2 27 16 34 14-4 22-14 20-27l-11 6-9-3-7 2Z"
            fill="#fffdf8"
          />
          <path
            d="M51 69q6-4 11 1"
            fill="none"
            stroke="#e6e5df"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="58" cy="60" r="1.8" fill="#343d3d" />
          <ellipse cx="66" cy="66" rx="6" ry="4.5" fill="#e8ab91" />
          <path d="M29 52q4-30 26-29l19 17-18-4 9 16Z" fill="#be363c" />
          <path
            d="M30 52q16-6 34 0"
            fill="none"
            stroke="#fffdf8"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="75" cy="40" r="6" fill="#fffdf8" />
        </g>
      </g>
    </svg>
  );
}
