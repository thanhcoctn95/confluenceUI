"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { catalog, catalogGroups, freeCount, itemKey, type CatalogItem, type CatalogSection } from "./catalog";
import { toggleSaved, useBookmarks } from "./catalog-bookmarks";
import { ThemeSwitch } from "./catalog-theme";
import { CatalogStatus } from "./catalog-status";
import { guides } from "./docs/guides";
import { Icon } from "./icons";

export const focus = "focus-visible:outline-2 focus-visible:outline-accent";
export const nav = `flex min-h-[30px] min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] motion-safe:transition-colors hover:bg-raised aria-[current=page]:bg-raised ${focus}`;
export const round = `grid size-[30px] shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted hover:bg-raised hover:text-ink motion-safe:transition motion-safe:active:scale-95 ${focus}`;

const groups = catalogGroups.map((group) => ({ ...group, entries: [...group.entries].sort((a, b) => a.name.localeCompare(b.name, "en")) }));
const designSystemLinks = ["Overview", "Colors", "Typography", "Radius", "Shadows", "Spacing", "Motion", "Iconography", "Focus", "Layers"].map((name) => ({ name, href: name === "Overview" ? "/design-system" : `/design-system/${name.toLowerCase()}` }));
type View = { section: CatalogSection; free: boolean; status: "all" | "ready" | "waiting"; bookmarked: boolean };
export const defaultView: View = { section: "all", free: false, status: "all", bookmarked: false };
const CatalogUI = createContext<{
  view: View;
  setView: (view: View) => void;
  query: string;
  setQuery: (query: string) => void;
  saved: string[];
  toggleSaved: (item: CatalogItem) => void;
} | null>(null);

export function useCatalogUI() {
  const context = useContext(CatalogUI);
  if (!context) throw new Error("Catalog UI must be rendered inside CatalogShell.");
  return context;
}

export function CatalogShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inLibrary = pathname === "/components";
  const [view, setView] = useState(defaultView);
  const [query, setQuery] = useState("");
  const saved = useBookmarks();
  const [banner, setBanner] = useState(true);
  const [desktop, setDesktop] = useState(true);
  const [mobile, setMobile] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const showSidebar = useRef<HTMLButtonElement>(null);
  const term = query.trim().toLowerCase();
  const matches = term ? catalog.filter((item) => item.name.toLowerCase().includes(term)) : [];

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key === "Escape" && document.activeElement === search.current) setQuery("");
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (!search.current?.getClientRects().length) flushSync(() => { setDesktop(true); setMobile(true); });
      search.current?.focus();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  function goToView(next: View) {
    setView(next);
    setQuery("");
    setMobile(false);
    if (inLibrary) window.scrollTo(0, 0);
  }

  return (
    <CatalogUI.Provider value={{ view, setView, query, setQuery, saved, toggleSaved }}>
      <a href="#catalog-main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:rounded focus:bg-surface focus:p-2">Skip to content</a>
      {banner && <div className="relative flex min-h-8 items-center justify-center gap-2 border-b border-accent/18 bg-accent/10 px-10 py-1 text-center text-xs font-medium text-accent">
        <Link href="/components" onClick={() => goToView({ ...defaultView, free: true })} className={`inline-flex items-center gap-1.5 rounded-sm ${focus}`}><Icon name="bolt" className="size-3.5 shrink-0 fill-current" /> Browse {freeCount} free Tailwind components <Icon name="arrow" className="size-3.5 shrink-0" /></Link>
        <button type="button" aria-label="Dismiss banner" onClick={() => setBanner(false)} className={`absolute right-2 grid size-7 cursor-pointer place-items-center rounded-sm hover:bg-accent/10 ${focus}`}><Icon name="close" className="size-3.5" /></button>
      </div>}
      <div className={`${desktop ? "lg:grid-cols-[16rem_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]"} lg:grid`}>
        <aside id="catalog-sidebar" aria-label="Catalog sidebar" className={`min-w-0 overflow-x-hidden border-b border-line bg-shell px-2.5 pt-2 pb-5 lg:sticky lg:top-0 lg:overflow-y-auto lg:border-0 ${banner ? "lg:max-h-[calc(100dvh-2rem)]" : "lg:max-h-dvh"} ${mobile ? "max-h-[65dvh] overflow-y-auto motion-safe:max-lg:animate-catalog-in" : "hidden"} ${desktop ? "lg:block" : "lg:hidden"}`}>
          <div className="flex h-9 items-center justify-between gap-2 pl-2 pr-1">
            <Link href="/components" onClick={() => goToView(defaultView)} className={`flex items-center gap-1.5 rounded text-[13px] font-medium ${focus}`}>
              <Icon name="logo" className="size-[15px]" /> Confluence UI
            </Link>
            <button type="button" onClick={() => { flushSync(() => setMobile(false)); menuButton.current?.focus(); }} aria-label="Close menu" className={`${nav} grid size-7 place-items-center p-0 text-muted lg:hidden`}><Icon name="close" className="size-3.5" /></button>
            <button type="button" onClick={() => { flushSync(() => setDesktop(false)); showSidebar.current?.focus(); }} aria-label="Hide sidebar" className={`${nav} hidden size-7 place-items-center p-0 text-muted lg:grid`}><Icon name="sidebar" className="size-3.5" /></button>
          </div>
          <label className="mt-2 mb-2.5 flex h-[34px] items-center gap-2 rounded-lg border border-transparent bg-surface px-2.5 text-muted focus-within:border-accent">
            <Icon name="search" className="size-4 shrink-0" />
            <span className="sr-only">Search catalog</span>
            <input type="search" ref={search} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search…" className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted" />
            <span aria-hidden="true" className="flex gap-0.5 text-[10px]"><kbd className="rounded bg-raised px-1 font-sans">⌘</kbd><kbd className="rounded bg-raised px-1 font-sans">K</kbd></span>
          </label>
          {term ? <nav aria-label="Search results">
            <p role="status" className="px-2.5 py-1 text-xs text-muted">{matches.length ? `${matches.length} results` : "No matching items"}</p>
            {matches.map((item) => <Link key={itemKey(item)} prefetch={false} href={`/${itemKey(item)}`} onClick={() => { setQuery(""); setMobile(false); }} className={nav}>{item.name}</Link>)}
          </nav> : <nav aria-label="Catalog sections">
            <Link href="/components" aria-current={inLibrary && view.section === "all" && !view.bookmarked ? "page" : undefined} onClick={() => goToView(defaultView)} className={nav}><Icon name="library" className="size-[15px] text-muted" /> Library</Link>
            <Link href="/docs" aria-current={pathname === "/docs" ? "page" : undefined} onClick={() => setMobile(false)} className={nav}><Icon name="book" className="size-[15px] text-muted" /> Docs <Icon name="chevron" className={`size-3 text-muted ${pathname === "/docs" ? "rotate-90" : ""}`} /></Link>
            {pathname === "/docs" && <ul>
              {guides.map(({ id, title }) => <li key={id}><a href={`#${id}`} onClick={() => flushSync(() => setMobile(false))} className={`${nav} pl-8 text-muted`}>{title}</a></li>)}
            </ul>}
            <details className="group" open={pathname.startsWith("/design-system")}>
              <summary className={`${nav} list-none [&::-webkit-details-marker]:hidden`}><Icon name="palette" className="size-[15px] text-muted" /> Design System <Icon name="chevron" className="size-3 text-muted group-open:rotate-90 motion-safe:transition-transform" /></summary>
              <ul>
                {designSystemLinks.map(({ name, href }) => <li key={href}><Link prefetch={false} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setMobile(false)} className={`${nav} pl-8 text-muted aria-[current=page]:text-ink`}>{name}</Link></li>)}
              </ul>
            </details>
            <Link href="/components" aria-current={inLibrary && view.bookmarked ? "page" : undefined} onClick={() => goToView({ ...defaultView, bookmarked: true })} className={nav}><Icon name="bookmark" className="size-[15px] text-muted" /> Saved <span className="text-xs text-muted tabular-nums">{saved.length}</span></Link>
            <div className="mt-7 flex min-h-[30px] items-center gap-2 px-2.5 text-[13px]"><Icon name="palette" className="size-[15px] text-muted" /> Style <span className="text-muted">Clean</span></div>
            {groups.map((group) => (
              <details key={group.id} className="group" open>
                <summary className={`${nav} list-none [&::-webkit-details-marker]:hidden`}><Icon name={group.icon} className="size-[15px] text-muted" /> {group.name} <span className="text-xs text-muted tabular-nums">{group.entries.length}</span><Icon name="chevron" className="size-3 text-muted group-open:rotate-90 motion-safe:transition-transform" /></summary>
                <ul>
                  {group.entries.map((item) => {
                    const href = `/${itemKey(item)}`;
                    return <li key={item.id}><Link prefetch={false} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => setMobile(false)} className={`${nav} justify-between pl-8 text-muted aria-[current=page]:text-ink`}><span className="truncate">{item.name}</span><CatalogStatus item={item} /></Link></li>;
                  })}
                </ul>
              </details>
            ))}
          </nav>}
        </aside>
        <main id="catalog-main" tabIndex={-1} className={`min-h-dvh min-w-0 bg-canvas lg:m-2 lg:rounded-[18px] lg:border lg:border-line ${desktop ? "lg:ml-0" : ""}`}>
          <header className="flex min-h-[54px] items-center justify-end gap-1 px-4 sm:px-7">
            <button ref={menuButton} type="button" aria-label={mobile ? "Close catalog menu" : "Open menu"} aria-controls="catalog-sidebar" aria-expanded={mobile} onClick={() => { flushSync(() => setMobile(!mobile)); if (!mobile) search.current?.focus(); }} className={`${round} mr-auto lg:hidden`}><Icon name="sidebar" className="size-3.5" /></button>
            {!desktop && <button ref={showSidebar} type="button" onClick={() => { flushSync(() => setDesktop(true)); search.current?.focus(); }} aria-label="Show sidebar" className={`${round} mr-auto hidden lg:grid`}><Icon name="sidebar" className="size-3.5" /></button>}
            <ThemeSwitch />
            <a href="https://github.com/flohoeller/affectui" className={`inline-flex min-h-7 items-center gap-1.5 rounded-full bg-raised px-2.5 text-[13px] hover:bg-line ${focus}`}><Icon name="github" className="size-3.5" /> <span className="hidden sm:inline">Upstream</span><span className="sr-only sm:hidden">Upstream on GitHub</span></a>
            <Link href="/components" onClick={() => goToView({ ...defaultView, free: true })} className={`inline-flex min-h-7 items-center gap-1 rounded-full border border-accent/25 bg-accent/12 px-2.5 text-xs text-accent hover:bg-accent/20 ${focus}`}><Icon name="bolt" className="size-3 fill-current" /> Free library</Link>
            <a href="/catalog/AFFECTUI-LICENSE.txt" className={`inline-flex min-h-7 items-center rounded-full bg-raised px-2.5 text-xs hover:bg-line ${focus}`}>MIT<span className="hidden sm:inline">&nbsp;license</span></a>
          </header>
          {children}
        </main>
      </div>
    </CatalogUI.Provider>
  );
}
