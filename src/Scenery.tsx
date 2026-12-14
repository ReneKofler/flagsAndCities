export function Scenery() {
  return <div className="scenery" aria-hidden="true">
    <i className="cloud c1"/><i className="cloud c2"/><i className="cloud c3"/>
    <i className="cloud c4"/><i className="cloud c5"/><i className="cloud c6"/>
    <svg className="plane" width="370" height="152" viewBox="0 0 370 152" fill="none">
      <path d="M-5 38C61 62 100 149 194 114C254 92 214 48 183 74C153 101 211 148 303 55" stroke="#81bbf7" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 10"/>
      <g transform="translate(277 12) rotate(-8 44 31)" strokeLinejoin="round">
        <path d="M2 17 89 0 48 65 34 39Z" fill="#489aff"/>
        <path d="M34 39 28 57 89 0Z" fill="#115dc1"/>
        <path d="M2 17 89 0 30 29Z" fill="#78b8ff"/>
        <path d="M30 29 28 57 38 38 89 0Z" fill="#d4ecff"/>
        <path d="M38 38 89 0 48 65Z" fill="#2581f4"/>
      </g>
    </svg>
    <svg className="balloon" width="80" height="105" viewBox="0 0 80 105">
      <defs>
        <linearGradient id="warm" x2="1" y2="0.6"><stop stopColor="#ffae51"/><stop offset=".5" stopColor="#ff7655"/><stop offset="1" stopColor="#e54449"/></linearGradient>
        <linearGradient id="silk" x2="1" y2="0.6"><stop stopColor="#fff"/><stop offset=".6" stopColor="#fff9dc"/><stop offset="1" stopColor="#ffce88"/></linearGradient>
      </defs>
      <path d="M29 73l5 17h12l5-17" stroke="#905a42" strokeWidth="2" fill="none"/>
      <path d="M29 77C17 63 3 52 3 36a37 35 0 0 1 74 0c0 16-14 27-26 41Z" fill="url(#warm)"/>
      <path d="M33 77C12 43 11 8 39 1c-12 9-9 49-2 76Zm14 0C68 43 69 8 41 1c12 9 9 49 2 76Z" fill="url(#silk)"/>
      <rect x="28" y="74" width="24" height="6" rx="3" fill="#e65538"/>
      <path d="M31 88h18l-2 11q0 3-3 3h-8q-3 0-3-3Z" fill="#b77237"/>
      <rect x="30" y="87" width="20" height="5" rx="2" fill="#e79a42"/>
    </svg>
  </div>
}

export function Sparkles() {
  return <svg className="sparkles" viewBox="0 0 320 150" fill="white" aria-hidden="true">
    <path d="M47 36q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11Z"/>
    <path d="M264 85q1 13 12 14-11 1-12 14-1-13-12-14 11-1 12-14Z"/>
    <circle cx="67" cy="106" r="4"/><circle cx="280" cy="60" r="3"/>
    <circle cx="247" cy="38" r="5" opacity=".65"/><circle cx="30" cy="88" r="2.5"/>
  </svg>
}
