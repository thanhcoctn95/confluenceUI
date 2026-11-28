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
