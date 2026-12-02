"use client";

import { useEffect, useRef, useState } from "react";
import { PromptLibrary, type PromptTemplate } from "./index";

const templates: PromptTemplate[] = [
  {
    id: "meeting",
    title: "Summarize a meeting",
    category: "Notes",
    body: "Summarize the meeting below for {audience} in under {length}. Lead with the decisions, then list open questions about {topic}.",
    variables: {
      audience: { description: "Who reads the summary" },
      length: { description: "How long it may be", default: "150 words" },
      topic: { description: "What the open questions are about" },
    },
  },
  {
    id: "release",
    title: "Write release notes",
    category: "Product",
    body: "Write release notes for {product} {version} for {audience}. Keep the tone {tone} and group the changes into New, Improved and Fixed.",
    variables: {
      product: { description: "Name of the product" },
      version: { description: "Version number, e.g. 2.4" },
      audience: { description: "Who reads the notes" },
      tone: { description: "How it should sound", default: "friendly" },
    },
  },
  {
    id: "error",
    title: "Explain an error",
    category: "Debug",
    body: "Explain this {language} error in plain words: {error}. Say what most likely caused it and suggest a fix that works with {framework}.",
    variables: {
      language: { description: "Programming language" },
      error: { description: "The error message" },
      framework: { description: "Framework or runtime in use" },
    },
  },
  {
    id: "email",
    title: "Draft a cold email",
    category: "Sales",
    body: "Draft a short cold email to {name}, {role} at {company}. Open with {hook} and ask for a 15-minute call. No more than {length}.",
    variables: {
      name: { description: "First name of the person" },
      role: { description: "Their job title" },
      company: { description: "Where they work" },
      hook: { description: "Something specific about them" },
      length: { description: "How long it may be", default: "120 words" },
    },
  },
];

// Like the upstream preview, the library plays by itself until someone touches it: it picks a template,
// types into its fields one character at a time, waits, then starts over fresh with the next script.
const scripts: { id: string; type: [string, string][] }[] = [
  { id: "release", type: [["product", "Relay"], ["version", "2.4"], ["audience", "existing customers"]] },
  { id: "error", type: [["language", "TypeScript"], ["error", "Cannot read properties of undefined"], ["framework", "Next.js"]] },
  { id: "meeting", type: [["audience", "the design team"], ["topic", "the onboarding flow"]] },
];

/** Sets an input's value the way typing does, so React's onChange fires. */
function typeInto(input: HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export function PromptLibraryDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [value, setValue] = useState("meeting");
  const stopped = useRef(false);

  useEffect(() => {
    const script = scripts[round % scripts.length];
    const steps: [number, () => void][] = [[round === 0 ? 700 : 900, () => setValue(script.id)]];
    script.type.forEach(([name, text], field) => {
      for (let n = 1; n <= text.length; n++) {
        const delay = n === 1 ? (field === 0 && round === 0 ? 2500 : 520) : 55 + ((n * 37) % 40);
        steps.push([delay, () => {
          const input = ref.current?.querySelector<HTMLInputElement>(`.ui-plic__panel:not([data-out]) .ui-plic__input[data-var="${name}"]`);
          if (input) typeInto(input, text.slice(0, n));
        }]);
      }
    });
    steps.push([3600, () => setRound((r) => r + 1)]);
    let index = 0;
    let timer = 0;
    const next = () => {
      if (stopped.current || index >= steps.length) return;
      timer = window.setTimeout(() => {
        if (stopped.current) return;
        steps[index][1]();
        index++;
        next();
      }, steps[index][0]);
    };
    next();
    return () => window.clearTimeout(timer);
  }, [round]);

  const stop = () => {
    stopped.current = true;
  };

  return (
    <div
      ref={ref}
      className="pli-demo"
      style={{ display: "grid", gridTemplateColumns: "min(620px, 100%)", placeContent: "start center", alignItems: "start", width: "100%" }}
      onPointerEnter={stop} onPointerDownCapture={stop} onKeyDownCapture={stop} onFocusCapture={stop}>
      <PromptLibrary key={round} templates={templates} value={value} onSelect={setValue} onUse={() => {}} />
    </div>
  );
}

export default PromptLibraryDemo;
