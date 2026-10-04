/** Sonrisa del Joker, decorativa (hereda el color del texto) */
export function JokerSmile({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 40"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
    >
      <path d="M6 8 C 30 40, 90 40, 114 8" />
      <path d="M2 4 L 10 12 M118 4 L 110 12" />
      <path d="M40 24 v6 M60 26 v7 M80 24 v6" strokeWidth="3" />
    </svg>
  )
}
