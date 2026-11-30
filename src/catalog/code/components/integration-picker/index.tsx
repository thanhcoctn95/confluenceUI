/* Adapted from Affect UI (components/integration-picker-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Integration Picker – the integrations page of a command menu: search, a grouped list of services and
 * the picked one with its connection on two tiles.
 */

export type Integration = {
  id: string;
  name: string;
  domain?: string;
  category?: string;
  description?: string;
  features?: string[];
  icon?: ReactNode;
  color?: string;
  connected?: boolean;
};
export type IntegrationPickerProps = {
  integrations?: Integration[];
  appName?: string;
  appIcon?: ReactNode;
  defaultSelected?: string;
  onToggle?: (id: string, connected: boolean) => void;
  onExplore?: (id: string) => void;
  onBack?: () => void;
  onClose?: () => void;
  labels?: { title?: string; search?: string; explore?: string; connect?: string; disconnect?: string };
  action?: "explore" | "connect";
  className?: string;
};

const DEFAULT_INTEGRATIONS: Integration[] = [
  { id: "linear", name: "Linear", category: "Project management", domain: "linear.app", description: "Turn requests from chat into issues and keep their status in sync both ways.", features: ["Create issues from any message", "Two-way status sync", "Link issues to customers"], icon: "◩", color: "#5e6ad2", connected: true },
  { id: "notion", name: "Notion", category: "Docs & wiki", domain: "notion.so", description: "Find and cite your team's docs right inside the chat.", features: ["Search pages", "Cite live docs"], icon: "▤", connected: true },
  { id: "stripe", name: "Stripe", category: "Payments", domain: "stripe.com", description: "Look up charges, refunds and subscriptions without leaving the conversation.", features: ["Look up payments", "Issue refunds"], icon: "S", color: "#635bff", connected: true },
  { id: "figma", name: "Figma", category: "Design", domain: "figma.com", description: "Bring frames and tokens into your answers.", icon: "✿" },
  { id: "hubspot", name: "HubSpot", category: "CRM", domain: "hubspot.com", description: "Keep customer context close to every answer.", icon: "H", color: "#ff7a59" },
  { id: "shopify", name: "Shopify", category: "Commerce", domain: "shopify.com", description: "Answer questions from orders and inventory.", icon: "S", color: "#7ab55c" },
  { id: "airtable", name: "Airtable", category: "Databases", domain: "airtable.com", description: "Read and write records in your bases.", icon: "▦" },
  { id: "webflow", name: "Webflow", category: "Website", domain: "webflow.com", description: "Publish and edit site content.", icon: "W" },
  { id: "vercel", name: "Vercel", category: "Developer tools", domain: "vercel.com", description: "Inspect deployments and previews.", icon: "▲" },
  { id: "clickup", name: "ClickUp", category: "Project management", domain: "clickup.com", description: "Create and update tasks.", icon: "◆", color: "#7b68ee" },
];

export function IntegrationPicker({
  integrations = DEFAULT_INTEGRATIONS,
  appName = "affectUI",
  appIcon = "✦",
  defaultSelected,
  onToggle,
  onExplore,
  onBack,
  onClose,
  labels,
  action = "explore",
  className,
}: IntegrationPickerProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(defaultSelected ?? integrations[0]?.id ?? "");
  const [connected, setConnected] = useState<string[]>(integrations.filter((i) => i.connected).map((i) => i.id));
  const [notice, setNotice] = useState("");
  const text = {
    title: labels?.title ?? "Integrations",
    search: labels?.search ?? "Search integrations",
    explore: labels?.explore ?? "Explore integration",
    connect: labels?.connect ?? "Connect",
    disconnect: labels?.disconnect ?? "Disconnect",
  };
  const list = integrations.filter((i) => `${i.name} ${i.category ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const groups = [
    { label: "CONNECTED", items: list.filter((i) => connected.includes(i.id)) },
    { label: "AVAILABLE", items: list.filter((i) => !connected.includes(i.id)) },
  ];
  const active = integrations.find((i) => i.id === selected) ?? list[0];
  const isConnected = active ? connected.includes(active.id) : false;

  const toggle = (id: string) => {
    const next = connected.includes(id) ? connected.filter((x) => x !== id) : [...connected, id];
    setConnected(next);
    const on = next.includes(id);
    onToggle?.(id, on);
    setNotice(`${integrations.find((i) => i.id === id)?.name} ${on ? "connected" : "disconnected"}`);
  };
  const onKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (query) setQuery("");
      else onClose?.();
    } else if (event.key === "ArrowLeft") {
      if (!query) { event.preventDefault(); onBack?.(); }
    } else if (event.key === "Enter" && active) {
      if (action === "connect") toggle(active.id);
      else onExplore?.(active.id);
    }
  };

  return (
    <section className={["ui-ipc", className].filter(Boolean).join(" ")} aria-label={text.title} onKeyDown={onKeys}>
      <div className="ui-ipc__card">
        <header className="ui-ipc__top">
          {onBack && <button type="button" className="ui-ipc__back" aria-label="Back" onClick={onBack}>←</button>}
          <span className="ui-ipc__crumb">{text.title}</span>
          <div className="ui-ipc__search">
            <span aria-hidden="true">⌕</span>
            <input value={query} placeholder={text.search} aria-label={text.search} onChange={(e) => setQuery(e.target.value)} />
            <kbd>⌘ /</kbd>
          </div>
        </header>

        <div className="ui-ipc__cols">
          <div className="ui-ipc__list">
            {groups.map((group) => group.items.length > 0 && (
              <div key={group.label} className="ui-ipc__group">
                <p>{group.label}</p>
                {group.items.map((item) => (
                  <button key={item.id} type="button" className="ui-ipc__item" data-on={item.id === selected || undefined} aria-current={item.id === selected || undefined} onClick={() => setSelected(item.id)}>
                    <i aria-hidden="true" style={{ color: item.color }}>{item.icon ?? item.name.slice(0, 1)}</i>
                    <span><b>{item.name}</b><em>{item.category}</em></span>
                    {action === "explore" && <span className="ui-ipc__switch" role="switch" aria-checked={connected.includes(item.id)} aria-label={`${connected.includes(item.id) ? "Disconnect" : "Connect"} ${item.name}`} data-on={connected.includes(item.id) || undefined} onClick={(e) => { e.stopPropagation(); toggle(item.id); }}><i /></span>}
                  </button>
                ))}
              </div>
            ))}
            {!list.length && <p className="ui-ipc__empty">No integrations found.</p>}
          </div>

          {active && (
            <div className="ui-ipc__detail" key={active.id}>
              <div className="ui-ipc__tiles">
                <span className="ui-ipc__tile ui-ipc__tile--app" aria-hidden="true">{appIcon}</span>
                <span className="ui-ipc__arrows" aria-hidden="true">⇄</span>
                <span className="ui-ipc__tile" style={{ color: active.color }} aria-hidden="true">{active.icon ?? active.name.slice(0, 1)}</span>
              </div>
              <h4>{appName} + {active.name}</h4>
              <p className="ui-ipc__domain">{active.domain}{isConnected && <i>Connected</i>}</p>
              {active.description && <p className="ui-ipc__description">{active.description}</p>}
              {active.features && <ul>{active.features.map((feature) => <li key={feature}>✓ {feature}</li>)}</ul>}
              <div className="ui-ipc__actions">
                {action === "explore" && (
                  <button type="button" className="ui-ipc__switch ui-ipc__switch--wide" role="switch" aria-checked={isConnected} aria-label={`${isConnected ? "Disconnect" : "Connect"} ${active.name}`} data-on={isConnected || undefined} onClick={() => toggle(active.id)}><i /></button>
                )}
                <button type="button" className="ui-ipc__explore" onClick={() => (action === "connect" ? toggle(active.id) : onExplore?.(active.id))}>
                  {action === "connect" ? (isConnected ? text.disconnect : text.connect) : text.explore}<span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <footer className="ui-ipc__foot">
          <span>{connected.length} of {integrations.length} connected</span>
          <span><kbd>↑</kbd><kbd>↓</kbd> to move <kbd>↵</kbd> to switch</span>
        </footer>
      </div>
      <p className="ui-ipc__sr" role="status" aria-live="polite">{notice}</p>
    </section>
  );
}

/** Alias used by the catalog. */
export const IntegrationPickerDemo = IntegrationPicker;
