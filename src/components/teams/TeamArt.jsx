/** Generic illustration per team type (never per team). Decorative. */
export function TeamArt({ type, className }) {
  const common = { className, viewBox: "0 0 200 140", "aria-hidden": true, focusable: "false" };
  if (type === "startup") {
    return (
      <svg {...common}>
        <circle cx="150" cy="40" r="46" fill="#eebac5" opacity="0.6" />
        <path d="M70 105c8-40 35-70 75-80-6 40-36 66-75 80z" fill="#8c1f45" />
        <path d="M70 105c10-12 22-20 36-24" stroke="#f7e5e9" strokeWidth="4" fill="none" />
        <circle cx="118" cy="56" r="9" fill="#f7e5e9" />
        <path d="M70 105 52 92l14-16M70 105l13 18 16-14" fill="#e07d92" />
        <path d="M58 112c-8 4-14 12-16 20 8-2 16-8 20-16z" fill="#eaa4b4" />
        <path d="M160 92l10-6m-4 18 12 0m-18 12 8 8" stroke="#d71841" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === "hackathon") {
    return (
      <svg {...common}>
        <circle cx="50" cy="38" r="36" fill="#eebac5" opacity="0.6" />
        <path d="M72 28h56v26a28 28 0 0 1-56 0z" fill="#8c1f45" />
        <path d="M72 36H56v6a18 18 0 0 0 18 18m54-24h16v6a18 18 0 0 1-18 18" stroke="#8c1f45" strokeWidth="7" fill="none" />
        <path d="M92 82h16v18H92z" fill="#e07d92" />
        <rect x="74" y="100" width="52" height="14" rx="4" fill="#1c1917" />
        <path d="M100 38l5 10 11 1-8 7 2 11-10-6-10 6 2-11-8-7 11-1z" fill="#f7e5e9" />
        <path d="M146 18l8-10m4 22h12m-50-22-4-10" stroke="#d71841" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="160" cy="104" r="40" fill="#eebac5" opacity="0.6" />
      <rect x="34" y="24" width="132" height="84" rx="10" fill="#8c1f45" />
      <rect x="44" y="36" width="112" height="62" rx="4" fill="#f7e5e9" />
      <path d="M72 56l-12 10 12 10m32-20 12 10-12 10M96 50l-10 32" stroke="#d71841" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M20 116h160l-10 12H30z" fill="#1c1917" />
    </svg>
  );
}
