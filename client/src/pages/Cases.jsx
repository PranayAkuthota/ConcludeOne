import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Briefcase, ChevronRight, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "../lib/api";
import { cn, formatRelativeTime } from "../lib/utils";
import { NewCaseModal } from "../components/cases/NewCaseModal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "Processing", label: "Processing" },
  { key: "Requires Approval", label: "Needs approval" },
  { key: "Completed", label: "Completed" },
  { key: "Failed", label: "Failed" },
];

export default function Cases() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchRef = useRef(null);

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load cases (and retry on demand).
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    apiFetch("/api/cases")
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed with ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setCases(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Open the create modal when arriving via ?new=1 (e.g. from the command palette).
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setIsNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // "/" focuses search, unless the user is already typing somewhere.
  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && !event.target?.isContentEditable) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const counts = useMemo(() => {
    const result = { all: cases.length };
    for (const c of cases) result[c.status] = (result[c.status] || 0) + 1;
    return result;
  }, [cases]);

  const visibleCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...cases]
      .reverse()
      .filter((c) => filter === "all" || c.status === filter)
      .filter((c) => !q || `${c.title} ${c.customerId}`.toLowerCase().includes(q));
  }, [cases, filter, query]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await apiFetch(`/api/cases/${pendingDelete._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Request failed with ${res.status}`);
      setCases((prev) => prev.filter((c) => c._id !== pendingDelete._id));
      setPendingDelete(null);
    } catch (err) {
      console.error(err);
      setDeleteError("Couldn't delete this case. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered = filter !== "all" || query.trim() !== "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Cases</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading ? "Loading analysis cases…" : `${cases.length} analysis ${cases.length === 1 ? "case" : "cases"} in your workspace`}
          </p>
        </div>
        <button type="button" onClick={() => setIsNewOpen(true)} className="btn btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New analysis case
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter cases by status" className="flex w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1 lg:w-auto">
          {FILTERS.map((f) => {
            const selected = filter === f.key;
            const count = counts[f.key] ?? 0;
            return (
              <button
                key={f.key}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  selected ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label}
                <span className={cn("tabular-nums text-[11px]", selected ? "text-muted-foreground" : "text-muted-foreground/70")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            aria-label="Search cases"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or customer…"
            className="input h-9 pl-9 pr-12"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
            /
          </kbd>
        </div>
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {loading ? (
          <div className="divide-y divide-border/60">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <EmptyState
            icon={Briefcase}
            title="Couldn't load cases"
            description="Check your connection, then try again."
            action={
              <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="btn btn-secondary">
                Try again
              </button>
            }
          />
        ) : cases.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No cases yet"
            description="Start your first analysis. Paste a transcript, CRM notes or emails, and agents will recommend a next best action."
            action={
              <button type="button" onClick={() => setIsNewOpen(true)} className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create your first case
              </button>
            }
          />
        ) : visibleCases.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No cases match"
            description="Try a different search or clear the filters."
            action={
              isFiltered ? (
                <button
                  type="button"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                  className="btn btn-secondary"
                >
                  Clear filters
                </button>
              ) : null
            }
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {visibleCases.map((c) => (
              <li
                key={c._id}
                className="group relative flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/cases/${c._id}`}
                    className="block truncate text-sm font-semibold text-foreground focus:outline-none after:absolute after:inset-0"
                  >
                    {c.title}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    <span className="font-mono">{c.customerId}</span>
                    {c.createdAt && <span> · {formatRelativeTime(c.createdAt)}</span>}
                  </p>
                </div>

                <StatusBadge status={c.status} className="shrink-0" />
                <ChevronRight className="hidden h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => {
                    setDeleteError("");
                    setPendingDelete(c);
                  }}
                  aria-label={`Delete case ${c.title}`}
                  title="Delete case"
                  className="relative z-10 rounded-md p-2 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <NewCaseModal open={isNewOpen} onClose={() => setIsNewOpen(false)} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this case?"
        description={pendingDelete ? `“${pendingDelete.title}” and its agent logs will be removed. This can't be undone.` : ""}
        confirmLabel="Delete case"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
