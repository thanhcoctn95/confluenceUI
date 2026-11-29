"use client";

import { useState } from "react";
import { Icon } from "../icons";

export function CodeExample({ label, code }: { label: string; code: string }) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied to clipboard.");
    } catch {
      setStatus("Select and copy the code below.");
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 border-b border-line px-3 py-1 text-xs text-muted">
        <span className="font-mono">{label}</span>
        <span role="status" className="order-last basis-full sm:order-0 sm:basis-auto sm:ms-auto">{status}</span>
        <button type="button" aria-label={`Copy ${label}`} onClick={copy} className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
          <Icon name="copy" className="size-3.5" /> Copy
        </button>
      </div>
      <pre aria-label={label} tabIndex={0} className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"><code>{code}</code></pre>
    </div>
  );
}
