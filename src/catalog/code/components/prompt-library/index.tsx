/* Adapted from Affect UI (components/prompt-library-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Prompt Library – saved templates with variables. Type straight into the sentence, watch the finished
 * prompt assemble below, and use it once every variable is filled.
 */

export type PromptVariable = { description?: string; default?: string };
export type PromptTemplate = {
  id: string;
  title: string;
  category?: string;
  tone?: string;
  /** Variables in curly braces, e.g. {audience} */
  body: string;
  variables?: Record<string, PromptVariable>;
};

export type PromptLibraryProps = {
  templates?: PromptTemplate[];
  value?: string;
  defaultValue?: string;
  onSelect?: (id: string) => void;
  onUse?: (prompt: string, template: PromptTemplate, values: Record<string, string>) => void;
  onCopy?: (prompt: string) => void;
  title?: string;
  useLabel?: string;
  className?: string;
};

const DEFAULT_TEMPLATES: PromptTemplate[] = [
  { id: "meeting", title: "Summarize a meeting", category: "Notes", body: "Summarize the meeting below for {audience} in under {length}." },
  {
    id: "release", title: "Write release notes", category: "Product",
    body: "Write release notes for {product} {version} for {audience}. Keep the tone {tone} and group the changes into New, Improved and Fixed.",
    variables: { tone: { default: "friendly" } },
  },
  { id: "error", title: "Explain an error", category: "Debug", body: "Explain this {language} error in plain words: {error}." },
  { id: "email", title: "Draft a cold email", category: "Sales", body: "Write a short cold email to {role} at {company} about {product}." },
];
const TONES: Record<string, string> = { Notes: "violet", Product: "purple", Debug: "amber", Sales: "green" };

function namesOf(body: string) {
  return Array.from(new Set(Array.from(body.matchAll(/\{([\w-]+)\}/g), (m) => m[1])));
}

export function PromptLibrary({
  templates = DEFAULT_TEMPLATES,
  value,
  defaultValue,
  onSelect,
  onUse,
  onCopy,
  title = "Prompts",
  useLabel = "Use prompt",
  className,
}: PromptLibraryProps) {
  const [ownId, setOwnId] = useState(defaultValue ?? (templates.some((t) => t.id === "release") ? "release" : templates[0]?.id ?? ""));
  const [query, setQuery] = useState("");
  const [allValues, setAllValues] = useState<Record<string, Record<string, string>>>({});
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selected = value ?? ownId;
  const template = templates.find((t) => t.id === selected) ?? templates[0];
  const names = template ? namesOf(template.body) : [];
  const values = { ...Object.fromEntries(names.map((n) => [n, template?.variables?.[n]?.default ?? ""])), ...(allValues[selected] ?? {}) };
  const filled = names.filter((n) => values[n]?.trim()).length;
  const ready = filled === names.length && names.length > 0;
  const prompt = template?.body.replace(/\{([\w-]+)\}/g, (_, n: string) => values[n]?.trim() || `{${n}}`) ?? "";
  const shown = templates.filter((t) => !query || `${t.title} ${t.category ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  const choose = (id: string) => {
    if (value === undefined) setOwnId(id);
    onSelect?.(id);
  };
  const setValue = (name: string, text: string) => {
    setAllValues((all) => ({ ...all, [selected]: { ...(all[selected] ?? {}), [name]: text } }));
    if (names.every((n) => n === name || values[n]?.trim())) setNotice("All variables filled");
  };
  const applyPrompt = () => {
    if (!ready || !template) return;
    onUse?.(prompt, template, values);
    setNotice("Prompt used");
  };
  const copy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(prompt).catch(() => {});
    onCopy?.(prompt);
    setCopied(true);
  };

  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const index = templates.findIndex((t) => t.id === selected);
      const next = event.key === "Home" ? 0 : event.key === "End" ? templates.length - 1
        : Math.min(Math.max(index + (event.key === "ArrowDown" ? 1 : -1), 0), templates.length - 1);
      choose(templates[next].id);
    }
  };
  const onFieldKey = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Enter") {
      event.preventDefault();
      const next = names[index + 1];
      if (next) listRef.current?.querySelectorAll("input")[index + 1]?.focus();
      else applyPrompt();
    }
  };

  // Render the sentence with real inline fields in place of the braces.
  const parts = template ? template.body.split(/(\{[\w-]+\})/g) : [];

  return (
    <section className={["ui-plic", className].filter(Boolean).join(" ")} aria-label={title}>
      <div className="ui-plic__card">
        <div className="ui-plic__cols">
          <div className="ui-plic__side">
            <h3 className="ui-plic__side-head">{title} <span>{templates.length}</span></h3>
            <div className="ui-plic__search">
              <span aria-hidden="true">⌕</span>
              <input ref={searchRef} value={query} placeholder="Search templates" aria-label="Search templates" onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => {
                if (e.key === "Escape") setQuery("");
                if (e.key === "ArrowDown") { e.preventDefault(); listRef.current?.focus(); }
              }} />
            </div>
            <div className="ui-plic__list" role="listbox" tabIndex={0} ref={listRef} aria-label="Templates" onKeyDown={onListKey}>
              {shown.map((t) => (
                <button key={t.id} type="button" role="option" aria-selected={t.id === selected} className="ui-plic__item" data-on={t.id === selected || undefined} onClick={() => choose(t.id)}>
                  <span>{t.title}</span>
                  {t.category && <i data-tone={t.tone ?? TONES[t.category] ?? "gray"}>{t.category}</i>}
                </button>
              ))}
              {!shown.length && <p className="ui-plic__empty">No templates.</p>}
            </div>
          </div>

          <div className="ui-plic__editor" key={template?.id}>
            <div className="ui-plic__editor-head">
              <h4>{template?.title}</h4>
              <span className="ui-plic__head-meta">
                {template?.category && <i data-tone={template.tone ?? TONES[template.category] ?? "gray"}>{template.category}</i>}
                <span>{filled} of {names.length} filled</span>
                <span className="ui-plic__dots" aria-hidden="true">{names.map((n, i) => <i key={n} data-on={!!values[n]?.trim() || undefined} style={{ "--ui-plic-i": i } as CSSProperties} />)}</span>
              </span>
            </div>
            <div className="ui-plic__sentence">
              {parts.map((part, i) => {
                const name = /^\{([\w-]+)\}$/.exec(part)?.[1];
                if (!name) return <span key={i}>{part}</span>;
                const index = names.indexOf(name);
                return (
                  <input
                    key={`${name}-${i}`}
                    className="ui-plic__field"
                    value={values[name] ?? ""}
                    placeholder={name}
                    aria-label={`${name}${template?.variables?.[name]?.description ? `, ${template.variables[name].description}` : ""}`}
                    style={{ width: `${Math.max(4, Math.min((values[name]?.length || name.length) + 1, 18))}ch` } as CSSProperties}
                    onChange={(e) => setValue(name, e.target.value)}
                    onKeyDown={(e) => onFieldKey(e, index)}
                  />
                );
              })}
            </div>
            <div className="ui-plic__preview">
              <span>PREVIEW</span>
              <p>{prompt}</p>
            </div>
          </div>
        </div>

        <footer className="ui-plic__tray">
          <span>~{Math.ceil(prompt.length / 4)} tokens</span>
          <span className="ui-plic__actions">
            <button type="button" className="ui-plic__copy" data-done={copied || undefined} onClick={copy}>{copied ? "✓ Copied" : "Copy"}</button>
            <button type="button" className="ui-plic__use" aria-disabled={!ready || undefined} onClick={applyPrompt}>{useLabel} <span aria-hidden="true">→</span></button>
          </span>
        </footer>
      </div>
      <p className="ui-plic__sr" role="status" aria-live="polite">{notice}</p>
    </section>
  );
}
