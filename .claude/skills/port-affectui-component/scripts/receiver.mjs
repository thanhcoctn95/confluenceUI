// Tiny local sink for browser measurements: every POST /?name=<name> is written to /tmp/affect-compare/<name>.json.
// Run it in the background: `node .claude/skills/port-affectui-component/scripts/receiver.mjs`
// It sends CORS and Private Network Access headers so an https page (affectui.com) may post to it.
import { createServer } from "node:http";
import { mkdirSync, writeFileSync } from "node:fs";

const dir = "/tmp/affect-compare";
mkdirSync(dir, { recursive: true });

createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  if (req.method === "OPTIONS") return res.end();
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    const name = (new URL(req.url, "http://x").searchParams.get("name") ?? "out").replace(/[^a-z0-9-]/gi, "");
    writeFileSync(`${dir}/${name}.json`, body);
    console.log(`saved ${dir}/${name}.json (${body.length} bytes)`);
    res.end("ok");
  });
}).listen(3999, "127.0.0.1", () => console.log("receiver on http://127.0.0.1:3999"));
