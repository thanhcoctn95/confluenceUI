"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { CatalogItem } from "./catalog";
import { copyText } from "./clipboard";
import { Icon } from "./icons";

const HighlightedCode = lazy(() => import("./catalog-highlight"));

export const smallButton = "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-raised px-3 text-xs text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-accent";

export function CatalogSource({ item }: { item: CatalogItem }) {
  const [file, setFile] = useState(0);
  // Some catalog entries list codePath again inside sourceFiles; keep each file once so keys stay unique.
  const files = [...new Set([item.codePath, ...(item.sourceFiles ?? (item.stylePath ? [item.stylePath] : []))])];
  const path = files[file];
  return (
    <div className="min-w-0">
      {files.length > 1 && (
        <div role="group" aria-label="Source files" className="mb-3 flex flex-wrap items-center gap-2">
          {files.map((path, i) => <button key={path} type="button" onClick={() => setFile(i)} aria-pressed={file === i} className={`${smallButton} aria-pressed:bg-line`}>{item.sourceFiles ? path.split("/").at(-1) : i === 0 ? "TSX" : "Tailwind CSS"}</button>)}
          {item.stylePath && <a href="/catalog/AFFECTUI-LICENSE.txt" className="ml-auto text-xs text-muted underline underline-offset-4">MIT license</a>}
        </div>
      )}
      {path && <SourceFile key={path} path={path} />}
    </div>
  );
}

function SourceFile({ path }: { path: string }) {
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const preRef = useRef<HTMLPreElement>(null);
  const sourceUrl = `/api/source${path}`;

  useEffect(() => {
    const request = new AbortController();
    async function load() {
      try {
        const response = await fetch(sourceUrl, { cache: "no-store", signal: request.signal });
        if (!response.ok) throw new Error(`Unable to load source (${response.status})`);
        const text = await response.text();
        if (!request.signal.aborted) setSource(text);
      } catch {
        if (!request.signal.aborted) setError(true);
      }
    }
    void load();
    return () => request.abort();
  }, [sourceUrl]);

  async function copy() {
    if (!source) return;
    if (await copyText(source)) {
      setCopyStatus("Code copied.");
      return;
    }
    // Both clipboard APIs are blocked: select the code so ⌘C / Ctrl+C works.
    if (preRef.current) {
      const range = document.createRange();
      range.selectNodeContents(preRef.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    setCopyStatus("Couldn’t copy automatically. Select and copy the code below.");
  }

  if (error || !source?.trim()) {
    return <p role="status" className="rounded-xl border border-line bg-raised p-4 text-sm text-muted">{error ? "Couldn’t load the source file." : source === null ? "Loading code…" : "No code available yet."}</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-raised">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span className="mr-auto min-w-0 truncate font-mono text-xs text-muted">{path.split("/").at(-1)}</span>
        <span role="status" className="text-xs text-muted">{copyStatus}</span>
        <a href={sourceUrl} download className={smallButton}>Download</a>
        <button type="button" onClick={copy} className={smallButton}><Icon name="copy" className="size-3.5" /> Copy code</button>
      </div>
      <pre ref={preRef} tabIndex={0} className="catalog-code max-h-[55dvh] overflow-auto bg-raised p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        <code><Suspense fallback={source}><HighlightedCode source={source} path={path} /></Suspense></code>
      </pre>
    </div>
  );
}
