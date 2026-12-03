import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

/**
 * Loads cases awaiting human approval once and refreshes them on an interval.
 * Refreshing pauses while the tab is hidden, and the result is shared by the
 * layout so the sidebar and topbar don't each poll on their own.
 */
export function usePendingApprovals(intervalMs = 10000) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await apiFetch("/api/approvals");
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setItems(Array.isArray(data) ? data : []);
      } catch {
        // Keep the last known list; the next tick will retry.
      } finally {
        if (!cancelled) setLoaded(true);
      }
    };

    const tick = () => {
      if (document.visibilityState === "visible") load();
    };

    load();
    const timer = window.setInterval(tick, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [intervalMs]);

  return { items, loaded };
}
