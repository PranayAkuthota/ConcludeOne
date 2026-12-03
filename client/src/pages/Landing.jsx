import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Menu, X } from "lucide-react";
import { InteractiveField } from "../components/landing/InteractiveField";
import { updateSpotlight } from "../lib/spotlight";
import { ThemeToggle } from "../components/ui/ThemeToggle";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#orchestration", label: "Multi-Agent RAG" },
  { href: "#security", label: "Decision Risk" },
];

const FEATURES = [
  {
    n: "01",
    title: "Orchestrated State Machine",
    body: "Deterministic execution paths coordinate context gathering, risk assessment, recommendation, and memory compilation.",
  },
  {
    n: "02",
    title: "Quantitative Risk Engine",
    body: "Calculates numerical scores for Deal Risk and Churn Risk to calibrate priorities before synthesizing actions.",
  },
  {
    n: "03",
    title: "Reasoning Memory Persistence",
    body: "Approved business recommendations are written to MongoDB long-term memory for contextual injection in future workflows.",
  },
];

const VECTOR_STORES = [
  ["Product Specifications Docs", "1,200 vectors"],
  ["Enterprise Pricing Playbooks", "12 playbooks"],
  ["Commercial Concession Limits", "45 policies"],
];

const AGENTS = [
  ["Planner", "Chooses which specialists run, in parallel where possible."],
  ["Meeting", "Reads the transcript for objections, sentiment and commitments."],
  ["CRM context", "Pulls account health, opportunity value and stage."],
  ["Enterprise context", "Retrieves matching playbooks from the vector store."],
  ["Risk", "Scores deal and churn risk before any action is proposed."],
  ["Recommendation", "Drafts the next best action and a 24–72 hour plan."],
  ["Explainability", "Writes the evidence trail behind every recommendation."],
  ["Memory", "Stores approved decisions for future cases."],
];

function SectionLabel({ children }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground0">{children}</p>;
}

function Bullet({ children }) {
  return (
    <li className="flex items-start gap-3 text-[15px] text-foreground/80">
      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-foreground0" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-foreground/15">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link to="/" className="text-[13px] font-semibold tracking-[0.18em] text-foreground">
            CONCLUDE ONE
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-9 text-[13px] text-muted-foreground md:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/signin" className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block">
              Sign in
            </Link>
            <Link
              to="/signup"
              className="rounded-full bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground transition-all duration-200 hover:bg-primary/90 active:scale-[0.96]"
            >
              Create account
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="ml-1 rounded-md p-2 text-muted-foreground hover:text-foreground md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-menu" aria-label="Mobile" className="border-t border-border px-6 py-3 md:hidden">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className="block py-2.5 text-sm text-foreground/80">
                {l.label}
              </a>
            ))}
            <Link to="/signin" className="block py-2.5 text-sm text-foreground/80">
              Sign in
            </Link>
          </nav>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden touch-pan-y">
          <InteractiveField />
          <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-16 px-6 pb-28 pt-24 lg:grid-cols-[1.1fr_0.9fr] lg:pt-32">
            <div>
              <SectionLabel>LangGraph-powered multi-agent workflows</SectionLabel>
              <h1 className="mt-6 text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-6xl">
                Enterprise decision
                <br />
                <span className="text-foreground0">intelligence platform</span>
              </h1>
              <p className="mt-7 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                Coordinate specialized AI agents (Meeting, CRM, context, risk, and explainability) to ingest customer
                context and synthesize actionable executive briefs.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all duration-200 hover:bg-primary/90 active:scale-[0.97]"
                >
                  Get started free <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center rounded-full border border-border px-6 py-3 text-sm text-foreground/80 transition-all duration-200 hover:border-foreground/30 hover:text-foreground active:scale-[0.97]"
                >
                  Explore features
                </a>
              </div>
            </div>

            {/* Workflow preview */}
            <div onPointerMove={updateSpotlight} className="spotlight rounded-2xl border border-border bg-card p-7 shadow-2xl shadow-black/10">
              <div className="flex items-center justify-between border-b border-border pb-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-foreground0">langgraph-workflow-viz</span>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">Live</span>
              </div>

              <div className="mt-6 flex items-center justify-between rounded-xl border border-border px-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">1. Planner Agent</p>
                  <p className="text-xs text-foreground0">Dynamic routing decision</p>
                </div>
                <span className="text-xs text-muted-foreground">Active</span>
              </div>

              <div className="my-4 grid grid-cols-3 gap-2">
                {[
                  ["Meeting Agent", "sentiment = objection"],
                  ["CRM Agent", "$150k ARR at risk"],
                  ["RAG Agent", "Pricing policy loaded"],
                ].map(([name, note]) => (
                  <div key={name} className="rounded-xl border border-border p-3 text-center">
                    <p className="text-[12px] font-medium text-foreground">{name}</p>
                    <p className="mt-1 text-[11px] leading-snug text-foreground0">{note}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-foreground">Decision brief synthesis</p>
                  <p className="font-mono text-xs text-muted-foreground">96% confidence score</p>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-foreground0">Completed</span>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-border py-28">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-xl">
              <SectionLabel>Features</SectionLabel>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
                Structured decision intelligence
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
                Synthesizing fragmented sales data and playbook context into single next best actions.
              </p>
            </div>

            <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
              {FEATURES.map((f) => (
                <article key={f.n} onPointerMove={updateSpotlight} className="spotlight bg-background p-8">
                  <span className="font-mono text-xs text-foreground0">{f.n}</span>
                  <h3 className="mt-10 text-base font-medium text-foreground">{f.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Multi-Agent RAG */}
        <section id="orchestration" className="border-t border-border py-28">
          <div className="mx-auto grid max-w-6xl gap-16 px-6 lg:grid-cols-2 lg:items-center">
            <div>
              <SectionLabel>Multi-Agent RAG</SectionLabel>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
                Document retrieval for every decision
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
                Connect your business playbooks, standard operational guidelines, and pricing charts. Conclude One queries a
                secure local vector store (ChromaDB) to inject hyper-specific policy guardrails directly into the agent
                reasoning context.
              </p>
              <ul className="mt-8 space-y-4">
                <Bullet>Synced Salesforce &amp; HubSpot CRM profiles</Bullet>
                <Bullet>Automated compliance &amp; discount policy matching</Bullet>
                <Bullet>Dynamic context routing based on customer sentiment</Bullet>
              </ul>
            </div>

            <div onPointerMove={updateSpotlight} className="spotlight rounded-2xl border border-border bg-card p-7">
              <SectionLabel>Active vector stores</SectionLabel>
              <ul className="mt-6 divide-y divide-white/[0.06] border-y border-border">
                {VECTOR_STORES.map(([name, count]) => (
                  <li key={name} className="flex items-center justify-between gap-4 py-4">
                    <span className="text-sm text-foreground">{name}</span>
                    <span className="shrink-0 font-mono text-xs text-foreground0">{count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Decision Risk */}
        <section id="security" className="border-t border-border py-28">
          <div className="mx-auto grid max-w-6xl gap-16 px-6 lg:grid-cols-2 lg:items-center">
            <div onPointerMove={updateSpotlight} className="spotlight order-last rounded-2xl border border-border bg-card p-7 lg:order-first">
              <SectionLabel>Deal risk evaluator</SectionLabel>
              <div className="mt-8 space-y-7">
                {[
                  ["Contract renewal health", 92, "text-foreground"],
                  ["Competitor pressure churn risk", 14, "text-muted-foreground"],
                ].map(([label, value, tone]) => (
                  <div key={label}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-foreground/80">{label}</span>
                      <span className={`font-mono ${tone}`}>{value}%</span>
                    </div>
                    <div className="mt-3 h-px w-full bg-border">
                      <div className="h-px bg-primary" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <SectionLabel>Decision risk</SectionLabel>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
                Quantitative decision risk engines
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
                Our Risk Assessor Agent assigns numerical weights to critical business threats by parsing account records.
                Calculate renewal safety factors and compliance issues before formulating proposed deal concessions.
              </p>
              <ul className="mt-8 space-y-4">
                <Bullet>Live churn prediction matrix models</Bullet>
                <Bullet>Competitor evaluation detection from call transcripts</Bullet>
                <Bullet>Transparent agent confidence scores on every case</Bullet>
              </ul>
            </div>
          </div>
        </section>

        {/* Agents */}
        <section className="border-t border-border py-28">
          <div className="mx-auto grid max-w-6xl gap-16 px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel>The agents</SectionLabel>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
                Specialists, coordinated by a planner.
              </h2>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Each agent has one job and leaves a trace. The planner decides which ones run, so a simple renewal doesn't
                pay for a full review.
              </p>
            </div>
            <ul className="divide-y divide-white/[0.06] border-y border-border">
              {AGENTS.map(([name, role]) => (
                <li key={name} className="grid gap-2 py-5 sm:grid-cols-[200px_1fr] sm:gap-8">
                  <span className="text-sm font-medium text-foreground">{name}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{role}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-border py-28">
          <div className="mx-auto max-w-6xl px-6 text-center">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-5xl">
              Make every decision traceable.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[15px] text-muted-foreground">
              Approved recommendations feed long-term memory, so every future workflow starts with what your team already learned.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all duration-200 hover:bg-primary/90 active:scale-[0.97]"
              >
                Create account <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/signin" className="px-6 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-foreground0 sm:flex-row">
          <span className="font-semibold tracking-[0.18em] text-foreground/80">CONCLUDE ONE</span>
          <span>© 2026 Conclude One. Built for modern enterprise decision intelligence.</span>
        </div>
      </footer>
    </div>
  );
}
