/* Adapted from Affect UI (components/stat-card-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./index.css";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";

/*
 * Stat Card – one number with its label, how it changed against the period before (green or red; lower can be
 * better) and room for a chart below or beside it. The number rolls up on first view and to every new value,
 * while screen readers hear the final value and the change in words. With href or onClick the whole card is the
 * target; the chart and the action stay reachable on their own.
 */

export type StatCardProps = {
  /** What the number is */
  label: string;
  /** A number rolls when it changes and is shown through format; a string is shown as it is */
  value?: number | string;
  /** Formats a number value */
  format?: (n: number) => string;
  /** Change in percent against the period before – a small badge with an arrow */
  change?: number;
  /** Formats the change; gets the absolute value */
  changeFormat?: (n: number) => string;
  /** Quiet text after the change, e.g. "vs last week" */
  changeLabel?: string;
  /** A rise is bad news – red – and a fall good news – green */
  lowerIsBetter?: boolean;
  /** A 16px icon before the label */
  icon?: ReactNode;
  /** Any chart – a Trend Chart sparkline fits it exactly */
  chart?: ReactNode;
  /** The chart below the number or to its right */
  layout?: "stacked" | "inline";
  /** The card's last row */
  footer?: ReactNode;
  /** Placeholders instead of number, change and chart – the card keeps its size */
  loading?: boolean;
  /** Makes the whole card a link */
  href?: string;
  /** Makes the whole card a button */
  onClick?: () => void;
  /** Extra attributes for the link or button – e.g. role="tab", aria-selected and tabIndex */
  hitProps?: AnchorHTMLAttributes<HTMLAnchorElement> & ButtonHTMLAttributes<HTMLButtonElement>;
  /** A small control in the top right corner – a menu or filter; stays clickable on a link card */
  action?: ReactNode;
  /** One card of a set is picked: false fades the card's content */
  selected?: boolean;
  /** Extra class on the card */
  className?: string;
  /** Inline styles on the card, e.g. CSS variables such as --ui-statc-skel-h */
  style?: CSSProperties;
};

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const easeOut = (t: number) => 1 - (1 - t) ** 4;

const defaultFormat = (n: number) =>
  Math.abs(n) >= 1e6
    ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n)
    : new Intl.NumberFormat("en-US", { maximumFractionDigits: Math.abs(n) < 10 ? 2 : 0 }).format(n);
const defaultChangeFormat = (n: number) =>
  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: n >= 100 ? 0 : n < 1 ? 2 : 1 }).format(n)}%`;

/** A custom format that throws or returns nothing falls back to the default instead of breaking the card. */
const safeFormat = (format: (n: number) => string, n: number, fallback: (n: number) => string = defaultFormat) => {
  try {
    const out = format(n);
    return out == null || out === "" ? fallback(n) : String(out);
  } catch {
    return fallback(n);
  }
};

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia?.(MOTION_QUERY);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  useSyncExternalStore(subscribeMotion, () => !!window.matchMedia?.(MOTION_QUERY).matches, () => false);

/**
 * The number on screen: rolls from what was shown (zero on first view and after loading) to `target` over
 * `duration` ms. Null while loading; the target itself under reduced motion.
 */
function useRollingNumber(target: number | null, duration = 720) {
  const reduced = useReducedMotion();
  const [rolled, setRolled] = useState<number | null>(target === null ? null : 0);
  // Loading resets the roll, so the next value rolls up from zero again.
  if (target === null && rolled !== null) setRolled(null);
  // Right after loading `rolled` is still null: show 0 (where the roll starts), not the final value for a frame.
  const shown = target === null ? null : reduced ? target : (rolled ?? 0);
  const latest = useRef(shown);
  useLayoutEffect(() => {
    latest.current = shown;
  });
  useEffect(() => {
    if (target === null || reduced) return;
    const from = latest.current ?? 0;
    if (from === target) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setRolled(from + (target - from) * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return shown;
}

function Arrow({ up }: { up: boolean }) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" style={up ? undefined : { transform: "scaleY(-1)" }}>
      <path d="M4 1.2 7.2 6.4H.8L4 1.2Z" fill="currentColor" />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  format = defaultFormat,
  change,
  changeFormat = defaultChangeFormat,
  changeLabel,
  lowerIsBetter = false,
  icon,
  chart,
  layout = "stacked",
  footer,
  loading = false,
  href,
  onClick,
  hitProps,
  action,
  selected,
  className,
  style,
}: StatCardProps) {
  const numeric = isNum(value) ? value : null;
  const rolled = useRollingNumber(loading ? null : numeric);
  const shown =
    numeric === null ? (typeof value !== "string" || value === "" ? "—" : value) : safeFormat(format, rolled ?? numeric);
  const final = numeric === null ? shown : safeFormat(format, numeric);
  const hasChange = isNum(change);
  const direction = hasChange ? (change > 0 ? "up" : change < 0 ? "down" : "flat") : null;
  const good = direction === "flat" || direction === null ? null : (direction === "up") !== lowerIsBetter;
  const changeText = hasChange ? safeFormat(changeFormat, Math.abs(change), defaultChangeFormat) : "";
  // Trimmed so a change without a label doesn't leave a trailing space in the spoken text.
  const spoken = hasChange
    ? (direction === "flat" ? `unchanged ${changeLabel ?? ""}` : `${direction} ${changeText} ${changeLabel ?? ""}`).trim()
    : "";
  const name = `${label}: ${loading ? "loading" : `${final}${spoken ? `, ${spoken}` : ""}`}`;

  return (
    <section
      className={["ui-statc", className].filter(Boolean).join(" ")}
      data-layout={layout}
      data-link={href || onClick ? "" : undefined}
      data-loading={loading || undefined}
      data-dim={selected === false || undefined}
      style={style}
      aria-busy={loading || undefined}
    >
      {href ? (
        <a className="ui-statc__hit" {...hitProps} href={href} aria-label={name} />
      ) : onClick ? (
        <button className="ui-statc__hit" {...hitProps} type="button" onClick={onClick} aria-label={name} />
      ) : null}
      <div className="ui-statc__body">
        <div className="ui-statc__text">
          {action && <div className="ui-statc__action">{action}</div>}
          <p className="ui-statc__label" title={label} dir="auto">
            {icon && <span className="ui-statc__icon" aria-hidden="true">{icon}</span>}
            <span>{label}</span>
          </p>
          {loading ? (
            <>
              <p className="ui-statc__value">
                <span className="ui-statc__skel ui-statc__skel--value" />
              </p>
              {(change !== undefined || changeLabel) && (
                <p className="ui-statc__meta">
                  <span className="ui-statc__skel ui-statc__skel--change" />
                </p>
              )}
            </>
          ) : (
            <>
              <p className="ui-statc__value">
                <span aria-hidden={numeric !== null || undefined}>{shown}</span>
                {numeric !== null && <span className="ui-statc__sr">{final}</span>}
              </p>
              {(hasChange || changeLabel) && (
                <p className="ui-statc__meta">
                  {hasChange && (
                    <span className="ui-statc__change" data-good={good === null ? undefined : good ? "" : "no"}>
                      {direction !== "flat" && <Arrow up={direction === "up"} />}
                      <span aria-hidden="true">{changeText}</span>
                      <span className="ui-statc__sr">{spoken}</span>
                    </span>
                  )}
                  {changeLabel && (
                    <span className="ui-statc__vs" title={changeLabel} dir="auto" aria-hidden={hasChange || undefined}>
                      {changeLabel}
                    </span>
                  )}
                </p>
              )}
            </>
          )}
        </div>
        {(chart || loading) && (
          <div className="ui-statc__chart">{loading ? <span className="ui-statc__skel ui-statc__skel--chart" /> : chart}</div>
        )}
      </div>
      {footer && <div className="ui-statc__footer" dir="auto">{footer}</div>}
    </section>
  );
}
