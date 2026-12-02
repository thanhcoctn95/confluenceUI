"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { catalogGroups, itemKey, sortedCatalog, type CatalogItem, type CatalogSection } from "./catalog";
import { toggleSaved, useBookmarks } from "./catalog-bookmarks";
import { ThemeSwitch } from "./catalog-theme";
import { catalogDev } from "./catalog-mode";
import { CatalogWorkflowBadge } from "./catalog-status";
import { guides } from "./(catalog)/docs/guides";
import { Icon } from "./icons";
import { FundingPrompt } from "./funding-prompt";

export const focus = "focus-visible:outline-2 focus-visible:outline-accent";
export const nav = `flex min-h-[30px] min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] motion-safe:transition-colors hover:bg-raised aria-[current=page]:bg-raised ${focus}`;
export const round = `grid size-[30px] shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted hover:bg-raised hover:text-ink motion-safe:transition motion-safe:active:scale-95 ${focus}`;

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
  const [desktop, setDesktop] = useState(true);
  const [mobile, setMobile] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const showSidebar = useRef<HTMLButtonElement>(null);
  const fundingDialog = useRef<HTMLDialogElement>(null);
  const term = query.trim().toLowerCase();
  const matches = term ? sortedCatalog.filter((item) => item.name.toLowerCase().includes(term)) : [];

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    function onResize() {
      if (wide.matches) setMobile(false);
    }
    function shortcut(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (!search.current?.getClientRects().length) flushSync(() => wide.matches ? setDesktop(true) : setMobile(true));
      search.current?.focus();
    }
    wide.addEventListener("change", onResize);
    window.addEventListener("keydown", shortcut);
    return () => {
      wide.removeEventListener("change", onResize);
      window.removeEventListener("keydown", shortcut);
    };
  }, [pathname]);

  useEffect(() => {
    const container = scroll.current;
    const active = container?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!container || !active || term) return;

    const group = active.closest("details");
    if (group) group.open = true;
    if (!container.getClientRects().length) return;

    const containerRect = container.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (activeRect.top < containerRect.top || activeRect.bottom > containerRect.bottom) {
      container.scrollTop += activeRect.top - containerRect.top - (container.clientHeight - activeRect.height) / 2;
    }
  }, [pathname, term, mobile, desktop, view]);

  function closeMenu() {
    if (!mobile) return;
    flushSync(() => setMobile(false));
    menuButton.current?.focus({ preventScroll: true });
  }

  function goToView(next: View) {
    setView(next);
    setQuery("");
    closeMenu();
    if (inLibrary) window.scrollTo(0, 0);
  }

  return (
    <CatalogUI.Provider value={{ view, setView, query, setQuery, saved, toggleSaved }}>
      <a href="#catalog-main" inert={mobile} className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:rounded focus:bg-surface focus:p-2">Skip to content</a>
      <div className={`${desktop ? "lg:grid-cols-[16rem_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]"} lg:grid`}>
        {mobile && <div aria-hidden="true" onClick={closeMenu} className="fixed inset-0 z-40 bg-black/35 lg:hidden" />}
        <aside id="catalog-sidebar" aria-label="Catalog sidebar" role={mobile ? "dialog" : undefined} aria-modal={mobile || undefined} onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (query && event.target === search.current) setQuery("");
          else if (mobile) closeMenu();
        }} className={`fixed inset-y-0 left-0 z-50 h-dvh w-64 max-w-[calc(100%-3rem)] min-w-0 flex-col overflow-hidden border-r border-line bg-shell pt-2 shadow-xl after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-8 after:bg-linear-to-t after:from-shell lg:sticky lg:top-0 lg:z-auto lg:w-auto lg:max-w-none lg:self-start lg:border-0 lg:shadow-none ${mobile ? "flex" : "hidden"} ${desktop ? "lg:flex" : "lg:hidden"}`}>
          <div className="flex h-[38px] shrink-0 items-center justify-between gap-2 px-2.5 pl-[18px]">
            <Link href="/" onClick={closeMenu} className={`flex items-center gap-1.5 rounded text-[13px] font-medium ${focus}`}>
              <Icon name="logo" className="size-[15px]" /> Confluence UI
            </Link>
            <button ref={closeButton} type="button" onClick={closeMenu} aria-label="Close menu" className={`grid size-7 cursor-pointer place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink lg:hidden ${focus}`}><Icon name="close" className="size-3.5" /></button>
            <button type="button" onClick={() => { flushSync(() => setDesktop(false)); showSidebar.current?.focus(); }} aria-label="Hide sidebar" className={`hidden size-7 cursor-pointer place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink lg:grid ${focus}`}><Icon name="sidebar" className="size-3.5" /></button>
          </div>
          <label className="mx-2.5 mt-1 mb-0.5 flex h-[34px] shrink-0 items-center gap-2 rounded-lg border border-transparent bg-surface px-2.5 text-muted focus-within:border-accent [.light_&]:border-line [.light_&]:bg-canvas [.light_&]:focus-within:border-accent">
            <Icon name="search" className="size-4 shrink-0" />
            <span className="sr-only">Search catalog</span>
            <input type="search" ref={search} value={query} onChange={(event) => { setQuery(event.target.value); scroll.current?.scrollTo(0, 0); }} placeholder="Search…" className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted" />
            <span aria-hidden="true" className="flex gap-0.5 text-[10px]"><kbd className="rounded bg-raised px-1 font-sans">⌘</kbd><kbd className="rounded bg-raised px-1 font-sans">K</kbd></span>
          </label>
          <div ref={scroll} className="min-h-0 overflow-y-auto overscroll-contain px-2.5 pt-2.5 pb-9 scrollbar-none">
            {term ? <nav aria-label="Search results">
              <p role="status" className="px-2.5 py-1 text-xs text-muted">{matches.length ? `${matches.length} results` : "No matching items"}</p>
              {matches.map((item) => (
                <Link key={itemKey(item)} prefetch={false} href={`/${itemKey(item)}`} onClick={() => { setQuery(""); closeMenu(); }} className={`${nav} justify-between`}>
                  <span className="truncate">{item.name}</span>
                  <CatalogWorkflowBadge item={item} />
                </Link>
              ))}
            </nav> : <>
              <nav aria-label="Library navigation" className="grid gap-px">
                <Link href="/components" aria-current={inLibrary && view.section === "all" && !view.bookmarked ? "page" : undefined} onClick={() => goToView(defaultView)} className={nav}><Icon name="library" className="size-[15px] text-muted" /> Library</Link>
                <Link href="/docs" aria-current={pathname === "/docs" ? "page" : undefined} onClick={closeMenu} className={nav}><Icon name="book" className="size-[15px] text-muted" /> Docs <Icon name="chevron" className={`size-3 text-muted ${pathname === "/docs" ? "rotate-90" : ""}`} /></Link>
                {pathname === "/docs" && <ul>
                  {guides.map(({ id, title }) => <li key={id}><a href={`#${id}`} onClick={closeMenu} className={`${nav} pl-8 text-muted`}>{title}</a></li>)}
                </ul>}
                <details className="group" open={pathname.startsWith("/design-system")}>
                  <summary className={`${nav} list-none [&::-webkit-details-marker]:hidden`}><Icon name="palette" className="size-[15px] text-muted" /> Design System <Icon name="chevron" className="size-3 text-muted group-open:rotate-90 motion-safe:transition-transform" /></summary>
                  <ul>
                    {designSystemLinks.map(({ name, href }) => <li key={href}><Link prefetch={false} href={href} aria-current={pathname === href ? "page" : undefined} onClick={closeMenu} className={`${nav} pl-8 text-muted aria-[current=page]:text-ink`}>{name}</Link></li>)}
                  </ul>
                </details>
                <Link href="/components" aria-current={inLibrary && view.bookmarked ? "page" : undefined} onClick={() => goToView({ ...defaultView, bookmarked: true })} className={nav}><Icon name="bookmark" className="size-[15px] text-muted" /> Saved <span className="text-xs text-muted tabular-nums">{saved.length}</span></Link>
                {catalogDev && <Link href="/manager" aria-current={pathname === "/manager" ? "page" : undefined} onClick={closeMenu} className={nav}><Icon name="check" className="size-[15px] text-muted" /> Manager</Link>}
              </nav>
              <nav aria-label="Catalog sections" className="mt-7">
                <div className="flex min-h-[30px] items-center gap-2 px-2.5 text-[13px]"><Icon name="palette" className="size-[15px] text-muted" /> Style <span className="text-muted">Clean</span></div>
                {catalogGroups.map((group) => (
                  <details key={group.id} className="group not-first-of-type:mt-2" open>
                    <summary className={`${nav} list-none [&::-webkit-details-marker]:hidden`}><Icon name={group.icon} className="size-[15px] text-muted" /> {group.name} <span className="text-xs text-muted tabular-nums">{group.entries.length}</span><Icon name="chevron" className="size-3 text-muted group-open:rotate-90 motion-safe:transition-transform" /></summary>
                    <ul className="mt-0.5">
                      {group.entries.map((item) => {
                        const href = `/${itemKey(item)}`;
                        return (
                          <li key={item.id}>
                            <Link prefetch={false} href={href} aria-current={pathname === href ? "page" : undefined} onClick={closeMenu} className={`${nav} justify-between pr-3.5 pl-8 text-muted aria-[current=page]:text-ink`}>
                              <span className="truncate">{item.name}</span>
                              <CatalogWorkflowBadge item={item} />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
              </nav>
            </>}
          </div>
        </aside>
        <main id="catalog-main" inert={mobile} tabIndex={-1} className={`min-h-dvh min-w-0 bg-canvas lg:m-2 lg:rounded-[18px] lg:border lg:border-line ${desktop ? "lg:ml-0" : ""}`}>
          <header className="flex min-h-[54px] items-center justify-end gap-1 px-4 sm:px-7">
            <button ref={menuButton} type="button" aria-label="Open menu" aria-controls="catalog-sidebar" aria-expanded={mobile} onClick={() => { flushSync(() => setMobile(true)); closeButton.current?.focus(); }} className={`${round} mr-auto lg:hidden`}><Icon name="sidebar" className="size-3.5" /></button>
            {!desktop && <button ref={showSidebar} type="button" onClick={() => { flushSync(() => setDesktop(true)); search.current?.focus(); }} aria-label="Show sidebar" className={`${round} mr-auto hidden lg:grid`}><Icon name="sidebar" className="size-3.5" /></button>}
            <ThemeSwitch />
            <button type="button" onClick={() => fundingDialog.current?.showModal()} className={`inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full bg-raised px-2.5 text-[13px] hover:bg-line ${focus}`}><Icon name="heart" className="size-3.5 text-accent" /> Sponsor</button>
            <a href="https://github.com/cavaldos/confluenceUI" className={`inline-flex min-h-7 items-center gap-1.5 rounded-full bg-raised px-2.5 text-[13px] hover:bg-line ${focus}`}><Icon name="github" className="size-3.5" /> <span className="hidden sm:inline">GitHub</span><span className="sr-only sm:hidden">Confluence UI on GitHub</span></a>
            <Link href="/components" onClick={() => goToView({ ...defaultView, free: true })} className={`inline-flex min-h-7 items-center gap-1 rounded-full border border-accent/25 bg-accent/12 px-2.5 text-xs text-accent hover:bg-accent/20 ${focus}`}><Icon name="bolt" className="size-3 fill-current" /> Free library</Link>
            <a href="/catalog/AFFECTUI-LICENSE.txt" className={`inline-flex min-h-7 items-center rounded-full bg-raised px-2.5 text-xs hover:bg-line ${focus}`}>MIT<span className="hidden sm:inline">&nbsp;license</span></a>
          </header>
          {children}
        </main>
      </div>
      <FundingPrompt dialog={fundingDialog} />
    </CatalogUI.Provider>
  );
}
