import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** Shared class strings so every button and field looks the same. */
export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-sm bg-sign px-5 py-3 font-medium text-white transition-colors hover:bg-sign-dark disabled:cursor-not-allowed disabled:opacity-50",
  dark:
    "inline-flex items-center justify-center gap-2 rounded-sm bg-ink px-5 py-3 font-medium text-paper transition-colors hover:bg-asphalt-2 disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-sm border border-rule-strong px-5 py-3 font-medium text-ink transition-colors hover:border-ink hover:bg-card",
  mark:
    "inline-flex items-center justify-center gap-2 rounded-sm bg-mark px-5 py-3 font-medium text-ink transition-colors hover:brightness-95",
};

export const field =
  "mt-1.5 w-full rounded-sm border border-rule-strong bg-card px-3 py-2.5 text-ink outline-none placeholder:text-muted/70 focus:border-sign focus:ring-2 focus:ring-sign/15";

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof btn }) {
  return <Link {...props} className={`${btn[variant]} ${className}`} />;
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "go" | "stop" | "mark" | "sign";
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-paper-2 text-ink-2",
    go: "bg-go-tint text-go",
    stop: "bg-stop-tint text-stop",
    mark: "bg-mark-tint text-ink",
    sign: "bg-sign-tint text-sign-dark",
  };
  return (
    <span className={`inline-flex items-center rounded-xs px-2 py-0.5 font-mono text-[0.7rem] font-medium uppercase tracking-wider ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** A notice strip, e.g. "showing demo data". */
export function Notice({ children, tone = "mark" }: { children: ReactNode; tone?: "mark" | "stop" }) {
  const styles =
    tone === "stop"
      ? "border-stop/30 bg-stop-tint text-stop"
      : "border-mark bg-mark-tint text-ink";
  return <div className={`border-l-4 px-4 py-3 text-sm ${styles}`}>{children}</div>;
}
