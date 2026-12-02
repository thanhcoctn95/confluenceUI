export function ThinkingLoader() {
  return (
    <p role="status" className="inline-flex items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-700 shadow-sm dark:border-zinc-800 dark:bg-[#18181d] dark:text-zinc-300">
      <span aria-hidden="true" className="flex items-center gap-0.5">
        <span className="size-1.5 rounded-full bg-violet-500 motion-safe:animate-pulse" />
        <span className="size-1.5 rounded-full bg-violet-500/70 motion-safe:animate-pulse motion-safe:[animation-delay:160ms]" />
        <span className="size-1.5 rounded-full bg-violet-500/40 motion-safe:animate-pulse motion-safe:[animation-delay:320ms]" />
      </span>
      Thinking
    </p>
  );
}
