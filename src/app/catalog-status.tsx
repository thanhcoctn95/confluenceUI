"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { itemKey, type CatalogItem, type ItemStatus } from "./catalog";
import type { StatusOverrides } from "./status-overrides";

const CatalogStatusContext = createContext<{
  statuses: StatusOverrides;
  setLocalStatus: (item: CatalogItem, status: ItemStatus) => void;
} | null>(null);

export function CatalogStatusProvider({ initialStatuses, children }: { initialStatuses: StatusOverrides; children: ReactNode }) {
  const [statuses, setStatuses] = useState(initialStatuses);

  function setLocalStatus(item: CatalogItem, status: ItemStatus) {
    setStatuses((saved) => ({ ...saved, [itemKey(item)]: status }));
  }

  return <CatalogStatusContext.Provider value={{ statuses, setLocalStatus }}>{children}</CatalogStatusContext.Provider>;
}

export function useCatalogWorkflow() {
  const context = useContext(CatalogStatusContext);
  if (!context) throw new Error("Catalog status must be rendered inside CatalogStatusProvider.");
  return context;
}

export function workflowStatus(item: CatalogItem, saved: StatusOverrides): ItemStatus {
  const status = saved[itemKey(item)];
  if (status && statusOrder.includes(status)) return status;
  return "waiting";
}

export function CatalogWorkflowBadge({ item }: { item: CatalogItem }) {
  const { statuses } = useCatalogWorkflow();
  const { label, description, className } = statusStyle[workflowStatus(item, statuses)];
  return <span title={description} className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium ${className}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{label}</span>;
}

export const statusOrder = ["waiting", "pending", "ready", "done"] as const;

export const statusStyle = {
  waiting: { label: "Waiting", description: "Not implemented yet", className: "border-line bg-surface text-muted" },
  pending: { label: "Pending", description: "An agent is implementing it", className: "border-amber-500/25 bg-surface text-amber-700 dark:text-amber-300" },
  ready: { label: "Ready", description: "Implemented and awaiting review", className: "border-emerald-500/25 bg-surface text-emerald-700 dark:text-emerald-300" },
  done: { label: "Free", description: "Reviewed and ready to use", className: "border-accent/25 bg-accent/10 text-accent" },
} as const;
