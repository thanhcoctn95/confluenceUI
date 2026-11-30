/* Adapted from Affect UI (components/stepper-form-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import "./index.css";

/*
 * Stepper Form – a multi-step flow with checks on finished steps, sliding steps, inline validation and
 * a success state. Values are shared so Back and Edit keep what was entered.
 */

export type StepContext<V> = {
  values: V;
  setValues: (patch: Partial<V>) => void;
  errors: Record<string, string | undefined>;
  goTo: (index: number) => void;
  next: () => void;
};
export type Step<V> = {
  id: string;
  title: string;
  heading?: string;
  description?: string;
  render: (ctx: StepContext<V>) => ReactNode;
  validate?: (values: V) => Record<string, string | undefined>;
};

export type StepperFormProps<V extends Record<string, unknown>> = {
  steps?: Step<V>[];
  initialValues?: V;
  onComplete?: (values: V) => void | Promise<void>;
  initialStep?: number;
  step?: number;
  onStepChange?: (step: number) => void;
  submitLabel?: string;
  submittingLabel?: string;
  success?: (values: V, reset: () => void) => ReactNode;
  className?: string;
};

export function StepperField({ name, label, hint, optional, children }: { name: string; label: string; hint?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="ui-stpc__field" htmlFor={`ui-stpc-${name}`}>
      <span className="ui-stpc__label">{label}{optional && <i>Optional</i>}</span>
      {children}
      {hint && <span className="ui-stpc__hint">{hint}</span>}
      <span className="ui-stpc__error" data-for={name} aria-live="polite" />
    </label>
  );
}

export function StepperInput({ prefix, ...rest }: InputHTMLAttributes<HTMLInputElement> & { prefix?: string }) {
  return (
    <span className="ui-stpc__input-wrap">
      {prefix && <i className="ui-stpc__prefix">{prefix}</i>}
      <input className="ui-stpc__input" {...rest} />
    </span>
  );
}

export function StepperTags({ value, onChange, placeholder = "Add and press Enter", max }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; validate?: (v: string) => string | undefined; max?: number }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const text = draft.trim();
    if (!text || (max && value.length >= max)) return;
    onChange([...value, text]);
    setDraft("");
  };
  return (
    <span className="ui-stpc__tags">
      {value.map((tag) => <button key={tag} type="button" className="ui-stpc__tag" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>{tag}<span aria-hidden="true">×</span></button>)}
      <input value={draft} placeholder={placeholder} aria-label="Add an entry" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
        else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
      }} onBlur={add} />
    </span>
  );
}

export type Choice = { value: string; title: string; aside?: string; description?: string; badge?: string };
export function StepperChoices({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: Choice[]; label: string }) {
  return (
    <div className="ui-stpc__choices" role="radiogroup" aria-label={label} onKeyDown={(e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const i = options.findIndex((o) => o.value === value);
        onChange(options[(i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length].value);
      }
    }}>
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className="ui-stpc__choice" data-on={value === option.value || undefined} onClick={() => onChange(option.value)}>
          <span className="ui-stpc__ring" aria-hidden="true" />
          <span><b>{option.title}{option.badge && <i>{option.badge}</i>}</b>{option.description && <em>{option.description}</em>}</span>
          {option.aside && <span className="ui-stpc__aside">{option.aside}</span>}
        </button>
      ))}
    </div>
  );
}

export function StepperReview({ rows, onEdit }: { rows: { label: string; value: ReactNode; step?: number }[]; onEdit?: (step: number) => void }) {
  return (
    <div className="ui-stpc__review">
      {rows.map((row) => (
        <div key={row.label}>
          <span>{row.label}</span><b>{row.value}</b>
          {row.step !== undefined && onEdit && <button type="button" onClick={() => onEdit(row.step!)}>Edit</button>}
        </div>
      ))}
    </div>
  );
}

export function StepperSuccess({ children }: { children: ReactNode }) {
  return (
    <div className="ui-stpc__success" role="status">
      <span className="ui-stpc__success-check" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 10.5 3.5 3.5L15 7" pathLength={1} /></svg></span>
      <div>{children}</div>
    </div>
  );
}

const DEFAULT_STEPS: Step<Record<string, unknown>>[] = [
  {
    id: "workspace", title: "Workspace", heading: "Name your workspace", description: "This is where your team's projects live.",
    render: ({ values, setValues }) => (
      <>
        <StepperField name="name" label="Workspace name"><StepperInput id="ui-stpc-name" value={String(values.name ?? "")} onChange={(e) => setValues({ name: e.target.value, slug: String(e.target.value).toLowerCase().replace(/\s+/g, "-") })} /></StepperField>
        <StepperField name="slug" label="Workspace URL" hint="Lowercase letters, numbers and dashes"><StepperInput id="ui-stpc-slug" prefix="affect.app/" value={String(values.slug ?? "")} onChange={(e) => setValues({ slug: e.target.value })} /></StepperField>
      </>
    ),
    validate: (v) => ({ name: String(v.name ?? "").trim() ? undefined : "Give your workspace a name" }),
  },
  {
    id: "team", title: "Team", heading: "Invite your team", description: "You can always add more people later.",
    render: ({ values, setValues }) => (
      <StepperField name="invites" label="Email addresses" optional><StepperTags value={(values.invites as string[]) ?? []} onChange={(invites) => setValues({ invites })} placeholder="name@company.com" /></StepperField>
    ),
  },
  {
    id: "plan", title: "Plan", heading: "Choose a plan", description: "Change it whenever you need to.",
    render: ({ values, setValues }) => (
      <StepperChoices label="Plan" value={String(values.plan ?? "pro")} onChange={(plan) => setValues({ plan })} options={[
        { value: "free", title: "Free", description: "For trying things out", aside: "$0" },
        { value: "pro", title: "Pro", description: "For small teams", aside: "$12", badge: "Popular" },
        { value: "team", title: "Team", description: "For larger teams", aside: "$28" },
      ]} />
    ),
  },
  {
    id: "review", title: "Review", heading: "Review and create", description: "One last look before we start.",
    render: ({ values, goTo }) => (
      <StepperReview rows={[
        { label: "Workspace", value: String(values.name ?? ""), step: 0 },
        { label: "URL", value: `affect.app/${String(values.slug ?? "")}`, step: 0 },
        { label: "Plan", value: String(values.plan ?? "pro"), step: 2 },
      ]} onEdit={goTo} />
    ),
  },
];

export function StepperForm<V extends Record<string, unknown>>({
  steps = DEFAULT_STEPS as unknown as Step<V>[],
  initialValues = {} as V,
  onComplete,
  initialStep = 0,
  step,
  onStepChange,
  submitLabel = "Finish",
  submittingLabel = "Creating…",
  success,
  className,
}: StepperFormProps<V>) {
  const [values, setValues] = useState<V>(() => ({ ...initialValues, name: (initialValues as Record<string, unknown>).name ?? "Northwind Studio", slug: (initialValues as Record<string, unknown>).slug ?? "northwind-studio", plan: (initialValues as Record<string, unknown>).plan ?? "pro" }));
  const [ownStep, setOwnStep] = useState(initialStep);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const current = step ?? ownStep;
  const item = steps[Math.min(current, steps.length - 1)];
  const isLast = current >= steps.length - 1;

  const goTo = (next: number) => {
    if (step === undefined) setOwnStep(next);
    onStepChange?.(next);
    setErrors({});
  };
  const patch = (part: Partial<V>) => setValues((v) => ({ ...v, ...part }));
  const next = async () => {
    const found = item?.validate?.(values) ?? {};
    if (Object.values(found).some(Boolean)) { setErrors(found); return; }
    if (!isLast) { goTo(current + 1); return; }
    setSubmitting(true);
    try {
      await onComplete?.(values);
      setDone(true);
    } finally { setSubmitting(false); }
  };
  const reset = () => { setValues(initialValues); setDone(false); goTo(0); };

  if (done) {
    return <section className={["ui-stpc", className].filter(Boolean).join(" ")}>{success ? success(values, reset) : <StepperSuccess><b>All set</b><p>{String((values as Record<string, unknown>).name ?? "")} is ready to go.</p></StepperSuccess>}</section>;
  }

  return (
    <section className={["ui-stpc", className].filter(Boolean).join(" ")} aria-label="Setup steps">
      <div className="ui-stpc__card">
        <ol className="ui-stpc__steps">
          {steps.map((s, i) => (
            <li key={s.id} data-state={i === current ? "current" : i < current ? "done" : "open"}>
              <button type="button" disabled={i > current} aria-current={i === current ? "step" : undefined} onClick={() => i < current && goTo(i)}>
                <span className="ui-stpc__num">{i < current ? <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m2.5 6.2 2.3 2.3 4.7-5" /></svg> : i + 1}</span>
                <span className="ui-stpc__step-title">{s.title}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="ui-stpc__content" key={item?.id}>
          <h4>{item?.heading ?? item?.title}</h4>
          {item?.description && <p className="ui-stpc__desc">{item.description}</p>}
          <div className="ui-stpc__fields">{item?.render({ values, setValues: patch, errors, goTo, next })}</div>
        </div>
        <div className="ui-stpc__actions">
          {current > 0 && <button type="button" className="ui-stpc__back" onClick={() => goTo(current - 1)}>Back</button>}
          <span className="ui-stpc__count">Step {current + 1} of {steps.length}</span>
          <button type="button" className="ui-stpc__continue" onClick={next} disabled={submitting}>{submitting ? submittingLabel : isLast ? submitLabel : "Continue"}</button>
        </div>
      </div>
      <p className="ui-stpc__sr" role="status" aria-live="polite">{`Step ${current + 1} of ${steps.length}: ${item?.title ?? ""}`}{Object.values(errors).filter(Boolean).join(", ")}</p>
    </section>
  );
}
