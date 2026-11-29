import manifest from "../../public/catalog/components.json";

export const sections = [
  { id: "components", name: "Components", icon: "grid" },
  { id: "screens", name: "Screens", icon: "screen" },
  { id: "blocks", name: "Blocks", icon: "layers" },
  { id: "illustrations", name: "Illustrations", icon: "image" },
  { id: "motion", name: "Motion", icon: "activity" },
] as const;

export type CatalogItem = {
  id: string;
  name: string;
  section: string;
  codePath: string;
  access: string;
  stylePath?: string;
  sourceFiles?: string[];
  description?: string;
};

const demoDescriptions: Record<string, string> = {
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
};

export const itemKey = (item: CatalogItem) => `${item.section}/${item.id}`;
export const demoDescription = (item: CatalogItem) => demoDescriptions[itemKey(item)];
export const isReady = (item: CatalogItem) => Boolean(item.stylePath || demoDescription(item));
export const catalog: CatalogItem[] = manifest;
export const readyCount = catalog.filter(isReady).length;
export const freeCount = catalog.filter((item) => item.access === "free").length;
export const catalogGroups = sections.map((group) => ({
  ...group,
  entries: catalog.filter((item) => item.section === group.id),
}));
export type CatalogSection = "all" | (typeof sections)[number]["id"];
