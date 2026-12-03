/* Adapted from Affect UI (components/voice-session-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { VoiceSession, type VoiceLatencyPart, type VoiceLevels, type VoiceSettingsSection, type VoiceStatus, type VoiceTurn } from "./index";
import "./demo.css";

// Upstream's preview: a billing call already 1:36 in, with five earlier exchanges and 90 samples of lane history.
// 700 ms after mounting, four scripted exchanges play: Maya speaks word by word (300 ms per word), the agent waits
// out its latency (endpoint first, then "thinking" for the rest), then speaks (260 ms per word). The second answer
// is cut off halfway. After the last answer the call ends 900 ms later, and 3.2 s after that it starts over.
// Pause holds every step; Barge in cuts the current answer. It never stops for input.

const parts = (endpoint: number, transcribe: number, model: number, voice: number, network: number): VoiceLatencyPart[] => [
  { label: "Endpoint", ms: endpoint },
  { label: "Transcribe", ms: transcribe },
  { label: "Model", ms: model },
  { label: "Voice", ms: voice },
  { label: "Network", ms: network },
];

type Exchange = { person: string; agent: string; latency: VoiceLatencyPart[]; cutAt?: number };
const SCRIPT: Exchange[] = [
  {
    person: "Thanks. I think April was charged twice too.",
    agent: "I can see both April charges. The second one is a duplicate, so I'll refund it right away.",
    latency: parts(180, 70, 210, 120, 45),
  },
  {
    person: "Great. How long does the refund take?",
    agent: "Refunds usually land in three to five business days, depending on your bank. You'll also get an email as soon as it is on its way, and if nothing shows up by Friday just reply to it.",
    latency: parts(190, 80, 560, 170, 60),
    cutAt: 0.5,
  },
  {
    person: "Sorry, could you send that email to my work address instead?",
    agent: "Of course. I've switched it to your work address and sent the confirmation there.",
    latency: parts(170, 60, 230, 110, 40),
  },
  {
    person: "Perfect, thank you!",
    agent: "You're welcome. Have a great day!",
    latency: parts(160, 55, 190, 105, 40),
  },
];

const HISTORY: VoiceTurn[] = (
  [
    ["Hi, I have a question about my bill.", "Of course, Maya. What would you like to know?", parts(170, 65, 230, 120, 45)],
    ["It shows a charge I don't recognise.", "Let me look that up for you.", parts(180, 70, 190, 110, 40)],
    ["It's from March, around the fifth.", "I found it – that is your annual plan renewal.", parts(190, 75, 300, 115, 50)],
    ["But I switched to monthly in February.", "You're right, the switch went through on February 12.", parts(200, 80, 470, 140, 55)],
    ["So why was I charged for the year?", "The renewal ran before the switch was applied. I'll fix that.", parts(175, 70, 220, 115, 45)],
  ] as [string, string, VoiceLatencyPart[]][]
).flatMap(([person, agent, latency], i): VoiceTurn[] => [
  { id: `old-p${i}`, speaker: "person", text: person },
  { id: `old-a${i}`, speaker: "agent", text: agent, latency },
]);

/* The last 8 s before the card opened: Maya speaks, a pause, Atlas answers. */
const INITIAL: VoiceLevels[] = Array.from({ length: 90 }, (_, i) => {
  const wave = (n: number) => 0.3 + 0.55 * Math.abs(Math.sin(n * 0.9)) * (0.7 + 0.3 * Math.abs(Math.sin(n * 2.3)));
  const gap = (n: number) => n % 4 === 3;
  return i < 34 ? { person: gap(i) ? 0.08 : wave(i), agent: 0 } : i < 42 ? { person: 0, agent: 0 } : i < 80 ? { person: 0, agent: gap(i) ? 0.1 : wave(i + 5) } : { person: 0, agent: 0 };
});

const Icon = ({ d }: { d: string[] }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p, i) => (
      <path key={i} d={p} />
    ))}
  </svg>
);
const ICONS = {
  transcript: ["M4 6h16", "M4 12h11", "M4 18h7"],
  noise: ["M3 12h2", "M7 8v8", "M11 5v14", "M15 9v6", "M19 11v2", "M21 12h0"],
  record: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  budget: ["M3.5 15a8.5 8.5 0 1 1 17 0", "M12 15l3.5-4.5", "M12 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"],
  copy: ["M9 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z", "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"],
  download: ["M12 3v12", "M7 10l5 5 5-5", "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"],
};

const wordsOf = (text: string) => text.match(/\S+\s*/g) ?? [];
const sum = (list: VoiceLatencyPart[]) => list.reduce((s, p) => s + p.ms, 0);

export default function VoiceSessionDemo() {
  const [turns, setTurns] = useState<VoiceTurn[]>(HISTORY);
  const [status, setStatus] = useState<VoiceStatus>("listening");
  const [levels, setLevels] = useState<VoiceLevels>({ person: 0, agent: 0 });
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useLayoutEffect(() => {
    pausedRef.current = paused;
  });
  const [startedAt, setStartedAt] = useState(() => Date.now() - 96e3);
  const [round, setRound] = useState(0);
  const control = useRef({ interrupt: false, end: false });
  const [transcript, setTranscript] = useState(true);
  const [noise, setNoise] = useState(true);
  const [record, setRecord] = useState(false);
  const [budget, setBudget] = useState(800);

  const settings: VoiceSettingsSection[] = [
    {
      title: "Call",
      items: [
        { id: "transcript", label: "Show transcript", icon: <Icon d={ICONS.transcript} />, checked: transcript, onSelect: () => setTranscript((v) => !v) },
        { id: "noise", label: "Noise reduction", icon: <Icon d={ICONS.noise} />, checked: noise, onSelect: () => setNoise((v) => !v) },
        { id: "record", label: "Record call", icon: <Icon d={ICONS.record} />, checked: record, onSelect: () => setRecord((v) => !v) },
      ],
    },
    {
      title: "Latency budget",
      items: [600, 800, 1000].map((ms) => ({
        id: `budget-${ms}`,
        label: `${ms.toLocaleString("en-US")} ms`,
        icon: <Icon d={ICONS.budget} />,
        checked: budget === ms,
        onSelect: () => setBudget(ms),
      })),
    },
    {
      items: [
        {
          id: "copy",
          label: "Copy transcript",
          icon: <Icon d={ICONS.copy} />,
          onSelect: () => {
            navigator.clipboard?.writeText(turns.map((t) => t.text).join("\n")).catch(() => {});
          },
        },
        { id: "download", label: "Download recording", icon: <Icon d={ICONS.download} />, onSelect: () => {} },
      ],
    },
  ];

  useEffect(() => {
    let alive = true;
    control.current = { interrupt: false, end: false };
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Waits `ms` of unpaused time, in steps of at most 40 ms.
    const wait = async (ms: number) => {
      let left = ms;
      while (left > 0 && alive) {
        const step = Math.min(left, 40);
        await new Promise((r) => window.setTimeout(r, step));
        if (!pausedRef.current) left -= step;
      }
    };
    const over = () => !alive || control.current.end;
    const level = (word: number, t: number) => 0.3 + 0.62 * Math.abs(Math.sin(t / 95 + word * 1.7)) * (0.6 + 0.4 * Math.random());

    const personSays = async (id: string, text: string) => {
      const words = wordsOf(text);
      setStatus("listening");
      setTurns((list) => [...list, { id, speaker: "person", text: "" }]);
      for (let w = 0; w < words.length; w++) {
        const start = performance.now();
        setTurns((list) => list.map((t) => (t.id === id ? { ...t, text: words.slice(0, w + 1).join("").trim() } : t)));
        while (performance.now() - start < 300) {
          if (over()) return;
          setLevels({ person: still ? 0.5 : level(w, performance.now() - start), agent: 0 });
          await wait(45);
        }
        setLevels({ person: 0.08, agent: 0 });
        await wait(40);
      }
      setLevels({ person: 0, agent: 0 });
    };

    const agentSays = async (id: string, ex: Exchange) => {
      const words = wordsOf(ex.agent);
      const total = sum(ex.latency);
      await wait(ex.latency[0].ms);
      if (over()) return;
      setStatus("thinking");
      await wait(total - ex.latency[0].ms);
      if (over()) return;
      setTurns((list) => [...list, { id, speaker: "agent", text: ex.agent, spoken: 0, latency: ex.latency }]);
      setStatus("speaking");
      control.current.interrupt = false;
      let spoken = 0;
      const cut = ex.cutAt ? Math.round(words.length * ex.cutAt) : Infinity;
      for (let w = 0; w < words.length; w++) {
        spoken += words[w].length;
        const upTo = spoken;
        setTurns((list) => list.map((t) => (t.id === id ? { ...t, spoken: upTo } : t)));
        const start = performance.now();
        while (performance.now() - start < 260) {
          if (over()) return;
          setLevels({ person: 0, agent: still ? 0.6 : Math.min(1, level(w + 3, performance.now() - start) * 1.15) });
          await wait(45);
        }
        setLevels({ person: 0, agent: 0.08 });
        await wait(30);
        if (w + 1 >= cut || control.current.interrupt) {
          control.current.interrupt = false;
          setTurns((list) => list.map((t) => (t.id === id ? { ...t, interrupted: true } : t)));
          setStatus("listening");
          for (let k = 1; k <= 6; k++) {
            setLevels({ person: 0.2 + k * 0.08, agent: Math.max(0, 0.5 - k * 0.09) });
            await wait(45);
          }
          return "cut";
        }
      }
      setLevels({ person: 0, agent: 0 });
      return "done";
    };

    (async () => {
      setPaused(false);
      if (round > 0) {
        setTurns(HISTORY);
        setStartedAt(Date.now() - 96e3);
      }
      setStatus("listening");
      await wait(700);
      for (let i = 0; i < SCRIPT.length && !over(); i++) {
        await personSays(`p${i}`, SCRIPT[i].person);
        if (over()) break;
        await agentSays(`a${i}`, SCRIPT[i]);
      }
      if (!alive) return;
      setLevels({ person: 0, agent: 0 });
      await wait(control.current.end ? 0 : 900);
      setStatus("ended");
      await wait(3200);
      if (alive) setRound((r) => r + 1);
    })();
    return () => {
      alive = false;
    };
  }, [round]);

  return (
    <div className="vsn-demo">
      <VoiceSession
        agent={{ id: "atlas", name: "Atlas" }}
        subtitle="Billing support"
        personName="Maya"
        personAvatar="/avatars/mara.jpg"
        status={status}
        turns={turns}
        levels={levels}
        startedAt={startedAt}
        initialLevels={INITIAL}
        budgetMs={budget}
        showTranscript={transcript}
        settings={settings}
        paused={paused}
        onPauseChange={setPaused}
        onBargeIn={() => {
          control.current.interrupt = true;
        }}
      />
    </div>
  );
}
