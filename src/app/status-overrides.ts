import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ItemStatus } from "./catalog";

// Dev-only status edits live outside the module graph on purpose: writing to
// components.json (which catalog.ts imports) makes Next Fast Refresh full-reload
// the page every time a status changes.
const file = path.join(process.cwd(), ".status-overrides.json");

export type StatusOverrides = Record<string, ItemStatus>;

export async function readStatusOverrides(): Promise<StatusOverrides> {
  if (process.env.NODE_ENV === "production") return {};
  try {
    return JSON.parse(await readFile(file, "utf8")) as StatusOverrides;
  } catch {
    return {};
  }
}

export async function writeStatusOverride(key: string, status: ItemStatus): Promise<void> {
  const overrides = { ...(await readStatusOverrides()), [key]: status };
  await writeFile(file, `${JSON.stringify(overrides, null, 2)}\n`, "utf8");
}
