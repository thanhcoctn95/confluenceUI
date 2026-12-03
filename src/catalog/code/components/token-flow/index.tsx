/* Adapted from Affect UI (components/token-flow-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Token Flow – where an agent's tokens and cost went, as a Sankey diagram of cards: what filled the prompt
 * (system prompt, you, the agent, tool results, files, memory), which models read it, and what came of it
 * (answered, retried, cancelled). A soft wave sweeps through the bands left to right; the bands grow toward
 * new numbers and the numbers on the cards roll with them.
 */

export type TokenSourceKind = "system" | "user" | "agent" | "tool" | "file" | "memory";
export type TokenOutcomeTone = "delivered" | "retried" | "wasted";
export type TokenUnit = "tokens" | "cost";

export type TokenApp = {
  name: string;
  /** A Simple Icons path, drawn in color (or currentColor) */
  path?: string;
  /** Any node instead of a path */
  icon?: ReactNode;
  color?: string;
  /** Tile background */
  tile?: string;
};
export type TokenSource = {
  id: string;
  label?: string;
  kind?: TokenSourceKind;
  color?: string;
  /** A photo for kind user */
  avatar?: string;
  apps?: TokenApp[];
  /** How many apps there are in all – the rest shows as +N */
  total?: number;
  /** The extension printed on the page for kind file */
  file?: string;
};
export type TokenModel = { id: string; label?: string; logo?: ReactNode; price?: number; color?: string };
export type TokenOutcome = { id: string; label?: string; tone?: TokenOutcomeTone; color?: string };
export type TokenLink = { from: string; to: string; tokens: number; cost?: number };

export type TokenFlowProps = {
  sources?: TokenSource[];
  models?: TokenModel[];
  outcomes?: TokenOutcome[];
  links?: TokenLink[];
  previous?: { tokens?: number; cost?: number };
  unit?: TokenUnit;
  defaultUnit?: TokenUnit;
  onUnitChange?: (unit: TokenUnit) => void;
  streaming?: boolean;
  title?: string;
  height?: number;
  className?: string;
};

const KINDS: TokenSourceKind[] = ["system", "user", "agent", "tool", "file", "memory"];
const TONES: TokenOutcomeTone[] = ["delivered", "retried", "wasted"];
const P = "--ui-tflc";
const KIND_COLOR: Record<TokenSourceKind, string> = {
  system: `var(${P}-k-system)`,
  user: `var(${P}-k-user)`,
  agent: `var(${P}-k-agent)`,
  tool: `var(${P}-k-tool)`,
  file: `var(${P}-k-file)`,
  memory: `var(${P}-k-memory)`,
};
const KIND_LABEL: Record<TokenSourceKind, string> = {
  system: "System prompt",
  user: "You",
  agent: "Agent",
  tool: "Tool results",
  file: "Files",
  memory: "Memory",
};
const TONE_COLOR: Record<TokenOutcomeTone, string> = {
  delivered: `var(${P}-t-delivered)`,
  retried: `var(${P}-t-retried)`,
  wasted: `var(${P}-t-wasted)`,
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");

const fmtTokens = (value: number) => {
  const n = Math.max(0, Math.round(value));
  return n < 1e3
    ? String(n)
    : n < 99950
      ? `${(n / 1e3).toFixed(1)}K`
      : n < 999500
        ? `${Math.round(n / 1e3)}K`
        : n < 99995e4
          ? `${(n / 1e6).toFixed(1)}M`
          : `${(n / 1e9).toFixed(1)}B`;
};
/** The big number: whole thousands */
const fmtTokensBig = (value: number) => {
  const n = Math.max(0, Math.round(value));
  // Round once, then move up a unit: 999 600 reads "1.0M", not "1000K"
  return n >= 1e3 && Math.round(n / 1e3) < 1e3 ? `${Math.round(n / 1e3)}K` : fmtTokens(n);
};
const fmtCost = (value: number) => {
  const n = Math.max(0, value);
  return n === 0
    ? "$0"
    : n < 0.01
      ? "<$0.01"
      : n < 99.995
        ? `$${n.toFixed(2)}`
        : Math.round(n) < 1e4
          ? `$${Math.round(n).toLocaleString("en-US")}`
          : +(n / 1e3).toFixed(1) < 1e3
            ? `$${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`
            : `$${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
};
/** A price per million tokens as $ per 1K */
const fmtPer1K = (perMillion: number) => {
  const n = perMillion / 1e3;
  return n <= 0 ? "–" : n < 1e-4 ? "<$0.0001" : `$${n.toFixed(n < 0.01 ? 4 : 3)}`;
};
const fmtCostCard = (value: number) => {
  const n = Math.max(0, value);
  return n < 99.995 ? `$${n.toFixed(2)}` : fmtCost(n);
};
const fmtShare = (share: number) =>
  !Number.isFinite(share) || share <= 0 ? "0%" : share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`;
const uniqById = <T extends { id: string }>(list: T[] | undefined) =>
  (Array.isArray(list) ? list : []).filter(
    (item, index, all) =>
      !!item && typeof item.id === "string" && item.id !== "" && all.findIndex((other) => other?.id === item.id) === index,
  );

/* Pixel marks */
const MARK_DELAYS = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const AGENT_CELLS = ((seed: string) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let attempt = 0; attempt < 64; attempt++) {
    const bits = (h >> attempt % 26) & 63;
    const cells = [0, 1, 2].flatMap((row) => {
      const edge = (bits >> (row * 2)) & 1;
      return [edge, (bits >> (row * 2 + 1)) & 1, edge];
    });
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
})("agent");
const FULL_CELLS = [1, 1, 1, 1, 1, 1, 1, 1, 1];

function Mark({ cells = AGENT_CELLS, busy, color }: { cells?: number[]; busy?: boolean; color?: string }) {
  return (
    <span
      className="ui-tflc__mark"
      data-busy={busy ? "" : undefined}
      style={color ? ({ "--ui-tflc-mark": color } as CSSProperties) : undefined}
      aria-hidden="true"
    >
      {cells.map((on, index) => (
        <i key={index} data-on={on ? "" : undefined} style={{ animationDelay: `${MARK_DELAYS[index]}ms` }} />
      ))}
    </span>
  );
}

/* Hugeicons-style glyphs */
const GLYPHS = {
  brain: (
    <>
      <path d="M16.998 7.12652C17.3182 7.04393 17.654 7 18 7C20.2091 7 22 8.79086 22 11C22 13.2091 20.2091 15 18 15C17.6451 15 17.3009 14.9538 16.9733 14.867M16.998 7.12652C16.9993 7.08451 17 7.04233 17 7C17 4.79086 15.2091 3 13 3C11.0824 3 9.47994 4.34939 9.09041 6.15043M16.998 7.12652C16.9769 7.80763 16.7854 8.44584 16.4649 9M16.9733 14.867C16.9909 14.7472 17 14.6247 17 14.5C17 13.2905 16.1411 12.2816 15 12.05M16.9733 14.867C16.7957 16.0737 15.756 17 14.5 17H14C11.7909 17 10 18.7909 10 21M9.09041 6.15043C8.74377 6.05243 8.37801 6 8 6C5.79086 6 4 7.79086 4 10C4 10.3886 4.05542 10.7643 4.15878 11.1195M9.09041 6.15043C10.1015 6.43625 10.9498 7.10965 11.4649 8M4.15878 11.1195C2.9114 11.4832 2 12.6352 2 14C2 15.6569 3.34315 17 5 17C6.30622 17 7.41746 16.1652 7.82929 15M4.15878 11.1195C4.24921 11.4303 4.37632 11.7255 4.53513 12" />
      <path d="M11.8361 11.7435C11.3257 12.2353 10.453 12.3202 9.70713 11.9008C8.9612 11.4814 8.58031 10.6917 8.73535 10" />
    </>
  ),
  settings: (
    <>
      <path d="M15.5 12C15.5 13.933 13.933 15.5 12 15.5C10.067 15.5 8.5 13.933 8.5 12C8.5 10.067 10.067 8.5 12 8.5C13.933 8.5 15.5 10.067 15.5 12Z" />
      <path d="M21.011 14.0965C21.5329 13.9558 21.7939 13.8854 21.8969 13.7508C22 13.6163 22 13.3998 22 12.9669V11.0332C22 10.6003 22 10.3838 21.8969 10.2493C21.7938 10.1147 21.5329 10.0443 21.011 9.90358C19.0606 9.37759 17.8399 7.33851 18.3433 5.40087C18.4817 4.86799 18.5509 4.60156 18.4848 4.44529C18.4187 4.28902 18.2291 4.18134 17.8497 3.96596L16.125 2.98673C15.7528 2.77539 15.5667 2.66972 15.3997 2.69222C15.2326 2.71472 15.0442 2.90273 14.6672 3.27873C13.208 4.73448 10.7936 4.73442 9.33434 3.27864C8.95743 2.90263 8.76898 2.71463 8.60193 2.69212C8.43489 2.66962 8.24877 2.77529 7.87653 2.98663L6.15184 3.96587C5.77253 4.18123 5.58287 4.28891 5.51678 4.44515C5.45068 4.6014 5.51987 4.86787 5.65825 5.4008C6.16137 7.3385 4.93972 9.37763 2.98902 9.9036C2.46712 10.0443 2.20617 10.1147 2.10308 10.2492C2 10.3838 2 10.6003 2 11.0332V12.9669C2 13.3998 2 13.6163 2.10308 13.7508C2.20615 13.8854 2.46711 13.9558 2.98902 14.0965C4.9394 14.6225 6.16008 16.6616 5.65672 18.5992C5.51829 19.1321 5.44907 19.3985 5.51516 19.5548C5.58126 19.7111 5.77092 19.8188 6.15025 20.0341L7.87495 21.0134C8.24721 21.2247 8.43334 21.3304 8.6004 21.3079C8.76746 21.2854 8.95588 21.0973 9.33271 20.7213C10.7927 19.2644 13.2088 19.2643 14.6689 20.7212C15.0457 21.0973 15.2341 21.2853 15.4012 21.3078C15.5682 21.3303 15.7544 21.2246 16.1266 21.0133L17.8513 20.034C18.2307 19.8187 18.4204 19.711 18.4864 19.5547C18.5525 19.3984 18.4833 19.132 18.3448 18.5991C17.8412 16.6616 19.0609 14.6226 21.011 14.0965Z" />
    </>
  ),
  done: (
    <>
      <path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" />
      <path d="M8 12.5L10.5 15L16 9" />
    </>
  ),
  retry: (
    <>
      <path d="M16.3884 3L17.3913 3.97574C17.8393 4.41165 18.0633 4.62961 17.9844 4.81481C17.9056 5 17.5888 5 16.9552 5H9.19422C5.22096 5 2 8.13401 2 12C2 13.4872 2.47668 14.8662 3.2895 16" />
      <path d="M7.61156 21L6.60875 20.0243C6.16074 19.5883 5.93673 19.3704 6.01557 19.1852C6.09441 19 6.4112 19 7.04478 19H14.8058C18.779 19 22 15.866 22 12C22 10.5128 21.5233 9.13383 20.7105 8" />
    </>
  ),
  cancel: (
    <>
      <path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" />
      <path d="M14.9994 15L9 9M9.00064 15L15 9" />
    </>
  ),
  wrench: (
    <>
      <path d="M20.3584 13.3567C19.1689 14.546 16.9308 14.4998 13.4992 14.4998C11.2914 14.4998 9.50138 12.7071 9.50024 10.4993C9.50024 7.07001 9.454 4.83065 10.6435 3.64138C11.8329 2.45212 12.3583 2.50027 17.6274 2.50027C18.1366 2.49809 18.3929 3.11389 18.0329 3.47394L15.3199 6.18714C14.6313 6.87582 14.6294 7.99233 15.3181 8.68092C16.0068 9.36952 17.1234 9.36959 17.8122 8.68109L20.5259 5.96855C20.886 5.60859 21.5019 5.86483 21.4997 6.37395C21.4997 11.6422 21.5479 12.1675 20.3584 13.3567Z" />
      <path d="M13.5 14.5L7.32842 20.6716C6.22386 21.7761 4.433 21.7761 3.32843 20.6716C2.22386 19.567 2.22386 17.7761 3.32843 16.6716L9.5 10.5" />
      <path d="M5.50896 18.5H5.5" />
    </>
  ),
};

function Glyph({ name }: { name: keyof typeof GLYPHS }) {
  return (
    <svg
      className="ui-tflc__glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {GLYPHS[name]}
    </svg>
  );
}

const EXT_COLOR: Record<string, string> = {
  ts: "var(--ui-tflc-x-blue)",
  tsx: "var(--ui-tflc-x-blue)",
  js: "var(--ui-tflc-x-amber)",
  jsx: "var(--ui-tflc-x-amber)",
  json: "var(--ui-tflc-x-gray)",
  md: "var(--ui-tflc-x-gray)",
  txt: "var(--ui-tflc-x-gray)",
  css: "var(--ui-tflc-x-purple)",
  py: "var(--ui-tflc-x-teal)",
  pdf: "var(--ui-tflc-x-red)",
  csv: "var(--ui-tflc-x-green)",
  sql: "var(--ui-tflc-x-pink)",
};

/** A Mac-style page with the extension printed on it */
function DocIcon({ ext }: { ext: string }) {
  const key = ext.replace(/^\./, "").toLowerCase().slice(0, 4);
  const text = (key || "doc").toUpperCase();
  return (
    <svg className="ui-tflc__doc" viewBox="0 0 16 20" aria-hidden="true">
      <path
        className="ui-tflc__doc-page"
        d="M3 1.25h6.6l4.15 4.15V17.5a1.25 1.25 0 0 1-1.25 1.25H3A1.25 1.25 0 0 1 1.75 17.5v-15A1.25 1.25 0 0 1 3 1.25Z"
      />
      <path className="ui-tflc__doc-fold" d="M9.6 1.25v3.2a.95.95 0 0 0 .95.95h3.2" />
      <text
        className="ui-tflc__doc-ext"
        x="7.75"
        y="15.6"
        textAnchor="middle"
        fontSize={text.length > 3 ? 3.6 : 4.4}
        style={{ fill: EXT_COLOR[key] ?? "var(--ui-tflc-x-gray)" }}
      >
        {text}
      </text>
    </svg>
  );
}

function AppTile({ app }: { app: TokenApp }) {
  return (
    <span className="ui-tflc__app" style={app.tile ? { background: app.tile } : undefined}>
      {app.icon ? (
        <span className="ui-tflc__app-icon" aria-hidden="true">
          {app.icon}
        </span>
      ) : app.path ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={app.path} fill={app.color ?? "currentColor"} />
        </svg>
      ) : (
        <span className="ui-tflc__app-letter" aria-hidden="true">
          {(app.name.trim()[0] ?? "?").toUpperCase()}
        </span>
      )}
    </span>
  );
}

const appsOf = (source: TokenSource | undefined) =>
  source && Array.isArray(source.apps)
    ? source.apps.filter((app) => app && typeof app.name === "string" && app.name.trim())
    : [];

function Apps({ source }: { source: TokenSource }) {
  const apps = appsOf(source);
  const shown = apps.slice(0, 3);
  const more = Math.max(0, Math.round(num(source.total) || apps.length) - shown.length);
  if (!shown.length) return null;
  return (
    <span className="ui-tflc__apps" aria-hidden="true">
      {shown.map((app, index) => (
        <AppTile key={`${app.name}${index}`} app={app} />
      ))}
      {more > 0 && <span className="ui-tflc__app-more">+{more > 99 ? "99" : more}</span>}
    </span>
  );
}

/* Layout constants (px) */
const CARD_W = 164;
const MODEL_W = 188;
const CARD_PAD = 12;
const MIN_W = 680;
const COMPACT_BELOW = 600;
const CARD_W_COMPACT = 64;
const MODEL_W_COMPACT = 128;
const MIN_W_COMPACT = 264;
const TOP = 6;
const INSET = 10;
const MAX_FILL = 0.5;
const ROOM = 72;
const GAP = 8;
const CARD_MIN_H = 64;
const CARD_MAX_H = 96;
const SLIM_H = 28;
const SLIM_FROM = 7;
const MODEL_MIN_H = 72;
const CARD_MIN_H_COMPACT = 48;
const MODEL_MIN_H_COMPACT = 52;
const MODEL_MAX_H = 132;
/* Smoothing time constants (ms): values, the unit switch, the rolling numbers */
const EASE_VALUE = 1000;
const EASE_MIX = 260;
const EASE_NUMBER = 900;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A band from (x0, y0) to (x1, y1), w tall, with horizontal tangents */
const bandPath = (x0: number, y0: number, x1: number, y1: number, w: number) => {
  const c = (x1 - x0) * 0.5;
  return `M${x0} ${y0}C${x0 + c} ${y0} ${x1 - c} ${y1} ${x1} ${y1}L${x1} ${y1 + w}C${x1 - c} ${y1 + w} ${x0 + c} ${y0 + w} ${x0} ${y0 + w}Z`;
};

type FlowNode = {
  key: string;
  id: string;
  col: 0 | 1 | 2;
  i: number;
  label: string;
  color: string;
  price: number;
  src?: TokenSource;
  kind?: TokenSourceKind;
  model?: TokenModel;
  tone?: TokenOutcomeTone;
};
type Flow = { key: string; a: FlowNode; b: FlowNode; tokens: number; cost: number };
type Totals = { tok: number; usd: number };
type Anim = {
  tok: Map<string, number>;
  usd: Map<string, number>;
  ntok: Map<string, number>;
  nusd: Map<string, number>;
  mix: number;
  rtok: number;
  rusd: number;
};
type Active = { type: "node" | "flow"; key: string };

const copyAnim = (a: Anim): Anim => ({
  tok: new Map(a.tok),
  usd: new Map(a.usd),
  ntok: new Map(a.ntok),
  nusd: new Map(a.nusd),
  mix: a.mix,
  rtok: a.rtok,
  rusd: a.rusd,
});
/** How close counts as arrived: 0.02% of the total */
const epsilon = (flows: Flow[], pick: (flow: Flow) => number) =>
  Math.max(1e-6, flows.reduce((sum, flow) => sum + pick(flow), 0) * 2e-4);
const sideMax = (flows: Flow[], pick: (flow: Flow) => number) => {
  let left = 0;
  let right = 0;
  for (const flow of flows) {
    if (flow.a.col === 0) left += pick(flow);
    else right += pick(flow);
  }
  return Math.max(left, right);
};

export function TokenFlow({
  sources,
  models,
  outcomes,
  links,
  previous,
  unit,
  defaultUnit = "tokens",
  onUnitChange,
  streaming = false,
  title = "Token flow",
  height = 400,
  className,
}: TokenFlowProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [ownUnit, setOwnUnit] = useState<TokenUnit>(defaultUnit === "cost" ? "cost" : "tokens");
  const shown: TokenUnit = unit === "cost" || unit === "tokens" ? unit : ownUnit;
  const changeUnit = (next: TokenUnit) => {
    if (unit === undefined) setOwnUnit(next);
    onUnitChange?.(next);
  };

  const srcNodes: FlowNode[] = uniqById(sources).map((source, i) => {
    const kind = source.kind && source.kind in KIND_COLOR ? source.kind : KINDS[i % KINDS.length];
    return {
      key: `s:${source.id}`,
      id: source.id,
      col: 0,
      i,
      label: str(source.label).trim() || KIND_LABEL[kind],
      color: str(source.color) || KIND_COLOR[kind],
      price: 0,
      src: source,
      kind,
    };
  });
  const modelNodes: FlowNode[] = uniqById(models).map((model, i) => ({
    key: `m:${model.id}`,
    id: model.id,
    col: 1,
    i,
    label: str(model.label).trim() || model.id,
    color: str(model.color) || `var(${P}-model)`,
    price: num(model.price),
    model,
  }));
  const outNodes: FlowNode[] = uniqById(outcomes).map((outcome, i) => {
    const tone = outcome.tone && outcome.tone in TONE_COLOR ? outcome.tone : TONES[i % TONES.length];
    return {
      key: `o:${outcome.id}`,
      id: outcome.id,
      col: 2,
      i,
      label: str(outcome.label).trim() || outcome.id,
      color: str(outcome.color) || TONE_COLOR[tone],
      price: 0,
      tone,
    };
  });
  const srcById = new Map(srcNodes.map((node) => [node.id, node]));
  const modelById = new Map(modelNodes.map((node) => [node.id, node]));
  const outById = new Map(outNodes.map((node) => [node.id, node]));
  const merged = new Map<string, Flow>();
  for (const link of Array.isArray(links) ? links : []) {
    if (!link) continue;
    const from = str(link.from);
    const to = str(link.to);
    const pair =
      srcById.has(from) && modelById.has(to)
        ? [srcById.get(from)!, modelById.get(to)!]
        : modelById.has(from) && outById.has(to)
          ? [modelById.get(from)!, outById.get(to)!]
          : null;
    if (!pair) continue;
    const [a, b] = pair;
    const tokens = num(link.tokens);
    const model = a.col === 1 ? a : b;
    const cost =
      typeof link.cost === "number" && Number.isFinite(link.cost) ? Math.max(0, link.cost) : (tokens * model.price) / 1e6;
    const key = `${a.key}>${b.key}`;
    const prev = merged.get(key);
    merged.set(key, prev ? { ...prev, tokens: prev.tokens + tokens, cost: prev.cost + cost } : { key, a, b, tokens, cost });
  }
  const flows = [...merged.values()];

  // The scale the bands are drawn against: the larger side, or the last run's total while streaming
  const ref: Totals = {
    tok: Math.max(sideMax(flows, (flow) => flow.tokens), streaming ? num(previous?.tokens) : 0),
    usd: Math.max(sideMax(flows, (flow) => flow.cost), streaming ? num(previous?.cost) : 0),
  };

  const reduced = prefersReducedMotion();
  // What is drawn: values eased toward the targets by a clock-smoothed loop. New flows grow in from nothing.
  const [anim, setAnim] = useState<Anim>(() => ({
    tok: new Map(),
    usd: new Map(),
    ntok: new Map(),
    nusd: new Map(),
    mix: +(shown === "cost"),
    rtok: ref.tok,
    rusd: ref.usd,
  }));
  const store = useRef<(Anim & { t: number }) | null>(null);
  const latest = useRef({ flows, unit: shown, ref });
  const raf = useRef(0);
  useLayoutEffect(() => {
    latest.current = { flows, unit: shown, ref };
  });

  useEffect(() => {
    const s = (store.current ??= { ...copyAnim(anim), t: 0 });
    const settled = () => {
      const { flows: list, unit: u, ref: target } = latest.current;
      const et = epsilon(list, (flow) => flow.tokens);
      const eu = epsilon(list, (flow) => flow.cost);
      const near = (map: Map<string, number>, flow: Flow, value: number, eps: number) =>
        Math.abs((map.get(flow.key) ?? 0) - value) <= eps;
      return (
        s.mix === +(u === "cost") &&
        Math.abs(s.rtok - target.tok) <= et &&
        Math.abs(s.rusd - target.usd) <= eu &&
        list.every(
          (flow) =>
            near(s.tok, flow, flow.tokens, et) &&
            near(s.usd, flow, flow.cost, eu) &&
            near(s.ntok, flow, flow.tokens, et) &&
            near(s.nusd, flow, flow.cost, eu),
        )
      );
    };
    if (reduced) {
      // Nothing moves: keep the store on the targets so motion can resume from there
      const { flows: list, unit: u, ref: target } = latest.current;
      for (const flow of list) {
        s.tok.set(flow.key, flow.tokens);
        s.usd.set(flow.key, flow.cost);
        s.ntok.set(flow.key, flow.tokens);
        s.nusd.set(flow.key, flow.cost);
      }
      s.mix = +(u === "cost");
      s.rtok = target.tok;
      s.rusd = target.usd;
      return;
    }
    if (raf.current || settled()) return;
    s.t = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - s.t));
      s.t = now;
      const kValue = 1 - Math.exp(-dt / EASE_VALUE);
      const kMix = 1 - Math.exp(-dt / EASE_MIX);
      const kNumber = 1 - Math.exp(-dt / EASE_NUMBER);
      const { flows: list, unit: u, ref: target } = latest.current;
      const et = epsilon(list, (flow) => flow.tokens);
      const eu = epsilon(list, (flow) => flow.cost);
      const ease = (map: Map<string, number>, key: string, value: number, eps: number, k = kValue, dropNow = false) => {
        const from = map.get(key) ?? 0;
        map.set(key, Math.abs(value - from) <= eps || (dropNow && value < from) ? value : from + (value - from) * k);
      };
      s.rtok = Math.abs(target.tok - s.rtok) <= et ? target.tok : s.rtok + (target.tok - s.rtok) * kValue;
      s.rusd = Math.abs(target.usd - s.rusd) <= eu ? target.usd : s.rusd + (target.usd - s.rusd) * kValue;
      for (const flow of list) {
        ease(s.tok, flow.key, flow.tokens, et);
        ease(s.usd, flow.key, flow.cost, eu);
        ease(s.ntok, flow.key, flow.tokens, et, kNumber, true);
        ease(s.nusd, flow.key, flow.cost, eu, kNumber, true);
      }
      const mixTarget = +(u === "cost");
      s.mix = Math.abs(mixTarget - s.mix) < 0.004 ? mixTarget : s.mix + (mixTarget - s.mix) * kMix;
      setAnim(copyAnim(s));
      raf.current = settled() ? 0 : requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  });
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  const view: Anim = reduced
    ? {
        tok: new Map(flows.map((flow) => [flow.key, flow.tokens])),
        usd: new Map(flows.map((flow) => [flow.key, flow.cost])),
        ntok: new Map(flows.map((flow) => [flow.key, flow.tokens])),
        nusd: new Map(flows.map((flow) => [flow.key, flow.cost])),
        mix: +(shown === "cost"),
        rtok: ref.tok,
        rusd: ref.usd,
      }
    : anim;
  const drawTok = (flow: Flow) => view.tok.get(flow.key) ?? 0;
  const drawUsd = (flow: Flow) => view.usd.get(flow.key) ?? 0;
  const drawTokTotal = sideMax(flows, drawTok);
  const drawUsdTotal = sideMax(flows, drawUsd);
  const rollTok = (flow: Flow) => view.ntok.get(flow.key) ?? 0;
  const rollUsd = (flow: Flow) => view.nusd.get(flow.key) ?? 0;
  const rollTokTotal = sideMax(flows, rollTok);
  const rollUsdTotal = sideMax(flows, rollUsd);
  const mix = view.mix;
  const scaleTok = Math.max(drawTokTotal, view.rtok);
  const scaleUsd = Math.max(drawUsdTotal, view.rusd);
  /** A flow's share of the scale, blended between tokens and $ while the switch eases */
  const amount = (flow: Flow) =>
    (scaleTok > 0 ? drawTok(flow) / scaleTok : 0) * (1 - mix) + (scaleUsd > 0 ? drawUsd(flow) / scaleUsd : 0) * mix;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      setWidth(el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const compact = !!width && width < COMPACT_BELOW;
  const W = Math.max(compact ? MIN_W_COMPACT : MIN_W, width || 760);
  const sideW = compact ? CARD_W_COMPACT : CARD_W;
  const modelW = compact ? MODEL_W_COMPACT : MODEL_W;
  const columns = [srcNodes, modelNodes, outNodes];
  const slim = columns.map((col, c) => c !== 1 && col.length > SLIM_FROM);
  const minH = (c: number) =>
    compact ? (c === 1 ? MODEL_MIN_H_COMPACT : CARD_MIN_H_COMPACT) : c === 1 ? MODEL_MIN_H : slim[c] ? SLIM_H : CARD_MIN_H;
  let H = Math.max(
    num(height) || 400,
    ...columns.map((col, c) => col.length * minH(c) + Math.max(0, col.length - 1) * GAP + 12 + ROOM),
  );
  const innerH = H - 12;
  const modelX = Math.round((W - modelW) / 2);
  const colX = [0, modelX, W - sideW];
  const colW = [sideW, modelW, sideW];
  const into = new Map<string, Flow[]>();
  const outOf = new Map<string, Flow[]>();
  for (const flow of flows) {
    outOf.set(flow.a.key, [...(outOf.get(flow.a.key) ?? []), flow]);
    into.set(flow.b.key, [...(into.get(flow.b.key) ?? []), flow]);
  }
  const sum = (list: Flow[] | undefined, pick: (flow: Flow) => number) =>
    (list ?? []).reduce((total, flow) => total + pick(flow), 0);
  const nodeAmount = (node: FlowNode) => Math.max(sum(into.get(node.key), amount), sum(outOf.get(node.key), amount));
  const maxH = (c: number) =>
    compact ? (c === 1 ? 92 : 80) : c === 1 ? MODEL_MAX_H : slim[c] ? SLIM_H : CARD_MAX_H;
  const heightsAt = (scale: number, per = [1, 1, 1]) =>
    columns.map((col, c) =>
      col.map((node) => Math.max(minH(c), Math.min(maxH(c), nodeAmount(node) * per[c] * scale + CARD_PAD))),
    );
  const perColumn = columns.map((col) => {
    const total = col.reduce((acc, node) => acc + nodeAmount(node), 0);
    return total > 0 ? 1 / total : 1;
  });
  const fits = (scale: number) =>
    heightsAt(scale, perColumn).every(
      (hs) => hs.reduce((acc, h) => acc + h, 0) + GAP * Math.max(0, hs.length - 1) <= innerH + 0.01,
    );
  let scale = innerH * MAX_FILL;
  for (const node of [...srcNodes, ...modelNodes, ...outNodes])
    if (nodeAmount(node) > 0) scale = Math.min(scale, (maxH(node.col) - CARD_PAD) / (nodeAmount(node) * perColumn[node.col]));
  if (scale > 0 && !fits(scale)) {
    let lo = 0;
    let hi = scale;
    for (let n = 0; n < 24; n++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    scale = lo;
  }
  const heights = heightsAt(scale);
  const boxes = new Map<string, { x: number; y: number; w: number; h: number }>();
  columns.forEach((col, c) => {
    const hs = heights[c];
    const total = hs.reduce((acc, h) => acc + h, 0) + GAP * Math.max(0, col.length - 1);
    let y = TOP + Math.max(0, innerH - total) / 2;
    col.forEach((node, r) => {
      boxes.set(node.key, { x: colX[c], y, w: colW[c], h: hs[r] });
      y += hs[r] + GAP;
    });
  });
  if (boxes.size) {
    const tallest = Math.max(
      ...heightsAt(scale, perColumn).map((hs) => hs.reduce((acc, h) => acc + h, 0) + GAP * Math.max(0, hs.length - 1)),
    );
    const spare = Math.max(0, innerH - tallest);
    for (const box of boxes.values()) box.y -= spare / 2;
    H = Math.ceil(H - spare);
  }
  const midY = (node: FlowNode) => {
    const box = boxes.get(node.key)!;
    return box.y + box.h / 2;
  };
  const lanes = new Map<string, { y0: number; y1: number; w: number }>();
  for (const flow of flows) lanes.set(flow.key, { y0: 0, y1: 0, w: amount(flow) * scale });
  for (const node of [...srcNodes, ...modelNodes, ...outNodes]) {
    const box = boxes.get(node.key)!;
    const outs = [...(outOf.get(node.key) ?? [])].sort((p, q) => midY(p.b) - midY(q.b));
    let y = box.y + Math.max(0, box.h - sum(outs, amount) * scale) / 2;
    for (const flow of outs) {
      lanes.get(flow.key)!.y0 = y;
      y += amount(flow) * scale;
    }
    const ins = [...(into.get(node.key) ?? [])].sort((p, q) => midY(p.a) - midY(q.a));
    y = box.y + Math.max(0, box.h - sum(ins, amount) * scale) / 2;
    for (const flow of ins) {
      lanes.get(flow.key)!.y1 = y;
      y += amount(flow) * scale;
    }
  }
  const ends = (flow: Flow) => {
    const a = boxes.get(flow.a.key)!;
    const b = boxes.get(flow.b.key)!;
    return { x0: a.x + a.w - INSET, x1: b.x + INSET };
  };
  const centers = new Map([...srcNodes, ...modelNodes, ...outNodes].map((node) => [node.key, midY(node)]));

  const [hovered, setHovered] = useState<Active | null>(null);
  const [focused, setFocused] = useState<Active | null>(null);
  const [openRaw, setOpen] = useState<Active | null>(null);
  // A card that left the data (ids changed while streaming) no longer counts as hovered, focused or open –
  // otherwise every card would stay dimmed and the hover tags would stay off.
  const known = (a: Active | null) =>
    a && [srcNodes, modelNodes, outNodes].some((col) => col.some((node) => node.key === a.key)) ? a : null;
  const open = known(openRaw);
  const active = known(hovered) ?? known(focused) ?? open;
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // How much of each flow lights up: the whole path through a card, partly where it only feeds a share
  const lit = new Map<string, number>();
  const part = (value: number, total: number) => (total > 0 ? Math.min(1, value / total) : 0);
  const nodes = [...srcNodes, ...modelNodes, ...outNodes];
  const nodeByKey = (key: string) => nodes.find((node) => node.key === key);
  if (active?.type === "node") {
    const node = nodeByKey(active.key);
    if (node?.col === 1) for (const flow of [...(into.get(node.key) ?? []), ...(outOf.get(node.key) ?? [])]) lit.set(flow.key, 1);
    if (node?.col === 0)
      for (const flow of outOf.get(node.key) ?? []) {
        lit.set(flow.key, 1);
        const share = part(amount(flow), sum(into.get(flow.b.key), amount));
        for (const next of outOf.get(flow.b.key) ?? []) lit.set(next.key, Math.min(1, (lit.get(next.key) ?? 0) + share));
      }
    if (node?.col === 2)
      for (const flow of into.get(node.key) ?? []) {
        lit.set(flow.key, 1);
        const share = part(amount(flow), sum(outOf.get(flow.a.key), amount));
        for (const prev of into.get(flow.a.key) ?? []) lit.set(prev.key, Math.min(1, (lit.get(prev.key) ?? 0) + share));
      }
  } else if (active?.type === "flow") {
    const flow = flows.find((f) => f.key === active.key);
    if (flow) {
      lit.set(flow.key, 1);
      if (flow.a.col === 0) {
        const share = part(amount(flow), sum(into.get(flow.b.key), amount));
        for (const next of outOf.get(flow.b.key) ?? []) lit.set(next.key, share);
      } else {
        const share = part(amount(flow), sum(outOf.get(flow.a.key), amount));
        for (const prev of into.get(flow.a.key) ?? []) lit.set(prev.key, share);
      }
    }
  }
  const isLit = (node: FlowNode) =>
    !active ||
    (active.type === "node" && active.key === node.key) ||
    [...(into.get(node.key) ?? []), ...(outOf.get(node.key) ?? [])].some((flow) => (lit.get(flow.key) ?? 0) > 0);

  const wave = !reduced && flows.length > 0;
  const waveW = Math.round(W * 0.42);
  const waveDur = streaming ? 3.8 : 7;
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const centerOf = (node: FlowNode) => centers.get(node.key) ?? 0;
  const move = (node: FlowNode, dc: number, dr: number) => {
    let target: FlowNode | undefined;
    if (dr) target = columns[node.col][Math.max(0, Math.min(columns[node.col].length - 1, node.i + dr))];
    else {
      const col = columns[Math.max(0, Math.min(2, node.col + dc))];
      const y = centerOf(node);
      target = [...col].sort((p, q) => Math.abs(centerOf(p) - y) - Math.abs(centerOf(q) - y))[0];
    }
    if (target) cardRefs.current.get(target.key)?.focus();
  };
  const onCardKey = (e: KeyboardEvent<HTMLButtonElement>, node: FlowNode) => {
    if (e.key === "ArrowDown") move(node, 0, 1);
    else if (e.key === "ArrowUp") move(node, 0, -1);
    else if (e.key === "ArrowRight") move(node, 1, 0);
    else if (e.key === "ArrowLeft") move(node, -1, 0);
    else if (e.key === "Home") cardRefs.current.get(nodes[0].key)?.focus();
    else if (e.key === "End") cardRefs.current.get(nodes[nodes.length - 1].key)?.focus();
    // Enter and Space reach the button's own onClick (native activation); toggling here too would cancel out
    else return;
    e.preventDefault();
  };
  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && (open || focused || hovered)) {
      setOpen(null);
      setFocused(null);
      setHovered(null);
      e.stopPropagation();
    }
  };

  const grand = { tokens: sideMax(flows, (flow) => flow.tokens), cost: sideMax(flows, (flow) => flow.cost) };
  const totalsOf = (node: FlowNode) => {
    const both = (pick: (flow: Flow) => number) => Math.max(sum(into.get(node.key), pick), sum(outOf.get(node.key), pick));
    return { tokens: both((flow) => flow.tokens), cost: both((flow) => flow.cost) };
  };
  const rolledOf = (node: FlowNode) => {
    const both = (pick: (flow: Flow) => number) => Math.max(sum(into.get(node.key), pick), sum(outOf.get(node.key), pick));
    return { tokens: both(rollTok), cost: both(rollUsd) };
  };
  const labelOf = (node: FlowNode) => {
    const t = totalsOf(node);
    const where = (node.col === 2 ? (into.get(node.key) ?? []) : (outOf.get(node.key) ?? []))
      .filter((flow) => flow.tokens > 0 || flow.cost > 0)
      .map((flow) => `${(node.col === 2 ? flow.a : flow.b).label} ${fmtTokens(flow.tokens)}`)
      .join(", ");
    return `${node.label}, ${fmtTokens(t.tokens)} ${Math.round(t.tokens) === 1 ? "token" : "tokens"}, ${fmtCost(t.cost)}, ${fmtShare(part(t.tokens, grand.tokens))} of all${node.col === 1 && node.price ? `, ${fmtPer1K(node.price)} per 1K tokens` : ""}${where ? ` – ${node.col === 2 ? "from" : "to"} ${where}` : ""}`;
  };

  const [brokenAvatars, setBrokenAvatars] = useState(() => new Set<string>());
  const iconOf = (node: FlowNode) => {
    if (node.col === 1)
      return (
        <span className="ui-tflc__logo" aria-hidden="true">
          {node.model?.logo ?? <span className="ui-tflc__letter">{(node.label.trim()[0] ?? "?").toUpperCase()}</span>}
        </span>
      );
    if (node.col === 2)
      return (
        <span className="ui-tflc__icon" style={{ color: node.color }} aria-hidden="true">
          <Glyph name={node.tone === "retried" ? "retry" : node.tone === "wasted" ? "cancel" : "done"} />
        </span>
      );
    const src = node.src!;
    const avatar = str(src.avatar);
    return (
      <span className="ui-tflc__icon" style={{ color: node.color }} aria-hidden="true">
        {node.kind === "user" ? (
          avatar && !brokenAvatars.has(avatar) ? (
            // eslint-disable-next-line @next/next/no-img-element -- a plain photo URL, like upstream
            <img
              className="ui-tflc__avatar"
              src={avatar}
              alt=""
              onError={() => setBrokenAvatars((set) => new Set(set).add(avatar))}
            />
          ) : (
            <Mark cells={FULL_CELLS} color={`var(${P}-ink)`} />
          )
        ) : node.kind === "agent" ? (
          <Mark color={node.color} busy={streaming && !reduced} />
        ) : node.kind === "file" ? (
          <DocIcon ext={str(src.file) || (/\.([a-z0-9]{1,4})$/i.exec(node.label)?.[1] ?? "")} />
        ) : (
          <Glyph name={node.kind === "memory" ? "brain" : node.kind === "tool" ? "wrench" : "settings"} />
        )}
      </span>
    );
  };
  const mainValue = (v: { tokens: number; cost: number }) => (shown === "cost" ? fmtCostCard(v.cost) : fmtTokens(v.tokens));
  const otherValue = (v: { tokens: number; cost: number }) =>
    shown === "cost" ? `${fmtTokens(v.tokens)} tokens` : fmtCostCard(v.cost);

  // The hover tag: a model's totals beside it, or a band's numbers at its middle
  let tag: { x: number; y: number; side: "left" | "right"; title: string; tokens: number; cost: number } | null = null;
  if (active && !open) {
    if (active.type === "node") {
      const node = nodeByKey(active.key);
      const box = node && boxes.get(node.key);
      if (node && box && node.col === 1) {
        const t = totalsOf(node);
        const right = modelX + modelW + 230 < W;
        tag = {
          x: right ? box.x + box.w + 10 : box.x - 10,
          y: box.y + box.h / 2,
          side: right ? "right" : "left",
          title: node.label,
          tokens: t.tokens,
          cost: t.cost,
        };
      }
    } else {
      const flow = flows.find((f) => f.key === active.key);
      const lane = flow && lanes.get(flow.key);
      if (flow && lane) {
        const { x0, x1 } = ends(flow);
        const x = (x0 + x1) / 2;
        const y = (lane.y0 + lane.y1) / 2 + lane.w / 2;
        tag = {
          x: x > W * 0.6 ? x - 14 : x + 14,
          y,
          side: x > W * 0.6 ? "left" : "right",
          title: `${flow.a.label} → ${flow.b.label}`,
          tokens: flow.tokens,
          cost: flow.cost,
        };
      }
    }
  }

  const openNode = open?.type === "node" ? nodeByKey(open.key) : undefined;
  const detailW = Math.min(256, W - 16);
  const detail = (() => {
    if (!openNode) return null;
    const v = rolledOf(openNode);
    const box = boxes.get(openNode.key)!;
    const cy = box.y + box.h / 2;
    const x = compact
      ? Math.round((W - detailW) / 2)
      : openNode.col === 0
        ? sideW + 12
        : openNode.col === 2
          ? W - sideW - 12 - detailW
          : modelX + modelW + 12 + detailW < W
            ? modelX + modelW + 12
            : modelX - 12 - detailW;
    const lists: { title: string; rows: { n: FlowNode; tokens: number; cost: number }[] }[] = [];
    if (openNode.col !== 0)
      lists.push({
        title: "From",
        rows: (into.get(openNode.key) ?? []).map((flow) => ({ n: flow.a, tokens: rollTok(flow), cost: rollUsd(flow) })),
      });
    if (openNode.col !== 2)
      lists.push({
        title: "To",
        rows: (outOf.get(openNode.key) ?? []).map((flow) => ({ n: flow.b, tokens: rollTok(flow), cost: rollUsd(flow) })),
      });
    for (const list of lists) list.rows.sort((p, q) => (shown === "cost" ? q.cost - p.cost : q.tokens - p.tokens));
    const rowCount = lists.reduce((acc, list) => acc + Math.min(3, list.rows.length) + +(list.rows.length > 3), 0);
    const guess = 104 + (openNode.col === 1 ? 44 : 0) + lists.length * 26 + rowCount * 26;
    const top = Math.max(4, Math.min(H - Math.min(guess, H - 8) - 4, cy - 56));
    return { n: openNode, v, x, top, lists, min: Math.max(4, Math.min(top, 4)) };
  })();
  const detailRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = detailRef.current;
    if (!el || !detail) return;
    const h = el.offsetHeight;
    el.style.top = `${Math.max(detail.min, Math.min(detail.top, H - 4 - h))}px`;
  });

  const last = previous ? num(shown === "cost" ? previous.cost : previous.tokens) : 0;
  const now = shown === "cost" ? grand.cost : grand.tokens;
  const delta = !streaming && last > 0 ? (now - last) / last : null;
  const empty = nodes.length === 0;
  const name = title || "Token flow";

  return (
    <section
      ref={rootRef}
      className={["ui-tflc", className].filter(Boolean).join(" ")}
      aria-labelledby={`${uid}-t`}
      onKeyDown={onRootKey}
    >
      <header className="ui-tflc__head">
        <div className="ui-tflc__head-row">
          <Mark busy={streaming && !reduced} />
          <span className="ui-tflc__title" id={`${uid}-t`} dir="auto">
            {name}
          </span>
          <span className="ui-tflc__switch" role="radiogroup" aria-label="Show">
            {(["tokens", "cost"] as const).map((u) => (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={shown === u}
                tabIndex={shown === u ? 0 : -1}
                className="ui-tflc__opt"
                data-unit={u}
                aria-label={u === "tokens" ? "Tokens" : "Cost in dollars"}
                onClick={() => changeUnit(u)}
                onKeyDown={(e) => {
                  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
                  e.preventDefault();
                  const next: TokenUnit = u === "tokens" ? "cost" : "tokens";
                  changeUnit(next);
                  e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-unit="${next}"]`)?.focus();
                }}
              >
                {u === "tokens" ? "Tokens" : "$"}
              </button>
            ))}
          </span>
        </div>
        <div className="ui-tflc__sum">
          <b className="ui-tflc__big">{shown === "cost" ? fmtCost(rollUsdTotal) : fmtTokensBig(rollTokTotal)}</b>
          <span className="ui-tflc__unit">
            {shown === "cost" ? "spent" : Math.round(rollTokTotal) === 1 ? "token" : "tokens"}
          </span>
          <span className="ui-tflc__other">
            {shown === "cost" ? `${fmtTokensBig(rollTokTotal)} tokens` : fmtCost(rollUsdTotal)}
          </span>
          {streaming && last > 0 && (
            <span className="ui-tflc__delta" data-flat="">
              Last run {shown === "cost" ? fmtCost(last) : fmtTokens(last)}
            </span>
          )}
          {delta !== null && Number.isFinite(delta) && (
            <span
              className="ui-tflc__delta"
              data-up={delta > 0.005 ? "" : undefined}
              data-flat={Math.abs(delta) <= 0.005 ? "" : undefined}
            >
              {Math.abs(delta) <= 0.005
                ? "Same as last run"
                : `${delta > 0 ? "+" : "−"}${Math.min(999, Math.round(Math.abs(delta) * 100))}% vs last run`}
            </span>
          )}
        </div>
      </header>
      <div ref={scrollRef} className="ui-tflc__scroll">
        {empty ? (
          <div className="ui-tflc__empty" style={{ height: Math.max(120, num(height) || 400) }}>
            No tokens yet
          </div>
        ) : (
          <div
            className="ui-tflc__chart"
            role="group"
            aria-label={`${name}: sources, models and outcomes`}
            style={{ width: W, height: H }}
            onPointerLeave={() => setHovered(null)}
          >
            <svg
              className="ui-tflc__svg"
              width={W}
              height={H}
              viewBox={`0 0 ${W} ${H}`}
              aria-hidden="true"
              data-active={active ? "" : undefined}
            >
              <defs>
                {flows.map((flow, index) => {
                  const { x0, x1 } = ends(flow);
                  const quiet = (node: FlowNode) => node.col === 1 && !str(node.model?.color);
                  const from = quiet(flow.a) ? flow.b.color : flow.a.color;
                  const to = quiet(flow.b) ? flow.a.color : flow.b.color;
                  return (
                    <linearGradient
                      key={flow.key}
                      id={`${uid}-g-${index}`}
                      gradientUnits="userSpaceOnUse"
                      x1={x0}
                      y1={0}
                      x2={x1}
                      y2={0}
                    >
                      <stop offset="0" style={{ stopColor: from, stopOpacity: quiet(flow.a) ? 0.6 : 1 }} />
                      <stop offset="1" style={{ stopColor: to, stopOpacity: quiet(flow.b) ? 0.6 : 1 }} />
                    </linearGradient>
                  );
                })}
                {wave && (
                  <>
                    <linearGradient id={`${uid}-front`} x1={0} y1={0} x2={1} y2={0}>
                      <stop offset="0" stopColor="#fff" stopOpacity="0" />
                      <stop offset="0.55" stopColor="#fff" stopOpacity="1" />
                      <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </linearGradient>
                    <mask key={`${streaming}`} id={`${uid}-wave`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
                      {[0, 0.5].map((phase) => (
                        <rect key={phase} x={-waveW} y={0} width={waveW} height={H} fill={`url(#${uid}-front)`}>
                          <animate
                            attributeName="x"
                            from={-waveW}
                            to={W}
                            dur={`${waveDur}s`}
                            begin={`${-phase * waveDur}s`}
                            repeatCount="indefinite"
                          />
                        </rect>
                      ))}
                    </mask>
                  </>
                )}
              </defs>
              <g className="ui-tflc__bands">
                {flows.map((flow, index) => {
                  const lane = lanes.get(flow.key)!;
                  const { x0, x1 } = ends(flow);
                  const share = lit.get(flow.key) ?? 0;
                  const paint = `url(#${uid}-g-${index})`;
                  if (lane.w < 0.05) return null;
                  return (
                    <g key={flow.key} className="ui-tflc__lane">
                      <path
                        className="ui-tflc__band"
                        d={bandPath(x0, lane.y0, x1, lane.y1, lane.w)}
                        fill={paint}
                        stroke={paint}
                        data-dim={active && share < 1 ? "" : undefined}
                      />
                      {active && share > 0 && share < 1 && (
                        <path
                          className="ui-tflc__band-lit"
                          d={bandPath(x0, lane.y0, x1, lane.y1, lane.w * share)}
                          fill={paint}
                          stroke={paint}
                        />
                      )}
                      {wave && (
                        <path
                          className="ui-tflc__wave"
                          d={bandPath(x0, lane.y0, x1, lane.y1, lane.w)}
                          fill={paint}
                          mask={`url(#${uid}-wave)`}
                          data-dim={active && share === 0 ? "" : undefined}
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
            {nodes.map((node) => {
              const box = boxes.get(node.key)!;
              const v = rolledOf(node);
              const isSlim = slim[node.col];
              const withShare = node.col !== 1 && !isSlim;
              const isModel = node.col === 1;
              const split = isModel ? (outOf.get(node.key) ?? []).filter((flow) => amount(flow) > 0) : [];
              const splitTotal = split.reduce((acc, flow) => acc + amount(flow), 0);
              const share = part(shown === "cost" ? v.cost : v.tokens, shown === "cost" ? rollUsdTotal : rollTokTotal);
              return (
                <button
                  key={node.key}
                  ref={(el) => {
                    if (el) cardRefs.current.set(node.key, el);
                    else cardRefs.current.delete(node.key);
                  }}
                  type="button"
                  className="ui-tflc__card"
                  data-col={node.col}
                  data-slim={isSlim ? "" : undefined}
                  data-dim={isLit(node) ? undefined : ""}
                  data-on={active?.key === node.key ? "" : undefined}
                  data-open={openNode?.key === node.key ? "" : undefined}
                  style={
                    { left: box.x, top: box.y, width: box.w, height: box.h, "--ui-tflc-c": node.color } as CSSProperties
                  }
                  aria-label={labelOf(node)}
                  title={node.label}
                  data-compact={compact ? "" : undefined}
                  aria-expanded={openNode?.key === node.key}
                  onPointerEnter={() => setHovered({ type: "node", key: node.key })}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={(e) =>
                    setFocused(e.currentTarget.matches(":focus-visible") ? { type: "node", key: node.key } : null)
                  }
                  onBlur={() => setFocused(null)}
                  onClick={() => setOpen((cur) => (cur?.key === node.key ? null : { type: "node", key: node.key }))}
                  onKeyDown={(e) => onCardKey(e, node)}
                >
                  <span className="ui-tflc__card-in">
                    {iconOf(node)}
                    {compact && node.col !== 1 ? (
                      <span className="ui-tflc__meta">{mainValue(v)}</span>
                    ) : compact ? (
                      <span className="ui-tflc__text">
                        <span className="ui-tflc__name" dir="auto">
                          {node.label}
                        </span>
                        <span className="ui-tflc__meta">
                          <span>{mainValue(v)}</span>
                        </span>
                      </span>
                    ) : isSlim ? (
                      <>
                        <span className="ui-tflc__name" dir="auto">
                          {node.label}
                        </span>
                        <span className="ui-tflc__meta">{mainValue(v)}</span>
                      </>
                    ) : (
                      <span className="ui-tflc__text">
                        <span className="ui-tflc__name" dir="auto">
                          {node.label}
                        </span>
                        <span className="ui-tflc__meta">
                          <span>
                            {mainValue(v)}
                            {!(node.col === 0 && appsOf(node.src).length) && (
                              <>
                                <i className="ui-tflc__sep" aria-hidden="true" />
                                {otherValue(v)}
                              </>
                            )}
                          </span>
                          {node.col === 0 && node.src && <Apps source={node.src} />}
                        </span>
                        {withShare && (
                          <span className="ui-tflc__extra">
                            <span className="ui-tflc__share" aria-hidden="true">
                              <i style={{ width: `${share * 100}%` }} />
                            </span>
                            <span className="ui-tflc__per">{fmtShare(share)} of all</span>
                          </span>
                        )}
                        {isModel && (
                          <span className="ui-tflc__extra">
                            <span className="ui-tflc__split" aria-hidden="true">
                              {split.map((flow) => (
                                <i
                                  key={flow.key}
                                  style={{ flexGrow: amount(flow) / (splitTotal || 1), background: flow.b.color }}
                                />
                              ))}
                            </span>
                            <span className="ui-tflc__per">
                              {fmtPer1K(node.price || (v.tokens > 0 ? (v.cost / v.tokens) * 1e6 : 0))} / 1K
                            </span>
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
            {tag && (
              <div
                className="ui-tflc__tag"
                data-side={tag.side}
                style={{ left: tag.x, top: Math.max(30, Math.min(H - 30, tag.y)) }}
                aria-hidden="true"
              >
                <span className="ui-tflc__tag-title" dir="auto">
                  {tag.title}
                </span>
                <span className="ui-tflc__tag-meta">
                  <b>{fmtTokens(tag.tokens)}</b>
                  {" tokens · "}
                  <b>{fmtCost(tag.cost)}</b>
                  {" · "}
                  {fmtShare(part(tag.tokens, grand.tokens))}
                </span>
              </div>
            )}
            {detail && (
              <div
                key={detail.n.key}
                ref={detailRef}
                className="ui-tflc__detail"
                role="dialog"
                aria-label={`${detail.n.label} details`}
                style={{ left: detail.x, top: detail.top, width: detailW, maxHeight: H - 8 }}
              >
                <div className="ui-tflc__detail-head">
                  {iconOf(detail.n)}
                  <span className="ui-tflc__detail-title" dir="auto">
                    {detail.n.label}
                  </span>
                </div>
                <dl className="ui-tflc__stats">
                  <div>
                    <dt>Tokens</dt>
                    <dd>{fmtTokens(detail.v.tokens)}</dd>
                  </div>
                  <div>
                    <dt>Cost</dt>
                    <dd>{fmtCost(detail.v.cost)}</dd>
                  </div>
                  <div>
                    <dt>Share</dt>
                    <dd>
                      {fmtShare(
                        part(
                          shown === "cost" ? detail.v.cost : detail.v.tokens,
                          shown === "cost" ? rollUsdTotal : rollTokTotal,
                        ),
                      )}
                    </dd>
                  </div>
                  {detail.n.col === 1 && (
                    <div>
                      <dt>$ / 1K</dt>
                      <dd>
                        {fmtPer1K(
                          detail.n.price || (detail.v.tokens > 0 ? (detail.v.cost / detail.v.tokens) * 1e6 : 0),
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
                {detail.lists.map((list) => {
                  const total = list.rows.reduce((acc, row) => acc + (shown === "cost" ? row.cost : row.tokens), 0);
                  return (
                    <div key={list.title} className="ui-tflc__list">
                      <span className="ui-tflc__list-title">{list.title}</span>
                      <ul>
                        {list.rows.slice(0, 3).map((row) => {
                          const value = shown === "cost" ? row.cost : row.tokens;
                          return (
                            <li key={row.n.key} style={{ "--ui-tflc-c": row.n.color } as CSSProperties}>
                              {iconOf(row.n)}
                              <span className="ui-tflc__list-name" dir="auto">
                                {row.n.label}
                              </span>
                              <span className="ui-tflc__bar" aria-hidden="true">
                                <i style={{ width: `${Math.max(2, part(value, total) * 100)}%` }} />
                              </span>
                              <span className="ui-tflc__list-num">
                                {shown === "cost" ? fmtCost(row.cost) : fmtTokens(row.tokens)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      {list.rows.length > 3 && <span className="ui-tflc__list-more">and {list.rows.length - 3} more</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default TokenFlow;
