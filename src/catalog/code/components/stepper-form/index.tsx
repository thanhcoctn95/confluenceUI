/* Adapted from Affect UI (components/stepper-form-clean), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import "./index.css";

/*
 * Stepper Form – a multi-step flow for onboarding and setup. Steps fill their bar and swap the number for a
 * drawn check once done, the step content slides in from the side you're heading to, the card glides to each
 * step's height, Continue validates inline (the field shakes, its message folds in) and the last step ends in
 * a success state. Values are shared by all steps, so Back and Edit keep what was entered.
 */

export type StepErrors = Record<string, string | null | undefined | false>;

export type StepContext<V> = {
  /** Values shared by all steps */
  values: V;
  /** Merges a patch into the values */
  setValues: (patch: Partial<V>) => void;
  /** Messages by field name, shown after a failed Continue */
  errors: StepErrors;
  /** Jumps to a step by id (validates first when moving forward) */
  goTo: (id: string) => void;
  /** Continues as if the primary button was pressed */
  next: () => void;
};

export type Step<V> = {
  id: string;
  title: string;
  heading?: ReactNode;
  description?: ReactNode;
  render: (ctx: StepContext<V>) => ReactNode;
  validate?: (values: V) => StepErrors;
};

export type StepperFormProps<V> = {
  steps: Step<V>[];
  /** Values shared by all steps, so Back and Edit keep what was entered */
  initialValues: V;
  /** Runs on the last step; a promise shows the submitting label until it settles, a thrown error shows next to the button */
  onComplete?: (values: V) => void | Promise<void>;
  /** Index of the first step shown */
  initialStep?: number;
  /** Controlled step index; pair with onStepChange */
  step?: number;
  /** Called whenever the step changes */
  onStepChange?: (step: number) => void;
  /** Label of the button on the last step */
  submitLabel?: string;
  /** Label while onComplete runs */
  submittingLabel?: string;
  /** Replaces the steps once done */
  success?: (values: V, reset: () => void) => ReactNode;
  /** Extra class on the root */
  className?: string;
};

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
const hasError = (errors?: StepErrors | null) => !!errors && Object.values(errors).some(Boolean);
const text = (value: unknown) => (value == null ? "" : String(value));
const count = (n: number) => n.toLocaleString("en-US");
const lowerWords = (value: string) => value.replace(/\p{Lu}\p{Ll}+/gu, (w) => w.toLowerCase());
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function shake(el: HTMLElement | null) {
  if (el && !reducedMotion() && el.animate)
    el.animate(
      [{ transform: "none" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(-2px)" }, { transform: "none" }],
      { duration: 340, easing: "ease-out" },
    );
}

/** Moves the ring onto the selected element of a group (no transition on the first placement). */
function placeRing(group: HTMLElement | null, ring: HTMLElement | null, selector: string) {
  if (!group || !ring) return;
  const target = group.querySelector<HTMLElement>(selector);
  if (!target || !target.offsetWidth) {
    ring.style.opacity = "0";
    return;
  }
  const first = !ring.dataset.ready;
  if (first) ring.style.transition = "none";
  ring.style.opacity = "1";
  ring.style.width = `${target.offsetWidth}px`;
  ring.style.height = `${target.offsetHeight}px`;
  ring.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
  if (first) {
    ring.dataset.ready = "1";
    void ring.offsetWidth;
    ring.style.transition = "";
  }
}

const Glyph = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={cx("ui-stpc__glyph", className)} aria-hidden="true">
    <path d={d} />
  </svg>
);

const paths = { check: "M5.5 12.5l4 4L18.5 8", close: "M7 7l10 10M17 7 7 17", back: "M14.5 6l-6 6 6 6" };

const DrawCheck = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={cx("ui-stpc__draw", className)} aria-hidden="true">
    <path d={paths.check} pathLength={1} />
  </svg>
);

type PaneContext = { errors: StepErrors; shake: number; report: (name: string, message: string | null) => void };
const PaneCtx = createContext<PaneContext>({ errors: {}, shake: 0, report: () => {} });

type FieldContext = { id: string; invalid: boolean; describedBy?: string; flag: (message: string | null) => void };
const FieldCtx = createContext<FieldContext | null>(null);

export function StepperForm<V>({
  steps,
  initialValues,
  onComplete,
  initialStep = 0,
  step,
  onStepChange,
  submitLabel = "Finish",
  submittingLabel = "Creating…",
  success,
  className,
}: StepperFormProps<V>) {
  const total = steps.length;
  const clampStep = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(Math.max(total - 1, 0), Math.trunc(n))) : 0);
  const [localStep, setLocalStep] = useState(initialStep);
  const current = clampStep(step ?? localStep);
  const [values, setValuesState] = useState(initialValues);
  const valuesRef = useRef(values);
  const [reachedState, setReached] = useState(current);
  const reached = Math.max(reachedState, current);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [shakeCount, setShakeCount] = useState(0);
  const [returnTo, setReturnTo] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(false);
  const [announce, setAnnounce] = useState("");
  // Upstream keeps "has moved once" in a ref read during render; state gives the same render without the ref read.
  const [moved, setMoved] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const focusPending = useRef(false);
  const reports = useRef<StepErrors>({});
  const report = useCallback((name: string, message: string | null) => {
    reports.current = { ...reports.current, [name]: message ?? undefined };
  }, []);
  const uid = useId();
  const shown = done ? total : current;
  const [slide, setSlide] = useState<{ index: number; from: number | null; dir: 1 | -1 }>({ index: shown, from: null, dir: 1 });
  if (slide.index !== shown) setSlide({ index: shown, from: slide.index, dir: shown > slide.index ? 1 : -1 });
  useEffect(() => {
    if (slide.from === null) return;
    const t = window.setTimeout(() => setSlide((s) => ({ ...s, from: null })), 420);
    return () => clearTimeout(t);
  }, [slide.index, slide.from]);

  const setValues = useCallback((patch: Partial<V>) => {
    valuesRef.current = { ...valuesRef.current, ...patch };
    setValuesState(valuesRef.current);
  }, []);

  const move = (to: number) => {
    const next = Math.max(0, Math.min(total - 1, to));
    if (next === current) return;
    focusPending.current = true;
    setMoved(true);
    reports.current = {};
    if (step === undefined) setLocalStep(next);
    onStepChange?.(next);
    setReached((r) => Math.max(r, next));
    setSubmitError("");
    setAnnounce(`Step ${count(next + 1)} of ${count(total)}: ${text(steps[next].title)}`);
  };

  const check = () => {
    const errors = { ...reports.current, ...steps[current].validate?.(valuesRef.current) };
    if (hasError(errors)) {
      setChecked((c) => ({ ...c, [current]: true }));
      setShakeCount((n) => n + 1);
      setAnnounce(Object.values(errors).find(Boolean) || "Check this step");
      return false;
    }
    setChecked((c) => ({ ...c, [current]: false }));
    return true;
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (submitting || done || !check()) return;
    if (current < total - 1) {
      if (returnTo !== null && returnTo > current) {
        setReturnTo(null);
        move(returnTo);
      } else move(current + 1);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      await onComplete?.(valuesRef.current);
      focusPending.current = true;
      setMoved(true);
      setDone(true);
      setAnnounce("All done");
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "Something went wrong – try again";
      setSubmitError(message);
      setAnnounce(message);
    } finally {
      setSubmitting(false);
    }
  };

  const back = () => {
    setReturnTo(null);
    move(current - 1);
  };

  const jump = (to: number) => {
    if (to < 0 || to >= total || to === current || (to > current && !check())) return;
    setReturnTo(to < current ? current : null);
    move(to);
  };

  const goTo = (id: string) => jump(steps.findIndex((s) => s.id === id));

  const reset = () => {
    valuesRef.current = initialValues;
    setValuesState(initialValues);
    setChecked({});
    setReturnTo(null);
    setReached(clampStep(initialStep));
    setDone(false);
    setSubmitError("");
    focusPending.current = true;
    setMoved(true);
    reports.current = {};
    if (step === undefined) setLocalStep(clampStep(initialStep));
    onStepChange?.(clampStep(initialStep));
  };

  // The new step's first field (or its heading) gets the focus.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    const pane = viewportRef.current?.querySelector('[data-pane="current"]');
    (
      pane?.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled), textarea, select') ??
      pane?.querySelector<HTMLElement>(".ui-stpc__heading")
    )?.focus({ preventScroll: true });
  }, [shown]);

  // After a failed Continue the first invalid field gets the focus.
  useEffect(() => {
    if (shakeCount)
      viewportRef.current?.querySelector<HTMLElement>('[data-pane="current"] [aria-invalid="true"]')?.focus({ preventScroll: true });
  }, [shakeCount]);

  // Only the step content glides to the height of each step.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const pane = viewport?.querySelector<HTMLElement>('[data-pane="current"]');
    if (!viewport || !pane) return;
    const first = !viewport.dataset.ready;
    const fit = () => (viewport.style.height = `${pane.offsetHeight}px`);
    if (first) viewport.style.transition = "none";
    fit();
    if (first) {
      viewport.dataset.ready = "1";
      void viewport.offsetWidth;
      viewport.style.transition = "";
    }
    const observer = new ResizeObserver(fit);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [shown]);

  // The dark button glides to the width of its new label.
  useLayoutEffect(() => {
    const button = primaryRef.current;
    const inner = innerRef.current;
    if (!button || !inner) return;
    const fit = () => (button.style.width = `${inner.offsetWidth}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  if (!total) return null;

  const active = steps[current];
  const errors = checked[current] ? (active.validate?.(values) ?? {}) : {};
  const valid = !hasError(active.validate?.(values));
  const last = current === total - 1;
  const label = submitting
    ? submittingLabel
    : last
      ? submitLabel
      : returnTo !== null && returnTo > current
        ? `Back to ${lowerWords(text(steps[returnTo].title))}`
        : "Continue";
  const ctx: StepContext<V> = { values, setValues, errors, goTo, next: () => formRef.current?.requestSubmit() };

  const renderPane = (index: number) => {
    if (index >= total)
      return success ? success(values, reset) : <StepperSuccess title="All set" description="Everything is saved. You can change it any time." />;
    const s = steps[index];
    const paneCtx = index === current ? ctx : { ...ctx, errors: {} };
    return (
      <>
        <h2 className="ui-stpc__heading" tabIndex={-1} id={`${uid}-h${index}`} dir="auto">
          {s.heading ?? s.title}
        </h2>
        {s.description && (
          <p className="ui-stpc__desc" dir="auto">
            {s.description}
          </p>
        )}
        <div className="ui-stpc__body">{s.render(paneCtx)}</div>
      </>
    );
  };

  const panes = slide.from !== null && slide.from !== slide.index ? [slide.from, slide.index] : [slide.index];

  return (
    <div className={cx("ui-stpc", className)} style={{ "--ui-stpc-n": total } as CSSProperties}>
      <div className="ui-stpc__head">
        <div className="ui-stpc__steps">
          <ol className="ui-stpc__list" aria-label="Progress">
            {steps.map((s, i) => {
              const state = done || (i < reached && i !== current) ? "done" : i === current ? "current" : "upcoming";
              const clickable = !done && !submitting && i !== current && i <= reached;
              const content = (
                <>
                  <span className="ui-stpc__bar" aria-hidden="true" />
                  <span className="ui-stpc__mark">{state === "done" ? <DrawCheck key="check" /> : <span key="num">{i + 1}</span>}</span>
                  <span className="ui-stpc__step-label" dir="auto">
                    {s.title}
                  </span>
                  <span className="ui-stpc__sr">{state === "done" ? " (done)" : state === "current" ? " (current)" : ""}</span>
                </>
              );
              return (
                <li key={`${s.id}#${i}`} className="ui-stpc__step" data-state={state} aria-current={!done && i === current ? "step" : undefined}>
                  {clickable ? (
                    <button type="button" className="ui-stpc__step-btn" title={text(s.title) || undefined} onClick={() => jump(i)}>
                      {content}
                    </button>
                  ) : (
                    <span className="ui-stpc__step-btn" title={text(s.title) || undefined}>
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="ui-stpc__compact" aria-hidden="true">
          <span key={done ? "done" : current} className="ui-stpc__compact-text">
            {done ? (
              <>All {count(total)} steps done</>
            ) : (
              <>
                Step {count(current + 1)} of {count(total)}
                <span className="ui-stpc__compact-dot">·</span>
                <span className="ui-stpc__compact-title" dir="auto">
                  {active.title}
                </span>
              </>
            )}
          </span>
        </div>
      </div>
      <form ref={formRef} className="ui-stpc__card" noValidate onSubmit={submit} aria-labelledby={done ? undefined : `${uid}-h${current}`}>
        <div ref={viewportRef} className="ui-stpc__viewport">
          {/* eslint-disable-next-line react-hooks/refs -- steps render with next/reset callbacks that only touch refs when called */}
          {panes.map((index) => {
            const isCurrent = index === slide.index;
            return (
              <div
                key={index}
                className="ui-stpc__pane"
                data-pane={isCurrent ? "current" : "leaving"}
                data-dir={slide.dir}
                data-first={!moved || undefined}
                inert={!isCurrent}
                aria-hidden={!isCurrent || undefined}
              >
                <PaneCtx.Provider value={{ errors: isCurrent && index === current ? errors : {}, shake: isCurrent ? shakeCount : 0, report }}>
                  {renderPane(index)}
                </PaneCtx.Provider>
              </div>
            );
          })}
        </div>
        <div className="ui-stpc__foot-fold" data-hidden={done || undefined}>
          <div className="ui-stpc__foot" inert={done}>
            <button
              type="button"
              className="ui-stpc__btn ui-stpc__btn-ghost"
              data-hidden={current === 0 || undefined}
              disabled={current === 0 || submitting}
              onClick={back}
            >
              <Glyph d={paths.back} />
              Back
            </button>
            {submitError && (
              <span className="ui-stpc__submit-error" role="alert" dir="auto">
                {submitError}
              </span>
            )}
            <button
              ref={primaryRef}
              type="submit"
              className="ui-stpc__btn ui-stpc__btn-primary"
              aria-disabled={!valid || submitting || undefined}
              data-busy={submitting || undefined}
            >
              <span ref={innerRef} className="ui-stpc__btn-inner">
                {submitting && <span className="ui-stpc__spinner" aria-hidden="true" />}
                <span key={label} className="ui-stpc__btn-label" title={label}>
                  {label}
                </span>
              </span>
            </button>
          </div>
        </div>
      </form>
      <span className="ui-stpc__sr" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}

export type StepperFieldProps = {
  /** Field name used by the step's validate */
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
};

/** Label, control and inline message for one field; the control shakes when Continue finds a problem. */
export function StepperField({ name, label, hint, optional, children }: StepperFieldProps) {
  const { errors, shake: shakeTick, report } = useContext(PaneCtx);
  const [flagged, setFlagged] = useState<string | null>(null);
  const [flagTick, setFlagTick] = useState(0);
  const id = useId();
  const controlRef = useRef<HTMLDivElement>(null);
  const message = errors[name] || flagged || "";
  // The last message stays in the folding box while it closes (upstream keeps it in a ref written during render).
  const [lastMessage, setLastMessage] = useState(message);
  if (message && message !== lastMessage) setLastMessage(message);
  const shownMessage = message || lastMessage;
  const invalid = !!message;

  useEffect(() => {
    if (shakeTick && (errors[name] || flagged)) shake(controlRef.current);
  }, [shakeTick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (flagTick) shake(controlRef.current);
  }, [flagTick]);

  const flag = useCallback(
    (next: string | null) => {
      setFlagged(next);
      report(name, next);
      if (next) setFlagTick((n) => n + 1);
    },
    [name, report],
  );

  return (
    <div className="ui-stpc__field" data-invalid={invalid || undefined}>
      <label className="ui-stpc__label" htmlFor={id} dir="auto">
        <span className="ui-stpc__label-text">{label}</span>
        {optional && <span className="ui-stpc__optional">Optional</span>}
      </label>
      <div ref={controlRef} className="ui-stpc__control">
        <FieldCtx.Provider value={{ id, invalid, describedBy: invalid ? `${id}-msg` : hint ? `${id}-hint` : undefined, flag }}>{children}</FieldCtx.Provider>
      </div>
      <div className="ui-stpc__fold" data-open={invalid || undefined}>
        <div>
          <p key={shownMessage} className="ui-stpc__msg" id={`${id}-msg`} dir="auto">
            {shownMessage}
          </p>
        </div>
      </div>
      {hint && (
        <div className="ui-stpc__fold" data-open={!invalid || undefined}>
          <div>
            <p className="ui-stpc__hint" id={`${id}-hint`} dir="auto">
              {hint}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export type StepperInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> & {
  /** Fixed text before the value, like "acme.app/" */
  prefix?: string;
};

/** A text field wired to its StepperField. */
export function StepperInput({ prefix, className, ...rest }: StepperInputProps) {
  const field = useContext(FieldCtx);
  return (
    <div className={cx("ui-stpc__input", className)} data-invalid={field?.invalid || undefined}>
      {prefix && (
        <span className="ui-stpc__prefix" aria-hidden="true" title={prefix}>
          {prefix}
        </span>
      )}
      <input
        id={field?.id}
        aria-invalid={field?.invalid || undefined}
        aria-describedby={field?.describedBy}
        autoComplete="off"
        spellCheck={false}
        {...rest}
      />
    </div>
  );
}

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;

export type StepperTagsProps = {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  /** Returns a message for an entry that can't be added */
  validate?: (entry: string, current: string[]) => string | null;
  max?: number;
};

/** Entries as chips in a one-line field that scrolls sideways – emails by default. */
export function StepperTags({
  value,
  onChange,
  placeholder = "name@company.com",
  validate = (entry, current) => (EMAIL.test(entry) ? (current.includes(entry) ? "Already on the list" : null) : "That doesn't look like an email address"),
  max,
}: StepperTagsProps) {
  const field = useContext(FieldCtx);
  const [draft, setDraft] = useState("");
  const [leaving, setLeaving] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  });
  const boxRef = useRef<HTMLDivElement>(null);
  const lastLength = useRef(value.length);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (box && value.length > lastLength.current) box.scrollTo({ left: box.scrollWidth, behavior: reducedMotion() ? "auto" : "smooth" });
    lastLength.current = value.length;
  }, [value.length]);

  const add = (input: string) => {
    const entries = input
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!entries.length) return true;
    const next = [...latest.current];
    const rejected: string[] = [];
    let problem: string | null = null;
    for (const entry of entries) {
      const message = max !== undefined && next.length >= max ? `Up to ${max}` : validate(entry, next);
      if (message) {
        problem ??= message;
        rejected.push(entry);
      } else next.push(entry);
    }
    if (next.length !== latest.current.length) {
      latest.current = next;
      onChange(next);
    }
    setDraft(rejected.join(", "));
    field?.flag(problem);
    return !problem;
  };

  const remove = (entry: string) => {
    if (leaving.includes(entry)) return;
    setLeaving((l) => [...l, entry]);
    const chip = listRef.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(entry)}"]`);
    const finish = () => {
      setLeaving((l) => l.filter((e) => e !== entry));
      // Keep `latest` current so two removals finishing before a re-render don't bring the first one back.
      latest.current = latest.current.filter((e) => e !== entry);
      onChange(latest.current);
    };
    if (chip && chip.animate && !reducedMotion())
      chip.animate(
        [
          { width: `${chip.offsetWidth}px`, marginRight: "0px", opacity: 1, transform: "none" },
          { width: "0px", marginRight: "-6px", opacity: 0, transform: "scale(0.85)" },
        ],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
      ).onfinish = finish;
    else finish();
  };

  return (
    <div
      ref={boxRef}
      className="ui-stpc__tags"
      data-invalid={field?.invalid || undefined}
      onClick={(e) => e.target === e.currentTarget && inputRef.current?.focus()}
    >
      {value.length > 0 && (
        <ul ref={listRef} className="ui-stpc__chips" aria-label="Added">
          {value.map((entry) => (
            <li key={entry} className="ui-stpc__chip" data-entry={entry} data-leaving={leaving.includes(entry) || undefined}>
              <span className="ui-stpc__chip-text" title={entry}>
                {entry}
              </span>
              <button type="button" className="ui-stpc__chip-x" aria-label={`Remove ${entry}`} onClick={() => remove(entry)}>
                <Glyph d={paths.close} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        id={field?.id}
        type="email"
        inputMode="email"
        autoComplete="off"
        spellCheck={false}
        className="ui-stpc__tags-input"
        placeholder={value.length ? "Add another" : placeholder}
        value={draft}
        aria-invalid={field?.invalid || undefined}
        aria-describedby={field?.describedBy}
        onChange={(e) => {
          setDraft(e.target.value);
          field?.flag(null);
        }}
        onKeyDown={(e) => {
          if ((e.key === "Enter" && draft.trim()) || e.key === "," || e.key === ";") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            e.preventDefault();
            // Chips still animating out are already going; rapid presses take the next one.
            const target = [...value].reverse().find((entry) => !leaving.includes(entry));
            if (target) remove(target);
          }
        }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          if (/[\s,;]/.test(pasted.trim())) {
            e.preventDefault();
            add(`${draft} ${pasted}`);
          }
        }}
        onBlur={() => {
          if (draft.trim()) add(draft);
        }}
      />
    </div>
  );
}

export type StepperChoice = { value: string; title: ReactNode; aside?: ReactNode; description?: ReactNode; badge?: string };

export type StepperChoicesProps = {
  value: string;
  onChange: (value: string) => void;
  options: StepperChoice[];
  /** Accessible name of the radio group */
  label: string;
};

/** Selectable white cards as a radio group; the chosen one gets a faint blue fill and a light blue hairline. */
export function StepperChoices({ value, onChange, options, label }: StepperChoicesProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    placeRing(groupRef.current, ringRef.current, '[aria-checked="true"]');
  });
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const observer = new ResizeObserver(() => placeRing(group, ringRef.current, '[aria-checked="true"]'));
    observer.observe(group);
    return () => observer.disconnect();
  }, []);
  const selected = options.findIndex((o) => o.value === value);
  // Fix (not upstream): with no matching value the first card stays reachable by Tab.
  const tabStop = selected < 0 ? 0 : selected;

  return (
    <div
      ref={groupRef}
      className="ui-stpc__choices"
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => {
        if (!options.length) return;
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (step) {
          e.preventDefault();
          // Fix (not upstream): with nothing selected, arrows start at the first / last card.
          const next = selected < 0 ? (step > 0 ? 0 : options.length - 1) : (selected + step + options.length) % options.length;
          onChange(options[next].value);
          groupRef.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
        } else if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.closest("form")?.requestSubmit();
        }
      }}
    >
      <span ref={ringRef} className="ui-stpc__ring" aria-hidden="true" />
      {options.map((option, i) => {
        const checked = i === selected;
        return (
          <button
            key={`${option.value}#${i}`}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={i === tabStop ? 0 : -1}
            data-value={option.value}
            data-index={i}
            className="ui-stpc__choice"
            onClick={() => onChange(option.value)}
          >
            <span className="ui-stpc__choice-top">
              <span className="ui-stpc__choice-title" dir="auto" title={text(option.title)}>
                {option.title}
              </span>
              {option.badge && (
                <span className="ui-stpc__badge" title={option.badge}>
                  {option.badge}
                </span>
              )}
              <span className="ui-stpc__radio" aria-hidden="true" />
            </span>
            {option.aside && <span className="ui-stpc__choice-aside">{option.aside}</span>}
            {option.description && (
              <span className="ui-stpc__choice-desc" dir="auto">
                {option.description}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type StepperReviewRow = { label: string; value: ReactNode; step?: string };

/** A summary; rows with a step get an Edit link (pass goTo). */
export function StepperReview({ rows, onEdit }: { rows: StepperReviewRow[]; onEdit?: (step: string) => void }) {
  return (
    <dl className="ui-stpc__review">
      {rows.map((row, i) => (
        <div key={`${text(row.label)}#${i}`} className="ui-stpc__review-row">
          <dt dir="auto">{row.label}</dt>
          <dd dir="auto">{row.value}</dd>
          {row.step && onEdit && (
            <button type="button" className="ui-stpc__edit" aria-label={`Edit ${lowerWords(text(row.label))}`} onClick={() => onEdit(row.step!)}>
              Edit
            </button>
          )}
        </div>
      ))}
    </dl>
  );
}

/** The popping green check, a heading and a line. */
export function StepperSuccess({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="ui-stpc__success">
      <span className="ui-stpc__success-check">
        <DrawCheck />
      </span>
      <h2 className="ui-stpc__heading" tabIndex={-1}>
        {title}
      </h2>
      {description && <p className="ui-stpc__desc">{description}</p>}
      {children && <div className="ui-stpc__success-actions">{children}</div>}
    </div>
  );
}
