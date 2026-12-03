/* Adapted from Affect UI (screens/assistant-home), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Thinking from "../../components/thinking-state";
import {
  AppShell,
  Icon,
  Loading,
  ShellMenu,
  Skeleton,
  defaultProjects,
  sampleArtifacts,
  sampleSources,
  Table01Icon,
  type AppShellProps,
  type HugeIcon,
  type ShellChat,
} from "../app-shell";
import { Image01Icon, File01Icon, FolderOpenIcon_t } from "../app-shell/icons";
import { ChartColumnIcon, Database01Icon, PresentationBarChart01Icon } from "./icons";
import { ClickUpLogo, GmailLogo, SlackLogo, StartComposer } from "./composer";

/*
 * AssistantStart – upstream's AI Chat / Start page (screens/assistant-home), which AI Chat / Overview renders with its
 * own title and content below the composer: the App Shell with the work area folded, a greeting, the composer with
 * a tray (Work in a folder · Connect apps) and suggestion chips. Sending turns the page into a chat: the composer
 * glides down, the question appears and a canned answer streams in after a short "thinking".
 * screens/assistant-home is still a placeholder; once it is ported, this file should move there and be imported.
 */

const DeepResearchIcon: HugeIcon = [
  [
    "path",
    {
      d: "M16.1995 2.62118C17.0064 2.153 17.4099 1.91892 17.8053 2.02539C18.2007 2.13186 18.4336 2.53732 18.8995 3.34823L20.3819 5.92852C20.8478 6.73943 21.0807 7.14489 20.9747 7.54225C20.8688 7.93961 20.4653 8.1737 19.6584 8.64188L16.235 10.6282C15.4281 11.0964 15.0247 11.3305 14.6293 11.224C14.2339 11.1175 14.0009 10.7121 13.5351 9.90115L12.0527 7.32085C11.5868 6.50994 11.3539 6.10449 11.4598 5.70713C11.5658 5.30977 11.9692 5.07568 12.7761 4.6075L16.1995 2.62118Z",
      stroke: "currentColor",
      strokeWidth: "1.5",
      key: "0",
    },
  ],
  [
    "path",
    {
      d: "M11.5585 6.46075L14.0292 10.7613L10.6058 12.7476C9.79886 13.2157 9.39541 13.4498 9.00001 13.3434C8.60461 13.2369 8.37167 12.8314 7.9058 12.0205L7.41168 11.1604C6.94581 10.3495 6.71288 9.94406 6.81882 9.5467C6.92477 9.14934 7.32822 8.91525 8.13513 8.44707L11.5585 6.46075Z",
      stroke: "currentColor",
      strokeWidth: "1.5",
      key: "1",
    },
  ],
  [
    "path",
    {
      d: "M6.91755 10.3003L8.39993 12.8806L5.40444 14.6186C5.00566 14.85 4.80627 14.9657 4.61138 14.9915C4.35152 15.0259 4.08871 14.9551 3.88077 14.7948C3.72482 14.6745 3.6097 14.4741 3.37947 14.0734C3.14923 13.6726 3.03412 13.4722 3.00846 13.2764C2.97425 13.0152 3.04467 12.7511 3.20422 12.5421C3.32389 12.3854 3.52328 12.2697 3.92206 12.0384L6.91755 10.3003Z",
      stroke: "currentColor",
      strokeWidth: "1.5",
      key: "2",
    },
  ],
  ["path", { d: "M7.5 22L12 12L16.5 22", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "1.5", key: "3" }],
];

/** The suggestion chips in two rows */
const CHIPS: { label: string; icon: HugeIcon }[][] = [
  [
    { label: "Company knowledge", icon: Database01Icon },
    { label: "Create document", icon: File01Icon },
    { label: "Create presentation", icon: PresentationBarChart01Icon },
    { label: "Create table", icon: Table01Icon as unknown as HugeIcon },
  ],
  [
    { label: "Generate image", icon: Image01Icon },
    { label: "Deep research", icon: DeepResearchIcon },
    { label: "Visualize data", icon: ChartColumnIcon },
  ],
];
const CHIP_SKELETONS = [
  [104, 92, 114, 70],
  [88, 80, 82],
];

function greeting() {
  const hour = new Date().getHours();
  return hour < 11 ? "Good morning!" : hour < 18 ? "Good afternoon!" : "Good evening!";
}

type Reply = { steps: { kind: "step"; label: string }[]; paragraphs: string[] };

/** The canned answer, by what the question is about */
function replyTo(text: string): Reply {
  const t = text.toLowerCase();
  if (/document|doc|write/.test(t))
    return {
      steps: [
        { kind: "step", label: "Reading your request" },
        { kind: "step", label: "Checking Brand assets for tone of voice" },
        { kind: "step", label: "Outlining the document" },
      ],
      paragraphs: [
        "Here's an outline to start from – it follows your Tone-of-Voice guide:",
        "1. Summary – what this is about and why it matters now, in three sentences.",
        "2. Context – the numbers behind it, taken from Q3 Campaign.",
        "3. Proposal – what we do next, who owns it and by when.",
        "Shall I write the full draft into a new document in Q3 Campaign?",
      ],
    };
  if (/research|study|market/.test(t))
    return {
      steps: [
        { kind: "step", label: "Planning the research" },
        { kind: "step", label: "Reading Market-Study and Survey-Results" },
        { kind: "step", label: "Comparing the findings" },
      ],
      paragraphs: [
        "Two things stand out in your Research folder:",
        "Customers who buy twice do so within 30 days – after that, repeat orders drop by more than half.",
        "Price is rarely the reason to leave; slow delivery is named three times as often.",
        "Want a short report with sources, ready to share with the team?",
      ],
    };
  if (/table|data|visual|chart/.test(t))
    return {
      steps: [
        { kind: "step", label: "Reading Media-Budget and Results-Q2" },
        { kind: "step", label: "Matching spend to results" },
        { kind: "step", label: "Building the table" },
      ],
      paragraphs: [
        "I matched your Q2 spend against results per channel:",
        "Organic brought the most revenue at no media cost, paid ads the most new customers, and email the best return per dollar.",
        "Shall I add this as a table to Q3 Campaign, with a chart for the weekly trend?",
      ],
    };
  return {
    steps: [
      { kind: "step", label: "Reading your message" },
      { kind: "step", label: "Looking through Q3 Campaign and Brand assets" },
      { kind: "step", label: "Sorting ideas by effort and impact" },
    ],
    paragraphs: [
      `Here are a few directions for “${text}”:`,
      "1. Start with the problem customers name most often in reviews and support chats – it gives every idea a real reason to exist.",
      "2. Turn your strongest proof into the story: 412 orders of the Linen Overshirt last month make a good headline.",
      "3. Test two angles side by side for a week before you commit budget – desire-driven and problem–solution usually split clearly.",
      "Want me to turn one of these into a brief or a first draft?",
    ],
  };
}

/** Upstream's sample chats in the sidebar */
export const sampleChats: ShellChat[] = [
  { id: "c-q3-messaging", title: "Q3 launch messaging", pinned: true, folder: "Q3 Campaign" },
  { id: "c-ad-hooks", title: "Ad hooks for the linen overshirt", unread: true, folder: "Q3 Campaign" },
  { id: "c-budget", title: "Q3 budget split by channel", folder: "Q3 Campaign" },
  { id: "c-logo", title: "Logo usage on partner sites", folder: "Brand assets" },
  { id: "c-interview", title: "Interview questions for designers", folder: "Hiring" },
  { id: "c-pricing", title: "Competitor pricing comparison", folder: "Research" },
  { id: "c-reviews", title: "Summary of last week's reviews", folder: "Research" },
  { id: "c-onboarding", title: "Onboarding email draft" },
  { id: "c-calendar", title: "August content calendar" },
];

type Message = { id: number; role: "user"; text: string } | { id: number; role: "assistant"; reply: Reply };

function useChat(reply: (text: string) => Reply) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(0);
  return {
    messages,
    busy,
    send: (text: string) => {
      if (busy || !text.trim()) return;
      const id = (nextId.current += 2);
      setMessages((m) => [...m, { id, role: "user", text }, { id: id + 1, role: "assistant", reply: reply(text) }]);
      setBusy(true);
    },
    finish: () => setBusy(false),
  };
}

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Thread({ messages, scroller, onDone }: { messages: Message[]; scroller: RefObject<HTMLDivElement | null>; onDone: () => void }) {
  // Follows the answer while it streams, unless the reader scrolled up
  const follow = () => {
    const el = scroller.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when a message arrives, like upstream
  useEffect(follow, [messages.length]);
  return (
    <>
      {messages.map((m) =>
        m.role === "user" ? (
          <p key={m.id} className="ui-as-msg-user">
            {m.text}
          </p>
        ) : (
          <Answer key={m.id} reply={m.reply} onGrow={follow} onDone={onDone} />
        ),
      )}
    </>
  );
}

function Answer({ reply, onGrow, onDone }: { reply: Reply; onGrow: () => void; onDone: () => void }) {
  const [thought, setThought] = useState(false);
  const [shown, setShown] = useState(0);
  const paragraphs = reply.paragraphs.map((p) => p.split(" "));
  const total = paragraphs.reduce((n, words) => n + words.length, 0);
  // Two words every 45ms once the thinking is done
  useEffect(() => {
    if (!thought) return;
    const timer = window.setInterval(() => setShown((n) => Math.min(n + 2, total)), 45);
    return () => window.clearInterval(timer);
  }, [thought, total]);
  useEffect(() => {
    if (!thought) return;
    onGrow();
    if (shown >= total) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- like upstream: on every new word
  }, [shown, thought]);
  let left = shown;
  return (
    <div className="ui-as-msg">
      <Thinking
        className="ui-as-msg__thinking"
        steps={reply.steps}
        stepMs={700}
        doneLabel="Ready"
        collapseOnDone
        onDone={() => {
          setThought(true);
          onGrow();
        }}
      />
      {thought &&
        paragraphs.map((words, i) => {
          const n = Math.max(0, Math.min(words.length, left));
          left -= words.length;
          return n > 0 ? (
            <p key={i} className="ui-as-msg__p">
              {words.slice(0, n).join(" ")}
            </p>
          ) : null;
        })}
    </div>
  );
}

const FolderMark = () => (
  <svg className="ui-as-tray-link__folder" viewBox="0 0 67 67" fill="none" aria-hidden="true">
    <path
      d="M11.17 15.35v15.36h44.67v-6.98c0-3.86-3.13-6.98-6.98-6.98H33.5l-3.93-5.89a5.58 5.58 0 0 0-4.64-2.49h-6.78c-3.86 0-6.98 3.13-6.98 6.98Z"
      fill="#00A1FF"
    />
    <path
      d="M33.5 16.75l-3.93-5.89a5.58 5.58 0 0 0-4.64-2.49h-6.78c-3.86 0-6.98 3.13-6.98 6.98v15.36h44.67v-6.98c0-3.86-3.13-6.98-6.98-6.98H33.5Zm0 0h-9.77"
      stroke="#00A1FF"
      strokeWidth="4.19"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.59 42.38c-1.05-5.26-1.57-7.89-.08-9.67l.31-.34c1.66-1.66 4.59-1.66 10.45-1.66h32.46c5.86 0 8.79 0 10.45 1.66l.31.34c1.49 1.78.97 4.41-.08 9.67-1.51 7.56-2.26 11.34-5.1 13.66l-.6.46c-3.01 2.13-7.23 2.13-15.66 2.13h-11.1c-8.43 0-12.64 0-15.66-2.13l-.6-.46c-2.84-2.32-3.6-6.1-5.1-13.66Z"
      fill="#3CC7FF"
      stroke="#3CC7FF"
      strokeWidth="4.19"
    />
  </svg>
);

const TRAY_APPS = [
  { name: "Gmail", Logo: GmailLogo },
  { name: "Slack", Logo: SlackLogo },
  { name: "ClickUp", Logo: ClickUpLogo },
];

/** Below the composer: Work in a folder (left) and Connect apps (right) */
function Tray({ loading }: { loading?: boolean }) {
  const [folder, setFolder] = useState<string | null>(null);
  const [apps, setApps] = useState(["Gmail"]);
  const toggle = (list: string[], name: string) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]);
  return (
    <div className="ui-as-composer__tray">
      {defaultProjects.length > 0 && (
        <ShellMenu
          title="Work in a folder"
          items={defaultProjects.map((name) => ({
            label: name,
            icon: FolderOpenIcon_t,
            checked: folder === name,
            onSelect: () => setFolder(folder === name ? null : name),
          }))}
          trigger={({ open, toggle: toggleMenu }) => (
            <button type="button" className="ui-as-tray-link" aria-haspopup="menu" aria-expanded={open} onClick={toggleMenu}>
              <FolderMark />
              <span title={folder ?? undefined}>{folder ?? "Work in a folder"}</span>
            </button>
          )}
        />
      )}
      {loading ? (
        <span className="ui-as-tray-link ui-as-tray-link--apps ui-ahs-apps" data-skel="" role="status" aria-busy="true" aria-label="Loading apps">
          Connect apps
          <span className="ui-as-apps">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} width={13} height={13} radius="50%" />
            ))}
          </span>
        </span>
      ) : (
        <ShellMenu
          align="end"
          title="Apps"
          items={TRAY_APPS.map(({ name, Logo }) => ({
            label: name,
            logo: <Logo idPrefix="lg" />,
            checked: apps.includes(name),
            onSelect: () => setApps((list) => toggle(list, name)),
          }))}
          trigger={({ open, toggle: toggleMenu }) => (
            <button type="button" className="ui-as-tray-link ui-as-tray-link--apps" aria-haspopup="menu" aria-expanded={open} onClick={toggleMenu}>
              Connect apps
              <span className="ui-as-apps" aria-hidden="true">
                <GmailLogo idPrefix="lg" />
                <SlackLogo />
                <ClickUpLogo idPrefix="lg" />
              </span>
            </button>
          )}
        />
      )}
    </div>
  );
}

export type AssistantStartProps = Omit<AppShellProps, "children"> & {
  /** The heading over the composer (default: a greeting by time of day); false for none */
  title?: ReactNode | false;
  /** Content under the composer in place of the suggestion chips – the page widens to 880px */
  below?: ReactNode;
  /** Skeletons in place of the chips and the apps */
  loading?: boolean;
};

type Phase = "start" | "leaving" | "chat";

export function AssistantStart({ title, below, loading, ...props }: AssistantStartProps) {
  const [phase, setPhase] = useState<Phase>("start");
  const chat = useChat(replyTo);
  const composerRef = useRef<HTMLDivElement>(null);
  const fromRect = useRef<DOMRect | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  const send = (text: string) => {
    if (loading) return;
    if (phase !== "start") return chat.send(text);
    fromRect.current = composerRef.current?.getBoundingClientRect() ?? null;
    setPhase("leaving");
    window.setTimeout(() => {
      setPhase("chat");
      chat.send(text);
    }, 180);
  };

  // The composer glides from where it stood to the bottom
  useLayoutEffect(() => {
    const el = composerRef.current;
    if (phase !== "chat" || !el || !fromRect.current) return;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / el.offsetWidth || 1;
    const dy = (fromRect.current.top - rect.top) / scale;
    fromRect.current = null;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 720, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [phase]);

  return (
    <AppShell
      active="New chat"
      workArea={{ artifacts: sampleArtifacts, newTab: { sources: sampleSources } }}
      defaultPanelOpen={false}
      chats={sampleChats}
      onOpenChat={() => props.onNavigate?.("Chat")}
      {...props}
    >
      <section className="ui-as-start" data-phase={phase} data-wide={below && phase !== "chat" ? "" : undefined}>
        {phase === "chat" && (
          <div ref={threadRef} className="ui-as-start__thread">
            <div className="ui-as-start__column">
              <Thread messages={chat.messages} scroller={threadRef} onDone={chat.finish} />
            </div>
          </div>
        )}
        {phase !== "chat" && title !== false && <h1 className="ui-as-start__title">{title ?? `${greeting()} What's next on your list?`}</h1>}
        <div ref={composerRef} className="ui-as-start__composer">
          <StartComposer
            onSend={(text) => !chat.busy && send(text)}
            placeholder={phase === "chat" ? "Reply…" : "Help me brainstorm ideas for…"}
            {...(phase === "chat" ? { tray: false } : { foot: <Tray loading={loading} /> })}
          />
        </div>
        {phase !== "chat" && below && <div className="ui-as-start__below">{below}</div>}
        {phase !== "chat" && !below && loading && (
          <Loading label="Loading suggestions" className="ui-as-chips">
            {CHIP_SKELETONS.map((row, r) => (
              <div key={r} className="ui-as-chips__row">
                {row.map((width, i) => (
                  <span key={i} className="ui-as-chip" data-skel="" data-n={CHIP_SKELETONS.slice(0, r).reduce((n, x) => n + x.length, 0) + i}>
                    <Skeleton width={15} height={15} radius={4} />
                    <Skeleton width={width} height={8} />
                  </span>
                ))}
              </div>
            ))}
          </Loading>
        )}
        {phase !== "chat" && !below && !loading && (
          <div className="ui-as-chips">
            {CHIPS.map((row, r) => (
              <div key={r} className="ui-as-chips__row">
                {row.map((chip, i) => (
                  <button
                    key={chip.label}
                    type="button"
                    className="ui-as-chip"
                    data-n={CHIPS.slice(0, r).reduce((n, x) => n + x.length, 0) + i}
                    title={chip.label}
                    onClick={() => send(chip.label)}
                  >
                    <Icon icon={chip.icon} size={15} />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
