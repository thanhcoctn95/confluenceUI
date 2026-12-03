/* Adapted from Affect UI (components/kpi-chart, the build its screens load), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "../../components/kpi-chart/index.css";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { KpiChartProps } from "../../components/kpi-chart";

/*
 * The KPI Chart build upstream's screens use. It differs from the catalog's components/kpi-chart port in ways the
 * Evals screen shows: no point is pinned unless defaultIndex is given, the y axis tops out at a "nice" value from
 * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] × 10ⁿ × 2 (100% for 92%; percent formats cap at 100%), negative values get their
 * own floor, the x axis labels first / middle / last, and the tooltip is nudged to stay inside the card.
 * Same markup and CSS (components/kpi-chart/index.css) as the catalog port.
 */

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/* 1 or 100 when format prints percents (of 1 or of 100), else 0 */
const percentScale = (format: (n: number) => string) => {
  try {
    const one = String(format(1));
    return !/%\s*$/.test(one) || !/%\s*$/.test(String(format(50)))
      ? 0
      : Math.abs(parseFloat(one.replace(/[^\d.]/g, "")) - 100) < 1e-6
        ? 1
        : 100;
  } catch {
    return 0;
  }
};

const compact = (n: number) => {
  const abs = Math.abs(n);
  return abs >= 1e9
    ? `${+(n / 1e9).toFixed(abs >= 1e10 ? 0 : 1)}B`
    : abs >= 1e6
      ? `${+(n / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`
      : abs >= 1e3
        ? `${+(n / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`
        : abs > 0 && abs < 1
          ? `${+n.toPrecision(2)}`
          : `${Math.round(n)}`;
};

/* The axis top: twice the first nice step that reaches half the value */
const niceTop = (value: number) => {
  const v = !isNum(value) || value < 0 ? 0 : value;
  const half = v / 2 || 1;
  const unit = 10 ** Math.floor(Math.log10(half));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * unit >= half) ?? 10) * unit * 2;
};

export function KpiChart({
  title,
  value,
  delta,
  labels = [],
  tooltipLabels,
  series = [],
  format = compact,
  footer,
  defaultIndex,
  emptyText = "No data yet",
  className,
}: KpiChartProps) {
  const count = labels.length;
  const clampIndex = (i: number | null | undefined) =>
    i == null || !isNum(i) || count === 0 ? null : Math.min(count - 1, Math.max(0, Math.round(i)));
  const [hover, setHover] = useState<number | null>(null);
  const values = useMemo(
    () => series.map((s) => (s.values ?? []).slice(0, count).map((v) => (isNum(v) ? v : null))),
    [series, count],
  );
  const all = values.flat().filter(isNum);
  const pct = percentScale(format);
  const empty = all.length === 0 || (!pct && all.every((v) => v === 0));
  const active = empty ? null : (hover ?? clampIndex(defaultIndex));
  /* The marker stays where it was while it fades out */
  const [shown, setShown] = useState(active ?? 0);
  if (active !== null && active !== shown) setShown(active);
  const at = Math.min(shown, Math.max(0, count - 1));
  const max = Math.max(0, ...all);
  const top = pct ? (max === 0 ? pct : niceTop(Math.max(max, pct / 10))) : niceTop(max);
  const min = Math.min(0, ...all);
  const bottom = min < 0 ? -niceTop(-min) : 0;
  const x = (i: number) => (count > 1 ? (i / (count - 1)) * 100 : 50);
  const y = (v: number) => ((top - v) / (top - bottom)) * 100;
  const paths = useMemo(
    () =>
      values.map((line) => {
        let d = "";
        line.forEach((v, i) => {
          if (v !== null) d += `${d && line[i - 1] !== null ? "L" : "M"}${x(i)},${y(v)}`;
        });
        return d;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- x and y follow from these, like upstream's memo
    [values, top, bottom, count],
  );
  /* Lone values (no neighbours) get a dot, since a path of one point draws nothing */
  const points = values.flatMap((line, k) =>
    line.flatMap((v, i) => (v !== null && (line[i - 1] ?? null) === null && (line[i + 1] ?? null) === null ? [{ k, i, v }] : [])),
  );
  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    return clampIndex(ratio * (count - 1));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (count === 0 || empty) return;
    const from = active ?? (e.key === "ArrowLeft" ? count : -1);
    if (e.key === "ArrowRight") setHover(Math.min(count - 1, from + 1));
    else if (e.key === "ArrowLeft") setHover(Math.max(0, from - 1));
    else if (e.key === "Escape") setHover(null);
    else return;
    e.preventDefault();
  };
  const rows = series
    .map((s, key) => ({ ...s, key, value: values[key][at] ?? null }))
    .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  const left = x(at) > 50;
  const cardRef = useRef<HTMLElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [nudge, setNudge] = useState(0);
  /* Keep the tooltip 8px inside the card – after every render, like upstream; setNudge bails out when unchanged */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const card = cardRef.current;
    const plot = plotRef.current;
    const tip = tipRef.current;
    if (!card || !plot || !tip) return;
    const c = card.getBoundingClientRect();
    const p = plot.getBoundingClientRect();
    const w = tip.offsetWidth;
    const anchor = p.left + (x(at) / 100) * p.width;
    const start = left ? anchor - 14 - w : anchor + 14;
    const lo = c.left + 8;
    const hi = c.right - 8 - w;
    setNudge(Math.round(start < lo ? lo - start : start > hi ? Math.max(lo, hi) - start : 0));
  });
  const ticks = [0, Math.round(count / 2 - 0.5), count - 1].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <section className={["ui-kpic", className].filter(Boolean).join(" ")} ref={cardRef}>
      <div className="ui-kpic__body">
        <h3 className="ui-kpic__title" title={title} dir="auto">
          {title}
        </h3>
        <p className="ui-kpic__value">
          <span className="ui-kpic__amount">{value}</span>
          {isNum(delta) && delta !== 0 && (
            <span className="ui-kpic__delta" data-trend={delta > 0 ? "up" : "down"}>
              {delta > 0 ? "+" : "−"}
              {format(Math.abs(delta))}
            </span>
          )}
        </p>
        <div className="ui-kpic__chart">
          <div className="ui-kpic__yaxis" aria-hidden="true">
            {!empty && (
              <>
                <span>{format(top)}</span>
                <span>{format((top + bottom) / 2)}</span>
                <span>{format(bottom)}</span>
              </>
            )}
          </div>
          <div
            className="ui-kpic__plot"
            tabIndex={empty ? undefined : 0}
            role="group"
            aria-label={empty ? `${title} chart – ${emptyText}` : `${title} chart – use the arrow keys to read the values per day`}
            data-empty={empty || undefined}
            ref={plotRef}
            onPointerMove={(e) => setHover(indexAt(e))}
            onPointerDown={(e) => setHover(indexAt(e))}
            onPointerLeave={() => setHover(null)}
            onBlur={() => setHover(null)}
            onKeyDown={onKeyDown}
          >
            <span className="ui-kpic__grid" style={{ top: "0%" }} />
            <span className="ui-kpic__grid" style={{ top: "50%" }} />
            <span className="ui-kpic__grid" style={{ top: "100%" }} />
            {empty && (
              <p className="ui-kpic__empty" title={emptyText}>
                {emptyText}
              </p>
            )}
            <svg className="ui-kpic__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {series.map((s, i) => (
                <path key={i} d={paths[i]} stroke={s.color} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            {points.map((p) => (
              <span
                key={`${p.k}-${p.i}`}
                className="ui-kpic__point"
                style={{ left: `${x(p.i)}%`, top: `${y(p.v)}%`, background: series[p.k].color }}
                aria-hidden="true"
              />
            ))}
            <div className="ui-kpic__marker" data-open={active !== null || undefined} aria-hidden="true">
              <span className="ui-kpic__guide" style={{ left: `${x(at)}%` }} />
              {series.map((s, i) =>
                values[i][at] === null ? null : (
                  <span
                    key={i}
                    className="ui-kpic__dot"
                    style={{ left: `${x(at)}%`, top: `${y(values[i][at] ?? 0)}%`, background: s.color }}
                  />
                ),
              )}
            </div>
            <div
              className="ui-kpic__tooltip"
              data-open={active !== null || undefined}
              data-side={left ? "left" : "right"}
              ref={tipRef}
              style={{ left: `${x(at)}%`, "--ui-kpic-nudge": `${nudge}px` } as CSSProperties}
              role="status"
              aria-live="polite"
            >
              <p className="ui-kpic__date">{(tooltipLabels ?? labels)[at]}</p>
              <ul>
                {rows.map((r) => (
                  <li key={r.key}>
                    <span className="ui-kpic__swatch" style={{ background: r.color }} />
                    <span className="ui-kpic__label" dir="auto">
                      {r.label}
                    </span>
                    <span className="ui-kpic__num">{r.value === null ? "—" : format(r.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="ui-kpic__xaxis" aria-hidden="true">
            {ticks.map((i) => (
              <span key={i} style={{ left: `${x(i)}%` }} data-edge={i === 0 ? "start" : i === count - 1 ? "end" : undefined}>
                {labels[i]}
              </span>
            ))}
          </div>
        </div>
      </div>
      {footer && (
        <p className="ui-kpic__footer" dir="auto">
          {footer}
        </p>
      )}
    </section>
  );
}
