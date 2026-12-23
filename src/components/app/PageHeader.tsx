import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  children,
  note,
}: {
  eyebrow: string;
  title: string;
  note?: string;
  children?: ReactNode;
}) {
  return (
    <header className="no-print mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[28px]">
          {title}
        </h1>
        {note && <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}
