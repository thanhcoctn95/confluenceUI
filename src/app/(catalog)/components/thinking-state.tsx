import { Icon } from "../../icons";

export function ThinkingState() {
  return (
    <section aria-label="Agent progress" className="w-[22rem] max-w-full px-4 py-2 text-xs">
      <div className="flex items-center gap-2 font-medium">
        <Icon name="activity" className="size-3.5 text-sky-400" /> Thinking <span className="text-[10px] text-muted tabular-nums">4s</span>
      </div>
      <ol className="mt-3 space-y-2 border-l border-line pl-4 text-[11px] text-muted">
        <li className="relative before:absolute before:top-1.5 before:-left-[19px] before:size-1.5 before:rounded-full before:bg-muted">
          <p>Searched</p>
          <ul aria-label="Searched sources" className="mt-1.5 flex flex-wrap gap-1">
            {["Team chat", "Project notes", "City guide", "Travel policy"].map((name) => <li key={name} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] text-ink">{name}</li>)}
          </ul>
        </li>
        <li className="relative before:absolute before:top-1.5 before:-left-[19px] before:size-1.5 before:rounded-full before:bg-muted">Reading notes about the trip</li>
        <li className="relative text-ink before:absolute before:top-1.5 before:-left-[19px] before:size-1.5 before:rounded-full before:bg-sky-400">Comparing travel options</li>
      </ol>
    </section>
  );
}
