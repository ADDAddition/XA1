import type { WorkspaceTab } from "./types";
import { assertNever } from "./types";

export const WORKSPACE_TABS: WorkspaceTab[] = ["chat", "team", "phone"];

export function tabIndex(tab: WorkspaceTab): number {
  switch (tab) {
    case "chat":
      return 0;
    case "team":
      return 1;
    case "phone":
      return 2;
    default: {
      const _exhaustive: never = tab;
      return assertNever(_exhaustive, "WorkspaceTab");
    }
  }
}

export function tabFromScroll(scrollLeft: number, width: number): WorkspaceTab {
  if (width <= 0) return "chat";
  const index = Math.max(0, Math.min(WORKSPACE_TABS.length - 1, Math.round(scrollLeft / width)));
  return WORKSPACE_TABS[index];
}

export function scrollLeftForTab(tab: WorkspaceTab, width: number): number {
  return tabIndex(tab) * Math.max(0, width);
}
