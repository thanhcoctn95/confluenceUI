/* Adapted from Affect UI (components/model-picker-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import "./index.css";

/*
 * Model Picker – the model menu of a chat composer. Point at a model and its speed, quality and cost
 * bars fill; thinking and web search are switches, effort unfolds, and the tray shows first-token time
 * and price for the choice.
 */

export type PickerModel = {
  id: string;
  name: string;
  description?: string;
  icon?: ReactNode;
  /** Strengths 1–5; cost 5 is the most expensive. Leave all three out for a router like Auto */
  speed?: number;
  quality?: number;
  cost?: number;
  latencyMs?: number;
  pricePerM?: number;
};
export type PickerEffort = "low" | "medium" | "high";

export type ModelPickerProps = {
  models?: PickerModel[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  thinking?: boolean;
  defaultThinking?: boolean;
  onThinkingChange?: (on: boolean) => void;
  webSearch?: boolean;
  defaultWebSearch?: boolean;
  onWebSearchChange?: (on: boolean) => void;
  effort?: PickerEffort;
  defaultEffort?: PickerEffort;
  onEffortChange?: (effort: PickerEffort) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "end";
  side?: "bottom" | "top";
  className?: string;
};

const DEFAULT_MODELS: PickerModel[] = [
  { id: "opus", name: "Opus 5.5", description: "Hardest problems", speed: 2, quality: 5, cost: 5, latencyMs: 2100, pricePerM: 25 },
  { id: "sonnet", name: "Sonnet 5.5", description: "Everyday work", speed: 4, quality: 4, cost: 3, latencyMs: 900, pricePerM: 15 },
  { id: "haiku", name: "Haiku 5.5", description: "Quick and light", speed: 5, quality: 3, cost: 1, latencyMs: 400, pricePerM: 4 },
  { id: "auto", name: "Auto", description: "Picks per message" },
];
const EFFORTS: PickerEffort[] = ["low", "medium", "high"];
const MULTIPLIER: Record<PickerEffort, number> = { low: 1.6, medium: 2.5, high: 4 };

export function ModelPicker({
  models = DEFAULT_MODELS,
  value,
  defaultValue,
  onChange,
  thinking,
  defaultThinking = false,
  onThinkingChange,
  webSearch,
  defaultWebSearch = false,
  onWebSearchChange,
  effort,
  defaultEffort = "medium",
  onEffortChange,
  open,
  defaultOpen = true,
  onOpenChange,
  align = "start",
  side = "bottom",
  className,
}: ModelPickerProps) {
  const [ownValue, setOwnValue] = useState(defaultValue ?? models[1]?.id ?? models[0]?.id ?? "");
  const [ownThinking, setOwnThinking] = useState(defaultThinking);
  const [ownWeb, setOwnWeb] = useState(defaultWebSearch);
  const [ownEffort, setOwnEffort] = useState<PickerEffort>(defaultEffort);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const chosen = value ?? ownValue;
  const isOpen = open ?? ownOpen;
  const on = thinking ?? ownThinking;
  const web = webSearch ?? ownWeb;
  const level = effort ?? ownEffort;
  const model = models.find((m) => m.id === chosen) ?? models[0];
  const varying = model.speed == null && model.quality == null && model.cost == null;
  const latency = model.latencyMs ? (on ? model.latencyMs * MULTIPLIER[level] : model.latencyMs) : 0;

  const setOpen = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const pick = (id: string) => {
    if (value === undefined) setOwnValue(id);
    onChange?.(id);
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const flipThinking = () => {
    if (thinking === undefined) setOwnThinking(!on);
    onThinkingChange?.(!on);
  };
  const flipWeb = () => {
    if (webSearch === undefined) setOwnWeb(!web);
    onWebSearchChange?.(!web);
  };
  const chooseEffort = (next: PickerEffort) => {
    if (effort === undefined) setOwnEffort(next);
    onEffortChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!list.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const index = models.findIndex((m) => m.id === chosen);
      const next = event.key === "Home" ? 0 : event.key === "End" ? models.length - 1
        : Math.min(Math.max((index < 0 ? active : index) + (event.key === "ArrowDown" ? 1 : -1), 0), models.length - 1);
      setActive(next);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(models[active]?.id ?? chosen);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  };

  const bars = (m: PickerModel) => (
    <span className="ui-mdpc__bars" aria-hidden="true">
      {(["speed", "quality", "cost"] as const).map((key) => (
        <span className="ui-mdpc__bar" key={key} data-key={key}>
          {Array.from({ length: 5 }, (_, i) => <i key={i} data-on={m[key] != null && i < (m[key] as number) || undefined} />)}
        </span>
      ))}
    </span>
  );

  return (
    <div className={["ui-mdpc", className].filter(Boolean).join(" ")} data-open={isOpen || undefined} data-align={align} data-side={side}>
      <button
        ref={trigger}
        type="button"
        className="ui-mdpc__trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="ui-mdpc-list"
        aria-label={`${model?.name ?? "Model"}${on ? ", extended thinking on" : ""}, change model`}
        onClick={() => setOpen(!isOpen)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(true); setActive(Math.max(0, models.findIndex((m) => m.id === chosen))); requestAnimationFrame(() => list.current?.focus()); } }}
      >
        <span className="ui-mdpc__glyph" aria-hidden="true">{model?.icon ?? model?.name.slice(0, 1)}</span>
        <span className="ui-mdpc__name">{model?.name}</span>
        {on && <span className="ui-mdpc__bulb" aria-hidden="true">✦</span>}
        <span className="ui-mdpc__chev" aria-hidden="true">⌄</span>
      </button>

      {isOpen && (
        <div className="ui-mdpc__menu" id="ui-mdpc-list" ref={list} role="listbox" tabIndex={0} aria-label="Model" aria-activedescendant={`ui-mdpc-opt-${active}`} onKeyDown={onListKey}>
          <div className="ui-mdpc__cols" aria-hidden="true"><span>MODEL</span><span className="ui-mdpc__col-labels"><i>SPEED</i><i>QUALITY</i><i>COST</i></span></div>
          {models.map((m, i) => {
            const isChosen = m.id === chosen;
            const index = Math.max(0, models.findIndex((x) => x.id === chosen));
            return (
              <button
                key={m.id}
                id={`ui-mdpc-opt-${i}`}
                type="button"
                role="option"
                aria-selected={isChosen}
                className="ui-mdpc__option"
                data-on={isChosen || undefined}
                data-active={active === (isChosen ? index : i) || undefined}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(m.id)}
              >
                <span className="ui-mdpc__glyph" aria-hidden="true">{m.icon ?? m.name.slice(0, 1)}</span>
                <span className="ui-mdpc__opt-text"><b>{m.name}{isChosen && <i aria-hidden="true">✓</i>}</b><span>{m.description}</span></span>
                {varying ? <span className="ui-mdpc__varies">Varies</span> : bars(m)}
              </button>
            );
          })}

          <div className="ui-mdpc__settings">
            <button type="button" className="ui-mdpc__setting" role="switch" aria-checked={on} onClick={flipThinking}>
              <span>Extended thinking</span><i className="ui-mdpc__switch" aria-hidden="true" />
            </button>
            {on && (
              <div className="ui-mdpc__effort" role="radiogroup" aria-label="Effort">
                <span>Effort</span>
                {EFFORTS.map((e) => (
                  <button key={e} type="button" role="radio" aria-checked={level === e} className="ui-mdpc__effort-btn" data-on={level === e || undefined} onClick={() => chooseEffort(e)} onKeyDown={(ev) => {
                    if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
                      ev.preventDefault();
                      const next = EFFORTS[(EFFORTS.indexOf(e) + (ev.key === "ArrowRight" ? 1 : EFFORTS.length - 1)) % EFFORTS.length];
                      chooseEffort(next);
                    }
                  }}>{e[0].toUpperCase() + e.slice(1)}</button>
                ))}
              </div>
            )}
            <button type="button" className="ui-mdpc__setting" role="switch" aria-checked={web} onClick={flipWeb}>
              <span>Web search</span><i className="ui-mdpc__switch" aria-hidden="true" />
            </button>
          </div>

          <div className="ui-mdpc__tray" role="status" aria-live="polite">
            {varying ? "Varies by message" : (
              <>~{latency >= 1000 ? `${(latency / 1000).toFixed(1)}s` : `${Math.round(latency)}ms`} first token · ${model.pricePerM} / M tokens</>
            )}
          </div>
          <div className="ui-mdpc__keys" aria-hidden="true"><kbd>↑↓</kbd><kbd>↵</kbd></div>
        </div>
      )}
    </div>
  );
}
