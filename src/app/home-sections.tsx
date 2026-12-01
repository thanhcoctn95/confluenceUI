"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InspectAgentCard } from "../catalog/code/illustrations/inspect-agent-card";
import { InspectComposer } from "../catalog/code/illustrations/inspect-composer";
import { copyText } from "./clipboard";
import { Icon } from "./icons";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent";
const sponsorUrl = "https://github.com/sponsors/cavaldos";
const githubRepo = "cavaldos/confluenceUI";

export function GitHubStars() {
  const [stars, setStars] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${githubRepo}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: { stargazers_count?: number }) => {
        if (typeof data.stargazers_count === "number") setStars(data.stargazers_count.toLocaleString("en-US"));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return (
    <a href={`https://github.com/${githubRepo}`} aria-label={stars === null ? "Confluence UI on GitHub" : `Confluence UI on GitHub, ${stars} stars`} className="hidden items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-xs text-muted hover:text-ink sm:inline-flex">
      <Icon name="github" className="size-3.5" /> {stars ?? "GitHub"}
    </a>
  );
}

export function HomeHero() {
  return (
    <section className={`home-hero px-5 pt-20 pb-28 text-center sm:pt-28 sm:pb-36`}>
      <div aria-hidden="true" className={`home-glow home-glowLeft`} />
      <div aria-hidden="true" className={`home-glow home-glowRight`} />

      <div className="relative mx-auto flex w-fit max-w-[620px] flex-col items-center">
        <div aria-hidden="true" className="home-sidePreview home-sideLeft hidden xl:block">
          <InspectComposer />
        </div>
        <div aria-hidden="true" className="home-sidePreview home-sideRight hidden xl:block">
          <InspectAgentCard />
        </div>
        <a href={sponsorUrl} className={`home-rise inline-flex items-center gap-0 rounded-full border border-line bg-surface p-0.5 text-xs hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-accent`}>
          <span className="flex items-center gap-1 rounded-full bg-accent/20 px-3 py-1 text-accent"><Icon name="heart" className="size-3" /> Sponsor</span>
          <span className="flex items-center gap-1.5 px-3 py-1 text-muted">Support Confluence UI <Icon name="arrow" className="size-3" /></span>
        </a>
        <h1 className={`home-rise home-delay1 mx-auto mt-7 max-w-4xl text-[44px] leading-[1.05] font-medium tracking-[-.055em] sm:text-[68px]`}>UI for AI agents</h1>
        <p className={`home-rise home-delay2 mx-auto mt-6 max-w-xl text-[15px] leading-7 text-muted sm:text-base`}>React components for agent runs, tool calls, approvals and chat.</p>
        <div className={`home-rise home-delay3 mt-8 flex flex-wrap items-center justify-center gap-3`}>
          <Link href="/components" className={`${button} bg-ink px-5 text-shell hover:opacity-90`}>Browse library <Icon name="arrow" className="size-4" /></Link>
          <Link href="/docs" className={`${button} border border-line bg-surface hover:bg-raised`}>Get started</Link>
        </div>
      </div>
    </section>
  );
}

const reviews = [
  { quote: "These feel truly innovative. Every component is careful about the states you normally forget.", name: "Matt Apperson", role: "OpenRouter" },
  { quote: "We rebuilt the core screens of recruitpilot with Confluence UI. Every component feels like a senior designer obsessed over it, and it drops straight into our React app. We shipped in days what would have taken us weeks.", name: "Mike", role: "recruitpilot" },
  { quote: "The agent components saved us a quarter of design work. They look considered in both themes and the motion never gets in the way.", name: "Sofia", role: "Northstar" },
];

export function Testimonials() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % reviews.length), 7000);
    return () => window.clearInterval(timer);
  }, []);
  const review = reviews[index];

  return (
    <section className="px-5 py-20 sm:py-28">
      <div className="relative mx-auto max-w-3xl text-center">
        <button type="button" aria-label="Previous review" onClick={() => setIndex((index + reviews.length - 1) % reviews.length)} className="absolute top-1/2 left-0 grid size-8 place-items-center rounded-full border border-line bg-surface text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent sm:-left-12">‹</button>
        <blockquote key={index} className={`home-rise text-[21px] leading-[1.5] font-medium tracking-[-.02em] sm:text-[26px]`}>
          “{review.quote}”
        </blockquote>
        <div className="mt-7 flex items-center justify-center gap-3 text-left">
          <span className="grid size-9 place-items-center rounded-full bg-raised text-xs font-medium text-muted">{review.name.slice(0, 1)}</span>
          <span className="text-[13px]"><span className="block font-medium">{review.name}</span><span className="text-muted">{review.role}</span></span>
        </div>
        <button type="button" aria-label="Next review" onClick={() => setIndex((index + 1) % reviews.length)} className="absolute top-1/2 right-0 grid size-8 place-items-center rounded-full border border-line bg-surface text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent sm:-right-12">›</button>
      </div>
    </section>
  );
}

export function McpSection() {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const command = `claude mcp add --transport http confluence-ui ${origin || "https://your-app.example"}/api/mcp`;

  return (
    <section className="border-y border-line/60 bg-canvas px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-5xl text-center">
        <h2 className="mx-auto max-w-2xl text-[28px] leading-[1.2] font-medium tracking-[-.035em] sm:text-[38px]">Built for agents,<br />not just for copy and paste</h2>
        <p className="mx-auto mt-4 flex items-center justify-center gap-2 text-[13px] text-muted"><Icon name="spark" className="size-4 text-accent" /> Connect once — your agent finds and adds the right piece.</p>
        <div className="mt-12 grid gap-4 text-left md:grid-cols-2">
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="text-[13px] text-muted">Add an onboarding checklist to the dashboard</p>
            <ul className="mt-5 space-y-3 font-mono text-[12px] text-muted">
              <li><span className="text-accent">✓</span> search_components &nbsp; “onboarding checklist” → Progress Tracker</li>
              <li><span className="text-accent">✓</span> get_component &nbsp; progress-tracker → usage, props, install</li>
              <li><span className="text-accent">✓</span> shadcn add &nbsp; @confluence-ui/progress-tracker</li>
            </ul>
            <p className="mt-5 text-[13px] leading-6 text-ink">Added the Progress Tracker above your stats — five steps, ticks that draw in, and it follows your theme.</p>
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="text-[13px] font-medium">Connect in one line</p>
            <div className="mt-4 rounded-lg border border-line bg-canvas p-3 font-mono text-[11px] leading-5 break-all text-muted sm:text-[12px]">{command}</div>
            <button type="button" onClick={async () => { if (!await copyText(command)) return; setCopied(true); window.setTimeout(() => setCopied(false), 1600); }} className="mt-3 inline-flex min-h-8 items-center gap-2 rounded-full border border-line bg-raised px-3 text-xs hover:bg-line focus-visible:outline-2 focus-visible:outline-accent">
              <Icon name={copied ? "check" : "copy"} className="size-3.5" /> {copied ? "Copied" : "Copy to clipboard"}
            </button>
            <p className="mt-4 text-[12px] leading-6 text-muted">Works with every MCP client. Everything is free to browse and copy. Prefer plain text? <Link href="/llms.txt" className="underline underline-offset-2 hover:text-ink">llms.txt</Link></p>
            <Link href="/docs" className={`${button} mt-4 border border-line bg-raised px-3`}>Set up your editor</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function ChatFrame({ enhanced }: { enhanced: boolean }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface p-3">
      <div className="flex items-center gap-2 border-b border-line pb-3 text-[11px] text-muted">
        <span className="flex gap-1.5"><i className="size-2 rounded-full bg-line" /><i className="size-2 rounded-full bg-line" /><i className="size-2 rounded-full bg-line" /></span>
        <span className="mx-auto rounded-md bg-raised px-8 py-0.5">app.acme.com/chat</span>
      </div>
      <div className="grid min-h-[300px] grid-cols-[7rem_minmax(0,1fr)] pt-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="space-y-3 text-[10px] text-muted sm:text-[11px]">
          <span className="flex items-center gap-1.5 font-medium text-ink"><span className="grid size-5 place-items-center rounded bg-primary text-[10px] text-shell">A</span> AgentHub</span>
          <span className={`block rounded-md px-2 py-1.5 ${enhanced ? "bg-accent/15 text-accent" : "bg-raised"}`}>+ New chat</span>
          {["Generate on-brand creative", "Q3 campaign ideas", "Landing page copy", "Competitor analysis"].map((item) => <span key={item} className="block truncate">{item}</span>)}
        </div>
        <div className="border-l border-line pl-4 text-[12px]">
          <p className="font-medium">Marketing Assistant</p>
          <p className="mt-1 text-[10px] text-muted">{enhanced ? "Online · 5 agents active" : "Just a chat"}</p>
          <div className="mt-8 rounded-lg border border-line bg-canvas p-3 text-[11px] leading-5 text-muted">
            Got it. I’ll pull your bestseller first, then line up the creative generation.
            {enhanced && <div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded-full bg-raised px-2 py-0.5 text-[10px]">Campaign Manager</span><span className="rounded-full bg-raised px-2 py-0.5 text-[10px]">Brand Research</span></div>}
          </div>
          <div className="mt-6 rounded-lg border border-line bg-canvas px-3 py-2 text-[11px] text-muted">Type your message…</div>
        </div>
      </div>
    </div>
  );
}

export function CompareSection() {
  const [value, setValue] = useState(50);
  return (
    <section className="border-y border-line/60 bg-canvas px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-5xl">
        <h2 className="mx-auto max-w-2xl text-center text-[28px] leading-[1.2] font-medium tracking-[-.035em] sm:text-[38px]">Same screen,<br />with the details done</h2>
        <div className="mt-10 flex items-center justify-center gap-4 text-[12px] text-muted">
          <span className="rounded-full bg-raised px-3 py-1">Videocoded</span>
          <span>← Drag to compare →</span>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-accent">With Confluence UI</span>
        </div>
        <div className="relative mt-8 select-none">
          <ChatFrame enhanced={false} />
          <div className={`absolute inset-0 home-compareTop`} style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}>
            <ChatFrame enhanced />
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-lg" style={{ left: `${value}%` }}>↔</span>
          <input type="range" min={0} max={100} value={value} onChange={(event) => setValue(Number(event.target.value))} aria-label="Drag to compare" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
        </div>
      </div>
    </section>
  );
}

export function TrustStrip() {
  const names = ["Cloudforce", "Dentsu Digital", "Moonshot AI", "Y Combinator", "elementum", "Terminal49", "meitu", "Voiceflow", "Toss", "RedNote", "Beacons", "Teamworks"];
  return (
    <section className="border-y border-line/60 px-5 py-12">
      <p className="text-center text-xs text-muted">Used by developers at</p>
      <div className={`home-marquee mt-8`}>
        <div className="home-marqueeTrack">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 ? "true" : undefined} className="flex shrink-0 items-center gap-12 pr-12 text-[15px] font-medium tracking-tight text-muted opacity-70 sm:gap-16 sm:pr-16">
              {names.map((name) => <li key={name} className="whitespace-nowrap">{name}</li>)}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
