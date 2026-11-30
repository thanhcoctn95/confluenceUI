"use client";

import { useSyncExternalStore } from "react";
import { itemKey, itemStatus, type CatalogItem, type ItemStatus } from "./catalog";

// Status edits are saved outside the module graph by /api/manager/status. Mirroring
// them here keeps every badge in sync without router.refresh() or a page reload.
let overrides: ReadonlyMap<string, ItemStatus> = new Map();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getSnapshot() {
  return overrides;
}

// Hydration must use the same empty snapshot the server rendered with.
const emptyOverrides: ReadonlyMap<string, ItemStatus> = new Map();
function getServerSnapshot() {
  return emptyOverrides;
}

function publish(next: ReadonlyMap<string, ItemStatus>) {
  overrides = next;
  for (const listener of listeners) listener();
}

export function setLocalStatus(item: CatalogItem, status: ItemStatus) {
  publish(new Map(overrides).set(itemKey(item), status));
}

export function setStatusOverrides(saved: Record<string, ItemStatus>) {
  const next = new Map(overrides);
  for (const [key, status] of Object.entries(saved)) {
    if (!next.has(key)) next.set(key, status);
  }
  publish(next);
}

export function useStatusOverrides() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useCatalogStatus(item: CatalogItem): ItemStatus {
  return useStatusOverrides().get(itemKey(item)) ?? itemStatus(item);
}

export const statusStyle = {
  waiting: { label: "Waiting", className: "border-line bg-surface text-muted" },
  pending: { label: "Pending", className: "border-amber-500/25 bg-surface text-amber-700 dark:text-amber-300" },
  ready: { label: "Ready", className: "border-emerald-500/25 bg-surface text-emerald-700 dark:text-emerald-300" },
  done: { label: "Free", className: "border-accent/25 bg-accent/10 text-accent" },
} as const;

export function CatalogStatus({ item }: { item: CatalogItem }) {
  const { label, className } = statusStyle[useCatalogStatus(item)];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium ${className}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{label}
    </span>
  );
}
