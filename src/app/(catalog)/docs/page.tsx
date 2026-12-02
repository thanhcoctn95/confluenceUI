import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "../../icons";
import { CodeExample } from "./code-example";
import { guides } from "./guides";

export const metadata: Metadata = {
  title: "Documentation · Confluence UI",
  description: "Explore the Confluence UI library and learn to install React components with shadcn CLI or MCP.",
};

const example = "/components/badge";
const registryConfig = `{
  "registries": {
    "@confluence": "https://confluence-ui.vercel.app/r/{name}.json"
  }
}`;
const textLink = "rounded-sm text-ink underline decoration-line underline-offset-4 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-accent";
const guideSection = "scroll-mt-6 border-t border-line pt-7";

export default function DocsPage() {
  return (
    <article className="mx-auto max-w-[60rem] px-5 pt-7 pb-16 sm:px-10 sm:pt-9 lg:px-8 xl:px-10">
      <header>
        <p className="flex items-center gap-2 text-sm text-muted">Docs <Icon name="chevron" className="size-3" /> <span className="text-ink">Introduction</span></p>
        <h1 className="mt-4 text-[2rem] leading-tight font-semibold tracking-tight text-ink sm:text-4xl">Introduction</h1>
        <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-muted">Confluence UI is a library of React components and Tailwind CSS. Try an item in the browser, then add its source to your project and make it your own.</p>
      </header>

      <nav aria-labelledby="quick-start" className="mt-9">
        <h2 id="quick-start" className="text-lg font-semibold tracking-tight text-ink">Getting started</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {guides.map(({ id, title, icon, description }) => (
            <li key={id} className="min-w-0">
              <Link href={`#${id}`} className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 hover:border-accent/45 hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:transition-colors">
                <span className="mb-3 flex items-center justify-between gap-3">
                  <span className="grid size-8 place-items-center rounded-lg border border-line bg-canvas text-ink"><Icon name={icon} className="size-4" /></span>
                  <Icon name="arrow" className="size-4 text-muted group-hover:text-accent motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                </span>
                <span className="font-medium text-ink">{title}</span>
                <span className="mt-1 text-sm leading-5 text-muted">{description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 space-y-9 text-sm leading-relaxed text-muted">
        <section id={guides[0].id} tabIndex={-1} aria-labelledby="library-title" className={guideSection}>
          <h2 id="library-title" className="mb-3 text-xl font-semibold tracking-tight text-ink">{guides[0].title}</h2>
          <p className="max-w-[72ch]">Open the <Link href="/components" className={textLink}>library</Link> to browse components, screens, blocks, illustrations, and motion effects. Try <Link href={example} className={textLink}>Badge</Link> to see how an item page works:</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            <li><strong className="font-medium text-ink">Preview:</strong> interact with the component and try it in light and dark themes.</li>
            <li><strong className="font-medium text-ink">Code:</strong> for Free items, read, copy, or download the TSX and Tailwind CSS files.</li>
          </ol>
          <p className="mt-3 max-w-[72ch]">Only Free items are available through the registry. They include the <a href="/catalog/AFFECTUI-LICENSE.txt" className={textLink}>Affect UI MIT license</a>.</p>
        </section>

        <section id={guides[1].id} tabIndex={-1} aria-labelledby="installation-title" className={guideSection}>
          <h2 id="installation-title" className="mb-3 text-xl font-semibold tracking-tight text-ink">{guides[1].title}</h2>
          <p className="max-w-[72ch]">Use a React project with Tailwind CSS v4. If you don’t have a <code className="text-ink">components.json</code> yet, run <code className="text-ink">npx shadcn@latest init</code> from the project root.</p>
          <p className="mt-3 mb-2">Merge the namespace into your existing <code className="text-ink">components.json</code>:</p>
          <CodeExample label="components.json" code={registryConfig} />
          <p className="mt-4 mb-2">Install your first component:</p>
          <CodeExample label="install command" code="npx shadcn@latest add @confluence/badge" />
          <p className="mt-4 max-w-[72ch]">Import <code className="text-ink">Badge</code> from <code className="break-words text-ink">@/components/ui/confluence/badge</code>, adjusting the path to your <code className="text-ink">aliases.ui</code>. The installed component imports its stylesheet automatically.</p>
          <h3 className="mt-5 text-base font-medium text-ink">Install by hand (no shadcn needed)</h3>
          <p className="mt-1 max-w-[72ch]">Copy the TSX and Tailwind CSS from the item’s Code tab. Import the CSS into your app’s Tailwind entry stylesheet and keep the MIT notice with the files. The components don’t depend on shadcn at runtime.</p>
        </section>

        <section id={guides[2].id} tabIndex={-1} aria-labelledby="mcp-title" className={guideSection}>
          <h2 id="mcp-title" className="mb-3 text-xl font-semibold tracking-tight text-ink">{guides[2].title}</h2>
          <p className="mb-3 max-w-[72ch]">Add <a href="#installation" className={textLink}>the registry namespace</a> first. Then run the command for your editor from the project root:</p>
          <div className="grid gap-3 lg:grid-cols-2">
            <CodeExample label="Cursor" code="npx shadcn@latest mcp init --client cursor" />
            <CodeExample label="Claude Code" code="npx shadcn@latest mcp init --client claude" />
            <CodeExample label="VS Code" code="npx shadcn@latest mcp init --client vscode" />
          </div>
          <p className="mt-4 max-w-[72ch]">Enable the shadcn MCP server in your editor if prompted. If it’s already configured, adding the namespace is enough. Try asking your agent:</p>
          <blockquote className="mt-3 rounded-lg border border-line bg-surface px-4 py-3 text-ink">“Find Badge in <code>@confluence</code> and add it to this project.”</blockquote>
        </section>
      </div>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5 text-sm">
        <Link href="/components" className={`inline-flex items-center gap-2 ${textLink}`}>Browse the library <Icon name="arrow" /></Link>
        <Link href="/design-system" className={textLink}>Design system</Link>
      </footer>
    </article>
  );
}
