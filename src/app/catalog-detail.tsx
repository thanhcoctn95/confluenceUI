"use client";

import Link from "next/link";
import { useState } from "react";
import { demoDescription, isReady, itemKey, sections, type CatalogItem } from "./catalog";
import { CatalogPreview } from "./catalog-preview";
import { defaultView, focus, useCatalogUI } from "./catalog-shell";
import { CatalogSource, smallButton } from "./catalog-source";
import { CatalogStatusControl } from "./catalog-status-control";
import { Icon } from "./icons";

const tab = `flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] text-muted hover:text-ink motion-safe:transition-colors aria-pressed:bg-surface aria-pressed:text-ink ${focus}`;

export function CatalogDetail({ item }: { item: CatalogItem }) {
  const [showCode, setShowCode] = useState(false);
  const [preview, setPreview] = useState(0);
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">();
  const { saved, toggleSaved, setQuery, setView } = useCatalogUI();
  const group = sections.find((group) => group.id === item.section);
  const isSaved = saved.includes(itemKey(item));
  const demo = demoDescription(item);
  const free = item.access === "free";
  const upstream = `https://www.affectui.com/${itemKey(item)}`;
  const themedPreview = upstream.endsWith("/components/agent-checkpoints") || upstream.endsWith("/components/agent-crew") || upstream.endsWith("/components/agent-fleet") || upstream.endsWith("/components/agent-graph") || upstream.endsWith("/components/agent-sequence") || upstream.endsWith("/components/agent-handoff");

  return (
    <div className="mx-auto max-w-[74rem] px-4 pt-6 pb-14 sm:px-10 lg:px-[60px] lg:pt-7">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <Link href="/components" onClick={() => { setQuery(""); setView({ ...defaultView, section: group?.id ?? "all" }); }} className={`rounded hover:text-ink ${focus}`}>{group?.name ?? "Library"}</Link>
        <Icon name="chevron" className="size-3" />
        <span aria-current="page" className="text-ink">{item.name}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3 motion-safe:animate-catalog-in"><h1 className="text-[28px] leading-[1.375] font-semibold tracking-tight sm:text-[32px]">{item.name}</h1><CatalogStatusControl item={item} variant="buttons" /></div>
      <p className="mt-2 max-w-[95ch] text-sm leading-6 text-muted sm:text-base">{item.description ?? demo ?? "This component has not been implemented locally yet."}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {free ? <a href="#usage" className={`flex min-h-[34px] max-w-full items-center gap-2 rounded-[10px] border border-line bg-raised px-3 text-[13px] hover:border-muted ${focus}`}><Icon name="terminal" className="size-3.5 shrink-0 text-muted" /> <span className="truncate">Install in a Tailwind v4 project</span></a>
          : <a href={upstream} className={smallButton}><Icon name="bolt" className="size-3.5 text-accent" /> View on Affect UI <Icon name="diagonal" className="size-3" /></a>}
        <button type="button" aria-pressed={isSaved} onClick={() => toggleSaved(item)} className={`${smallButton} border border-line aria-pressed:text-accent`}><Icon name="bookmark" className={`size-3.5 ${isSaved ? "fill-current" : ""}`} /> Save</button>
      </div>
      {item.sourceFiles ? <p className="mt-3 text-xs text-muted">To reuse this local React demo, copy all files from the Code tab into the same folder, then import <code>{item.name.replaceAll(" ", "")}</code> from <code>./{item.id}</code>.</p>
        : demo && <p className="mt-3 text-xs text-muted">This is a local Tailwind demo; there’s no downloadable source in the catalog.</p>}
      <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2 sm:mt-7">
        <div role="group" aria-label="Item view" className="inline-flex items-center rounded-full bg-raised p-0.5">
          <button type="button" aria-pressed={!showCode} onClick={() => setShowCode(false)} className={tab}><Icon name="eye" className="size-3.5" /> Preview</button>
          {(free || item.sourceFiles) && <button type="button" aria-pressed={showCode} onClick={() => setShowCode(true)} className={tab}><Icon name="code" className="size-3.5" /> Code</button>}
        </div>
        {isReady(item) && !showCode && <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 px-2 text-[13px] text-muted sm:flex"><Icon name="palette" className="size-3.5" /> Style <span className="text-ink">Clean</span></span>
          {themedPreview && <div role="group" aria-label="Preview theme" className="flex rounded-full bg-raised p-0.5">
            {(["light", "dark"] as const).map((theme) => <button key={theme} type="button" aria-label={`${theme === "light" ? "Light" : "Dark"} preview`} aria-pressed={previewTheme === theme} onClick={() => setPreviewTheme(theme)} className={`grid size-7 cursor-pointer place-items-center rounded-full text-muted aria-pressed:bg-line aria-pressed:text-ink ${focus}`}><Icon name={theme === "light" ? "sun" : "moon"} className="size-3.5" /></button>)}
          </div>}
          <button type="button" onClick={() => setPreview(preview + 1)} className={smallButton}>Reset preview</button>
        </div>}
      </div>
      {showCode ? <div className="motion-safe:animate-catalog-in"><CatalogSource item={item} /></div> : <CatalogPreview key={preview} item={item} theme={previewTheme} />}
      {free && (
        <section id="usage" className="mt-9 scroll-mt-6 border-t border-line pt-6">
          <h2 className="text-xl font-semibold tracking-tight">Installation</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>Copy the React component and Tailwind stylesheet from the <button type="button" onClick={() => { setShowCode(true); document.getElementById("catalog-main")?.scrollIntoView(); }} className={`cursor-pointer rounded text-ink underline underline-offset-4 ${focus}`}>Code view</button>.</li>
            <li>Import the stylesheet after <code className="text-ink">@import &quot;tailwindcss&quot;;</code> in your main CSS file.</li>
            <li>Import the React component and retain the <a href="/catalog/AFFECTUI-LICENSE.txt" className="text-ink underline underline-offset-4">MIT license notice</a>.</li>
          </ol>
        </section>
      )}
    </div>
  );
}
