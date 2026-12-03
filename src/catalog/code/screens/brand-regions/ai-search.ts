/* Adapted from Affect UI (screens/brand-regions), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
import { ChatsIcon, type AppShellProps, type HugeIcon, type ShellNavItem } from "../app-shell";
import { DashboardSquare01Icon, FlashIcon, Globe02Icon, Target02Icon } from "./icons";

/*
 * The AI Search app frame upstream's AI Search screens share (Brand Regions, Prompt Explorer): the Northwind
 * workspace on the Pro plan, five menu items with "Answer Engine Insights" open, no projects.
 */

export const AI_SEARCH_NAV: ShellNavItem[] = [
  { label: "Overview", icon: DashboardSquare01Icon },
  { label: "Answer Engine Insights", icon: FlashIcon },
  { label: "My Website", icon: Globe02Icon },
  { label: "Conversations", icon: ChatsIcon as unknown as HugeIcon },
  { label: "Actions", icon: Target02Icon },
];

/** Props upstream passes to AppShell before the screen's own (which override them) */
export const AI_SEARCH_SHELL: Pick<AppShellProps, "active" | "nav" | "groups" | "workspaceMeta"> = {
  active: "Answer Engine Insights",
  nav: AI_SEARCH_NAV,
  groups: [],
  workspaceMeta: "Pro plan",
};

export const AI_SEARCH_WORKSPACE = "Northwind";
