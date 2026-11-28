import { isReady, type CatalogItem } from "./catalog";

export function CatalogStatus({ item }: { item: CatalogItem }) {
  const ready = isReady(item);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium ${ready ? "border-emerald-500/25 bg-surface text-emerald-700 dark:text-emerald-300" : "border-line bg-surface text-muted"}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{ready ? "Ready" : "Waiting"}
    </span>
  );
}
