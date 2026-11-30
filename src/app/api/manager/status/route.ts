import { NextResponse } from "next/server";
import { catalog, sections, type ItemStatus } from "../../../catalog";
import { readStatusOverrides, writeStatusOverride } from "../../../status-overrides";

const statuses: ItemStatus[] = ["waiting", "pending", "ready", "done"];
const sectionIds = new Set<string>(sections.map((section) => section.id));

export async function GET() {
  return NextResponse.json({ overrides: await readStatusOverrides() });
}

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
    return NextResponse.json({ error: "Expected a key and one of waiting, pending, ready, done." }, { status: 400 });
  }

  const [section, id] = key.split("/");
  if (!sectionIds.has(section) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? "")) {
    return NextResponse.json({ error: "Invalid item key." }, { status: 400 });
  }

  const item = catalog.find((entry) => entry.section === section && entry.id === id);
  if (!item) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  try {
    await writeStatusOverride(key, status as ItemStatus);
  } catch {
    return NextResponse.json({ error: "Could not write status overrides." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, key, status, name: item.name });
}
