/* Adapted from Affect UI (components/root-cause-tree-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Root Cause Tree – how an agent debugs a failure, as a fault tree: the failure on top, the hypotheses below
 * (OR – any one is enough, AND – only together). Each one is open, checking, ruled out or confirmed; a confirmed
 * one without children is a root cause and the way up to the failure draws itself in blue. Below the tree, the
 * evidence for the selected cause (or the one being checked).
 */

export type CauseStatus = "open" | "checking" | "ruled-out" | "confirmed";
export type CauseAction = "fix" | "retry";
export type Cause = {
  id: string;
  title: string;
  /** A small mark before the title, e.g. the logo of the tool or service it's about. */
  icon?: ReactNode;
  /** The files it touches – the first shows as a chip on the card, the rest as "+2". */
  files?: string[];
  /** For its children: or – one of them is enough; and – they only cause it together. */
  gate?: "or" | "and";
  status?: CauseStatus;
  /** Why it was ruled out or confirmed, in a sentence. */
  verdict?: string;
  evidence?: { kind: string; source?: string; content: string };
  /** When it was checked, in ms. */
  at?: number;
  children?: Cause[];
};

export type RootCauseTreeProps = {
  failure: Cause & { detail?: string };
  onAction?: (cause: Cause, action: CauseAction) => void;
  formatTime?: (ms: number) => string;
  title?: string;
  className?: string;
};

const CARD_H = 84;
const GAP = 12;
const ROW_GAP = 44;
const RADIUS = 8;
const MIN_W = 150;
const FIT_W = 184;
const ROOT_MIN_W = 204;
const MAX_W = 232;
const ROOT_MAX_W = 300;
const ICON_PAD = 47;

const pad = (n: number) => String(n).padStart(2, "0");
const defaultFormatTime = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
};
const hypotheses = (n: number) => `${n} ${n === 1 ? "hypothesis" : "hypotheses"}`;
const summary = (total: number, ruledOut: number, narrow: boolean) =>
  total ? (narrow ? `${ruledOut}/${total} ruled out` : `${hypotheses(total)} · ${ruledOut} ruled out`) : "No hypotheses yet";

// Title widths, measured once per text with the card font.
const widths = new Map<string, number>();
let ctx: CanvasRenderingContext2D | null | undefined;
const textWidth = (text: string, top: boolean) => {
  const key = `${+!!top}${text}`;
  const cached = widths.get(key);
  if (cached !== undefined) return cached;
  if (ctx === undefined) ctx = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
  let w = text.length * 7.4;
  if (ctx) {
    ctx.font = '500 13px Inter, InterVariable, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    w = ctx.measureText(text).width;
  }
  widths.set(key, w);
  return w;
};

type Node = { c: Cause; depth: number; cx: number; y: number; w: number; parent?: Node; kids: Node[]; path: boolean };

function layout(top: Cause, fit = 0) {
  const rowW: number[] = [];
  const measure = (c: Cause, depth: number) => {
    const w = Math.min(depth === 0 ? ROOT_MAX_W : MAX_W, Math.ceil(textWidth(c.title, depth === 0) + (c.icon ? ICON_PAD : 22)));
    rowW[depth] = Math.max(rowW[depth] ?? 0, w, depth === 0 ? ROOT_MIN_W : MIN_W);
    for (const k of c.children ?? []) measure(k, depth + 1);
  };
  measure(top, 0);
  const widest = Math.max(...rowW.slice(1));
  const shared = fit ? Math.max(MIN_W, Math.min(fit, Math.max(FIT_W, widest))) : widest;
  for (let d = 1; d < rowW.length; d++) rowW[d] = shared;

  const span = new Map<Cause, number>();
  const spanOf = (c: Cause, depth: number): number => {
    const kids = c.children ?? [];
    const inner = kids.reduce((sum, k) => sum + spanOf(k, depth + 1), 0) + Math.max(0, kids.length - 1) * GAP;
    const w = Math.max(rowW[depth], inner);
    span.set(c, w);
    return w;
  };
  const width = spanOf(top, 0);

  const all: Node[] = [];
  const place = (c: Cause, depth: number, x: number, parent?: Node): Node => {
    const w = span.get(c)!;
    const node: Node = { c, depth, cx: x + w / 2, y: depth * 128, w: rowW[depth], parent, kids: [], path: false };
    all.push(node);
    const kids = c.children ?? [];
    let kx = x + (w - (kids.reduce((sum, k) => sum + span.get(k)!, 0) + Math.max(0, kids.length - 1) * GAP)) / 2;
    for (const k of kids) {
      node.kids.push(place(k, depth + 1, kx, node));
      kx += span.get(k)! + GAP;
    }
    return node;
  };
  const root = place(top, 0, 0);
  for (const n of all) if ((n.c.status ?? "open") === "confirmed" && n.depth !== 0) for (let p: Node | undefined = n; p; p = p.parent) p.path = true;
  return { all, top: root, width, height: rowW.length * 128 - ROW_GAP };
}

/** The elbow from a card's top up to its parent's bottom. */
const linePath = (n: Node) => {
  const p = n.parent!;
  const x = n.cx;
  const y = n.y;
  const px = p.cx;
  const py = p.y + CARD_H;
  const my = py + ROW_GAP * 0.62;
  if (Math.abs(x - px) < 1) return `M${x} ${y}V${py}`;
  const dir = Math.sign(px - x);
  const r = Math.min(RADIUS, Math.abs(px - x) / 2, y - my, my - py);
  return `M${x} ${y}V${my + r}Q${x} ${my} ${x + dir * r} ${my}H${px - dir * r}Q${px} ${my} ${px} ${my - r}V${py}`;
};

const TreeMark = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 5.2v2.3M4 10.5V8.6h8v1.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
    <rect x="5.4" y="1.6" width="5.2" height="3.6" rx="1.2" fill="currentColor" />
    <circle cx="4" cy="12.4" r="1.9" fill="currentColor" />
    <circle cx="12" cy="12.4" r="1.9" fill="currentColor" />
  </svg>
);

const Spinner = () => (
  <svg className="ui-rctc__spin" width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
  </svg>
);

const StatusGlyph = ({ status }: { status: CauseStatus }) =>
  status === "checking" ? (
    <Spinner />
  ) : status === "ruled-out" ? (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  ) : status === "confirmed" ? (
    <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" fill="currentColor" />
    </svg>
  ) : (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );

const Warning = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    />
    <path d="M12 9V13" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
    <path d="M12 16.8V17" stroke="currentColor" strokeLinecap="round" strokeWidth="2.6" />
  </svg>
);

const FileIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M2.4 1.9c0-.55.45-1 1-1h3.4l2.8 2.8v6.4c0 .55-.45 1-1 1H3.4c-.55 0-1-.45-1-1Z" fill="currentColor" opacity="0.45" />
    <path d="M6.8.9v1.9c0 .5.4.9.9.9h1.9Z" fill="currentColor" />
  </svg>
);

const baseName = (path: string) => path.split("/").filter(Boolean).pop() ?? path;

function FileChip({ files }: { files: string[] }) {
  return (
    <>
      <span className="ui-rctc__file" title={files.join("\n")}>
        <FileIcon />
        <span className="ui-rctc__file-name">{baseName(files[0])}</span>
      </span>
      {files.length > 1 && <span className="ui-rctc__file-more">+{files.length - 1}</span>}
    </>
  );
}

const STATUS_LABEL: Record<CauseStatus, string> = { open: "Not checked", checking: "Checking", "ruled-out": "Ruled out", confirmed: "Confirmed" };

export function RootCauseTree({ failure, onAction, formatTime = defaultFormatTime, title = "Root cause", className }: RootCauseTreeProps) {
  const treeRef = useRef<HTMLDivElement>(null);
  const [treeW, setTreeW] = useState(0);
  useLayoutEffect(() => {
    const el = treeRef.current;
    if (!el) return;
    setTreeW(el.clientWidth);
    const ro = new ResizeObserver(() => setTreeW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const leaves = (c: Cause): number => (c.children?.length ? c.children.reduce((sum, k) => sum + leaves(k), 0) : 1);
  const leafCount = Math.max(1, leaves(failure));
  const { all, top, width, height } = layout(failure, treeW ? Math.floor((treeW - (leafCount - 1) * GAP) / leafCount) : 0);
  const narrow = treeW > 0 && treeW < width;
  const offset = Math.max(0, ((treeW || width) - width) / 2);
  const causes = all.filter((n) => n.depth > 0);
  const statusOf = (n: Node): CauseStatus => n.c.status ?? "open";
  const ruledOut = causes.filter((n) => statusOf(n) === "ruled-out").length;
  const checking = causes.some((n) => statusOf(n) === "checking");
  const rootCauses = causes.filter((n) => statusOf(n) === "confirmed" && !n.kids.length);
  const found = top.kids.some((n) => statusOf(n) === "confirmed");
  const isRootCause = (n: Node) => statusOf(n) === "confirmed" && !n.kids.length;

  const [picked, setPicked] = useState<string | null>(null);
  const shown = all.find((n) => n.c.id === picked) ?? causes.find((n) => statusOf(n) === "checking") ?? rootCauses[0] ?? top;
  const [focusId, setFocusId] = useState<string | null>(null);
  const focused = all.find((n) => n.c.id === focusId) ?? top;

  const moveTo = (n: Node) => {
    setFocusId(n.c.id);
    treeRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(n.c.id)}"]`)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = focused;
    const index = all.indexOf(at);
    const row = all.filter((n) => n.depth === at.depth).sort((a, b) => a.cx - b.cx);
    const col = row.indexOf(at);
    let next: Node | undefined;
    if (e.key === "ArrowDown") next = narrow ? all[index + 1] : at.kids[0];
    else if (e.key === "ArrowUp") next = narrow ? all[index - 1] : at.parent;
    else if (e.key === "ArrowRight") next = narrow ? at.kids[0] : row[col + 1];
    else if (e.key === "ArrowLeft") next = narrow ? at.parent : row[col - 1];
    else if (e.key === "Home") next = all[0];
    else if (e.key === "End") next = all[all.length - 1];
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setPicked(picked === at.c.id ? null : at.c.id);
      return;
    } else if (e.key === "Escape" && picked) {
      e.preventDefault();
      setPicked(null);
      return;
    }
    if (next) {
      e.preventDefault();
      moveTo(next);
    }
  };

  const card = (n: Node) => {
    const status = statusOf(n);
    const isTop = n.depth === 0;
    const gate = n.c.gate ?? "or";
    const label = isTop
      ? `${n.c.title}, failed${found ? ", root cause found" : checking ? ", investigating" : ""}`
      : `${n.c.title}, ${isRootCause(n) ? "root cause" : STATUS_LABEL[status].toLowerCase()}${n.kids.length ? `, ${gate === "and" ? "all" : "any"} of ${n.kids.length} below` : ""}`;
    return (
      <div
        key={n.c.id}
        role="treeitem"
        aria-level={n.depth + 1}
        aria-setsize={n.parent ? n.parent.kids.length : 1}
        aria-posinset={n.parent ? n.parent.kids.indexOf(n) + 1 : 1}
        aria-selected={shown === n}
        aria-label={label}
        tabIndex={focused === n ? 0 : -1}
        data-id={n.c.id}
        data-status={isTop ? "failed" : status}
        data-root={isTop ? "" : undefined}
        data-path={n.path ? "" : undefined}
        data-dim={picked && picked !== n.c.id ? "" : undefined}
        className="ui-rctc__card"
        style={narrow ? ({ "--ui-rctc-depth": n.depth } as CSSProperties) : { left: offset + n.cx - n.w / 2, top: n.y, width: n.w }}
        onFocus={() => setFocusId(n.c.id)}
        onClick={() => setPicked(picked === n.c.id ? null : n.c.id)}
      >
        <span className="ui-rctc__card-top">
          {n.c.icon && <span className="ui-rctc__tile">{n.c.icon}</span>}
          <span className="ui-rctc__name" dir="auto" title={n.c.title}>
            {n.c.title}
          </span>
          {narrow && n.kids.length > 0 && <span className="ui-rctc__gate ui-rctc__gate--inline">{gate.toUpperCase()}</span>}
        </span>
        <span className="ui-rctc__files">{n.c.files?.length ? <FileChip files={n.c.files} /> : null}</span>
        <span className="ui-rctc__meta">
          <span className="ui-rctc__glyph">{isTop ? <Warning /> : <StatusGlyph status={status} />}</span>
          {isTop ? (
            <>
              <span className="ui-rctc__badge" data-kind="failed">
                Failed
              </span>
              <span className="ui-rctc__detail" dir="auto">
                {failure.detail}
              </span>
              {found ? (
                <span key="found" className="ui-rctc__badge" data-kind="found">
                  Cause found
                </span>
              ) : checking ? (
                <span className="ui-rctc__state ui-rctc__state--live">Investigating</span>
              ) : null}
            </>
          ) : isRootCause(n) ? (
            <span key="root" className="ui-rctc__badge" data-kind="root">
              Root cause
            </span>
          ) : (
            <span className="ui-rctc__state" data-status={status}>
              {STATUS_LABEL[status]}
              {status !== "open" && status !== "checking" && n.c.at !== undefined && ` · ${formatTime(n.c.at)}`}
            </span>
          )}
        </span>
      </div>
    );
  };

  const shownStatus = statusOf(shown);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelH, setPanelH] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    setPanelH(el.offsetHeight);
    const ro = new ResizeObserver(() => setPanelH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown.c.id]);
  const actions = onAction && isRootCause(shown);
  const depthMax = Math.max(...all.map((n) => n.depth));

  return (
    <div className={["ui-rctc", className].filter(Boolean).join(" ")} data-narrow={narrow ? "" : undefined}>
      <header className="ui-rctc__head">
        <span className="ui-rctc__mark">
          <TreeMark />
        </span>
        <span className="ui-rctc__title" dir="auto">
          {title}
        </span>
        <span className="ui-rctc__live" data-on={checking ? "" : undefined} aria-hidden={!checking || undefined}>
          <Spinner />
          Investigating
        </span>
        <span className="ui-rctc__sum" aria-live="polite">
          {summary(causes.length, ruledOut, narrow)}
        </span>
      </header>
      <div ref={treeRef} className="ui-rctc__tree" role="tree" aria-label={`Why ${failure.title}`} style={narrow ? undefined : { height }} onKeyDown={onKeyDown}>
        {!narrow && treeW > 0 && (
          <svg className="ui-rctc__lines" width={treeW} height={height} aria-hidden="true">
            {causes.map((n) => (
              <path key={n.c.id} className="ui-rctc__line" data-status={statusOf(n)} d={linePath(n)} transform={`translate(${offset} 0)`} />
            ))}
            {causes
              .filter((n) => n.path)
              .map((n) => (
                <path
                  key={`${n.c.id}:path`}
                  className="ui-rctc__line ui-rctc__line--path"
                  d={linePath(n)}
                  pathLength={1}
                  transform={`translate(${offset} 0)`}
                  style={{ "--ui-rctc-step": depthMax - n.depth } as CSSProperties}
                />
              ))}
          </svg>
        )}
        {!narrow &&
          treeW > 0 &&
          all
            .filter((n) => n.kids.length > 0)
            .map((n) => (
              <span
                key={`${n.c.id}:gate`}
                className="ui-rctc__gate"
                data-path={n.kids.some((k) => k.path) ? "" : undefined}
                style={{ left: offset + n.cx, top: n.y + CARD_H + ROW_GAP * 0.31 }}
                title={(n.c.gate ?? "or") === "and" ? "All of these together" : "Any one of these"}
              >
                {(n.c.gate ?? "or").toUpperCase()}
              </span>
            ))}
        {(narrow || treeW > 0) && all.map(card)}
      </div>
      <section className="ui-rctc__panel" aria-label="Evidence" aria-live="polite" data-status={shown === top ? "failed" : shownStatus} style={{ height: panelH }}>
        <div key={shown.c.id} className="ui-rctc__panel-in" ref={panelRef}>
          <div className="ui-rctc__panel-head">
            {shown.c.icon ? (
              <span className="ui-rctc__tile">{shown.c.icon}</span>
            ) : (
              <span className="ui-rctc__glyph">{shown === top ? <Warning /> : <StatusGlyph status={shownStatus} />}</span>
            )}
            <span className="ui-rctc__panel-name" dir="auto">
              {shown.c.title}
            </span>
            {shown !== top && (
              <span className="ui-rctc__panel-meta">
                {isRootCause(shown) ? "Root cause" : STATUS_LABEL[shownStatus]}
                {shown.c.at !== undefined && shownStatus !== "open" && shownStatus !== "checking" && ` · ${formatTime(shown.c.at)}`}
              </span>
            )}
          </div>
          {shown.c.verdict ? (
            <p className="ui-rctc__verdict" dir="auto">
              {shown.c.verdict}
            </p>
          ) : (
            <p className="ui-rctc__verdict ui-rctc__verdict--quiet">
              {shown === top
                ? found
                  ? ""
                  : causes.length
                    ? `${hypotheses(causes.length)} to check.`
                    : "No hypotheses yet."
                : shownStatus === "checking"
                  ? "Checking this now…"
                  : "Not checked yet."}
            </p>
          )}
          {shown.c.files?.length ? (
            <ul className="ui-rctc__panel-files" aria-label="Files">
              {shown.c.files.map((f, i) => (
                <li key={`${i}:${f}`} className="ui-rctc__file" title={f}>
                  <FileIcon />
                  <span className="ui-rctc__file-name" dir="auto">
                    {f}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {shown.c.evidence && (
            <div className="ui-rctc__evidence">
              <span className="ui-rctc__label">
                {shown.c.evidence.kind}
                {shown.c.evidence.source && <span className="ui-rctc__source">{shown.c.evidence.source}</span>}
              </span>
              <pre className="ui-rctc__code" tabIndex={0} aria-label={shown.c.evidence.kind}>
                {shown.c.evidence.content}
              </pre>
            </div>
          )}
          {actions && (
            <div className="ui-rctc__actions">
              <button type="button" className="ui-rctc__btn" onClick={() => onAction(shown.c, "retry")}>
                Retry from here
              </button>
              <button type="button" className="ui-rctc__btn ui-rctc__btn--primary" onClick={() => onAction(shown.c, "fix")}>
                Fix it
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default RootCauseTree;
