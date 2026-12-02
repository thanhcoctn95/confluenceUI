import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { catalog, sections, type ItemStatus } from "../../../catalog";
import { catalogDev } from "../../../catalog-mode";
import { catalogStatusTag, readStatusOverrides, writeStatusOverride } from "../../../status-overrides";

const statuses: ItemStatus[] = ["waiting", "pending", "ready", "done"];
const sectionIds = new Set<string>(sections.map((section) => section.id));

export async function GET() {
  if (!catalogDev) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  try {
    return NextResponse.json({ overrides: await readStatusOverrides() });
  } catch {
    return NextResponse.json({ error: "Could not read status overrides." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!catalogDev) {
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

  const [section, id, extra] = key.split("/");
  if (extra !== undefined || !sectionIds.has(section) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? "")) {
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

  revalidateTag(catalogStatusTag, { expire: 0 });
  return NextResponse.json({ ok: true, key, status, name: item.name });
}
