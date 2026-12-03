import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, Command, Menu, Search, Settings, LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { cn, formatRelativeTime, getInitials } from "@/lib/utils";
import { ThemeToggle } from "../ui/ThemeToggle";

const READ_STORAGE_KEY = "conclude.readNotifications";

function loadReadIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_STORAGE_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

export function Topbar({ onOpenMenu, onOpenPalette, pendingApprovals = [], approvalsLoaded = false }) {
  const { user, logout } = useAuth();
  const [openMenu, setOpenMenu] = useState(null); // "notifications" | "user" | null
  const [readIds, setReadIds] = useState(loadReadIds);
  const containerRef = useRef(null);

  // Notifications are derived from real pending approvals, so nothing is fabricated.
  const notifications = pendingApprovals.map((c) => ({
    id: c._id,
    title: "Decision awaiting approval",
    message: `${c.title || "Untitled case"} · ${c.customerId || "Unknown customer"}`,
    time: formatRelativeTime(c.createdAt),
    to: `/cases/${c._id}`,
  }));
  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  useEffect(() => {
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...readIds].slice(-300)));
    } catch {
      // Storage may be unavailable (private mode); read state is then session-only.
    }
  }, [readIds]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpenMenu(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const markRead = (id) => setReadIds((prev) => new Set(prev).add(id));
  const markAllRead = () => setReadIds((prev) => new Set([...prev, ...notifications.map((n) => n.id)]));

  return (
    <header className="relative z-40 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation"
        className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onOpenPalette}
        className="group flex h-9 w-full max-w-md items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-sm text-muted-foreground shadow-sm transition-colors hover:border-border hover:text-foreground"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate">Search cases, pages, or actions…</span>
        <kbd className="hidden items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
          <Command className="h-2.5 w-2.5" aria-hidden="true" />K
        </kbd>
      </button>

      <div ref={containerRef} className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={openMenu === "notifications"}
            className="relative rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600 ring-2 ring-background" />
              </span>
            )}
          </button>

          {openMenu === "notifications" && (
            <div className="absolute right-0 mt-2 w-80 origin-top-right overflow-hidden rounded-xl border border-border bg-card shadow-xl animate-pop-in">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className="text-sm font-semibold">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto p-1.5">
                {!approvalsLoaded ? (
                  <p className="px-3 py-8 text-center text-xs text-muted-foreground">Checking for updates…</p>
                ) : notifications.length === 0 ? (
                  <div className="px-3 py-10 text-center">
                    <p className="text-sm font-medium text-foreground">You're all caught up</p>
                    <p className="mt-1 text-xs text-muted-foreground">New approval requests will appear here.</p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const unread = !readIds.has(n.id);
                    return (
                      <Link
                        key={n.id}
                        to={n.to}
                        onClick={() => {
                          markRead(n.id);
                          setOpenMenu(null);
                        }}
                        className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
                      >
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-sm", unread ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>
                            {n.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{n.message}</p>
                          {n.time && <p className="mt-1 text-[11px] text-muted-foreground/80">{n.time}</p>}
                        </div>
                        {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-600" aria-label="Unread" />}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "user" ? null : "user")}
            aria-label="Open user menu"
            aria-expanded={openMenu === "user"}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground ring-2 ring-transparent transition hover:ring-border"
          >
            {getInitials(user?.name)}
          </button>

          {openMenu === "user" && (
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xl animate-pop-in">
              <div className="border-b border-border px-3 py-2.5">
                <p className="truncate text-sm font-semibold">{user?.name || "Admin User"}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email || "admin@conclude.one"}</p>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  to="/settings"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <Settings className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
