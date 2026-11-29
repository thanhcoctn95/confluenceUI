import { readFile } from "node:fs/promises";
import { join } from "node:path";
import catalog from "@/public/catalog/components.json";

const licensePath = "public/catalog/AFFECTUI-LICENSE.txt";
const freeItems = catalog.filter(({ access }) => access === "free");
const items = new Map(
  freeItems.map((entry) => {
    const { id, section, name, description, codePath, stylePath } = entry;
    const source = `/catalog/code/${section}/${id}/index`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id === "registry" || codePath !== `${source}.tsx` || stylePath !== `${source}.css`) {
      throw new Error(`Invalid Confluence registry entry: ${section}/${id}`);
    }
    const item = {
      name: id,
      title: name,
      description,
      type: section === "blocks" ? "registry:block" : "registry:component",
      files: [
        { path: `src${codePath}`, type: "registry:component", target: `@ui/confluence/${id}.tsx` },
        { path: `src${stylePath}`, type: "registry:file", target: `@ui/confluence/${id}.css` },
        { path: licensePath, type: "registry:file", target: "@ui/confluence/AFFECTUI-LICENSE.txt" },
      ],
    };
    return [`${id}.json`, { section, item }];
  }),
);

if (items.size !== freeItems.length) {
  throw new Error("Duplicate Confluence registry item names");
}

export function generateStaticParams() {
  return ["registry.json", ...items.keys()].map((file) => ({ file }));
}

async function readSources(section: string, name: string) {
  "use cache";
  return Promise.all([
    readFile(join(process.cwd(), "src/catalog/code", section, name, "index.tsx"), "utf8"),
    readFile(join(process.cwd(), "src/catalog/code", section, name, "index.css"), "utf8"),
    readFile(join(process.cwd(), licensePath), "utf8"),
  ]);
}

export async function GET(_request: Request, { params }: RouteContext<"/r/[file]">) {
  const { file } = await params;
  if (file === "registry.json") {
    return Response.json({
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "confluence",
      homepage: "https://confluence-ui.vercel.app",
      items: [...items.values()].map(({ item }) => item),
    });
  }

  const entry = items.get(file);
  if (!entry) return new Response("Not found", { status: 404 });

  const { item, section } = entry;
  const [code, style, license] = await readSources(section, item.name);
  const tsx = code.replace(/^"use client";$/m, `$&\n\nimport "./${item.name}.css";`);
  if (tsx === code) throw new Error(`Missing client directive for ${item.name}`);

  const localNotice = (source: string) => source.replace("/catalog/AFFECTUI-LICENSE.txt", "AFFECTUI-LICENSE.txt");
  const content = [localNotice(tsx), `@reference "tailwindcss";\n\n${localNotice(style)}`, license];

  return Response.json({
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...item,
    files: item.files.map((file, index) => ({ ...file, content: content[index] })),
  });
}
