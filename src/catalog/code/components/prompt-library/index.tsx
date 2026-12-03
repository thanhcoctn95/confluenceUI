/* Adapted from Affect UI (components/prompt-library-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { Fragment, memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Prompt Library – saved templates with variables. Pick a template on the left, type straight into the
 * sentence, watch the finished prompt assemble in the preview below, and use it once every variable is filled.
 */

export type PromptTone = "blue" | "violet" | "amber" | "green" | "red" | "gray";
export type PromptVariable = { description?: string; default?: string };
export type PromptTemplate = {
  id: string;
  title: string;
  category?: string;
  tone?: PromptTone;
  /** Variables in curly braces, e.g. {audience} */
  body: string;
  variables?: Record<string, PromptVariable>;
};

export type PromptLibraryProps = {
  templates: PromptTemplate[];
  value?: string;
  defaultValue?: string;
  onSelect?: (id: string) => void;
  onUse?: (prompt: string, template: PromptTemplate, values: Record<string, string>) => void;
  onCopy?: (prompt: string) => void;
  title?: string;
  useLabel?: string;
  className?: string;
};

const TONES: PromptTone[] = ["blue", "violet", "amber", "green", "red", "gray"];
const VARIABLE = /\{([A-Za-z0-9_-]+)\}/g;

type Part = { text: string } | { name: string; tail: string };

/** Splits a body into text and variables; punctuation right after a variable sticks to it (no lone "." on a new line). */
function parse(body: string): Part[] {
  const parts: Part[] = [];
  let at = 0;
  for (const match of body.matchAll(VARIABLE)) {
    if (match.index > at) parts.push({ text: body.slice(at, match.index) });
    const end = match.index + match[0].length;
    const tail = /^[.,;:!?)\]"'’…]+/.exec(body.slice(end))?.[0] ?? "";
    parts.push({ name: match[1], tail });
    at = end + tail.length;
  }
  if (at < body.length) parts.push({ text: body.slice(at) });
  return parts;
}

const namesOf = (body: string) => [...new Set([...body.matchAll(VARIABLE)].map((m) => m[1]))];
const fill = (body: string, values: Record<string, string>) => body.replace(VARIABLE, (whole, name: string) => (values[name]?.trim() ? values[name] : whole));
const numbers = new Intl.NumberFormat("en");
/** About four characters per token. */
const estimate = (text: string) => Math.max(1, Math.round(text.length / 4));
const defaultsOf = (template: PromptTemplate) => {
  const values: Record<string, string> = {};
  for (const name of namesOf(template.body)) values[name] = template.variables?.[name]?.default ?? "";
  return values;
};
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Rolls a number to its new value over `duration` ms. */
function useRolling(target: number, duration: number) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    let frame = 0;
    if (reducedMotion() || from === target) {
      current.current = target;
      frame = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(frame);
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      current.current = from + (target - from) * easeOut(t);
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

type SwapEntry = { id: string; tone?: string; node: ReactNode };

/** Crossfades its content whenever `id` changes; the outgoing copy fades out underneath. */
function Swap({ id, tone, children }: { id: string; tone?: string; children: ReactNode }) {
  const latest = useRef<SwapEntry>({ id, tone, node: children });
  const [out, setOut] = useState<SwapEntry | null>(null);
  useLayoutEffect(() => {
    const prev = latest.current;
    latest.current = { id, tone, node: children };
    if (prev.id !== id) setOut(prev);
  }, [id, tone, children]);
  useEffect(() => {
    if (!out) return;
    const timer = window.setTimeout(() => setOut(null), 260);
    return () => window.clearTimeout(timer);
  }, [out]);
  return (
    <span className="ui-plic__swap">
      {out && <span key={`out-${out.id}`} className="ui-plic__swap-item" data-out="" data-tone={out.tone} aria-hidden="true">{out.node}</span>}
      <span key={id} className="ui-plic__swap-item" data-tone={tone}>{children}</span>
    </span>
  );
}

const stroke = { stroke: "currentColor", strokeWidth: 1.1, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7.25" cy="7.25" r="4.25" {...stroke} />
    <path d="m10.5 10.5 3 3" {...stroke} />
  </svg>
);
const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" {...stroke} />
    <path d="M10.5 5.5V4.25A1.75 1.75 0 0 0 8.75 2.5h-4.5A1.75 1.75 0 0 0 2.5 4.25v4.5c0 .97.78 1.75 1.75 1.75H5.5" {...stroke} />
  </svg>
);
const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m3.5 8.25 3 3 6-6.5" {...stroke} strokeWidth={1.4} />
  </svg>
);
const ArrowIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" {...stroke} strokeWidth={1.25} />
  </svg>
);

/** Boolean data attribute rendered as `data-x=""`, absent when off. */
const flag = (on: unknown) => (on ? "" : undefined);

type Flash = { name: string; n: number };

type PanelProps = {
  template: PromptTemplate;
  tone: PromptTone;
  values: Record<string, string>;
  flash: Flash | null;
  idBase: string;
  onChange?: (name: string, value: string) => void;
  onHint?: (name: string | null) => void;
  onEnter?: (name: string) => void;
  out?: boolean;
};

function Panel({ template, tone, values, flash, idBase, onChange, onHint, onEnter, out }: PanelProps) {
  const parts = parse(template.body);
  const names = namesOf(template.body);
  const filled = names.filter((name) => values[name]?.trim()).length;
  // Alternating a/b restarts the flash animation on every keystroke.
  const flashOf = (name: string) => (flash && flash.name === name ? (flash.n % 2 ? "a" : "b") : undefined);
  return (
    <div className="ui-plic__panel" data-out={flag(out)} aria-hidden={out || undefined} inert={out}>
      <div className="ui-plic__panel-head">
        <span className="ui-plic__panel-title" dir="auto" title={template.title}>{template.title}</span>
        {template.category && <span className="ui-plic__tag" data-tone={tone} dir="auto" title={template.category}>{template.category}</span>}
        {names.length > 0 && (
          <span className="ui-plic__count">
            {names.length <= 12 && (
              <span className="ui-plic__bars" aria-hidden="true">
                {names.map((name) => <span key={name} className="ui-plic__bar" data-on={flag(values[name]?.trim())} />)}
              </span>
            )}
            {filled}
            {" of "}
            {names.length}
            {" filled"}
          </span>
        )}
      </div>
      <p className="ui-plic__body" dir="auto">
        {parts.map((part, i) =>
          "text" in part ? (
            <Fragment key={i}>{part.text}</Fragment>
          ) : (
            <span key={i} className="ui-plic__glue">
              <span
                className="ui-plic__token"
                data-filled={flag(values[part.name]?.trim())}
                data-flash={flashOf(part.name)}
                onPointerEnter={(e) => e.pointerType === "mouse" && onHint?.(part.name)}
                onPointerLeave={(e) => e.pointerType === "mouse" && onHint?.(null)}
              >
                <span className="ui-plic__sizer" aria-hidden="true">{values[part.name] || part.name}</span>
                <input
                  className="ui-plic__input"
                  data-var={part.name}
                  size={1}
                  value={values[part.name] ?? ""}
                  placeholder={part.name}
                  aria-label={template.variables?.[part.name]?.description ? `${part.name} – ${template.variables[part.name].description}` : part.name}
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => onChange?.(part.name, e.target.value)}
                  onFocus={() => onHint?.(part.name)}
                  onBlur={() => onHint?.(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onEnter?.(part.name);
                    }
                  }}
                />
              </span>
              {part.tail}
            </span>
          ),
        )}
      </p>
      <div className="ui-plic__label" id={`${idBase}-preview`}>Preview</div>
      <div className="ui-plic__preview" dir="auto" aria-labelledby={`${idBase}-preview`} role="region">
        {parts.map((part, i) =>
          "text" in part ? (
            <Fragment key={i}>{part.text}</Fragment>
          ) : (
            <span key={i} className="ui-plic__glue">
              {values[part.name]?.trim() ? (
                <span className="ui-plic__fill" data-flash={flashOf(part.name)}>{values[part.name]}</span>
              ) : (
                <span className="ui-plic__hole">{`{${part.name}}`}</span>
              )}
              {part.tail}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

type OptionProps = {
  id: string;
  title: string;
  category?: string;
  tone: PromptTone;
  on: boolean;
  focusable: boolean;
  pick: (id: string) => void;
  register: (id: string, node: HTMLDivElement | null) => void;
};

const Option = memo(function Option({ id, title, category, tone, on, focusable, pick, register }: OptionProps) {
  return (
    <div
      ref={(node) => register(id, node)}
      className="ui-plic__option"
      role="option"
      aria-selected={on}
      tabIndex={focusable ? 0 : -1}
      onClick={() => pick(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick(id);
        }
      }}
    >
      <span className="ui-plic__option-title" dir="auto" title={title}>{title}</span>
      {category && <span className="ui-plic__tag" data-tone={tone} dir="auto" title={category}>{category}</span>}
    </div>
  );
});

type Notice = { id: number; kind: "copied" | "used" };

export function PromptLibrary({
  templates,
  value,
  defaultValue,
  onSelect,
  onUse,
  onCopy,
  title = "Prompts",
  useLabel = "Use prompt",
  className,
}: PromptLibraryProps) {
  const id = useId();
  const [ownId, setOwnId] = useState(defaultValue ?? templates[0]?.id);
  const chosenId = value ?? ownId;
  const template = templates.find((t) => t.id === chosenId) ?? templates[0];
  const [query, setQuery] = useState("");
  const [typed, setTyped] = useState<Record<string, Record<string, string>>>({});
  const valuesOf = (t: PromptTemplate) => ({ ...defaultsOf(t), ...typed[t.id] });
  const [flash, setFlash] = useState<Flash | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [useHover, setUseHover] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [status, setStatus] = useState("");

  // Category colors follow the order the categories appear.
  const toneByCategory = new Map<string, PromptTone>();
  for (const t of templates) if (t.category && !toneByCategory.has(t.category)) toneByCategory.set(t.category, TONES[toneByCategory.size % TONES.length]);
  const toneOf = (t: PromptTemplate): PromptTone => t.tone ?? toneByCategory.get(t.category ?? "") ?? "gray";

  const needle = query.trim().toLowerCase();
  const shown = needle ? templates.filter((t) => [t.title, t.category ?? "", t.body].some((s) => s.toLowerCase().includes(needle))) : templates;

  const choose = (next: string) => {
    if (next === chosenId) return;
    if (value === undefined) setOwnId(next);
    onSelect?.(next);
  };

  // On a switch the outgoing template stays a moment so it can fade out underneath the new one.
  const [leaving, setLeaving] = useState<{ id: string; key: number } | null>(null);
  const [shownId, setShownId] = useState(template?.id);
  const [switches, setSwitches] = useState(0);
  if (template && shownId !== template.id) {
    if (shownId && !reducedMotion()) setLeaving({ id: shownId, key: switches + 1 });
    setSwitches(switches + 1);
    setShownId(template.id);
    setHint(null);
    setFlash(null);
  }
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), 260);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  const leavingTemplate = leaving ? templates.find((t) => t.id === leaving.id) : undefined;

  const listRef = useRef<HTMLDivElement>(null);
  const options = useRef(new Map<string, HTMLDivElement>());
  const chooseRef = useRef(choose);
  useLayoutEffect(() => {
    chooseRef.current = choose;
  });
  const pick = useCallback((next: string) => chooseRef.current(next), []);
  const register = useCallback((key: string, node: HTMLDivElement | null) => {
    if (node) options.current.set(key, node);
    else options.current.delete(key);
  }, []);

  // The highlight slides along the list to the chosen option.
  const [glide, setGlide] = useState({ y: 0, h: 0, on: false, moved: false });
  const shownKey = shown.map((t) => t.id).join("|");
  const chosenShown = shown.some((t) => t.id === template?.id);
  useLayoutEffect(() => {
    const measure = () => {
      const node = template ? options.current.get(template.id) : undefined;
      setGlide((prev) => (node ? { y: node.offsetTop, h: node.offsetHeight, on: true, moved: prev.on } : { ...prev, on: false, moved: false }));
    };
    measure();
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [template?.id, shownKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!shown.length) return;
    const index = shown.findIndex((t) => t.id === template?.id);
    let next = -1;
    if (event.key === "ArrowDown") next = index < 0 ? 0 : Math.min(shown.length - 1, index + 1);
    else if (event.key === "ArrowUp") next = index < 0 ? shown.length - 1 : Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = shown.length - 1;
    else return;
    event.preventDefault();
    choose(shown[next].id);
    options.current.get(shown[next].id)?.focus();
  };

  const values = template ? valuesOf(template) : {};
  const names = template ? namesOf(template.body) : [];
  const missing = names.filter((name) => !values[name]?.trim());
  const ready = !!template && missing.length === 0;
  const prompt = template ? fill(template.body, values) : "";
  const tokens = useRolling(estimate(prompt), 420);

  const change = (name: string, text: string) => {
    if (!template) return;
    const key = template.id;
    setTyped((all) => ({ ...all, [key]: { ...valuesOf(template), ...all[key], [name]: text } }));
    setFlash((prev) => ({ name, n: (prev?.n ?? 0) + 1 }));
  };

  // Use pulses once when the last variable gets filled (not when switching to a template that is already full).
  const [pulses, setPulses] = useState(0);
  const wasReady = useRef(ready);
  const wasId = useRef(template?.id);
  useEffect(() => {
    if (ready && !wasReady.current && wasId.current === template?.id) {
      setPulses((n) => n + 1);
      setStatus("All variables filled");
    }
    wasReady.current = ready;
    wasId.current = template?.id;
  }, [ready, template?.id]);

  const root = useRef<HTMLDivElement>(null);
  const notices = useRef(0);
  const applyPrompt = () => {
    if (!ready || !template) return;
    onUse?.(prompt, template, values);
    setNotice({ id: ++notices.current, kind: "used" });
    setStatus(`${template.title} used`);
  };
  // Enter jumps to the next empty field, or uses the prompt once all are filled.
  const enter = (name: string) => {
    const inputs = [...(root.current?.querySelectorAll<HTMLInputElement>(".ui-plic__panel:not([data-out]) .ui-plic__input") ?? [])];
    const index = inputs.findIndex((input) => input.dataset.var === name);
    const next = [...inputs.slice(index + 1), ...inputs.slice(0, index)].find((input) => !input.value.trim());
    if (next) next.focus();
    else if (ready) applyPrompt();
  };
  const copy = async () => {
    // Only report a copy that happened: no clipboard API (plain http) or a denied permission shows nothing.
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      return;
    }
    onCopy?.(prompt);
    setNotice({ id: ++notices.current, kind: "copied" });
    setStatus("Prompt copied");
  };

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  // Last row: a notice, the hovered/focused variable, how many are missing, or the token estimate.
  const count = Math.round(tokens);
  let caption: ReactNode = template ? <>~{numbers.format(count)} {count === 1 ? "token" : "tokens"}</> : null;
  let captionId = "tokens";
  let captionTone: string | undefined;
  const hinted = hint && names.includes(hint) ? hint : null;
  if (notice) {
    caption = notice.kind === "copied" ? "Copied to clipboard" : "Prompt sent";
    captionId = `${notice.kind}-${notice.id}`;
    captionTone = "ok";
  } else if (hinted) {
    const description = template?.variables?.[hinted]?.description;
    caption = <><b>{hinted}</b> · {description ?? (values[hinted]?.trim() ? "filled" : "fill this in")}</>;
    captionId = `hint-${hinted}`;
  } else if (useHover && !ready) {
    caption = `Fill ${missing.length} more to use`;
    captionId = "missing";
  }

  return (
    <div ref={root} className={["ui-plic", className].filter(Boolean).join(" ")} role="group" aria-labelledby={`${id}-title`}>
      <div className="ui-plic__card">
        <div className="ui-plic__cols">
          <div className="ui-plic__side">
            <div className="ui-plic__side-head">
              <span id={`${id}-title`} className="ui-plic__title" title={title}>{title}</span>
              <span className="ui-plic__total">{numbers.format(templates.length)}</span>
            </div>
            <label className="ui-plic__search">
              <SearchIcon />
              <input
                type="search"
                value={query}
                placeholder="Search templates"
                aria-label="Search templates"
                aria-controls={`${id}-list`}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" && shown.length) {
                    e.preventDefault();
                    const target = shown.find((t) => t.id === template?.id) ?? shown[0];
                    choose(target.id);
                    options.current.get(target.id)?.focus();
                  } else if (e.key === "Escape" && query) {
                    e.preventDefault();
                    setQuery("");
                  }
                }}
              />
            </label>
            <div ref={listRef} id={`${id}-list`} className="ui-plic__list" data-scroll={flag(shown.length > 12)} role="listbox" aria-label="Templates" onKeyDown={onListKey}>
              <span className="ui-plic__glide" aria-hidden="true" data-on={flag(glide.on)} data-moved={flag(glide.moved)} style={{ transform: `translateY(${glide.y}px)`, height: glide.h }} />
              {shown.map((t) => {
                const on = t.id === template?.id;
                return (
                  <Option
                    key={t.id}
                    id={t.id}
                    title={t.title}
                    category={t.category}
                    tone={toneOf(t)}
                    on={on}
                    focusable={on || (!chosenShown && t === shown[0])}
                    pick={pick}
                    register={register}
                  />
                );
              })}
              {shown.length === 0 && <div className="ui-plic__empty">{templates.length ? "No templates match" : "No templates yet"}</div>}
            </div>
          </div>
          <div className="ui-plic__main">
            {leavingTemplate && leaving && (
              <Panel key={`out-${leaving.key}`} template={leavingTemplate} tone={toneOf(leavingTemplate)} values={valuesOf(leavingTemplate)} flash={null} idBase={`${id}-out`} out />
            )}
            {template && (
              <Panel key={template.id} template={template} tone={toneOf(template)} values={values} flash={flash} idBase={id} onChange={change} onHint={setHint} onEnter={enter} />
            )}
          </div>
        </div>
        <div className="ui-plic__foot">
          <span className="ui-plic__caption">
            <Swap id={captionId} tone={captionTone}>{caption}</Swap>
          </span>
          <button type="button" className="ui-plic__copy" onClick={() => void copy()} aria-label="Copy prompt" disabled={!template}>
            <span key={notice?.kind === "copied" ? "done" : "copy"} className="ui-plic__copy-icon" data-done={flag(notice?.kind === "copied")}>
              {notice?.kind === "copied" ? <CheckIcon /> : <CopyIcon />}
            </span>
            <span className="ui-plic__copy-text">Copy</span>
          </button>
          <button
            type="button"
            className="ui-plic__use"
            aria-disabled={!ready}
            data-pulse={pulses ? (pulses % 2 ? "a" : "b") : undefined}
            onClick={applyPrompt}
            onPointerEnter={() => setUseHover(true)}
            onPointerLeave={() => setUseHover(false)}
            onFocus={() => setUseHover(true)}
            onBlur={() => setUseHover(false)}
            title={useLabel}
          >
            <span className="ui-plic__use-label">{useLabel}</span>
            <ArrowIcon />
          </button>
        </div>
      </div>
      <span className="ui-plic__sr" role="status" aria-live="polite">{status}</span>
    </div>
  );
}

export default PromptLibrary;
