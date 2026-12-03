/* Adapted from Affect UI (components/stepper-form-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  StepperChoices,
  StepperField,
  StepperForm,
  StepperInput,
  StepperReview,
  StepperSuccess,
  StepperTags,
  type StepContext,
  type StepperChoice,
} from "./index";
import "./demo.css";

// The upstream preview: a workspace onboarding whose first step types "Northwind Studio" by itself ~650 ms
// after mounting (55–100 ms per letter, the URL follows). Focusing either field stops the typing; Start over
// on the success state arms it again.

type Values = { name: string; slug: string; slugEdited: boolean; invites: string[]; plan: string };

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

const PLANS: StepperChoice[] = [
  { value: "free", title: "Free", aside: "$0", description: "Up to 3 members and 5 projects" },
  { value: "pro", title: "Pro", aside: "$12 / seat", description: "Unlimited projects, guests and history", badge: "Popular" },
  { value: "business", title: "Business", aside: "$24 / seat", description: "SSO, audit log and priority support" },
];

const SAMPLE = "Northwind Studio";


function WorkspaceStep({ ctx, autoplayRef }: { ctx: StepContext<Values>; autoplayRef: RefObject<boolean> }) {
  const { values, setValues } = ctx;
  const timer = useRef(0);
  const stop = () => {
    clearTimeout(timer.current);
    autoplayRef.current = false;
  };
  const rename = (name: string) => setValues({ name, ...(values.slugEdited ? {} : { slug: slugify(name) }) });

  useEffect(() => {
    if (!autoplayRef.current) return;
    let typed = 0;
    const tick = () => {
      typed += 1;
      setValues({ name: SAMPLE.slice(0, typed), slug: slugify(SAMPLE.slice(0, typed)) });
      if (typed < SAMPLE.length) timer.current = window.setTimeout(tick, 55 + Math.random() * 45);
      else autoplayRef.current = false;
    };
    timer.current = window.setTimeout(tick, 650);
    return () => {
      clearTimeout(timer.current);
      // Leaving the step mid-typing ends the autoplay for good, so Back doesn't retype over what was shown.
      // (A StrictMode re-run cleans up before the first letter, so it still plays once.)
      if (typed > 0) autoplayRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <StepperField name="name" label="Workspace name">
        <StepperInput value={values.name} placeholder="Acme Inc." maxLength={48} onFocus={stop} onChange={(e) => rename(e.target.value)} />
      </StepperField>
      <StepperField name="slug" label="Workspace URL" hint="Lowercase letters, numbers and dashes">
        <StepperInput
          prefix="affect.app/"
          value={values.slug}
          placeholder="acme"
          maxLength={32}
          onFocus={stop}
          onChange={(e) => setValues({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""), slugEdited: true })}
        />
      </StepperField>
    </>
  );
}

export function StepperFormDemo() {
  const autoplay = useRef(true);
  return (
    <div className="stepper-form-demo">
      <StepperForm<Values>
        steps={[
          {
            id: "workspace",
            title: "Workspace",
            heading: "Name your workspace",
            description: "This is where your team's projects live.",
            render: (ctx) => <WorkspaceStep ctx={ctx} autoplayRef={autoplay} />,
            validate: (v) => ({
              name: v.name.trim().length < 2 ? "Give your workspace a name" : undefined,
              slug: v.slug.length < 3 ? "Use at least 3 characters" : undefined,
            }),
          },
          {
            id: "team",
            title: "Team",
            heading: "Invite your teammates",
            description: "They'll get an email with a link to join.",
            render: ({ values, setValues }) => (
              <StepperField name="invites" label="Email addresses" hint="Press Enter or comma to add" optional>
                <StepperTags value={values.invites} max={20} onChange={(invites) => setValues({ invites })} />
              </StepperField>
            ),
          },
          {
            id: "plan",
            title: "Plan",
            heading: "Pick a plan",
            description: "Every plan starts with a 14‑day trial.",
            render: ({ values, setValues }) => (
              <StepperChoices label="Plan" value={values.plan} options={PLANS} onChange={(plan) => setValues({ plan })} />
            ),
          },
          {
            id: "review",
            title: "Review",
            heading: "Review and create",
            description: "Everything can be changed later in settings.",
            render: ({ values, goTo }) => {
              const plan = PLANS.find((p) => p.value === values.plan);
              const invites = values.invites.length;
              return (
                <StepperReview
                  onEdit={goTo}
                  rows={[
                    {
                      label: "Workspace",
                      value: (
                        <>
                          {values.name}
                          <span className="sfc-demo__sub">affect.app/{values.slug}</span>
                        </>
                      ),
                      step: "workspace",
                    },
                    {
                      label: "Teammates",
                      value: invites ? (
                        <>
                          {invites} {invites === 1 ? "invite" : "invites"}
                          <span className="sfc-demo__sub">{values.invites.join(", ")}</span>
                        </>
                      ) : (
                        "Just you for now"
                      ),
                      step: "team",
                    },
                    {
                      label: "Plan",
                      value: (
                        <>
                          {plan?.title}
                          <span className="sfc-demo__muted"> · {plan?.aside}</span>
                        </>
                      ),
                      step: "plan",
                    },
                  ]}
                />
              );
            },
          },
        ]}
        initialValues={{ name: "", slug: "", slugEdited: false, invites: [], plan: "pro" }}
        submitLabel="Create workspace"
        onComplete={() => new Promise((resolve) => setTimeout(resolve, 1100))}
        success={(values, reset) => (
          <StepperSuccess
            title={`${values.name} is ready`}
            description={
              values.invites.length
                ? `${values.invites.length} ${values.invites.length === 1 ? "invite is" : "invites are"} on the way. Your trial runs for 14 days.`
                : "Your trial runs for 14 days."
            }
          >
            <button
              type="button"
              className="ui-stpc__btn ui-stpc__btn-secondary"
              onClick={() => {
                autoplay.current = true;
                reset();
              }}
            >
              Start over
            </button>
          </StepperSuccess>
        )}
      />
    </div>
  );
}

export default StepperFormDemo;
