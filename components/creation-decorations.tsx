/** Decorative paper-cut illustrations frame the list without intercepting input. */
export function CreationDecorations() {
  return (
    <div className="creation-decorations" aria-hidden="true">
      <svg className="creation-santa" viewBox="0 0 200 290" focusable="false">
        <ellipse cx="104" cy="273" rx="75" ry="9" fill="#e7e5e4" />
        <path
          d="M48 142 29 113l26-8 12 34c-57 37-50 112-3 114 57 2 57-77-16-111Z"
          fill="#b58a51"
        />
        <path
          d="m32 115 26-6M31 190q-11 28 7 42"
          fill="none"
          stroke="#d5b98b"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="m95 229-7 31H70q-8 0-8 10h40l7-38m18-1 2 29h19q10 0 10 10h-43l-4-36"
          fill="#343d3d"
        />
        <path
          d="M86 132c-28 17-32 62-22 104h88c8-43-1-91-29-105Z"
          fill="#be363c"
        />
        <path d="M65 211h87v12H65Z" fill="#343d3d" />
        <rect
          x="105"
          y="208"
          width="17"
          height="18"
          rx="2"
          fill="none"
          stroke="#e6be72"
          strokeWidth="5"
        />
        <path
          d="M68 237h80"
          stroke="#fffdf8"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="m136 150 23 20 19-34"
          fill="none"
          stroke="#a92f36"
          strokeWidth="19"
          strokeLinecap="round"
        />
        <path d="m170 139 15 7" stroke="#fffdf8" strokeWidth="12" />
        <path d="M175 136c-10-17 4-26 9-13 11-15 22-1 7 18Z" fill="#345c48" />
        <circle cx="109" cy="105" r="35" fill="#f0c5a5" />
        <path
          d="M76 105c-8 30 7 53 33 65 31-12 45-38 32-65l-17 15-15-5-16 6Z"
          fill="#fffdf8"
        />
        <path
          d="M95 122q14-10 28 0"
          fill="none"
          stroke="#e7e5df"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M94 101q3-4 6 0m20 0q3-4 6 0"
          fill="none"
          stroke="#343d3d"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="111" cy="112" rx="9" ry="7" fill="#e8ab91" />
        <path d="M76 87q2-60 44-59l35 34-31-7 16 33Z" fill="#be363c" />
        <path
          d="M77 88q29-10 61 0"
          fill="none"
          stroke="#fffdf8"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <circle cx="155" cy="63" r="12" fill="#fffdf8" />
        <path
          d="m27 44 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm141 168 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"
          fill="#b58a51"
        />
      </svg>
      <svg
        className="creation-presents"
        viewBox="0 0 210 260"
        focusable="false"
      >
        <ellipse cx="110" cy="244" rx="87" ry="10" fill="#e7e5e4" />
        <g transform="rotate(9 145 110)">
          <rect x="104" y="77" width="79" height="93" rx="5" fill="#345c48" />
          <path d="M138 78h12v92h-12Z" fill="#d9c5a0" />
          <rect x="99" y="68" width="89" height="20" rx="4" fill="#47775e" />
          <path d="M139 68h12v20h-12Z" fill="#e9d8b5" />
          <path
            d="M145 68c-51 0-39-42-15-21Zm0 0c48-1 36-43 13-21Z"
            fill="none"
            stroke="#d9c5a0"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>
        <g transform="rotate(-8 76 183)">
          <rect x="24" y="147" width="108" height="91" rx="5" fill="#be363c" />
          <path d="M68 147h18v91H68Z" fill="#e5bd79" />
          <rect x="17" y="134" width="122" height="24" rx="4" fill="#d8585b" />
          <path d="M68 134h18v24H68Z" fill="#f0d09a" />
          <path
            d="M77 135c-59-3-49-48-19-27Zm0 0c59-3 49-48 19-27Z"
            fill="none"
            stroke="#e5bd79"
            strokeWidth="9"
            strokeLinejoin="round"
          />
          <path d="m109 172 13 3-4 23-16-3Z" fill="#fffdf8" />
          <path d="m113 173-15-18" stroke="#fffdf8" strokeWidth="2" />
        </g>
        <path
          d="m34 50 4 10 10 4-10 4-4 10-4-10-10-4 10-4Zm148 135 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"
          fill="#b58a51"
        />
        <circle cx="70" cy="27" r="3" fill="#be363c" />
      </svg>
      <span className="creation-star creation-star--one">✧</span>
      <span className="creation-star creation-star--two">✦</span>
    </div>
  );
}
