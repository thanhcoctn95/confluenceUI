import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSwitch } from "../catalog-theme";
import { HomeShowcase, ScreenShowcase } from "../home-showcase";
import { CompareSection, GitHubStars, HomeHero, McpSection, Testimonials, TrustStrip } from "../home-sections";
import { Icon } from "../icons";

export const metadata: Metadata = {
  title: "Confluence UI — Free React UI for AI products",
  description: "Free React components, screens and blocks for AI products. One file each, no dependencies — copy them or let your agent add them.",
};

const sponsorUrl = "https://github.com/sponsors/cavaldos";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent";
const sectionTitle = "mx-auto max-w-2xl text-center text-[28px] leading-[1.2] font-medium tracking-[-.035em] sm:text-[38px]";
const sectionText = "mx-auto mt-4 max-w-xl text-center text-sm leading-6 text-muted sm:text-[15px]";

const faqs = [
  ["What is Confluence UI?", "A catalog of hand-designed React components, screens, blocks, illustrations and motion effects for AI products. Every piece is a file you copy into your project and own from then on."],
  ["Do I need Tailwind or another UI library?", "The local pieces use React and CSS variables. There is no animation library and no extra component dependency."],
  ["How do I add a component?", "Open any item in the library, switch to the Code tab and copy the React and stylesheet files into the same folder of your app."],
  ["Are the previews real React?", "Yes. Every ready preview is the actual local component running in the catalog, not a screenshot."],
  ["Does it work in light and dark mode?", "Yes. Use the theme switch above; every piece follows the same color tokens in both themes, and motion respects reduced-motion settings."],
  ["How can I support the project?", "Every item is free to copy and keep. If Confluence UI helps you, sponsor it on GitHub or Ko-fi — no subscription needed."],
  ["Can I use it in client projects?", "Yes. Everything is free for unlimited projects, for you and your clients."],
];

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-shell text-ink">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-shell/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 sm:gap-6 sm:px-5">
          <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent"><Icon name="logo" className="size-4" /><span className="hidden sm:inline">Confluence UI</span><span className="sm:hidden">Confluence</span></Link>
          <details className="relative hidden md:block">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3 py-1.5 text-[13px] text-muted hover:text-ink [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent">Library <Icon name="down" className="size-3 motion-safe:transition-transform group-open:rotate-180" /></summary>
            <div className="absolute top-full left-0 mt-1 w-44 rounded-xl border border-line bg-surface p-1 shadow-xl">
              {[["Components", "/components"], ["Screens", "/components"], ["Blocks", "/components"], ["Illustrations", "/components"], ["Motion", "/components"]].map(([name, href]) => (
                <Link key={name} href={href} className="block rounded-lg px-3 py-2 text-[13px] text-muted hover:bg-raised hover:text-ink">{name}</Link>
              ))}
            </div>
          </details>
          <Link href="/docs" className="hidden rounded-full px-3 py-1.5 text-[13px] text-muted hover:text-ink md:block focus-visible:outline-2 focus-visible:outline-accent">Docs</Link>
          <a href={sponsorUrl} className="hidden rounded-full px-3 py-1.5 text-[13px] text-muted hover:text-ink md:block focus-visible:outline-2 focus-visible:outline-accent">Sponsor</a>
          <div className="ml-auto flex items-center gap-2">
            <ThemeSwitch />
            <GitHubStars />
            <Link href="/login" className="hidden rounded-full bg-raised px-3 py-1.5 text-[13px] hover:bg-line sm:block focus-visible:outline-2 focus-visible:outline-accent">Log In</Link>
            <Link href="/components" className={`${button} shrink-0 whitespace-nowrap bg-ink px-3 text-shell hover:opacity-90 sm:px-4`}><span className="sm:hidden">Library</span><span className="hidden sm:inline">Browse library</span></Link>
          </div>
        </div>
      </header>

      <main id="content">
        <HomeHero />
        <TrustStrip />

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>Agents first,<br />the rest of your app too</h2>
            <p className={sectionText}>Real React previews for the pieces AI products need most — and the ordinary UI around them.</p>
            <HomeShowcase />
          </div>
        </section>

        <Testimonials />

        <section className="border-y border-line/60 bg-canvas px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>Complete screens,<br />not just parts</h2>
            <p className={sectionText}>The surrounding app is here as well: chat, integrations, CRM and analytics, ready to adapt.</p>
            <ScreenShowcase />
          </div>
        </section>

        <McpSection />

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-[1240px]">
            <h2 className={sectionTitle}>One file per piece,<br />code you own</h2>
            <p className={sectionText}>No black box. Copy the source, change a color, keep the rest.</p>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              <article className="rounded-[14px] border border-line bg-surface p-4">
                <div className="grid h-40 place-items-center rounded-[10px] border border-line bg-stage p-4">
                  <div className="w-full max-w-[240px] rounded-lg border border-line bg-surface p-3 text-[11px] shadow-sm">
                    <p className="text-muted">› zsh</p>
                    <p className="mt-2"><span className="text-muted">$</span> npx shadcn@latest add thinking-loader</p>
                    <p className="mt-2 text-accent">✓ Created 1 file</p>
                    <div className="mt-3 rounded-md border border-line bg-canvas px-2 py-1.5 text-muted">TSX &nbsp; thinking-loader.tsx <span className="float-right text-accent">New</span></div>
                  </div>
                </div>
                <h3 className="mt-4 text-[14px] font-medium">One command, one file</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">Install with the shadcn CLI or copy from the Code tab. Each piece lands as one TSX file, styles included.</p>
              </article>
              <article className="rounded-[14px] border border-line bg-surface p-4">
                <div className="grid h-40 place-items-center rounded-[10px] border border-line bg-stage p-4">
                  <div className="flex w-full max-w-[240px] items-center gap-3 rounded-lg border border-line bg-surface p-3 text-[11px]">
                    <span className="grid size-12 place-items-center rounded-full bg-raised text-[10px] text-muted">Preview</span>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-accent" /><span className="size-3 rounded-full bg-primary" /><span className="size-3 rounded-full bg-line" /></div>
                      <div className="h-1.5 rounded-full bg-line" />
                      <div className="h-5 rounded-md bg-primary/80" />
                    </div>
                  </div>
                </div>
                <h3 className="mt-4 text-[14px] font-medium">Yours to change</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">Plain React and CSS variables. Change a radius or a color, keep everything else.</p>
              </article>
              <article className="rounded-[14px] border border-line bg-surface p-4">
                <div className="grid h-40 place-items-center rounded-[10px] border border-line bg-stage p-4">
                  <div className="grid w-full max-w-[240px] grid-cols-2 gap-2 rounded-lg border border-line bg-surface p-3 text-[10px]">
                    <div className="rounded-md bg-canvas p-3 text-center text-muted">☀ Light</div>
                    <div className="rounded-md bg-ink p-3 text-center text-shell">☾ Dark</div>
                    <div className="col-span-2 rounded-md bg-raised p-2 text-center text-muted">motion-safe: reduced motion</div>
                  </div>
                </div>
                <h3 className="mt-4 text-[14px] font-medium">Light and dark, built in</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">Every piece follows your theme, and motion respects reduced-motion settings.</p>
              </article>
            </div>
          </div>
        </section>

        <CompareSection />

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
          <h2 className={sectionTitle}>Free to use, easy to support</h2>
          <p className={sectionText}>Every piece is yours to copy. If Confluence UI saves you time, sponsor the work.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/components" className={`${button} bg-ink px-5 text-shell hover:opacity-90`}>Browse library <Icon name="arrow" className="size-4" /></Link>
            <a href={sponsorUrl} className={`${button} border border-line bg-surface hover:bg-raised`}><Icon name="heart" className="size-4 text-accent" /> Sponsor</a>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas px-5 py-12 text-[13px]">
        <div className="mx-auto grid max-w-[1240px] gap-10 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2 font-medium"><Icon name="logo" className="size-4" /> Confluence UI</Link>
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-muted">Agent-ready React UI for AI products — one file each, no dependencies.</p>
            <a href={sponsorUrl} className="mt-4 inline-flex items-center gap-1.5 text-muted hover:text-accent"><Icon name="heart" className="size-3.5" /> Sponsor</a>
          </div>
          {[
            ["Site", [["Home", "/"], ["Components", "/components"], ["Screens", "/components"], ["Blocks", "/components"], ["Illustrations", "/components"], ["Motion", "/components"], ["Sponsor", sponsorUrl], ["Changelog", "/docs"]]],
            ["Docs", [["Introduction", "/docs"], ["Installation", "/docs"], ["Design System", "/design-system"], ["Accessibility", "/docs"], ["Guides", "/docs"], ["Compare", "/docs"]]],
            ["Legal & Account", [["Account", "/login"], ["License", "/catalog/AFFECTUI-LICENSE.txt"], ["Terms", "/docs"], ["Privacy", "/docs"], ["Refund", "/docs"], ["Imprint", "/docs"], ["Contact", "/docs"]]],
          ].map(([title, links]) => (
            <nav key={title as string} aria-label={title as string}>
              <h2 className="font-medium">{title}</h2>
              <ul className="mt-3 space-y-2 text-muted">
                {(links as [string, string][]).map(([name, href]) => <li key={name}>{href.startsWith("http") ? <a href={href} className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{name}</a> : <Link href={href} className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{name}</Link>}</li>)}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mx-auto mt-12 max-w-[1240px] text-xs text-muted">Created by Confluence UI</p>
      </footer>
    </div>
  );
}
