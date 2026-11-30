"use client";

import { useEffect, useRef, useState } from "react";
import { itemKey, type CatalogItem, type ItemStatus } from "./catalog";
import { CatalogStatus, setLocalStatus, statusStyle, useCatalogStatus } from "./catalog-status";
import { Icon } from "./icons";

const options: { value: ItemStatus; label: string }[] = [
  { value: "waiting", label: "Waiting" },
  { value: "pending", label: "Pending" },
  { value: "ready", label: "Ready" },
  { value: "done", label: "Free" },
];
const buttonStyle: Record<ItemStatus, string> = {
  waiting: "border-line text-muted aria-pressed:bg-raised aria-pressed:text-ink",
  pending: "border-amber-500/25 text-amber-700 aria-pressed:bg-amber-500/10 dark:text-amber-300",
  ready: "border-emerald-500/25 text-emerald-700 aria-pressed:bg-emerald-500/10 dark:text-emerald-300",
  done: "border-accent/25 text-accent aria-pressed:bg-accent/10",
};
const focus = "focus-visible:outline-2 focus-visible:outline-accent";

export function CatalogStatusControl({ item, variant = "menu" }: { item: CatalogItem; variant?: "menu" | "buttons" }) {
  return process.env.NODE_ENV === "production" ? <CatalogStatus item={item} /> : <EditableStatus item={item} variant={variant} />;
}

function EditableStatus({ item, variant }: { item: CatalogItem; variant: "menu" | "buttons" }) {
  const status = useCatalogStatus(item);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function change(next: ItemStatus) {
    setOpen(false);
    setError(null);
    if (next === status || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/manager/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: itemKey(item), status: next }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save status.");
      setLocalStatus(item, next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save status.");
    } finally {
      setBusy(false);
    }
  }

  if (variant === "buttons") {
    return (
      <div className="flex flex-wrap items-center gap-1" aria-label={`Status for ${item.name}`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={status === option.value}
            disabled={busy}
            onClick={() => change(option.value)}
            className={`min-h-7 cursor-pointer rounded-full border px-2.5 text-[11px] font-medium motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyle[option.value]} ${focus}`}
          >
            {option.label}
          </button>
        ))}
        {error && <span role="status" className="text-[10px] text-red-500">{error}</span>}
      </div>
    );
  }

  const label = options.find((option) => option.value === status)?.label;
  return (
    <div ref={root} className="pointer-events-auto relative z-10">
      <button
        type="button"
        aria-label={`Status ${label}. Change status`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Change status (dev only)"
        disabled={busy}
        onClick={() => { setError(null); setOpen(!open); }}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium motion-safe:transition-[filter,box-shadow] hover:brightness-110 hover:ring-2 hover:ring-accent/25 disabled:opacity-60 ${statusStyle[status].className} ${focus}`}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {label}
        <Icon name="down" className="size-2.5 opacity-60" />
      </button>
      {open && <div role="menu" aria-label="Component status" className="absolute top-[calc(100%+6px)] right-0 z-30 w-36 rounded-[10px] border border-line bg-surface p-1 shadow-xl">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="menuitemradio"
            aria-checked={status === option.value}
            disabled={busy}
            onClick={() => change(option.value)}
            className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-raised disabled:opacity-50 ${focus} ${status === option.value ? "text-ink" : "text-muted"}`}
          >
            {option.label}{status === option.value && <Icon name="check" className="size-3 text-accent" />}
          </button>
        ))}
        {error && <p className="px-2 pt-1 text-[10px] text-red-500">{error}</p>}
      </div>}
    </div>
  );
}
