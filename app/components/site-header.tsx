import Link from "next/link";
import { Logo } from "./logo";

const PAGES = [
  { id: "chat", href: "/", label: "Chat" },
  { id: "documents", href: "/documents", label: "Documentos" },
] as const;

// Sem `current` quando a página não está no menu (ex.: /search, só pela URL).
type SiteHeaderProps = { current?: (typeof PAGES)[number]["id"] };

export function SiteHeader({ current }: SiteHeaderProps) {
  return (
    <header className="shrink-0 border-b border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
      <div className="mx-auto flex min-h-16 max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-6">
        <Logo />
        <nav aria-label="Principal" className="flex gap-1">
          {PAGES.map(({ id, href, label }) => (
            <Link
              key={id}
              href={href}
              aria-current={id === current ? "page" : undefined}
              className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-zinc-600 transition-colors hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-800 dark:text-zinc-300 dark:hover:text-emerald-300 dark:focus-visible:outline-emerald-400 dark:aria-[current=page]:bg-zinc-700 dark:aria-[current=page]:text-emerald-300"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
