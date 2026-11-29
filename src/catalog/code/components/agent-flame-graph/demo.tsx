"use client";

import { useEffect, useState } from "react";
import AgentFlameGraph, { type FlameNode } from "./index";
import { ClaudeMark, GeminiMark, GithubIcon, LinearIcon, NotionIcon, OpenAIMark, ShellIcon } from "./icons";

// The same run the affectUI preview ships: orchestrator → subagents → their calls.
// Times are relative to the start of the run; agents own no tokens/cost, their children do.
type Extra = Partial<Omit<FlameNode, "id" | "name" | "kind" | "start">> & { d: number };

const n = (id: string, name: string, kind: FlameNode["kind"], at: number, { d, end, ...extra }: Extra): FlameNode => ({
  id, name, kind, start: at * 1000,
  end: extra.status === "running" ? undefined : end === undefined ? (at + d) * 1000 : end * 1000,
  ...extra,
});

const llmIcon = (name: string) => name.includes("gpt") ? <OpenAIMark /> : name.includes("gemini") ? <GeminiMark /> : <ClaudeMark />;
const toolIcon = (name: string) => name.startsWith("linear") ? <LinearIcon />
  : name.startsWith("notion") ? <NotionIcon />
  : name.startsWith("github") ? <GithubIcon />
  : <ShellIcon />;

const llm = (id: string, name: string, at: number, d: number, tokens: number, cost: number, status?: FlameNode["status"], children?: FlameNode[]): FlameNode =>
  n(id, name, "llm", at, { d, tokens, cost, model: name, icon: llmIcon(name), status, children });

const tool = (id: string, name: string, at: number, d: number, detail: string, extra: Partial<FlameNode> = {}): FlameNode =>
  n(id, name, "tool", at, { d, detail, icon: toolIcon(name), ...extra });

const agent = (id: string, name: string, at: number, d: number, children: FlameNode[], extra: Partial<FlameNode> = {}): FlameNode =>
  n(id, name, "agent", at, { d, children, ...extra });

const root: FlameNode = agent("orchestrator", "Orchestrator", 0, 0, [
  llm("o-plan", "claude-opus-4.5", 0.3, 3.9, 6200, 0.61, undefined, [
    tool("o-1", "linear.list_issues", 1.4, 1.2, "Linear"),
  ]),
  agent("planner", "Planner", 4.5, 17, [
    llm("p-1", "claude-sonnet-4.5", 4.8, 6.4, 14800, 0.21, undefined, [
      tool("p-1a", "notion.fetch_page", 7, 1.6, "Notion"),
      tool("p-1b", "linear.list_issues", 8.9, 1.4, "Linear"),
    ]),
    llm("p-4", "claude-sonnet-4.5", 11.6, 9, 11600, 0.17, undefined, [
      tool("p-4a", "linear.update_issue", 17.6, 1.6, "Linear"),
    ]),
  ], { model: "claude-sonnet-4.5" }),
  agent("researcher", "Researcher", 21.5, 31, [
    tool("r-1", "github.search_code", 22, 3.5, "GitHub"),
    llm("r-2", "gpt-5", 25.8, 7.2, 18400, 0.29, undefined, [
      tool("r-2a", "github.get_file", 29.5, 1.1, "GitHub"),
      tool("r-2b", "github.get_file", 30.9, 1.3, "GitHub"),
    ]),
    agent("scout", "Docs Scout", 33.3, 12, [
      tool("r-3a", "notion.search", 33.6, 1.8, "Notion"),
      llm("r-3b", "gemini-2.5-pro", 35.7, 6.1, 40100, 0.58, undefined, [
        tool("r-3c", "notion.fetch_page", 37.2, 1.4, "Notion"),
        tool("r-3d", "notion.fetch_page", 38.9, 1.4, "Notion"),
      ]),
      agent("links", "Link Checker", 42, 2.8, [
        llm("r-3e", "gpt-5-mini", 42.2, 2.4, 1800, 0.005, undefined, [
          tool("r-3f", "github.get_file", 43, 1.2, "GitHub"),
        ]),
      ]),
    ]),
    tool("r-4", "github.get_file", 45.3, 1.9, "GitHub"),
    llm("r-5", "gpt-5-mini", 47.5, 4.1, 6100, 0.02),
  ]),
  agent("coder", "Coder", 52.5, 41, [
    llm("c-1", "claude-sonnet-4.5", 53, 11, 30900, 0.58, undefined, [
      tool("c-1a", "github.get_file", 55, 1.4, "GitHub"),
      tool("c-1b", "github.search_code", 57, 2, "GitHub"),
      tool("c-1c", "github.update_file", 61, 2, "GitHub"),
    ]),
    tool("c-2", "github.create_branch", 64.2, 1.2, "GitHub"),
    tool("c-3", "shell.run", 65.6, 6.4, "Shell"),
    agent("tests", "Test Runner", 72.5, 40, [
      tool("t-1", "shell.run", 73, 7, "Shell", { status: "failed", error: "3 tests failed in stream.test.ts – timeout after 5000ms" }),
      agent("fixer", "Fixer", 80.3, 26, [
        agent("repro", "Repro", 80.5, 15, [
          llm("x-1", "claude-haiku-4.5", 80.7, 3.8, 2600, 0.01, undefined, [
            tool("x-1a", "shell.run", 81.4, 2.8, "Shell"),
          ]),
          agent("bisect", "Bisect", 84.8, 10, [
            llm("x-2", "claude-haiku-4.5", 85, 3, 2100, 0.01, undefined, [
              tool("x-2a", "shell.run", 85.9, 1.8, "Shell"),
            ]),
            agent("shard-1", "Shard 1", 88.3, 3.1, [
              llm("x-3", "claude-haiku-4.5", 88.4, 2.8, 1400, 0.005, undefined, [
                tool("x-3a", "shell.run", 89, 2, "Shell"),
              ]),
            ]),
            agent("shard-2", "Shard 2", 91.6, 3, [
              llm("x-4", "claude-haiku-4.5", 91.7, 2.7, 1400, 0.005, undefined, [
                tool("x-4a", "shell.run", 92.3, 1.9, "Shell"),
              ]),
            ]),
          ]),
        ]),
        llm("f-1", "claude-sonnet-4.5", 95.3, 6.7, 8200, 0.11, undefined, [
          tool("f-1a", "github.get_file", 96.4, 1.2, "GitHub"),
          tool("f-1b", "github.update_file", 100, 1.6, "GitHub"),
        ]),
        tool("f-2", "shell.run", 102.3, 3.5, "Shell"),
      ]),
      tool("t-3", "shell.run", 106.3, 5.5, "Shell"),
    ]),
    agent("linter", "Linter", 112.2, 5.4, [
      tool("l-1", "shell.run", 112.4, 2.6, "Shell"),
      llm("l-2", "claude-haiku-4.5", 115.2, 2.2, 4100, 0.01),
    ]),
    llm("c-6", "claude-sonnet-4.5", 117.8, 3.1, 15500, 0.37, "running", [
      tool("c-6a", "github.get_file", 118.4, 1.2, "GitHub"),
    ]),
  ], { model: "claude-sonnet-4.5", status: "running" }),
], { model: "claude-opus-4.5", status: "running" });

export function AgentFlameGraphDemo() {
  const [elapsed, setElapsed] = useState(96_000);
  useEffect(() => {
    const started = performance.now();
    const base = elapsed;
    const timer = window.setInterval(() => setElapsed(base + (performance.now() - started)), 120);
    return () => window.clearInterval(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <AgentFlameGraph root={root} now={elapsed} title="Ship v2.4" onRetry={() => {}} />;
}

export default AgentFlameGraphDemo;
