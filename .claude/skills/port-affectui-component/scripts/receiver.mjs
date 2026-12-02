// Tiny local helper for browser measurements, on http://127.0.0.1:3999 (one instance serves every session):
//   POST /?name=<name>     writes the body to /tmp/affect-compare/<name>.json
//   GET  /<file>.js        serves a script: first /tmp/affect-compare/<file>.js (your edited copy), then the
//                          skill's scripts/<file>.js. So instead of pasting a long script into evaluate, run
//                          async () => (0, eval)(await (await fetch("http://127.0.0.1:3999/rating-measure.js")).text())()
// Run it in the background: `node .claude/skills/port-affectui-component/scripts/receiver.mjs`
// It sends CORS and Private Network Access headers so an https page (affectui.com) may talk to it.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = "/tmp/affect-compare";
const scripts = dirname(fileURLToPath(import.meta.url));
mkdirSync(dir, { recursive: true });

createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  if (req.method === "OPTIONS") return res.end();
  const url = new URL(req.url, "http://x");
  if (req.method === "GET") {
    const file = url.pathname.slice(1);
    if (!/^[a-z0-9-]+\.js$/i.test(file)) { res.statusCode = 404; return res.end("not found"); }
    const path = [join(dir, file), join(scripts, file)].find(existsSync);
    if (!path) { res.statusCode = 404; return res.end("not found"); }
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    return res.end(readFileSync(path, "utf8"));
  }
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    const name = (url.searchParams.get("name") ?? "out").replace(/[^a-z0-9-]/gi, "");
    writeFileSync(`${dir}/${name}.json`, body);
    console.log(`saved ${dir}/${name}.json (${body.length} bytes)`);
    res.end("ok");
  });
}).listen(3999, "127.0.0.1", () => console.log("receiver on http://127.0.0.1:3999"));
