"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { itemKey, sections, type CatalogItem, type ItemStatus } from "../../catalog";
import { statusOrder, statusStyle, useCatalogWorkflow, workflowStatus } from "../../catalog-status";
import { focus, nav } from "../../catalog-shell";
import { Icon } from "../../icons";
import { statusButtonStyle } from "../../catalog-status-control";

export function ManagerUI({ items }: { items: CatalogItem[] }) {
  const { statuses, setLocalStatus } = useCatalogWorkflow();
  const effective = useMemo(() => items.map((item) => ({ ...item, status: workflowStatus(item, statuses) })), [items, statuses]);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("all");
  const [status, setStatus] = useState("all");
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);

  const counts = useMemo(() => effective.reduce<Record<ItemStatus, number>>((acc, item) => {
    acc[item.status ?? "waiting"] += 1;
    return acc;
  }, { waiting: 0, pending: 0, ready: 0, done: 0 }), [effective]);

  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    return sections
      .map((group) => ({
        ...group,
        entries: effective
          .filter((item) => item.section === group.id)
          .filter((item) => section === "all" || item.section === section)
          .filter((item) => status === "all" || (item.status ?? "waiting") === status)
          .filter((item) => item.name.toLowerCase().includes(term)),
      }))
      .filter((group) => group.entries.length > 0);
  }, [effective, query, section, status]);

  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

  async function setItemStatus(item: CatalogItem, next: ItemStatus) {
    const key = itemKey(item);
    if (pending || (item.status ?? "waiting") === next) return;
    setPending(key);
    setNotice(null);
    try {
      const response = await fetch("/api/manager/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, status: next }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save status.");
      setNotice({ text: `${item.name} → ${statusStyle[next].label}` });
      setLocalStatus(item, next);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Could not save status.", error: true });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="px-4 pt-7 pb-12 sm:px-7 sm:pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] leading-[1.25] font-medium tracking-[-.025em] sm:text-2xl">Component manager</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted">
            Track implementation and review. Changing workflow status does not change a component’s Free or Pro access.
          </p>
        </div>
        <Link href="/components" className={`${nav} w-auto shrink-0 bg-surface`}><Icon name="back" className="size-4 text-muted" /> Library</Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-[12px] border border-accent/25 bg-accent/8 px-3 py-2.5 text-[12px] text-accent">
        <Icon name="bolt" className="size-4" />
        <span>Dev mode — changes are saved in .status-overrides.json and apply across the catalog instantly.</span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3">
          <p className="text-xs text-muted">Pieces</p>
          <p className="mt-1 text-xl font-medium tabular-nums">{effective.length}</p>
        </div>
        {statusOrder.map((key) => (
          <div key={key} className="rounded-[12px] border border-line bg-surface px-4 py-3">
            <p className="text-xs text-muted">{statusStyle[key].label}</p>
            <p className="mt-1 text-xl font-medium tabular-nums">{counts[key]}</p>
            <p className="mt-1 text-xs text-muted">{statusStyle[key].description}</p>
          </div>
        ))}
      </div>

      <div className="mt-7 mb-5 flex flex-wrap items-center gap-0.5">
        <label className="relative flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[13px] hover:bg-raised focus-within:outline-2 focus-within:outline-accent">
          <Icon name="search" className="mr-1 size-4 text-muted" />
          <span className="sr-only">Search components</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search…" className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted" />
        </label>
        <label className="flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[13px] hover:bg-raised focus-within:outline-2 focus-within:outline-accent">
          <span className="text-muted">Section</span>
          <select aria-label="Section" value={section} onChange={(event) => setSection(event.target.value)} className={`field-sizing-content cursor-pointer appearance-none rounded bg-transparent py-1 pr-2 text-ink outline-none ${focus}`}>
            <option value="all" className="bg-surface">All</option>
            {sections.map((group) => <option key={group.id} value={group.id} className="bg-surface">{group.name}</option>)}
          </select>
        </label>
        <label className="flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[13px] hover:bg-raised focus-within:outline-2 focus-within:outline-accent">
          <span className="text-muted">Status</span>
          <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)} className={`field-sizing-content cursor-pointer appearance-none rounded bg-transparent py-1 pr-2 text-ink outline-none ${focus}`}>
            <option value="all" className="bg-surface">All</option>
            {statusOrder.map((key) => <option key={key} value={key} className="bg-surface">{statusStyle[key].label}</option>)}
          </select>
        </label>
        <span role="status" className="px-2.5 text-[13px] text-muted tabular-nums">{total} {total === 1 ? "item" : "items"}</span>
        {notice && <span role="status" className={`ml-auto px-2.5 text-[12px] ${notice.error ? "text-red-600 dark:text-red-400" : "text-accent"}`}>{notice.text}</span>}
      </div>

      {groups.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">No items match these filters.</div>
      ) : groups.map((group, index) => (
        <section key={group.id} aria-labelledby={`manager-${group.id}`} className={index === 0 ? undefined : "mt-10"}>
          <h2 id={`manager-${group.id}`} className={index === 0 ? "sr-only" : "mb-3 flex items-center gap-2 text-lg font-medium tracking-tight"}>{group.name} <span className="rounded-full bg-raised px-2 py-0.5 text-xs text-muted tabular-nums">{group.entries.length}</span></h2>
          <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface">
            {group.entries.map((item) => {
              const key = itemKey(item);
              const currentStatus = item.status ?? "waiting";
              return (
                <li key={key} className="flex flex-wrap items-center gap-3 px-3 py-2.5 sm:flex-nowrap sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <Link prefetch={false} href={`/${key}`} className={`truncate text-[13px] font-medium hover:text-accent ${focus}`}>{item.name}</Link>
                    <p className="truncate text-[12px] text-muted">{item.access === "free" ? "Free" : "Pro"} · {key}</p>
                  </div>
                  <div role="group" className="flex flex-wrap items-center gap-1" aria-label={`Status for ${item.name}`}>
                    {statusOrder.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={currentStatus === option}
                        title={statusStyle[option].description}
                        disabled={pending === key}
                        onClick={() => setItemStatus(item, option)}
                        className={`min-h-7 rounded-full border px-2.5 text-[11px] font-medium motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${statusButtonStyle[option]} ${focus}`}
                      >
                        {statusStyle[option].label}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
