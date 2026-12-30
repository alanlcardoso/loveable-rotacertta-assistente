export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" className="fill-primary-deep" />
      <path
        d="M17 44c5-13 11-4 15-12s8-11 15-13"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="1 9"
        className="stroke-primary-foreground"
      />
      <circle cx="17" cy="45" r="5" className="fill-primary-foreground" />
      <path
        d="M41 15l10 3-4 9"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary-foreground"
      />
    </svg>
  );
}
