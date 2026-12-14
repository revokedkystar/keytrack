import {
  ChartLine,
  Folder,
  GraduationCap,
  House,
  Images,
  NotebookPen,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The iOS tab bar holds five items at most (CLAUDE.md); the rest live in the More sheet. */
  isInTabBar: boolean;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", icon: House, isInTabBar: true },
  { href: "/progress", label: "Progress", icon: ChartLine, isInTabBar: true },
  { href: "/college", label: "College", icon: GraduationCap, isInTabBar: true },
  { href: "/photos", label: "Photos", icon: Images, isInTabBar: true },
  { href: "/diary", label: "Diary", icon: NotebookPen, isInTabBar: true },
  // Projects are mostly file work done at a desk, so they give up the tab on mobile.
  { href: "/projects", label: "Projects", icon: Folder, isInTabBar: false },
];

export const TAB_BAR_ITEMS = NAV_ITEMS.filter((item) => item.isInTabBar);
export const OVERFLOW_ITEMS = NAV_ITEMS.filter((item) => !item.isInTabBar);

export function isActivePath(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
