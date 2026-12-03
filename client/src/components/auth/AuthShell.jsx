import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "../ui/ThemeToggle";

/** Shared chrome for sign-in and sign-up: quiet, centered, editorial. */
export function AuthShell({ eyebrow, title, description, footer, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased selection:bg-foreground/15">
      <header className="flex h-16 items-center justify-between px-6">
        <Link to="/" className="text-[13px] font-semibold tracking-[0.18em] text-foreground">
          CONCLUDE ONE
        </Link>
        <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-foreground0 transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Home
        </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-sm">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground0">{eyebrow}</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>

          <div className="mt-10">{children}</div>

          {footer && <p className="mt-8 text-center text-sm text-foreground0">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

export const authLabelClass = "mb-2 block text-xs font-medium text-muted-foreground";
export const authInputClass =
  "block w-full rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/30 focus:bg-card focus:outline-none focus:ring-0";
export const authButtonClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";
