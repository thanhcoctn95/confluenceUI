import { readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheTag } from "next/cache";
import type { ItemStatus } from "./catalog";

// Dev-only status edits live outside the module graph on purpose: writing to
// components.json (which catalog.ts imports) makes Next Fast Refresh full-reload
// the page every time a status changes.
const file = path.join(process.cwd(), ".status-overrides.json");
let pendingWrite = Promise.resolve();

export type StatusOverrides = Record<string, ItemStatus>;

export async function readStatusOverrides(): Promise<StatusOverrides> {
  const overrides: unknown = JSON.parse(await readFile(file, "utf8"));
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) throw new Error("Expected a status object.");
  return overrides as StatusOverrides;
}

export const catalogStatusTag = "catalog-statuses";

export async function readCatalogStatuses(): Promise<StatusOverrides> {
  "use cache";
  cacheTag(catalogStatusTag);
  return readStatusOverrides();
}

export function writeStatusOverride(key: string, status: ItemStatus): Promise<void> {
  const write = pendingWrite.then(async () => {
    const overrides = { ...(await readStatusOverrides()), [key]: status };
    const temp = `${file}.tmp`;
    try {
      await writeFile(temp, `${JSON.stringify(overrides, null, 2)}\n`, "utf8");
      await rename(temp, file);
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {});
      throw error;
    }
  });
  pendingWrite = write.catch(() => {});
  return write;
}
