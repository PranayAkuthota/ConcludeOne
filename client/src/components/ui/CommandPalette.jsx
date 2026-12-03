import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, FileText, Search, Sparkles } from "lucide-react";
import { Modal } from "./Modal";
import { StatusBadge } from "./StatusBadge";
import { NAV_ITEMS } from "@/lib/navigation";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

export function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [cases, setCases] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef(null);

  // Reset and refresh the case list each time the palette opens.
  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setActiveIndex(0);
    let cancelled = false;
    apiFetch("/api/cases")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled) setCases(Array.isArray(data) ? [...data].reverse() : []);
      })
      .catch(() => {
        if (!cancelled) setCases([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (text) => !q || text.toLowerCase().includes(q);

    const actions = [
      {
        id: "action:new-case",
        group: "Actions",
        label: "New analysis case",
        icon: Sparkles,
        run: () => navigate("/cases?new=1"),
      },
    ].filter((item) => matches(item.label));

    const pages = NAV_ITEMS.filter((nav) => matches(nav.name)).map((nav) => ({
      id: `page:${nav.href}`,
      group: "Pages",
      label: nav.name,
      icon: nav.icon,
      run: () => navigate(nav.href),
    }));

    const caseResults = cases
      .filter((c) => matches(`${c.title} ${c.customerId}`))
      .slice(0, 6)
      .map((c) => ({
        id: `case:${c._id}`,
        group: "Cases",
        label: c.title,
        hint: c.customerId,
        status: c.status,
        icon: FileText,
        run: () => navigate(`/cases/${c._id}`),
      }));

    return [...actions, ...pages, ...caseResults];
  }, [query, cases, navigate]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const runItem = (item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      runItem(items[activeIndex]);
    }
  };

  let lastGroup = null;

  return (
    <Modal open={open} onClose={onClose} title="Command palette" hideHeader size="lg" bodyClassName="p-0">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={items[activeIndex] ? `cmd-${activeIndex}` : undefined}
          aria-label="Search pages and cases"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search pages, cases, or actions…"
          className="h-14 w-full bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
          ESC
        </kbd>
      </div>

      <div ref={listRef} id="command-results" role="listbox" className="max-h-[360px] overflow-y-auto p-2">
        {items.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-muted-foreground">
            No matches for “{query}”.
          </p>
        )}

        {items.map((item, index) => {
          const showGroup = item.group !== lastGroup;
          lastGroup = item.group;
          const Icon = item.icon;
          const active = index === activeIndex;

          return (
            <div key={item.id}>
              {showGroup && (
                <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
                  {item.group}
                </p>
              )}
              <div
                id={`cmd-${index}`}
                role="option"
                aria-selected={active}
                data-active={active}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => runItem(item)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-muted text-foreground" : "text-muted-foreground"
                )}
              >
                {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1 truncate font-medium text-foreground">{item.label}</span>
                {item.hint && <span className="hidden font-mono text-xs sm:block">{item.hint}</span>}
                {item.status && <StatusBadge status={item.status} className="scale-90" />}
                {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 border-t border-border bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
        <span>
          <kbd className="font-mono">↑↓</kbd> navigate
        </span>
        <span>
          <kbd className="font-mono">↵</kbd> open
        </span>
        <span className="ml-auto">
          <kbd className="font-mono">⌘K</kbd> / <kbd className="font-mono">Ctrl K</kbd> toggle
        </span>
      </div>
    </Modal>
  );
}
