import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const requested = segments.join("/");
  if (!requested.startsWith("catalog/code/")) {
    return new NextResponse("Not found", { status: 404 });
  }
  const filePath = path.join(process.cwd(), "src", requested);
  if (!filePath.startsWith(path.join(process.cwd(), "src", "catalog", "code"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  try {
    const content = await readFile(filePath, "utf8");
    return new NextResponse(content, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
