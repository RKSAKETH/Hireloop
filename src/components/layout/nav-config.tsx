import {
  BriefcaseBusiness,
  ChartColumn,
  FileText,
  LayoutDashboard,
  MessagesSquare,
  Search,
  UserRound,
} from "lucide-react";
import type { WhoRole } from "@/lib/who";

export type NavItem = {
  href: string;
  label: string;
  /** Used in the bottom bar on phones, where there is little room. */
  shortLabel: string;
  icon: React.ReactNode;
  exact?: boolean;
  showUnread?: boolean;
};

const CANDIDATE: NavItem[] = [
  {
    href: "/candidate/applications",
    label: "My applications",
    shortLabel: "Applications",
    icon: <FileText />,
  },
  {
    href: "/candidate/messages",
    label: "Messages",
    shortLabel: "Messages",
    icon: <MessagesSquare />,
    showUnread: true,
  },
  { href: "/candidate/profile", label: "Profile", shortLabel: "Profile", icon: <UserRound /> },
  { href: "/jobs", label: "Find jobs", shortLabel: "Find jobs", icon: <Search /> },
];

// Settings lives in the account menu, which keeps the bottom bar on phones to five items.
const MANAGER: NavItem[] = [
  {
    href: "/manager",
    label: "Overview",
    shortLabel: "Overview",
    icon: <LayoutDashboard />,
    exact: true,
  },
  {
    href: "/manager/jobs",
    label: "Posted Jobs",
    shortLabel: "Posted",
    icon: <BriefcaseBusiness />,
  },
  {
    href: "/manager/messages",
    label: "Messages",
    shortLabel: "Messages",
    icon: <MessagesSquare />,
    showUnread: true,
  },
  { href: "/manager/search", label: "Talent search", shortLabel: "Talent", icon: <Search /> },
  { href: "/manager/insights", label: "Insights", shortLabel: "Insights", icon: <ChartColumn /> },
];

export function navItemsFor(role: WhoRole): NavItem[] {
  return role === "MANAGER" ? MANAGER : CANDIDATE;
}

export function homeFor(role: WhoRole): string {
  return role === "MANAGER" ? "/manager" : "/candidate/applications";
}
