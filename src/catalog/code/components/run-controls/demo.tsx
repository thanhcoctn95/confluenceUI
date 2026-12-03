"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { RunControls, type RunQueued, type RunStatus, type RunSteer } from "./index";
import "./demo.css";

/*
 * The upstream preview plays itself once: the Lisbon answer streams word by word (first word after 0.9 s,
 * then every 30–70 ms), steers itself to "Keep it to three days" after the first paragraph unless you
 * touched it, finishes, and 1.1 s later sends the queued packing-list message, which streams and finishes.
 * Every control works on top of it.
 */
const PROMPT = "Plan four days in Lisbon in March – good food, one day trip, nothing too touristy.";
const ANSWER = `Day 1 – Alfama and Graça. Start at the Miradouro da Senhora do Monte before the crowds, then walk down through Graça to a late lunch at a tasca near the Feira da Ladra.

Day 2 – Campo de Ourique and the market. Coffee and a pastel at the old bakery on Rua Saraiva de Carvalho, then lunch at the market stalls and a slow afternoon in Estrela park.

Day 3 – Day trip to Setúbal. Grilled cuttlefish by the harbour, a boat out to see the dolphins in the Sado estuary, back by train for dinner.

Day 4 – Marvila and the river. Small breweries in old warehouses, the tile museum on the way, and sunset along the river at Cais do Sodré.`;
const STEER = "Keep it to three days";
const STEERED = `Three days it is – the market moves to Day 1's afternoon.

Day 2 – Day trip to Setúbal. Grilled cuttlefish by the harbour, a boat out to the dolphins in the Sado estuary, the train back in time for dinner.

Day 3 – Marvila and the river. Breweries in old warehouses, the tile museum on the way, and sunset at Cais do Sodré.`;
const PACKING = "Add a packing list for March weather";
const PACKING_ANSWER = `March in Lisbon is mild but changeable – around 17 °C by day, cooler and windy by the river at night.

· A light rain jacket and a warm layer for the evenings
· Shoes with grip – the calçada gets slippery when it's wet
· A small day bag for the Setúbal trip, sunglasses and sunscreen`;
const firstPass = (text: string) =>
  `Here's a first pass at “${text.length > 60 ? `${text.slice(0, 57)}…` : text}”. I'll keep it short and to the point, then you can steer me if it should go a different way – or stop me and pick it up later from where I left off.`;
const tokensOf = (text: string) => text.match(/\S+\s*|\s+/g) ?? [];

export function RunControlsDemo() {
  const [prompt, setPrompt] = useState<string | undefined>(PROMPT);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<RunStatus>("running");
  const [steers, setSteers] = useState<RunSteer[]>([]);
  const [queue, setQueue] = useState<RunQueued[]>([{ id: "q1", text: PACKING }]);
  const [took, setTook] = useState(0);
  const pending = useRef(tokensOf(ANSWER));
  const script = useRef(ANSWER);
  const startedAt = useRef(0);
  const untouched = useRef(true);
  const written = useRef("");
  const nextId = useRef(2);

  const steer = (text: string) => {
    const at = written.current.length;
    setSteers((s) => [...s, { at, text }]);
    pending.current = tokensOf(text === STEER ? STEERED : ` Noted – ${text.replace(/[.!]+$/, "").toLowerCase()}. ${pending.current.join("")}`);
  };
  const send = (text: string) => {
    script.current = text === PROMPT ? ANSWER : text === PACKING ? PACKING_ANSWER : firstPass(text);
    pending.current = tokensOf(script.current);
    written.current = "";
    startedAt.current = performance.now();
    setPrompt(text);
    setAnswer("");
    setSteers([]);
    setStatus("running");
  };

  // The first run starts with the mount.
  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (status !== "running") return;
    let timer = 0;
    const tick = () => {
      const token = pending.current.shift();
      if (token === undefined) {
        setTook((performance.now() - startedAt.current) / 1000);
        setStatus("done");
        return;
      }
      written.current += token;
      setAnswer(written.current);
      if (untouched.current && script.current === ANSWER && written.current.length > 100 && written.current.endsWith("\n\n")) {
        script.current = "";
        steer(STEER);
      }
      timer = window.setTimeout(tick, 30 + Math.random() * 40);
    };
    timer = window.setTimeout(tick, written.current ? 60 : 900);
    return () => window.clearTimeout(timer);
  }, [status]);

  // A finished run sends the next queued message 1.1 s later.
  useEffect(() => {
    if (status !== "done" || !queue.length) return;
    const timer = window.setTimeout(() => {
      const [next, ...rest] = queue;
      setQueue(rest);
      send(next.text);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [status, queue]);

  // Reduced motion: show the finished, steered answer at once.
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pending.current = [];
    written.current = ANSWER.slice(0, ANSWER.indexOf("\n\n") + 2);
    setAnswer(written.current + STEERED);
    setSteers([{ at: written.current.length, text: STEER }]);
    setStatus("done");
  }, []);

  // Any real touch stops the self-steer.
  const touched = (e: SyntheticEvent) => {
    if (e.nativeEvent.isTrusted) untouched.current = false;
  };
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  return (
    <div className="rcl-demo" onPointerDownCapture={touched} onKeyDownCapture={touched}>
      <RunControls
        agent={{ id: "travel", name: "Trip planner" }}
        prompt={prompt}
        answer={answer}
        status={status}
        steers={steers}
        queue={queue}
        context={Math.min(0.96, 0.34 + words * 0.0021)}
        took={took}
        onSend={send}
        onSteer={steer}
        onQueue={(text) => setQueue((q) => [...q, { id: `q${nextId.current++}`, text }])}
        onUnqueue={(id) => setQueue((q) => q.filter((x) => x.id !== id))}
        onStop={() => setStatus("stopped")}
        onResume={() => setStatus("running")}
        onRetry={() => prompt && send(prompt)}
        onDismiss={() => {
          pending.current = [];
          setPrompt(undefined);
          setAnswer("");
          setSteers([]);
          setStatus("idle");
        }}
      />
    </div>
  );
}

export default RunControlsDemo;
