import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, X } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { NAV_SECTIONS, isRouteActive } from "@/lib/navigation";
import { useAuth } from "../../context/AuthContext";

export function Sidebar({ open = false, onClose, pendingCount = 0 }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop for the mobile drawer */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-[#F9FAFB] transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-60 lg:translate-x-0",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link to="/dashboard" className="rounded-md text-[13px] font-semibold tracking-[0.18em] text-foreground">
            CONCLUDE ONE
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 pt-2">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
                {section.label}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isRouteActive(location.pathname, item.href);
                  const badge = item.href === "/approvals" && pendingCount > 0 ? pendingCount : null;

                  return (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center justify-between rounded-md px-3 py-2 text-[13px] transition-colors",
                          active
                            ? "bg-card font-semibold text-foreground shadow-sm ring-1 ring-border"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute -left-3 inset-y-1.5 w-0.5 rounded-r bg-primary"
                          />
                        )}
                        <span className="flex items-center gap-3">
                          <item.icon
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 shrink-0 transition-colors",
                              active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                            )}
                          />
                          {item.name}
                        </span>
                        {badge && (
                          <span
                            aria-label={`${badge} pending`}
                            className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white tabular-nums"
                          >
                            {badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-md px-2 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight text-foreground">
                {user?.name || "Admin User"}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {user?.email || "Enterprise Plan"}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
