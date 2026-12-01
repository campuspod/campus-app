/*
 * Original brand illustrations for static marketing areas.
 * They depict no real people or records; record photos only come from uploads.
 */

export function HeroArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 560 420" role="img" aria-labelledby="hero-art-title">
      <title id="hero-art-title">Illustration of students building a small robot together at a workbench</title>
      <defs>
        <linearGradient id="ha-desk" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f1d7cf" />
          <stop offset="1" stopColor="#eac3b9" />
        </linearGradient>
        <linearGradient id="ha-screen" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#362521" />
          <stop offset="1" stopColor="#1c1917" />
        </linearGradient>
      </defs>
      <circle cx="330" cy="190" r="190" fill="#c73c16" />
      <circle cx="330" cy="190" r="150" fill="#7f3520" opacity="0.6" />
      {/* abstract figures */}
      <g>
        <circle cx="200" cy="150" r="42" fill="#362521" />
        <path d="M128 300 C130 230 160 205 200 205 C240 205 270 230 272 300 Z" fill="#40363a" />
        <circle cx="330" cy="128" r="40" fill="#2d1f1b" />
        <path d="M262 300 C264 225 292 190 330 190 C368 190 396 225 398 300 Z" fill="#f4e0db" />
        <circle cx="455" cy="140" r="40" fill="#2a1a1f" />
        <path d="M388 300 C390 230 418 198 455 198 C492 198 520 230 522 300 Z" fill="#5d6f8a" />
        <path d="M400 230 L510 230 M400 255 L512 255 M400 280 L515 280 M425 205 L425 300 M455 200 L455 300 M485 205 L485 300" stroke="#3f4f68" strokeWidth="3" opacity="0.6" />
      </g>
      {/* desk */}
      <rect x="40" y="296" width="520" height="124" fill="url(#ha-desk)" />
      {/* laptop */}
      <g transform="translate(20 236) skewX(-6)">
        <rect x="20" y="0" width="150" height="96" rx="6" fill="url(#ha-screen)" />
        <path d="M70 34 l-16 14 16 14 M120 34 l16 14 -16 14 M104 28 l-16 40" stroke="#ecbdb0" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M20 334 L210 334 L196 350 L6 350 Z" fill="#d0b0a8" />
      {/* robot car */}
      <g transform="translate(270 268)">
        <rect x="0" y="22" width="150" height="40" rx="8" fill="#2b1b20" />
        <rect x="18" y="4" width="96" height="26" rx="5" fill="#3e6b4f" />
        <circle cx="38" cy="17" r="7" fill="#c9d4cf" />
        <circle cx="58" cy="17" r="7" fill="#c9d4cf" />
        <path d="M80 6 C 90 -18, 120 -10, 128 4" stroke="#ecbdb0" strokeWidth="3" fill="none" />
        <path d="M92 8 C 100 -10, 116 -6, 120 6" stroke="#dc846b" strokeWidth="3" fill="none" />
        {[14, 136].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="66" r="22" fill="#2b1b20" />
            <circle cx={cx} cy="66" r="14" fill="#f2c14e" />
            <circle cx={cx} cy="66" r="5" fill="#2b1b20" />
          </g>
        ))}
      </g>
      {/* tools */}
      <rect x="455" y="350" width="70" height="12" rx="6" fill="#f2c14e" />
      <rect x="515" y="352" width="40" height="8" rx="4" fill="#2b1b20" />
    </svg>
  );
}

export function CubeArt({ className }) {
  const cells = [];
  for (let i = 1; i < 4; i += 1) {
    const t = i / 4;
    // front face grid
    cells.push(<line key={`fv${i}`} x1={20 + 100 * t} y1="60" x2={20 + 100 * t} y2="160" />);
    cells.push(<line key={`fh${i}`} x1="20" y1={60 + 100 * t} x2="120" y2={60 + 100 * t} />);
    // top face
    cells.push(<line key={`tv${i}`} x1={20 + 100 * t} y1="60" x2={60 + 100 * t} y2="20" />);
    cells.push(<line key={`th${i}`} x1={20 + 40 * t} y1={60 - 40 * t} x2={120 + 40 * t} y2={60 - 40 * t} />);
    // side face
    cells.push(<line key={`sv${i}`} x1={120 + 40 * t} y1={60 - 40 * t} x2={120 + 40 * t} y2={160 - 40 * t} />);
    cells.push(<line key={`sh${i}`} x1="120" y1={60 + 100 * t} x2="160" y2={20 + 100 * t} />);
  }
  return (
    <svg className={className} viewBox="0 0 180 180" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#e7a997" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M20 60 L60 20 L160 20 L160 120 L120 160 L20 160 Z" />
        <path d="M20 60 L120 60 L160 20 M120 60 L120 160" />
        <g strokeWidth="1.6">{cells}</g>
      </g>
    </svg>
  );
}

/** Three abstract teammate badges — shapes only, no faces of real people. */
export function TeamArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 240 170" aria-hidden="true" focusable="false">
      <circle cx="70" cy="62" r="54" fill="#dc846b" />
      <circle cx="182" cy="58" r="50" fill="#fcf3f5" />
      <circle cx="128" cy="112" r="54" fill="#c73c16" />
      {[
        [70, 62, "#ecbdb0", "#1c1917"],
        [182, 58, "#dc846b", "#ecbdb0"],
        [128, 112, "#ecbdb0", "#f6e7e2"],
      ].map(([cx, cy, head, body]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy - 12} r="16" fill={head} />
          <path d={`M${cx - 28} ${cy + 34} C ${cx - 26} ${cy + 8}, ${cx + 26} ${cy + 8}, ${cx + 28} ${cy + 34} Z`} fill={body} />
        </g>
      ))}
    </svg>
  );
}

export function StarArt({ className }) {
  return (
    <svg className={className} viewBox="0 0 220 210" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="star-a" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f5e3dd" />
          <stop offset="0.55" stopColor="#e9b2a3" />
          <stop offset="1" stopColor="#cd735a" />
        </linearGradient>
        <linearGradient id="star-b" x1="1" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#efd3cb" />
          <stop offset="1" stopColor="#ad543b" />
        </linearGradient>
      </defs>
      <ellipse cx="112" cy="196" rx="78" ry="10" fill="#351106" opacity="0.35" />
      <path d="M110 6 L138 72 L210 78 L155 126 L172 196 L110 158 L48 196 L65 126 L10 78 L82 72 Z" fill="url(#star-a)" />
      <path d="M110 6 L110 112 L210 78 L138 72 Z M110 112 L172 196 L155 126 Z M110 112 L10 78 L65 126 Z" fill="url(#star-b)" opacity="0.55" />
      <g stroke="#ecbdb0" strokeWidth="5" strokeLinecap="round">
        <line x1="186" y1="20" x2="196" y2="6" />
        <line x1="196" y1="36" x2="212" y2="28" />
      </g>
    </svg>
  );
}
