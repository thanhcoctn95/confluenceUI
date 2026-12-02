import { Icon } from "../../icons";

const sources = [
  { name: "Notes", title: "Offsite brief and target budget", tint: "bg-zinc-400" },
  { name: "Team chat", title: "Dates that work for the whole team", tint: "bg-violet-400" },
  { name: "City guide", title: "Neighborhoods to stay in", tint: "bg-sky-400" },
];

export function AiAnswer() {
  return (
    <div className="w-[26rem] max-w-full rounded-lg border border-line bg-surface p-3.5 text-left text-[11px] leading-relaxed">
      <h3 className="font-semibold">Where should we host our team offsite?</h3>
      <ul aria-label="Sources" className="mt-2 grid grid-cols-3 gap-1.5">
        {sources.map(({ name, title, tint }) => (
          <li key={name} className="rounded-md border border-line bg-canvas p-1.5">
            <span className="flex items-center gap-1 text-[9px] text-muted"><span aria-hidden="true" className={`size-1.5 shrink-0 rounded-xs ${tint}`} /> {name}</span>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug font-medium">{title}</p>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted"><Icon name="spark" className="size-3 text-sky-400" /> Answer</div>
      <p className="mt-1"><strong>Lisbon is the best fit.</strong> It meets the team’s travel budget without cutting into the time we’ll spend together.</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
        <li><strong className="text-ink">Dates:</strong> Most of the team is free from Thursday to Sunday.</li>
        <li><strong className="text-ink">Stay:</strong> Look for two nearby apartments in Alfama.</li>
        <li><strong className="text-ink">Travel:</strong> Early flights let everyone arrive before lunch.</li>
      </ul>
      <p className="mt-2 border-t border-line pt-2 text-muted">Next step: compare two places to stay before booking.</p>
    </div>
  );
}
