// A simple drawing of a table setting, shown until a real photo is added (see config.ts).
export function HeroArt() {
  return (
    <svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className="size-full text-accent" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="200" cy="300" r="118" />
      <circle cx="200" cy="300" r="82" />
      <path d="M48 230v140M36 230v38a12 12 0 0 0 24 0v-38M354 230c-16 22-16 58 0 70v70" />
      <path d="M160 108h80v30a40 34 0 0 1-80 0zM240 114c28 0 28 30-4 30M140 186h120M185 88c-12-14 12-22 0-38M215 88c-12-14 12-22 0-38" />
    </svg>
  );
}
