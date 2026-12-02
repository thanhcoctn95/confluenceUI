/* Adapted from Affect UI (components/tool-activity-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Tool Activity – which tools an agent used, day by day, as a field of dots: each lights up in its tool's
 * color, stronger when busier, with today's calls and the total on top.
 */

export type ActivityTool = { id: string; name: string; color?: string };
export type ActivityDay = { label: string; counts: Record<string, number> };
export type ToolActivityProps = {
  tools?: ActivityTool[];
  days?: ActivityDay[];
  unit?: string;
  title?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

const PALETTE = ["#0190fe", "#ec4899", "#a651f0", "#12a5c7", "#e8b000", "#5fc88a", "#12a594", "#f97316"];
const nf = new Intl.NumberFormat("en-US");
const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `${Math.round(n / 1000)}k` : nf.format(n));

const DEFAULT_TOOLS: ActivityTool[] = [
  { id: "search", name: "Web search" }, { id: "code", name: "Code runner" },
  { id: "db", name: "Database" }, { id: "files", name: "Files" }, { id: "web", name: "Browser" },
];
const DEFAULT_DAYS: ActivityDay[] = Array.from({ length: 14 }, (_, i) => {
  const counts: Record<string, number> = {};
  DEFAULT_TOOLS.forEach((tool, row) => {
    const wave = Math.sin((i + row * 2) * 0.7) + 1;
    counts[tool.id] = Math.round(wave * (row + 2) * 2 + ((i * (row + 3)) % 7));
  });
  return { label: String(12 + i), counts };
});

export function ToolActivity({
  tools = DEFAULT_TOOLS,
  days = DEFAULT_DAYS,
  unit = "calls",
  title = "Tool Activity",
  icon,
  actionLabel = "Open",
  onAction,
  className,
}: ToolActivityProps) {
  const [cursor, setCursor] = useState<{ day: number; tool: number } | null>(null);
  const list = Array.isArray(tools) ? tools : [];
  const dates = Array.isArray(days) ? days : [];
  const total = dates.reduce((n, d) => n + Object.values(d.counts ?? {}).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0), 0);
  const today = dates.length ? Object.values(dates[dates.length - 1].counts ?? {}).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0) : 0;
  const maxBy = (id: string) => Math.max(1, ...dates.map((d) => d.counts?.[id] ?? 0));

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { setCursor(null); return; }
    const current = cursor ?? { day: 0, tool: 0 };
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      setCursor({ ...current, day: Math.min(Math.max(current.day + (event.key === "ArrowRight" ? 1 : -1), 0), Math.max(dates.length - 1, 0)) });
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setCursor({ ...current, tool: Math.min(Math.max(current.tool + (event.key === "ArrowDown" ? 1 : -1), 0), Math.max(list.length - 1, 0)) });
    } else if (event.key === "Home") { event.preventDefault(); setCursor({ ...current, day: 0 }); }
    else if (event.key === "End") { event.preventDefault(); setCursor({ ...current, day: Math.max(dates.length - 1, 0) }); }
  };

  const tickEvery = dates.length > 16 ? 4 : dates.length > 10 ? 3 : 2;
  const ticks = dates.map((d, i) => ({ d, i })).filter(({ i }) => i === dates.length - 1 || (dates.length - 1 - i) % tickEvery === 0);

  return (
    <section className={["ui-aact", className].filter(Boolean).join(" ")} aria-label={title}>
      <header className="ui-aact__head">
        <div className="ui-aact__heading">
          <span className="ui-aact__icon" aria-hidden="true">{icon ?? <svg viewBox="0 0 16 16" fill="currentColor"><path d="M9 1 3 9h4l-1 6 7-8H9z" /></svg>}</span>
          <h3 className="ui-aact__title">{title}</h3>
        </div>
        {onAction && <button type="button" className="ui-aact__btn" onClick={onAction}>{actionLabel}<span aria-hidden="true">→</span></button>}
      </header>

      <div className="ui-aact__body">
        <div className="ui-aact__totals">
          <span className="ui-aact__today">TODAY <i>·</i> <b>{short(today)}</b></span>
          <p><b>{short(total)}</b> {unit}</p>
          <span className="ui-aact__span">{dates.length} days · {list.length} tools</span>
        </div>

        <div className="ui-aact__chart">
          <div className="ui-aact__dots" role="group" tabIndex={0} aria-label={`${title} – arrow keys read each day and tool`} onKeyDown={onKey} onBlur={() => setCursor(null)}>
            {list.map((tool, row) => (
              <div className="ui-aact__row" key={tool.id}>
                <span className="ui-aact__name">{tool.name}</span>
                <div className="ui-aact__line">
                  {dates.map((day, i) => {
                    const count = day.counts?.[tool.id] ?? 0;
                    const strength = count > 0 ? 0.25 + (count / maxBy(tool.id)) * 0.75 : 0.08;
                    const color = tool.color ?? PALETTE[row % PALETTE.length];
                    const picked = cursor?.day === i && cursor.tool === row;
                    const dim = cursor && (cursor.day !== i && cursor.tool !== row);
                    return (
                      <span
                        key={`${day.label}-${i}`}
                        className="ui-aact__dot"
                        data-picked={picked || undefined}
                        data-dim={dim || undefined}
                        style={{ "--ui-aact-color": color, "--ui-aact-alpha": strength, animationDelay: `${(row + i) * 14}ms` } as CSSProperties}
                        title={`${tool.name} · ${day.label} · ${count} ${unit}`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="ui-aact__sr" role="status" aria-live="polite">
              {cursor ? `${list[cursor.tool]?.name} · ${dates[cursor.day]?.label} · ${dates[cursor.day]?.counts?.[list[cursor.tool]?.id ?? ""] ?? 0} ${unit}` : ""}
            </p>
          </div>
          <div className="ui-aact__axis" aria-hidden="true">
            {ticks.map(({ d, i }) => <span key={`${d.label}-${i}`} style={{ left: `${((i + 0.5) / dates.length) * 100}%` }}>{d.label}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
