import type { ReactNode } from "react";

export function PageShell({
  eyebrow,
  title,
  subtitle,
  action,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-5">
        <div>
          {eyebrow && <p className="eyebrow text-muted">{eyebrow}</p>}
          <h1 className="font-display mt-1 text-4xl font-bold sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 text-ink-2">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="divide-y divide-rule border-y border-rule">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-24 items-center gap-4 py-4">
          <div className="size-12 bg-paper-2" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 bg-paper-2" />
            <div className="h-3 w-1/2 bg-paper-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Kept for existing imports. */
export const CardSkeleton = ({ count = 3 }: { count?: number }) => <ListSkeleton rows={count} />;

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-rule-strong px-6 py-14 text-center">
      <p className="font-display text-2xl font-bold">{title}</p>
      {children && <div className="mt-2 text-ink-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="bg-card p-5">
      <p className="eyebrow text-muted">{label}</p>
      <p className="font-display mt-2 text-4xl font-bold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}
