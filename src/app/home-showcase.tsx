"use client";

import Link from "next/link";
import { useState } from "react";
import { catalog, isReady, itemKey, sections, type CatalogItem, type CatalogSection } from "./catalog";
import { CatalogPreview } from "./catalog-preview";
import { Icon } from "./icons";

const tab = "flex min-h-8 cursor-pointer items-center rounded-full px-3 text-[13px] text-muted hover:text-ink motion-safe:transition-colors aria-selected:bg-surface aria-selected:text-ink focus-visible:outline-2 focus-visible:outline-accent";

function itemsFor(section: CatalogSection) {
  const entries = catalog.filter((item) => item.section === section);
  return (entries.filter(isReady).length ? entries.filter(isReady) : entries).slice(0, 6);
}

function ItemCard({ item }: { item: CatalogItem }) {
  return (
    <div className="group block rounded-[14px] border border-line bg-surface p-2.5 motion-safe:transition-colors hover:border-muted">
      <div className="relative">
        <CatalogPreview item={item} thumbnail />
        <span className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${item.access === "free" ? "bg-surface text-muted" : "bg-accent/15 text-accent"}`}>
          {item.access === "free" ? "Free" : "Sponsor"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 px-1 pt-3">
        <h3 className="truncate text-[13px] font-medium"><Link href={`/${itemKey(item)}`} className="rounded hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">{item.name}</Link></h3>
        <Icon name="diagonal" className="size-3.5 shrink-0 text-muted motion-safe:transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
      <p className="line-clamp-2 px-1 pb-1 pt-0.5 text-xs leading-5 text-muted">{item.description ?? "A ready-to-copy piece for your AI product."}</p>
    </div>
  );
}

export function HomeShowcase() {
  const [section, setSection] = useState<CatalogSection>("components");

  return (
    <>
      <div role="tablist" aria-label="Catalog sections" className="mt-9 flex flex-wrap justify-center gap-1 border-b border-line pb-3">
        {sections.map(({ id, name }) => (
          <button key={id} type="button" role="tab" id={`home-tab-${id}`} aria-selected={section === id} aria-controls="home-panel" onClick={() => setSection(id)} className={tab}>
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="home-panel" aria-labelledby={`home-tab-${section}`} className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {itemsFor(section).map((item) => <ItemCard key={itemKey(item)} item={item} />)}
      </div>
      <div className="mt-10 text-center">
        <Link href="/components" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-raised px-4 text-[13px] font-medium hover:bg-line focus-visible:outline-2 focus-visible:outline-accent">
          Explore all components <Icon name="arrow" className="size-4" />
        </Link>
      </div>
    </>
  );
}

const screenViews = [
  { name: "AI Chat / Start", title: "Good evening! What’s next on your list?", hint: "Help me brainstorm ideas for the launch", rows: ["New chat", "Folders", "Integrations"] },
  { name: "Integrations", title: "Connect your workspace", hint: "Search 120+ apps to connect", rows: ["Connected apps", "Available apps", "Requests"] },
  { name: "CRM", title: "Your pipeline, at a glance", hint: "Summarize this week’s deals", rows: ["Deals", "Contacts", "Tasks"] },
  { name: "Analytics", title: "What changed this week?", hint: "Compare the last 30 days", rows: ["Overview", "Reports", "Cohorts"] },
  { name: "AI Chat / Agents", title: "Your agents are working", hint: "Ask about the current run", rows: ["Agent Hub", "Runs", "Approvals"] },
];

export function ScreenShowcase() {
  const [index, setIndex] = useState(0);
  const view = screenViews[index];

  return (
    <>
      <div role="tablist" aria-label="Screen examples" className="mt-8 flex flex-wrap items-center justify-center gap-1 border-b border-line pb-3">
        {screenViews.map(({ name }, i) => (
          <button key={name} type="button" role="tab" id={`screen-tab-${i}`} aria-selected={index === i} aria-controls="screen-panel" onClick={() => setIndex(i)} className={tab}>
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="screen-panel" aria-labelledby={`screen-tab-${index}`} className="mx-auto mt-9 w-full max-w-5xl overflow-hidden rounded-[18px] border border-line bg-surface">
        <div className="flex h-9 items-center gap-2 border-b border-line px-3 text-[11px] text-muted">
          <span className="flex gap-1.5"><i className="size-2 rounded-full bg-line" /><i className="size-2 rounded-full bg-line" /><i className="size-2 rounded-full bg-line" /></span>
          <span className="mx-auto rounded-md bg-raised px-8 py-0.5">app.acme.com/chat</span>
        </div>
        <div className="grid min-h-[330px] grid-cols-[9rem_minmax(0,1fr)] sm:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="border-r border-line p-3">
            <div className="flex items-center gap-2 text-[12px] font-medium"><span className="grid size-5 place-items-center rounded bg-primary text-[10px] text-shell">A</span> Acme</div>
            <div className="mt-4 rounded-md bg-raised px-2 py-1.5 text-[11px]">+ New chat</div>
            <ul className="mt-5 space-y-3 text-[11px] text-muted">
              {view.rows.map((row) => <li key={row}>{row}</li>)}
            </ul>
          </div>
          <div className="flex flex-col items-center justify-center gap-4 px-5 py-12 text-center">
            <p className="text-lg font-medium tracking-tight sm:text-2xl">{view.title}</p>
            <div className="w-full max-w-md rounded-[10px] border border-line bg-canvas px-3 py-2.5 text-left text-[12px] text-muted">{view.hint}</div>
          </div>
        </div>
      </div>
    </>
  );
}
