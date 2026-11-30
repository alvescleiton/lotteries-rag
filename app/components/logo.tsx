/** Símbolo: um balão de conversa redondo como uma bola de sorteio. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M20 3a16 16 0 1 1-7.2 30.3L5 36l2.2-8.2A16 16 0 0 1 20 3Z"
        className="fill-emerald-700"
      />
      <circle cx="20" cy="19" r="10" className="fill-white" />
      <path
        d="M16.9 16.6a3.2 3.2 0 1 1 4.7 2.8c-1 .5-1.6 1.1-1.6 2.1"
        className="fill-none stroke-emerald-700"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="24.9" r="1.4" className="fill-emerald-700" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <LogoMark />
      <span className="sr-only leading-tight font-semibold tracking-tight sm:not-sr-only sm:text-lg">
        Tira-dúvidas do Sorte Online
      </span>
    </span>
  );
}
