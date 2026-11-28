import type { MonsterPattern } from "../lab/types";

export function MonsterPortrait({ pattern }: { pattern: MonsterPattern }) {
  const common = {
    width: 46,
    height: 46,
    viewBox: "0 0 46 46",
    "aria-hidden": true,
  } as const;

  let art;
  switch (pattern) {
    case "Fully fabricated":
      art = (
        <svg {...common}>
          <path d="M13 12h20v25H13z" fill="#6fa78f" stroke="currentColor" strokeWidth="1.8" />
          <path d="M15 12V8m5 4V7m11 5V8M9 22h4m20 0h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="19" cy="21" r="2" fill="currentColor" /><circle cx="28" cy="21" r="2" fill="currentColor" />
          <path d="M18 29h11m-8-3 5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
      break;
    case "Ring":
      art = (
        <svg {...common}>
          <path d="M8 18h30L27 5H17z" fill="#8b7bb0" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 18h20v5H14z" fill="#e8762c" stroke="currentColor" strokeWidth="1.5" />
          <path d="M15 24q8 15 16 0" fill="#d6b08a" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="20" cy="28" r="1.7" fill="currentColor" /><circle cx="27" cy="28" r="1.7" fill="currentColor" />
          <path d="M21 34q3 2 6 0" stroke="currentColor" fill="none" strokeWidth="1.4" />
        </svg>
      );
      break;
    case "Piggyback":
      art = (
        <svg {...common}>
          <circle cx="23" cy="13" r="8" fill="#efe7d6" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="20" cy="12" r="1.8" fill="currentColor" /><circle cx="26" cy="12" r="1.8" fill="currentColor" />
          <path d="M21 17h4M23 21v18M14 25h18M17 29h12M18 34h10M23 39l-7 4m7-4 7 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
      break;
    case "Aged then bust-out":
      art = (
        <svg {...common}>
          <path d="M14 7h18l4 8-3 25H13l-3-25z" fill="#ddd2bd" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 13l22 4-22 4 21 4-20 5 19 4" stroke="#a89b86" strokeWidth="2" fill="none" />
          <circle cx="20" cy="20" r="1.7" fill="currentColor" /><circle cx="27" cy="21" r="1.7" fill="currentColor" />
        </svg>
      );
      break;
    case "Manipulated twin":
      art = (
        <svg {...common}>
          <circle cx="18" cy="22" r="11" fill="#b9d9d1" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="29" cy="22" r="11" fill="#d5cae7" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="15" cy="20" r="1.6" fill="currentColor" /><circle cx="21" cy="20" r="1.6" fill="currentColor" />
          <circle cx="26" cy="20" r="1.6" fill="currentColor" /><circle cx="32" cy="20" r="1.6" fill="currentColor" />
          <path d="M15 27h6m5 0h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
      break;
    default:
      art = (
        <svg {...common}>
          <path d="M10 39V22a13 13 0 0 1 26 0v17l-5-4-4 4-4-4-4 4-4-4z" fill="#efe7d6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="19" cy="22" r="2" fill="currentColor" /><circle cx="28" cy="22" r="2" fill="currentColor" />
          <path d="M20 29q3 3 6 0" stroke="currentColor" fill="none" strokeWidth="1.5" />
        </svg>
      );
  }

  return (
    <span className="monster-portrait" role="img" aria-label={`${pattern} monster`}>
      {art}
    </span>
  );
}
