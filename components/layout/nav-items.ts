import {
  Compass,
  Sparkles,
  KanbanSquare,
  Award,
  Home,
  Globe2,
  CalendarDays,
  Orbit,
  Users,
  LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export const STUDENT_NAV: NavItem[] = [
  { id: "home", label: "Home", href: "/home", icon: Home },
  { id: "world-pulse", label: "World Pulse", href: "/world-pulse", icon: Globe2 },
  { id: "world-graph", label: "World Graph", href: "/world-graph", icon: Orbit },
  { id: "calendar", label: "Calendar", href: "/calendar", icon: CalendarDays },
  { id: "radar", label: "Radar", href: "/radar", icon: Compass },
  { id: "pulse", label: "PULSE", href: "/pulse", icon: Sparkles },
  { id: "community", label: "Community", href: "/community", icon: Users },
  { id: "tracker", label: "Tracker", href: "/tracker", icon: KanbanSquare },
  { id: "passport", label: "Passport", href: "/passport", icon: Award },
];
