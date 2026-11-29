import { NextResponse } from "next/server";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { sections, type ItemStatus } from "../../../catalog";

const manifestPath = path.join(process.cwd(), "public", "catalog", "components.json");
const statuses: ItemStatus[] = ["ready", "done", "waiting"];
const sectionIds = new Set<string>(sections.map((section) => section.id));

type ManifestEntry = { section: string; id: string; name: string; status?: ItemStatus };

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Status edits are only available in development." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { key, status } = (body ?? {}) as { key?: unknown; status?: unknown };
  if (typeof key !== "string" || typeof status !== "string" || !statuses.includes(status as ItemStatus)) {
    return NextResponse.json({ error: "Expected a key and one of ready, done, waiting." }, { status: 400 });
  }

  const [section, id] = key.split("/");
  if (!sectionIds.has(section) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? "")) {
    return NextResponse.json({ error: "Invalid item key." }, { status: 400 });
  }

  let entries: ManifestEntry[];
  try {
    entries = JSON.parse(await readFile(manifestPath, "utf8")) as ManifestEntry[];
  } catch {
    return NextResponse.json({ error: "Could not read components.json." }, { status: 500 });
  }

  const entry = entries.find((item) => item.section === section && item.id === id);
  if (!entry) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  entry.status = status as ItemStatus;
  try {
    await writeFile(manifestPath, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
  } catch {
    return NextResponse.json({ error: "Could not write components.json." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, key, status, name: entry.name });
}
