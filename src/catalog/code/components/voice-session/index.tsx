/* Adapted from Affect UI (components/voice-session-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import "./index.css";

/*
 * Voice Session – a live call with an agent: both voices as audio lanes with the pause between them
 * measured, the words as they are spoken and voice-to-voice latency split against a budget.
 */

export type VoiceTurn = {
  id: string;
  speaker: "person" | "agent";
  text: string;
  spoken?: boolean;
  interrupted?: boolean;
  responseMs?: number;
  latency?: { endpoint?: number; transcribe?: number; model?: number; voice?: number; network?: number };
};
export type VoiceSettingsItem = { id: string; label: string; icon?: React.ReactNode; checked?: boolean; onSelect?: () => void };
export type VoiceSettingsSection = { title?: string; items: VoiceSettingsItem[] };
export type VoiceSessionProps = {
  agent?: { id: string; name: string; color?: string };
  title?: string;
  subtitle?: string;
  personName?: string;
  personAvatar?: string;
  status?: "connecting" | "listening" | "thinking" | "speaking" | "ended";
  turns?: VoiceTurn[];
  levels?: { person?: number; agent?: number };
  initialLevels?: { person?: number; agent?: number }[];
  startedAt?: number;
  budgetMs?: number;
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  onBargeIn?: () => void;
  settings?: VoiceSettingsSection[];
  showTranscript?: boolean;
  className?: string;
};

const WAVE = [0, 120, 240, 120, 240, 360, 240, 360, 480];
const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

function pattern(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let k = 0; k < 64; k++) {
    const bits = (h >> (k % 26)) & 63;
    const cells = [0, 1, 2].flatMap((r) => [(bits >> (r * 2)) & 1, (bits >> (r * 2 + 1)) & 1, (bits >> (r * 2)) & 1]);
    if (cells.filter(Boolean).length >= 5) return cells;
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1];
}

const DEFAULT_TURNS: VoiceTurn[] = [
  { id: "t1", speaker: "person", text: "Hi, I was charged twice for the same order.", spoken: true },
  { id: "t2", speaker: "agent", text: "I'm sorry about that. Let me check the payment log.", spoken: true, responseMs: 612, latency: { endpoint: 180, transcribe: 75, model: 210, voice: 110, network: 37 } },
  { id: "t3", speaker: "person", text: "Thanks. I think April was the month.", spoken: true },
  { id: "t4", speaker: "agent", text: "The renewal ran before the switch was applied. I'll fix that.", spoken: true, responseMs: 625, latency: { endpoint: 175, transcribe: 70, model: 220, voice: 115, network: 45 } },
  { id: "t5", speaker: "person", text: "Thanks.", spoken: true },
];

const DEFAULT_SETTINGS: VoiceSettingsSection[] = [
  { title: "Audio", items: [{ id: "noise", label: "Noise cancelation", checked: true }, { id: "auto", label: "Auto gain", checked: true }] },
  { title: "Call", items: [{ id: "transcript", label: "Show transcript", checked: true }, { id: "barge", label: "Allow barge in", checked: true }] },
];

/** Integer-only so the lane is identical on the server and on the client. */
const lane = (n: number, seed: number) => Array.from({ length: 42 }, (_, i) => 0.08 + ((((i * 7 + seed * 11) % 9) / 9) * n));

export function VoiceSession({
  agent = { id: "atlas", name: "Atlas" },
  title = "Voice call",
  subtitle = "Billing support",
  personName = "Maya",
  personAvatar,
  status = "listening",
  turns = DEFAULT_TURNS,
  levels = { person: 0.42, agent: 0 },
  startedAt = 97000,
  budgetMs = 800,
  paused = false,
  onPauseChange,
  onBargeIn,
  settings = DEFAULT_SETTINGS,
  showTranscript = true,
  className,
}: VoiceSessionProps) {
  const [menu, setMenu] = useState(false);
  const [ownPaused, setOwnPaused] = useState(paused);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const isPaused = paused || ownPaused;
  const last = turns[turns.length - 1];
  const response = [...turns].reverse().find((t) => t.speaker === "agent" && t.responseMs != null);
  const parts = response?.latency ?? { endpoint: 175, transcribe: 70, model: 220, voice: 115, network: 45 };
  const total = response?.responseMs ?? Object.values(parts).reduce((a, b) => a + (b ?? 0), 0);
  const under = budgetMs - total;

  const togglePause = () => {
    if (paused === undefined) setOwnPaused(!isPaused);
    onPauseChange?.(!isPaused);
  };
  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { setMenu(false); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const buttons = Array.from(event.currentTarget.querySelectorAll("button")) as HTMLButtonElement[];
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[(i + (event.key === "ArrowDown" ? 1 : buttons.length - 1)) % buttons.length]?.focus();
    }
  };

  return (
    <section className={["ui-vsnc", className].filter(Boolean).join(" ")} data-status={status} data-paused={isPaused || undefined} aria-label={`${title} with ${agent.name}`}>
      <div className="ui-vsnc__card">
        <header className="ui-vsnc__head">
          <span className="ui-vsnc__mark" aria-hidden="true" data-working={status === "thinking" || status === "speaking" || undefined}>
            {pattern(agent.id).map((on, i) => <i key={i} data-on={on ? "" : undefined} style={{ "--ui-vsnc-delay": `${WAVE[i]}ms` } as CSSProperties} />)}
          </span>
          <span className="ui-vsnc__who"><b>{agent.name}</b><em>{subtitle}</em></span>
          <span className="ui-vsnc__turn">Turn {turns.length}</span>
          <span className="ui-vsnc__status">{status}</span>
          <div className="ui-vsnc__menu-wrap">
            <button type="button" className="ui-vsnc__settings" aria-label="Call settings" aria-expanded={menu} onClick={() => setMenu(!menu)}>≡</button>
            {menu && (
              <div className="ui-vsnc__menu" role="menu" onKeyDown={onMenuKey}>
                {settings.map((section, s) => (
                  <div key={s}>
                    {section.title && <p>{section.title}</p>}
                    {section.items.map((item) => (
                      <button key={item.id} type="button" role="menuitemcheckbox" aria-checked={!!item.checked} data-on={item.checked || undefined} onClick={() => { item.onSelect?.(); setMenu(false); }}>{item.icon}{item.label}{item.checked && <span>✓</span>}</button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        {showTranscript && (
          <div className="ui-vsnc__transcript" aria-label="Transcript">
            {turns.slice(-3).map((turn) => (
              <p key={turn.id} data-speaker={turn.speaker} data-faint={!turn.spoken || undefined}>
                <i aria-hidden="true">{turn.speaker === "agent" ? <span className="ui-vsnc__mini-mark" /> : personAvatar ?? personName.slice(0, 1)}</i>
                <b>{turn.speaker === "agent" ? agent.name : personName}</b><span>{turn.text}{turn.interrupted && " …"}</span>
              </p>
            ))}
          </div>
        )}

        <div className="ui-vsnc__lanes" aria-hidden="true">
          <div className="ui-vsnc__lane"><span>{personName}</span><div className="ui-vsnc__wave" data-side="person">{lane(levels.person ?? 0, 1).map((h, i) => <i key={i} style={{ height: `${h * 100}%` }} />)}</div></div>
          <div className="ui-vsnc__lane"><span>{agent.name}</span><div className="ui-vsnc__wave" data-side="agent">{lane(levels.agent ?? 0, 3).map((h, i) => <i key={i} style={{ height: `${h * 100}%` }} />)}</div></div>
        </div>

        <div className="ui-vsnc__latency">
          <div className="ui-vsnc__big"><b>{total}</b><span>ms</span><em>voice to voice</em></div>
          <span className="ui-vsnc__under" data-over={under < 0 || undefined}>{Math.abs(under)} ms {under >= 0 ? "under" : "over"}</span>
          <div className="ui-vsnc__parts" role="group" aria-label="Latency breakdown">
            {Object.entries(parts).map(([name, ms]) => (
              <button key={name} type="button" data-on={selectedPart === name || undefined} aria-label={`${name} ${ms} milliseconds`} onClick={() => setSelectedPart((p) => (p === name ? null : name))}>
                <span style={{ width: `${((ms ?? 0) / Math.max(total, 1)) * 100}%` }} />
                <b>{name[0].toUpperCase() + name.slice(1)}</b><em>{ms} ms</em>
              </button>
            ))}
          </div>
        </div>

        <footer className="ui-vsnc__foot">
          <span>{fmt(startedAt)}</span><span>{turns.length} turns</span><span>P50 {Math.round(total)} ms</span>
          <button type="button" className="ui-vsnc__pause" aria-pressed={isPaused} onClick={togglePause}>{isPaused ? "Resume" : "Pause"}</button>
          <button type="button" className="ui-vsnc__barge" onClick={onBargeIn}>Barge in</button>
        </footer>
      </div>
      <p className="ui-vsnc__sr" role="status" aria-live="polite">{status}{last ? `. ${last.speaker === "agent" ? agent.name : personName}: ${last.text}` : ""}</p>
    </section>
  );
}
