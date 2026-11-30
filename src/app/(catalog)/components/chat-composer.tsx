"use client";

import { useState } from "react";
import { Icon } from "../../icons";

export function ChatComposer() {
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState("");

  return (
    <div className="w-[26rem] max-w-full">
      {message && <p role="status" className="mb-2 wrap-anywhere text-xs text-accent">Demo prompt sent: {message}</p>}
      <form
        className="overflow-hidden rounded-xl border border-line bg-surface focus-within:border-muted"
        onSubmit={(event) => {
          event.preventDefault();
          if (!prompt.trim()) return;
          setMessage(prompt.trim());
          setPrompt("");
        }}
      >
        <textarea
          aria-label="Prompt"
          placeholder="Start by typing…"
          rows={3}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          className="block w-full resize-none bg-transparent px-3 py-3 text-xs placeholder:text-muted focus:outline-none"
        />
        <div className="flex items-center gap-3 px-3 pb-2">
          <label className="mr-auto flex items-center gap-1.5 text-[11px] text-muted"><input type="checkbox" className="size-3 accent-accent" /> Request approval</label>
          <select aria-label="Model" className="max-w-24 rounded-md bg-raised px-1.5 py-1 text-[11px] text-muted"><option>Auto</option><option>Fast</option><option>Detailed</option></select>
          <button
            type="submit"
            aria-label="Send prompt"
            disabled={!prompt.trim()}
            className="grid size-7 cursor-pointer place-items-center rounded-md bg-ink text-canvas disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Icon name="arrow" className="size-3.5 -rotate-90" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line bg-canvas px-3 py-2 text-[10px] text-muted"><span className="flex items-center gap-1.5"><Icon name="layers" className="size-3 text-sky-400" /> Workspace</span><span className="flex items-center gap-1.5">Connected apps <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" /></span></div>
      </form>
    </div>
  );
}
