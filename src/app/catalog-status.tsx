import { itemStatus, type CatalogItem } from "./catalog";

export const statusStyle = {
  ready: { label: "Ready", className: "border-emerald-500/25 bg-surface text-emerald-700 dark:text-emerald-300" },
  done: { label: "Pro", className: "border-accent/25 bg-accent/10 text-accent" },
  waiting: { label: "Waiting", className: "border-line bg-surface text-muted" },
} as const;

export function CatalogStatus({ item }: { item: CatalogItem }) {
  const status = itemStatus(item);
  const { label, className } = statusStyle[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium ${className}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{label}
    </span>
  );
}
