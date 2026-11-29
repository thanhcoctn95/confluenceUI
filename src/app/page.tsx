import type { Metadata } from "next";
import Link from "next/link";
import { catalog, freeCount } from "./catalog";
import { ThemeSwitch } from "./catalog-theme";
import { HomeShowcase, ScreenShowcase } from "./home-showcase";
import { Icon } from "./icons";

export const metadata: Metadata = {
  title: "Confluence UI — React UI for AI products",
  description: "268 ready-to-copy React components, screens, blocks, illustrations and motion effects for AI products.",
};

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent";
const sectionTitle = "mx-auto max-w-2xl text-center text-[28px] leading-[1.2] font-medium tracking-[-.035em] sm:text-[38px]";
const sectionText = "mx-auto mt-4 max-w-xl text-center text-sm leading-6 text-muted sm:text-[15px]";

const faqs = [
  ["What is Confluence UI?", "A catalog of hand-designed React components, screens, blocks, illustrations and motion effects for AI products. Every piece is a file you copy into your project and own from then on."],
  ["Do I need Tailwind or another UI library?", "The local pieces use Tailwind CSS and CSS variables. There is no animation library and no extra component dependency."],
  ["How do I add a component?", "Open any item in the library, switch to the Code tab and copy the React and stylesheet files into the same folder of your app."],
  ["Are the previews real React?", "Yes. Every ready preview is the actual local component running in the catalog, not a screenshot."],
  ["Does it work in light and dark mode?", "Yes. Use the theme switch above; every piece follows the same color tokens in both themes."],
  ["What is free?", `${freeCount} items are marked Free in the library and can be copied without a license. The rest link to their original upstream source.`],
];

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-shell text-ink">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-shell/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 sm:gap-6 sm:px-5">
          <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent"><Icon name="logo" className="size-4" /><span className="hidden sm:inline">Confluence UI</span><span className="sm:hidden">Confluence</span></Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {[["Library", "/components"], ["Docs", "/docs"], ["Design system", "/design-system"]].map(([name, href]) => (
              <Link key={href} href={href} className="rounded-full px-3 py-1.5 text-[13px] text-muted hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{name}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeSwitch />
            <a href="https://github.com/cavaldos/confluenceUI" className={`${button} hidden border border-line bg-raised hover:bg-line sm:inline-flex`}><Icon name="github" className="size-3.5" /> GitHub</a>
            <Link href="/components" className={`${button} shrink-0 whitespace-nowrap bg-ink px-3 text-shell hover:opacity-90 sm:px-4`}><span className="sm:hidden">Library</span><span className="hidden sm:inline">Browse library</span></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden px-5 pt-20 pb-24 text-center sm:pt-28 sm:pb-32">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-10 -z-10 size-96 rounded-full bg-[radial-gradient(circle,var(--primary),transparent_70%)] opacity-10 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 -z-10 size-96 rounded-full bg-[radial-gradient(circle,var(--accent),transparent_70%)] opacity-10 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute top-44 -left-16 hidden w-64 -rotate-3 rounded-xl border border-line bg-canvas p-4 text-left opacity-20 shadow-2xl lg:block">
            <div className="flex items-center justify-between text-[11px] text-muted"><span>Request approval</span><span>Auto ▾</span></div>
            <div className="mt-4 space-y-2"><div className="h-2 w-3/4 rounded bg-line" /><div className="h-2 w-1/2 rounded bg-line" /></div>
            <div className="mt-6 flex gap-2 text-[10px] text-muted"><span className="rounded-full bg-raised px-2 py-1">Work in a folder</span><span className="rounded-full bg-raised px-2 py-1">Connect apps</span></div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute top-40 -right-16 hidden w-72 rotate-3 rounded-xl border border-line bg-canvas p-4 text-left opacity-20 shadow-2xl lg:block">
            <div className="flex items-center justify-between text-[11px]"><span className="font-medium">Coder</span><span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] text-primary">Running</span></div>
            <p className="mt-3 text-[11px] text-muted">Build the page and wire up checkout</p>
            <div className="mt-4 h-1.5 rounded-full bg-line"><div className="h-1.5 w-2/3 rounded-full bg-primary" /></div>
            <p className="mt-3 text-[10px] text-muted">$0.42 · 1m 30s</p>
          </div>
          <Link href="/components" className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs text-accent hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-accent">
            {catalog.length} pieces · {freeCount} free <Icon name="arrow" className="size-3.5" />
          </Link>
          <h1 className="mx-auto mt-7 max-w-3xl text-[44px] leading-[1.05] font-medium tracking-[-.05em] sm:text-[68px]">UI for AI agents</h1>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-7 text-muted sm:text-base">React components for agent runs, tool calls, approvals and chat. Copy one file, keep the code, ship your product.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/components" className={`${button} bg-ink px-5 text-shell hover:opacity-90`}>Browse library <Icon name="arrow" className="size-4" /></Link>
            <Link href="/docs" className={`${button} border border-line bg-surface hover:bg-raised`}>Get started</Link>
          </div>
        </section>

        <section className="border-y border-line/60 px-5 py-10">
          <div className="mx-auto max-w-5xl text-center">
            <p className="text-xs text-muted">Built for the stack you already ship</p>
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-10 gap-y-5 text-[15px] font-medium tracking-tight text-muted opacity-70 sm:gap-x-14">
              {["React", "Next.js", "Tailwind CSS", "TypeScript", "shadcn CLI", "React 19"].map((name) => <li key={name}>{name}</li>)}
            </ul>
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>Agents first,<br />the rest of your app too</h2>
            <p className={sectionText}>Real React previews for the pieces AI products need most — and the ordinary UI around them.</p>
            <HomeShowcase />
          </div>
        </section>

        <section className="border-y border-line/60 bg-canvas px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>Complete screens,<br />not just parts</h2>
            <p className={sectionText}>The surrounding app is here as well: chat, integrations, CRM and analytics, ready to adapt.</p>
            <ScreenShowcase />
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>One file per piece,<br />code you own</h2>
            <p className={sectionText}>No black box. Copy the source, change a color, keep the rest.</p>
            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { icon: "terminal", title: "One command, one file", text: "Install with the shadcn CLI or copy from the Code tab. Each piece lands as one TSX file, styles included.", code: "npx shadcn@latest add ..." },
                { icon: "code", title: "Yours to change", text: "Plain React and CSS variables. Change a radius or a color, keep everything else.", code: "--radius: 12px;" },
                { icon: "palette", title: "Light and dark, built in", text: "Every piece follows your theme, and motion respects reduced-motion settings.", code: "className=\"dark\"" },
              ].map(({ icon, title, text, code }) => (
                <article key={title} className="rounded-[14px] border border-line bg-surface p-4">
                  <div className="grid h-40 place-items-center rounded-[10px] border border-line bg-stage">
                    <code className="rounded-md bg-canvas px-3 py-2 font-mono text-[11px] text-muted">{code}</code>
                  </div>
                  <div className="mt-4 flex items-center gap-2"><Icon name={icon as "terminal" | "code" | "palette"} className="size-4 text-accent" /><h3 className="text-[14px] font-medium">{title}</h3></div>
                  <p className="mt-2 text-[13px] leading-6 text-muted">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-line/60 bg-canvas px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-5xl">
            <h2 className={sectionTitle}>The details are done,<br />not just the happy path</h2>
            <p className={sectionText}>Loading, empty, error, approval and undo states are part of the work — not an afterthought.</p>
            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[14px] border border-line bg-surface p-4 opacity-70">
                <span className="text-[11px] text-muted">Generic chat widget</span>
                <div className="mt-4 space-y-2">{["Sending…", "Thinking…", "Done"].map((state) => <div key={state} className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5 text-[12px] text-muted"><span>{state}</span><span className="size-2 rounded-full bg-line" /></div>)}</div>
              </div>
              <div className="rounded-[14px] border border-accent/25 bg-surface p-4">
                <span className="text-[11px] text-accent">With Confluence UI</span>
                <div className="mt-4 space-y-2">{[
                  ["Agent Inbox", "3 waiting"],
                  ["Approval gate", "Needs you"],
                  ["Run recap", "Done"],
                ].map(([title, state]) => <div key={title} className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5 text-[12px]"><span>{title}</span><span className="rounded-full bg-raised px-2 py-0.5 text-[10px] text-muted">{state}</span></div>)}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-2xl">
            <h2 className={sectionTitle}>Questions, answered</h2>
            <div className="mt-12 border-t border-line">
              {faqs.map(([question, answer]) => (
                <details key={question} className="group border-b border-line py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium marker:hidden [&::-webkit-details-marker]:hidden">
                    {question}<Icon name="down" className="size-4 shrink-0 text-muted motion-safe:transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-xl pt-3 text-[13px] leading-6 text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-24 text-center sm:pb-32">
          <h2 className={sectionTitle}>Start with the free library</h2>
          <p className={sectionText}>{freeCount} pieces you can copy today, with the code in plain sight.</p>
          <Link href="/components" className={`${button} mt-8 bg-ink px-5 text-shell hover:opacity-90`}>Browse library <Icon name="arrow" className="size-4" /></Link>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas px-5 py-12 text-[13px]">
        <div className="mx-auto grid max-w-[1240px] gap-10 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2 font-medium"><Icon name="logo" className="size-4" /> Confluence UI</Link>
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-muted">Agent-ready React UI for AI products — one file each, code you own.</p>
          </div>
          {[
            ["Site", [["Home", "/"], ["Library", "/components"], ["Docs", "/docs"], ["Design system", "/design-system"]]],
            ["Explore", [["Components", "/components"], ["Blocks", "/components"], ["Illustrations", "/components"], ["Motion", "/components"]]],
            ["More", [["GitHub", "https://github.com/cavaldos/confluenceUI"], ["MIT license", "/catalog/AFFECTUI-LICENSE.txt"]]],
          ].map(([title, links]) => (
            <nav key={title as string} aria-label={title as string}>
              <h2 className="font-medium">{title}</h2>
              <ul className="mt-3 space-y-2 text-muted">
                {(links as [string, string][]).map(([name, href]) => <li key={name}><Link href={href} className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{name}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}
