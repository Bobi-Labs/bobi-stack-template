import { CalendarDays, FormInput, LayoutList, type LucideIcon } from "lucide-react";

/**
 * Every screen in the app shell, in one place. The sidebar, the breadcrumb and the command menu all read
 * this list, so a new screen added here shows up in all three and none of them can drift.
 */
export type NavItem = { title: string; href: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    // Replace with your app's screens. These two show the base's conventions on generated data.
    label: "Examples",
    items: [
      { title: "Data states", href: "/states", icon: LayoutList },
      { title: "Forms", href: "/states/forms", icon: FormInput },
      { title: "Dates", href: "/states/dates", icon: CalendarDays },
    ],
  },
];

const ALL = NAV.flatMap((g) => g.items);

/** The nav item a path belongs to: an exact match, else the longest href it sits under. */
export function navItemFor(pathname: string): NavItem | undefined {
  return (
    ALL.find((i) => i.href === pathname) ??
    ALL.filter((i) => pathname.startsWith(`${i.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]
  );
}

/** The trail from the top of the app to this path, using nav titles. Unknown segments are left out. */
export function breadcrumbFor(pathname: string): NavItem[] {
  const segments = pathname.split("/").filter(Boolean);
  const trail: NavItem[] = [];
  for (let i = 1; i <= segments.length; i++) {
    const href = `/${segments.slice(0, i).join("/")}`;
    const item = ALL.find((n) => n.href === href);
    if (item) trail.push(item);
  }
  return trail;
}
