"use client";

import { useEffect, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";

const focus = "focus-visible:outline-2 focus-visible:outline-accent";

export function FundingPrompt({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const pathname = usePathname();
  useEffect(() => {
    const isList = pathname === "/components";
    const isComponent = /^\/components\/[^/]+\/?$/.test(pathname);
    if (!isList && !isComponent) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    function show() {
      if (dialog.current?.open) return true;
      if (document.hidden || document.querySelector("dialog[open]") || !dialog.current) return false;
      dialog.current.showModal();
      return true;
    }

    const timer = setTimeout(() => {
      if (!show()) interval = setInterval(() => { if (show()) clearInterval(interval); }, 10000);
    }, isList ? 5000 : 120000);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, [pathname, dialog]);

  return (
    <dialog ref={dialog} closedby="any" aria-labelledby="funding-title" aria-describedby="funding-description" className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[420px] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-black/50">
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="grid size-11 place-items-center rounded-xl border border-line bg-raised text-accent"><Icon name="heart" className="size-5" /></div>
          <form method="dialog"><button aria-label="Close" className={`grid size-9 cursor-pointer place-items-center rounded-full border border-line text-muted hover:bg-raised hover:text-ink ${focus}`}><Icon name="close" /></button></form>
        </div>
        <p className="mt-6 text-xs font-medium tracking-wide text-muted uppercase">Support the project</p>
        <h2 id="funding-title" className="mt-2 text-xl font-semibold tracking-tight">Enjoying Confluence UI?</h2>
        <p id="funding-description" className="mt-2 text-sm leading-6 text-muted">If these components have been helpful, consider supporting the project. Your support helps keep it going.</p>
        <div className="mt-6 overflow-hidden rounded-xl border border-line">
          {[
            { name: "Star on GitHub", detail: "Support the project with a star", href: "https://github.com/cavaldos/confluenceUI", logo: "github" },
            { name: "GitHub Sponsors", detail: "Sponsor on GitHub", href: "https://github.com/sponsors/cavaldos", logo: "github" },
            { name: "Ko-fi", detail: "Buy me a coffee", href: "https://ko-fi.com/cavaldos", logo: "kofi" },
            { name: "PayPal", detail: "Make a contribution", href: "https://www.paypal.com/paypalme/nnkhanh29", logo: "paypal" },
          ].map((link) => (
            <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" className={`group flex min-h-16 items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0 hover:bg-raised motion-safe:transition-colors ${focus}`}>
              <span className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface">
                  <span className="size-[18px] bg-current" style={{ mask: `url(/sponsors/${link.logo}.svg) center / contain no-repeat` }} />
                </span>
                <span><span className="block text-sm font-medium">{link.name}</span><span className="mt-0.5 block text-xs text-muted">{link.detail}</span></span>
              </span>
              <Icon name="diagonal" className="size-4 shrink-0 text-muted group-hover:text-ink" />
            </a>
          ))}
        </div>
        <form method="dialog" className="mt-5 text-center"><button className={`min-h-9 cursor-pointer rounded-lg px-3 text-sm text-muted hover:bg-raised hover:text-ink ${focus}`}>Maybe later</button></form>
      </div>
    </dialog>
  );
}
