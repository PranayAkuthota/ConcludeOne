import {
  LayoutDashboard,
  Briefcase,
  Bot,
  BookOpen,
  Brain,
  CheckSquare,
  BarChart3,
  Settings,
} from "lucide-react";

/** Single source of truth for sidebar groups and the command palette. */
export const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "Cases", href: "/cases", icon: Briefcase },
      { name: "Approvals", href: "/approvals", icon: CheckSquare },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { name: "Agent Orchestration", href: "/agents", icon: Bot },
      { name: "Knowledge Center", href: "/knowledge", icon: BookOpen },
      { name: "Memory", href: "/memory", icon: Brain },
    ],
  },
  {
    label: "Insights",
    items: [{ name: "Analytics", href: "/analytics", icon: BarChart3 }],
  },
  {
    label: "System",
    items: [{ name: "Settings", href: "/settings", icon: Settings }],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

export function isRouteActive(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
