"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { catalog, catalogGroups, demoDescription, freeCount, isReady, itemKey, readyCount, type CatalogItem, type CatalogSection } from "./catalog";
import { CatalogPreview } from "./catalog-preview";
import { defaultView, focus, nav, round, useCatalogUI } from "./catalog-shell";
import { CatalogSource, smallButton } from "./catalog-source";
import { CatalogStatusControl } from "./catalog-status-control";
import { Icon } from "./icons";

export function Library() {
  const { view, setView, query, setQuery, saved } = useCatalogUI();
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const term = query.trim().toLowerCase();
  const groups = catalogGroups
    .filter((group) => view.section === "all" || view.section === group.id)
    .map((group) => ({ ...group, entries: group.entries.filter((item) => (
      (!view.free || item.access === "free") && (view.status === "all" || isReady(item) === (view.status === "ready")) && (!view.bookmarked || saved.includes(itemKey(item))) && item.name.toLowerCase().includes(term)
    )) }))
    .filter((group) => group.entries.length > 0);
  const count = groups.reduce((total, group) => total + group.entries.length, 0);

  function openCode(item: CatalogItem) {
    flushSync(() => setSelected(item));
    dialog.current?.showModal();
  }

  return (
    <div className="px-4 pt-7 pb-12 sm:px-7 sm:pt-10">
      <h1 className="max-w-md motion-safe:animate-catalog-in text-[22px] leading-[1.25] font-medium tracking-[-.025em] sm:text-2xl">{view.bookmarked ? "Saved components" : <>Agent-ready UI for AI products –<br className="hidden sm:block" /> Tailwind CSS, ready to copy.</>}</h1>
      <div className="mt-7 mb-6 flex flex-wrap items-center gap-0.5 sm:mt-9 sm:mb-8">
        <button type="button" onClick={() => setView({ ...view, free: !view.free, status: "all" })} aria-pressed={view.free} className={`${nav} whitespace-nowrap text-accent aria-pressed:bg-accent/12`}><Icon name="spark" className="size-4" /> Free <span className="text-xs tabular-nums">{freeCount}</span></button>
        {(["ready", "waiting"] as const).map((status) => (
          <button key={status} type="button" aria-pressed={view.status === status} onClick={() => setView({ ...view, free: false, status: view.status === status ? "all" : status })} className={`${nav} whitespace-nowrap aria-pressed:bg-raised`}>
            {status === "ready" ? "Ready" : "Waiting"} <span className="text-xs text-muted tabular-nums">{status === "ready" ? readyCount : catalog.length - readyCount}</span>
          </button>
        ))}
        <label className="relative flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 text-[13px] hover:bg-raised focus-within:outline-2 focus-within:outline-accent">
          <Icon name="library" className="mr-1 size-4 text-muted" /> Section
          <select aria-label="Section" value={view.section} onChange={(event) => setView({ ...view, section: event.target.value as CatalogSection })} className="field-sizing-content cursor-pointer appearance-none rounded bg-transparent py-1 pr-4 text-muted outline-none">
            <option value="all" className="bg-surface">All{view.section === "all" ? "" : ` · ${catalog.length}`}</option>
            {catalogGroups.map((group) => <option key={group.id} value={group.id} className="bg-surface">{group.name}{view.section === group.id ? "" : ` · ${group.entries.length}`}</option>)}
          </select>
          <Icon name="down" className="pointer-events-none absolute right-2.5 size-3 text-muted" />
        </label>
        <span className="flex min-h-[30px] items-center gap-1.5 px-2.5 text-[13px]"><Icon name="palette" className="size-4 text-muted" /> Style <span className="text-muted">Clean</span></span>
        <span role="status" className="sr-only">{count} {count === 1 ? "item" : "items"}</span>
      </div>
      {groups.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">
          <p>{view.bookmarked && !saved.length ? "Save an item to find it here later." : "No items match these filters."}</p>
          <button type="button" onClick={() => { setQuery(""); setView(defaultView); }} className={`${smallButton} mt-4`}>Back to library</button>
        </div>
      ) : groups.map((group, index) => (
        <section key={group.id} aria-labelledby={`group-${group.id}`} className={index === 0 ? undefined : "mt-12"}>
          <h2 id={`group-${group.id}`} className={index === 0 ? "sr-only" : "mb-4 flex items-center gap-2 text-lg font-medium tracking-tight"}>{group.name} <span className="rounded-full bg-raised px-2 py-0.5 text-xs text-muted tabular-nums">{group.entries.length}</span></h2>
          <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {group.entries.map((item) => <li key={itemKey(item)}><CatalogCard item={item} onCode={openCode} /></li>)}
          </ul>
        </section>
      ))}
      <dialog ref={dialog} aria-labelledby="item-title" onClose={() => setSelected(null)} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-auto rounded-[18px] border border-line bg-surface p-5 text-ink shadow-2xl backdrop:bg-black/65 motion-safe:open:animate-catalog-in motion-safe:open:backdrop:animate-catalog-overlay">
        {selected && <><div className="mb-4 flex items-center justify-between gap-3"><h2 id="item-title" className="font-semibold">{selected.name}</h2><button type="button" aria-label="Close source" onClick={() => dialog.current?.close()} className={round}><Icon name="close" /></button></div><CatalogSource key={itemKey(selected)} item={selected} /></>}
      </dialog>
    </div>
  );
}

function CatalogCard({ item, onCode }: { item: CatalogItem; onCode: (item: CatalogItem) => void }) {
  const { saved, toggleSaved } = useCatalogUI();
  const id = itemKey(item);
  const isSaved = saved.includes(id);
  const demo = demoDescription(item);
  return (
    <article className="relative h-full rounded-[14px] border border-line bg-surface p-1.5 pb-0 hover:border-muted/40 motion-safe:transition-colors">
      <CatalogPreview item={item} thumbnail />
      <div className="pointer-events-none absolute inset-x-[18px] top-[18px] flex items-start justify-between gap-2 text-[11px] font-medium">
        <button type="button" aria-pressed={isSaved} aria-label={`Save ${item.name}`} onClick={() => toggleSaved(item)} className={`${round} pointer-events-auto relative z-10 size-[23px] aria-pressed:text-accent`}><Icon name="bookmark" className={`size-3.5 ${isSaved ? "fill-current" : ""}`} /></button>
        <CatalogStatusControl item={item} />
      </div>
      <div className="flex min-h-[57px] items-center gap-2 px-3">
        <div className="min-w-0 flex-1 text-[13px] leading-[19px]">
          <h3 className="truncate font-medium"><Link prefetch={false} href={`/${id}`} className="after:absolute after:inset-0 after:rounded-[14px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent">{item.name}</Link></h3>
          <p className="truncate text-muted">{item.description ?? demo ?? "Not implemented locally yet"}</p>
        </div>
        {(item.access === "free" || item.sourceFiles) ? <button type="button" onClick={() => onCode(item)} className={`${round} relative z-10`} aria-label={`View code for ${item.name}`} aria-haspopup="dialog"><Icon name="copy" className="size-3.5" /></button>
          : <a href={`https://www.affectui.com/${id}`} className={`${round} relative z-10 ${focus}`} aria-label={`${item.name} on Affect UI`}><Icon name="diagonal" className="size-3.5" /></a>}
      </div>
    </article>
  );
}
