/** Line icons for the admin area (24px grid, stroke = currentColor). */
const PATHS = {
  home: "M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  megaphone: "M4 10v4h3l7 4V6L7 10H4zm14-2a5 5 0 0 1 0 8M7 14l1.5 5h2.5l-1-4.5",
  layers: "m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5",
  code: "m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",
  gift: "M4 11h16v9H4zM3 7h18v4H3zm9 0v13M12 7S10 3 7.5 3.5 7 7 12 7zm0 0s2-4 4.5-3.5S17 7 12 7z",
  shield: "M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3z",
  bank: "M3 9 12 4l9 5M5 9v9m4.5-9v9m5-9v9M19 9v9M3 20h18",
  clipboard: "M9 4h6v3H9zM8 5H6v16h12V5h-2",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  doc: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5m-5 4h5",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5m8-5v5",
  people: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  laptop: "M5 5h14v10H5zM2 19h20",
  bars: "M5 20v-6m7 6V8m7 12V4",
  question: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.2",
  chat: "M4 5h16v11H9l-5 4V5zm4 5h8m-8 3h5",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2zm4 4h4",
  search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm5-2 4 4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  briefcase: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  trophy: "M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3",
  award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm-3.5 4.5L9 14m6.5 5.5L15 14M8.5 19.5 12 18l3.5 1.5",
  upload: "M12 16V4m-5 5 5-5 5 5M4 20h16",
  external: "M14 4h6v6m0-6-9 9M18 14v6H4V6h6",
  pin: "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  check: "M5 12l5 5 9-10",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6 6 18",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  rocket: "M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2m-1-5 4 4m-1.5-8.5C12 5 16 3 21 3c0 5-2 9-5.5 11.5L12 18l-6-6 3.5-3.5zM15 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  building: "M4 21V4h10v17M14 9h6v12M7 8h4m-4 4h4m-4 4h4M3 21h18",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13",
  userPlus: "M15 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M8.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 8v6m-3-3h6",
  cap: "M3 10l9-4.5L21 10l-9 4.5L3 10zm3.5 2v4.5c0 1.6 2.5 2.5 5.5 2.5s5.5-.9 5.5-2.5V12m3.5-2v5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-9v4m0-7.5h.01",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8z",
  database: "M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zm8 4c0 1.7-3.6 3-8 3s-8-1.3-8-3m16 5c0 1.7-3.6 3-8 3s-8-1.3-8-3M4 5v14M20 5v14",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18",
  cpu: "M7 7h10v10H7zM9 4v3m6-3v3M9 17v3m6-3v3M4 9h3m-3 6h3M17 9h3m-3 6h3",
  grid: "M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z",
};

export function Icon({ name, size = 22, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
