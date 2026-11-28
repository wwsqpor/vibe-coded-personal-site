import type { ReactNode } from 'react';

/** Standard page opening: serif title, short intro, optional content on the right. */
export function PageIntro({ title, intro, aside }: { title: string; intro: string; aside?: ReactNode }) {
  return (
    <header className="flex flex-col gap-8 pb-14 pt-16 sm:pb-20 sm:pt-24 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-[clamp(2rem,9vw,3.75rem)] font-medium leading-[1.05] tracking-[-0.02em]">{title}</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{intro}</p>
      </div>
      {aside}
    </header>
  );
}

/** Section heading used inside pages. */
export function SectionTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-8 flex items-baseline justify-between gap-6 border-b border-line pb-4">
      <h2 className="text-2xl font-medium tracking-[-0.01em] sm:text-[1.9rem]">{children}</h2>
      {note && <span className="shrink-0 text-sm text-muted">{note}</span>}
    </div>
  );
}

/** The site's mark: an italic serif D in a ring, plus the name. */
export function Wordmark({ onClick }: { onClick?: () => void }) {
  const inner = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-fg/25 font-serif text-lg italic leading-none text-fg transition-colors group-hover:border-accent group-hover:text-accent">
        D
      </span>
      <span className="hidden font-serif text-[1.15rem] font-medium tracking-[-0.01em] text-fg sm:inline">Dmitriy</span>
    </>
  );
  return onClick ? (
    <button onClick={onClick} className="group flex items-center gap-2.5 rounded-full">
      {inner}
    </button>
  ) : (
    <div className="group flex items-center gap-2.5">{inner}</div>
  );
}
