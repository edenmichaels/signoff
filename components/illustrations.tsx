import type { ReactNode } from "react";

/*
  Small empty-state line drawings in a sign-shop style (B15). Ink lines in the muted colour with one
  orange detail. Decorative only: aria-hidden, no text inside. No fills except currentColor / the
  accent token, so they still work on a dark background later.
*/

const ACCENT = "var(--color-accent)";

function Drawing({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 140 100"
      width={140}
      height={100}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`mx-auto block text-muted ${className}`}
    >
      {children}
    </svg>
  );
}

type Props = { className?: string };

/** An empty A-frame footpath sign: no jobs yet. */
export function EmptyAFrame({ className }: Props) {
  return (
    <Drawing className={className}>
      <path d="M20 92h100" />
      <path d="M70 10 48 90M70 10l22 80" />
      <path d="M53 70h34" />
      <path d="M66 30h8l8 30H58Z" />
      <circle cx="70" cy="10" r="3" stroke={ACCENT} fill={ACCENT} />
    </Drawing>
  );
}

/** A blank roll of vinyl: no materials yet. */
export function EmptyRoll({ className }: Props) {
  return (
    <Drawing className={className}>
      <path d="M20 92h100" />
      <ellipse cx="36" cy="54" rx="12" ry="26" />
      <ellipse cx="36" cy="54" rx="4" ry="9" stroke={ACCENT} />
      <path d="M36 28h56M36 80h56" />
      <path d="M92 28c7 0 12 12 12 26s-5 26-12 26" />
      <path d="M92 80h22" />
    </Drawing>
  );
}

/** A clipboard with a blank sheet: no customers yet. */
export function EmptyClipboard({ className }: Props) {
  return (
    <Drawing className={className}>
      <rect x="44" y="14" width="52" height="78" rx="4" />
      <rect x="58" y="8" width="24" height="12" rx="3" stroke={ACCENT} />
      <path d="M54 36h32M54 48h32M54 60h22" strokeDasharray="2 5" />
    </Drawing>
  );
}

/** A ladder leaning on a wall: no installs, or nothing assigned. */
export function EmptyLadder({ className }: Props) {
  return (
    <Drawing className={className}>
      <path d="M16 92h108" />
      <path d="M96 8v84" />
      <path d="M96 30h24M96 54h24M96 78h24M108 8v22M108 54v24" />
      <path d="M48 92 84 14M62 92 96 18" />
      <path d="M53 80h13M60 64h13M67 48h13M74 32h13" />
      <path d="M86 22h10" stroke={ACCENT} />
    </Drawing>
  );
}

/** A taped parcel: no orders yet. */
export function EmptyBox({ className }: Props) {
  return (
    <Drawing className={className}>
      <path d="M20 92h100" />
      <path d="M40 40 70 28l30 12v44L70 92 40 84Z" />
      <path d="M40 40l30 12 30-12M70 52v40" />
      <path d="M55 34l30 12v10" stroke={ACCENT} />
    </Drawing>
  );
}

/** A small delivery truck: no suppliers yet. */
export function EmptyTruck({ className }: Props) {
  return (
    <Drawing className={className}>
      <path d="M12 92h116" />
      <rect x="18" y="34" width="62" height="44" rx="2" />
      <path d="M80 48h22l14 16v14H80" />
      <path d="M88 52h12l8 10H88Z" />
      <circle cx="38" cy="82" r="8" />
      <circle cx="98" cy="82" r="8" />
      <path d="M30 50h38" stroke={ACCENT} />
    </Drawing>
  );
}
