import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, CheckCircle2, Clock, Inbox, Layers, ShieldAlert, Sparkles, Zap } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { NewCaseModal } from "../components/cases/NewCaseModal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { cn } from "../lib/utils";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function CaseListCard({ title, description, to, emptyIcon: EmptyIcon, emptyTitle, emptyText, loaded, items, renderMeta }) {
  return (
    <section className="glass-panel flex h-full min-w-0 flex-col p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Link to={to} className="inline-flex shrink-0 items-center whitespace-nowrap text-sm font-medium text-primary hover:underline">
          View all <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex-1 space-y-2">
        {!loaded ? (
          [0, 1].map((i) => <Skeleton key={i} className="h-[72px] w-full rounded-lg" />)
        ) : items.length > 0 ? (
          items.map((c) => (
            <Link
              key={c._id}
              to={`/cases/${c._id}`}
              className="group block rounded-lg border border-border/60 bg-muted/30 p-4 transition-colors hover:border-border hover:bg-card"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-sm font-semibold">{c.title}</span>
                <StatusBadge status={c.status} className="shrink-0" />
              </div>
              <div className="truncate text-xs text-muted-foreground">{renderMeta(c)}</div>
            </Link>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-muted/20">
            <EmptyState icon={EmptyIcon} title={emptyTitle} description={emptyText} className="py-10" />
          </div>
        )}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [activeDomain, setActiveDomain] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [activeCases, setActiveCases] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [listsLoaded, setListsLoaded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    apiFetch("/api/settings/active-domain")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setActiveDomain(data);
      })
      .catch((err) => console.error(err));

    apiFetch("/api/analytics")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setAnalytics(data);
      })
      .catch((err) => console.error(err));

    apiFetch("/api/cases")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setActiveCases(list.filter((c) => c.status === "Processing").slice(0, 4));
        setPendingApprovals(list.filter((c) => c.status === "Requires Approval").slice(0, 4));
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setListsLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = user?.name?.split(" ")[0];

  const kpis = analytics
    ? [
        { label: activeDomain?.kpis?.metric1 || "Decisions generated", value: analytics.recommendationsGenerated, icon: Layers },
        { label: activeDomain?.kpis?.metric2 || "Automation rate", value: analytics.approvalRate, icon: CheckCircle2, tone: "text-emerald-600" },
        { label: activeDomain?.kpis?.metric3 || "AI confidence", value: analytics.averageConfidence, icon: ShieldAlert },
        { label: activeDomain?.kpis?.metric4 || "Avg latency", value: analytics.averageProcessingTime, icon: Clock },
      ]
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {getGreeting()}
            {firstName ? `, ${firstName}` : ""}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {activeDomain ? `${activeDomain.name} Hub` : "Executive Command Center"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live agent orchestration, pipeline metrics, and decisions awaiting review.
          </p>
        </div>
        <button type="button" onClick={() => setIsModalOpen(true)} className="btn btn-primary self-start md:self-auto">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Analyze new case
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis
          ? kpis.map((kpi) => (
              <div key={kpi.label} className="glass-panel p-4 transition-shadow hover:shadow-md sm:p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                  <kpi.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <p className={cn("mt-3 text-3xl font-semibold tracking-tight tabular-nums", kpi.tone)}>
                  {kpi.value ?? "—"}
                </p>
              </div>
            ))
          : [0, 1, 2, 3].map((i) => (
              <div key={i} className="glass-panel p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-4 h-8 w-20" />
              </div>
            ))}
      </div>

      {/* Lists */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <CaseListCard
          title="Active orchestrations"
          description="Cases where agents are reasoning now"
          to="/cases"
          loaded={listsLoaded}
          items={activeCases}
          emptyIcon={Zap}
          emptyTitle="No active workflows"
          emptyText="Analyses you start will show live agent progress here."
          renderMeta={(c) => `${c.customerId} · ${c.status === "Processing" ? "Agents analyzing context" : ""}`}
        />
        <CaseListCard
          title="Pending approvals"
          description="Recommendations that need a human decision"
          to="/approvals"
          loaded={listsLoaded}
          items={pendingApprovals}
          emptyIcon={Inbox}
          emptyTitle="Nothing waiting on you"
          emptyText="Recommendations that need review will appear here."
          renderMeta={(c) => {
            const confidence = c.recommendation?.confidence ?? c.recommendation?.confidenceScore;
            return `${c.customerId} · ${confidence != null ? `Confidence ${confidence}%` : "Ready for review"}`;
          }}
        />
      </div>

      <NewCaseModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
