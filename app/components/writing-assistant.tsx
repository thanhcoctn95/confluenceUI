"use client";

import { useState } from "react";

const rewrites = {
  Shorter: "I’ll share an update on Friday.",
  Friendlier: "Thanks for checking in! I’ll have an update for you on Friday.",
  Formal: "I will provide a status update by Friday.",
};

export function WritingAssistant() {
  const [tone, setTone] = useState<keyof typeof rewrites>("Shorter");

  return (
    <section aria-label="Writing Assistant" className="w-full max-w-64 rounded-xl border border-violet-300/60 bg-linear-to-b from-violet-50 to-white p-3.5 text-zinc-900 shadow-sm dark:border-violet-400/20 dark:from-violet-950/40 dark:to-[#18181d] dark:text-zinc-100">
      <p className="mb-2 text-xs font-medium"><span className="text-violet-500" aria-hidden="true">✧</span> &nbsp;Polish your draft</p>
      <p aria-live="polite" className="min-h-9 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">{rewrites[tone]}</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {(Object.keys(rewrites) as (keyof typeof rewrites)[]).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={tone === option}
            onClick={() => setTone(option)}
            className="rounded-md border border-violet-400/20 px-2 py-1 text-[10px] hover:bg-violet-500/10 aria-pressed:bg-violet-500/15 aria-pressed:text-violet-700 dark:aria-pressed:text-violet-200"
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}
