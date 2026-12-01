import manifest from "../../public/catalog/components.json";

export const sections = [
  { id: "components", name: "Components", icon: "grid" },
  { id: "screens", name: "Screens", icon: "screen" },
  { id: "blocks", name: "Blocks", icon: "layers" },
  { id: "illustrations", name: "Illustrations", icon: "image" },
  { id: "motion", name: "Motion", icon: "activity" },
] as const;

export type ItemStatus = "waiting" | "pending" | "ready" | "done";

export type CatalogItem = {
  id: string;
  name: string;
  section: string;
  codePath: string;
  access: string;
  status?: ItemStatus;
  stylePath?: string;
  sourceFiles?: string[];
  description?: string;
};

const demoDescriptions: Record<string, string> = {
  "blocks/run-inspector": "Inspect a live agent run, its costs, timings, calls and errors.",
  "blocks/task-board": "A Kanban board with search, labels, drag and drop, and editable task details.",
  "blocks/pricing-plans": "Compare plans, switch billing periods and expand the details for each tier.",
  "blocks/mission-control": "A shared view of agent activity, hierarchy and work that needs your attention.",
  "blocks/mission-timeline": "A live timeline of agent activity, recent events and work that needs your attention.",
  "components/avatar": "A release card with every avatar in one place – pictures and status dots, soft initials, an agent's twinkling pixel mark, a workspace square and a group ending in +N.",
  "components/checkbox": "A real checkbox with a label and a second line, a some-of-them state for Select all, an error and a card row – the check draws itself.",
  "components/code-block": "Code to read and copy – a header with the file name or language and a copy button, line numbers, highlighted lines, long lines that scroll inside and a small built-in colorizer.",
  "components/color-picker": "A swatch button that opens a color card – saturation, brightness, hue and optional opacity, a hex field that also reads rgb(), and named presets.",
  "components/comment-thread": "One comment with replies – an assistant reports what it did, folds open details and answers @mentions.",
  "components/context-menu": "The menu a right-click opens, right at the pointer – a long press on touch, Shift F10 from the keyboard, with icons, shortcuts, checks, red items and submenus.",
  "components/date-picker": "Pick one day in the Text Field's look – a month in a small card, today marked, days outside min and max or ruled out stay visible, full keyboard control and the locale's own week.",
  "components/dialog": "A modal window on a dimmed backdrop – content that scrolls under a fixed header and footer, focus kept inside, a sheet on phones, and an AlertDialog to confirm with a red button.",
  "components/dropdown-menu": "Actions and choices behind any trigger – icons, shortcuts, checks, red items and submenus, a gliding highlight, type-ahead and the full menu keyboard.",
  "components/empty-state": "What a list, table or panel shows while it has nothing yet – an icon on a soft tile, a title, one line and a button for the first step, framed or bare.",
  "components/filter-menu": "Grouped filters with removable chips, collapsible checkbox groups, Clear all and full keyboard control.",
  "components/decision-inbox": "Open decisions with two quick answers each – answered ones confirm and fold away.",
  "components/agent-checkpoints": "A run shown as rewindable checkpoints, with new attempts branching off earlier steps.",
  "components/agent-crew": "A live tree of agents showing their work, context usage, and handoffs between cards.",
  "components/agent-cursors": "Agents working in a document like teammates in a multiplayer editor – live pointers with names, suggestions typed letter by letter and comments beside the page.",
  "components/agent-findings": "A swarm of agents checking something – one calm row per agent with its progress, and their findings sliding into a short feed as they're found.",
  "components/agent-finder": "A multi-agent run as a macOS Finder window – every agent a folder, every tool call a document, with Quick Look for what was sent and what came back.",
  "components/agent-flame-graph": "A multi-agent run's call stack as a flame graph – the orchestrator on top, then subagents and their LLM and tool calls, every block as wide as it took.",
  "components/agent-fleet": "Several agents side by side – each card sums up its sub-agents, and a click opens its tree to the right while the last one folds back into its card.",
  "components/agent-handoff": "A task passed from agent to agent like a relay – at every handoff what went along to the next one, and what got lost on the way.",
  "components/agent-graph": "Agents and the tools they call as a living network, with a pulse for every call and its answer.",
  "components/agent-lanes": "Where every agent is right now – a live timeline with a lane per agent, tasks growing into “now”, hand-offs drawn between agents and approvals right on the block.",
  "components/agent-loop": "A run of agents working in steps – Plan, Build, QA, Review, Security – as a row of cards, with every time the run went back drawn as a counted arc underneath.",
  "components/agent-metro-map": "A multi-agent run drawn as a metro map – every agent a line, every step a station, lines meeting at an interchange where work is handed over, a train riding each one.",
  "components/agent-monitor": "One agent at work, as a card – its current step with a clock and the bill so far, the finished steps with each tool's logo, and the exact command when it needs your OK.",
  "components/agent-queue": "The work waiting for your agents, and how fast it moves – jobs glide into worker slots and land in Done or Failed, while a depth chart shows the backlog build up and drain.",
  "components/agent-sequence": "One agent run as a sequence diagram – a lifeline for you, every agent and every tool, with calls solid, replies dashed and parallel or retried messages in frames.",
  "components/agent-org-chart": "An org chart of people and AI agents – people own agents, reporting lines run between them, and an escalation travels up to the person who owns the agent.",
  "components/agent-overlap-map": "Where the work of people's AI agents collides – every agent a chip, every open conflict a badge with a curve to each agent involved, ranked by how urgent it is.",
  "components/agent-plan": "An agent's step-by-step plan to review before it runs – rename, drag to reorder, remove or add steps, then watch each one run with live timers and retry from a failed step.",
  "components/agent-inbox": "All your background agent tasks in one calm list – live status tags, filter tabs, and rows that unfold to the last steps with Approve, Reject, Retry or Open.",
  "components/agent-issue-stack": "Issues your agents found or are working on, one card at a time – kind, pull request, priority, users touched and the agent on it, as a stack or a cycling strip.",
  "components/agent-ledger": "Everything an agent changed in your systems, each change with an undo – pointing at Undo shows what builds on it and what can't be taken back.",
  "components/ai-answer": "An answer with source cards, citations and follow-up prompts.",
  "components/chat-composer": "Prompt composer with model selection and a send action.",
  "components/thinking-state": "A progress panel with searched sources and thinking steps.",
  "components/writing-assistant": "A writing chat card with suggested prompts and a reply preview.",
  "components/stepper-form": "A multi-step flow for onboarding and setup – steps that fill and check off, sliding steps, a card that morphs to each step, inline validation and a success state.",
  "components/toaster": "Calm toasts from anywhere – a stack that fans out on hover, promise toasts that morph from spinner to check, swipe to dismiss.",
  "components/usage-meter": "Plan usage and AI credits – a stacked credits meter by category, daily sparkline, limits and a button that speaks up near the limit.",
  "components/kpi-chart": "Metric card with a multi-line chart and a tooltip that follows the pointer.",
  "components/latency-range": "How fast an agent answers, hour by hour, like a blood-pressure chart – every hour as a bar from p50 to p95, pink above the target, the latest large and in blue.",
  "components/memory-graph": "An agent in the middle with what it remembers and the tools it can reach in a ring around it – every memory a card with its source, a light running to each tool it uses.",
  "components/memory-panel": "What the assistant remembers about you, grouped and editable – a master switch, category filters, and on every memory edit in place, pause or forget with Undo on the tray.",
  "components/metering-chart": "Usage per day as soft gradient bars drifting from blue to lilac, with a live bar for today that keeps growing, a Real-time badge and rolling totals.",
  "components/model-picker": "The model menu of an AI chat – point at a model and its speed, quality and cost bars fill, switch on extended thinking and its effort unfolds, with first-token time and price.",
  "components/model-router": "How a gateway splits its traffic across AI models – streaks of light into each model’s line, as wide as its share; pick Cost, Balanced or Quality and the split and price change.",
  "components/model-usage": "How much each AI company’s models were used – one stacked bar per company with a segment per model, switch between tokens, cost and requests, and see what it all went into.",
  "components/parallel-attempts": "An agent tries the same task several ways at once and the best one wins – every attempt races as a row with its model and live bar, gets a score, and the best is picked.",
  "components/permission-request": "An agent asks for one specific right – who, why and exactly what will happen – and you allow it once, for an hour or always; then it folds into one line with Revoke.",
  "components/petri-net": "Agents working in parallel and waiting on each other, as a Petri net – tokens in places, steps that fire only when every input is ready, a person’s step waiting for approval.",
  "components/plan-vs-actual": "An agent’s plan against what really happens – every step’s bar grows over its dashed planned ghost, overruns turn amber, and the expected finish moves away from the planned one.",
  "components/project-card": "A two-line project summary that quietly unfolds on hover – a progress ring with one segment per subtask, a people filter and a status picker, all linked by hover.",
  "components/prompt-library": "Saved prompt templates with variables – type straight into the sentence, watch the finished prompt assemble below, and use it once every variable is filled.",
  "components/reasoning-summary": "How an agent spent its time on one answer, in one small card – a bar with a segment per step, the time per kind, the models that took part and the sources it searched.",
  "components/repo-map": "A codebase as a treemap with coding agents working on it – every file a tile as large as its lines, each agent hopping from file to file and coloring what it edits.",
  "components/review-center": "A focused workspace for what your agents want to do – the queue sorted by risk, one item at a time with the shaky spans marked, and Approve, Edit, Reject and Skip on single keys.",
  "components/root-cause-tree": "How an agent finds out why a run failed, as a fault tree – it checks one hypothesis after another, rules some out, confirms the cause, and the way up to the failure lights up.",
  "components/run-transit": "An agent carrying a job from one place to another like a flight on its way – where it comes from, where it goes, the time left and a bar its pixel mark rides on.",
  "components/run-window": "When an agent may run, as a block on a time ruler with its pixel mark and a thin line for now – drag the window or its grips to move it.",
  "components/running-now": "A live status of background agent tasks for a header or sidebar – one quiet pill that opens into the tasks with their steps, Pause and Resume, and Open on the ones waiting for you.",
  "components/scheduled-runs": "Agent tasks sorted into a week of sessions – each session has a usage limit, small tasks fill the gaps and big ones are split across sessions.",
  "components/stat-card": "One number with its label, how it changed – green or red, lower can be better – and room for a chart below or beside it; numbers roll, the card can be a link.",
  "components/token-budget": "How many tokens an agent’s runs take against a limit – the average per run large, every run as a bar in its model’s color, the part above the limit in pink.",
  "components/token-flow": "Where an agent’s tokens and cost go, as a Sankey diagram of cards – system prompt, tool results and memory flow into the models and on into answered, retried or cancelled.",
  "components/tool-access-map": "An agent in the middle with every tool it can reach around it – which ones it used, which failed and which it calls right now; open a tool for its calls and replay one on its own.",
  "components/tool-activity": "Which tools an agent used, day by day, as a field of dots – each lights up in its tool’s color, the stronger the busier, with today’s calls and the total on top.",
  "components/tool-calls-network": "Every LLM and tool call of an agent run as rows, like the Network tab of DevTools – a waterfall per call, filters, sorting, and each call’s request, response and retries as JSON.",
  "components/trace-waterfall": "Where the time and money of an agent run go – every LLM call, tool call and sub-agent as a bar on a live timeline, with cost per step and the slowest call marked.",
  "components/trend-chart": "The chart on its own for any card or layout – line, area, bars or a sparkline from the same data, with a tooltip and this period against the last.",
  "components/voice-session": "A live voice call with an agent – both voices as audio waves with the pause between them measured, the words as they are spoken, voice-to-voice latency split up against a budget.",
  "components/response-stream": "One agent answer through every state – words streaming in, stopped and continued from the exact word, failed and retried from there, done – with steer and queued messages.",
  "components/run-controls": "Every control a running agent needs, in one composer – stop it, resume from the word it stopped at, retry, steer it mid-answer or queue what’s next, with Chat or Act.",
  "components/setup-guide": "Onboarding panel with a progress bar and collapsible task groups that strike through when done.",
  "components/rate-limit-planner": "Plan when your agents run so they stay under the API’s rate limit – the day’s load as a line chart, one row per run to drag; Spread out lowers the peak, overflow hatched red.",
  "illustrations/voice-capture": "A dictation panel while someone speaks – the voice in a quiet well as thin bars rising and falling with the loudness, the time ticking, a soft color glow beneath it.",
  "illustrations/model-menu": "A model picker – DeepSeek, GPT, Claude, Gemini and more with their marks, a pink band gliding to the picked one, its right edge and foot fading into the page.",
  "illustrations/outreach-branches": "Lines branching out to Gmail, Slack and Notion with colored pulses flowing down.",
  "illustrations/glow-keyboard": "An AI chat input that types itself over a glass keyboard – every key press sends a wave up the shifting gradient floor, and typing yourself takes over.",
  "illustrations/inspect-agent-card": "An agent card seen like a selection in a design tool – tilted back, with a blue frame, spacing numbers and a red guide walking through its rows.",
  "motion/blur-crossfade": "A release card whose button and notes blur out and in as they change – the box morphs between their sizes, with a soft spring and no layout jump.",
  "motion/gradient-floor": "A blurred colour gradient that glows up from the bottom edge – two layers drift and morph against each other while on screen, still under reduced motion.",
  "motion/gradient-text": "Letters cut from a liquid, ever-flowing gradient – the colour sweeps across the word the first time it is seen, on real selectable text.",
  "motion/tilt-card": "A membership card that tilts in 3D towards the pointer, with a soft glare that follows it and a smooth spring back when the pointer leaves.",
  "motion/grid-background": "A fine line grid that drifts slowly behind your content and fades out towards the edges",
  "motion/number-ticker": "Odometer-style numbers",
  "motion/shimmer-loader": "Skeleton blocks that share one soft light sweep, plus shimmering text for “Thinking…” states",
};

export const itemKey = (item: CatalogItem) => `${item.section}/${item.id}`;
export const itemStatus = (item: CatalogItem): ItemStatus => item.status ?? "waiting";
export const demoDescription = (item: CatalogItem) => demoDescriptions[itemKey(item)];
export const isReady = (item: CatalogItem) => Boolean(item.stylePath || demoDescription(item));
export const catalog: CatalogItem[] = manifest as CatalogItem[];
export const readyCount = catalog.filter(isReady).length;
export const freeCount = catalog.filter((item) => item.access === "free").length;

// One canonical order shared by the sidebar, the library and the manager.
export const sortedCatalog = [...catalog].sort((a, b) => a.name.localeCompare(b.name, "en"));
export const catalogGroups = sections.map((group) => ({
  ...group,
  entries: sortedCatalog.filter((item) => item.section === group.id),
}));
export type CatalogSection = "all" | (typeof sections)[number]["id"];
