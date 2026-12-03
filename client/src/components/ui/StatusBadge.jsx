import { cn } from "@/lib/utils";

const VARIANTS = {
  Completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  "Requires Approval": {
    label: "Needs approval",
    className: "bg-amber-50 text-amber-800 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  Failed: {
    label: "Failed",
    className: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
  },
  Processing: {
    label: "Processing",
    className: "bg-blue-50 text-blue-700 ring-blue-600/20",
    dot: "bg-blue-500",
    pulse: true,
  },
};

export function StatusBadge({ status, className }) {
  const variant = VARIANTS[status] || {
    label: status || "Unknown",
    className: "bg-muted text-muted-foreground ring-border",
    dot: "bg-muted-foreground",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        variant.className,
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", variant.dot, variant.pulse && "animate-pulse")}
      />
      {variant.label}
    </span>
  );
}
