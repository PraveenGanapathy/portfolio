// Local preview with live reload: `node tools/preview.mjs` from the repo folder, then open http://127.0.0.1:8765/
// Rebuilds index.html when data.js or build.mjs change and reloads open tabs on every save.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { watch } from "node:fs";
import { execFile } from "node:child_process";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(process.argv[2] || fileURLToPath(new URL("..", import.meta.url)));
const port = Number(process.argv[3] || 8765);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webp": "image/webp" };
const clients = new Set();
const RELOAD = `<script>new EventSource("/__reload").onmessage=()=>location.reload()</script>`;

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/__reload") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
    res.write(": hi\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  let path = decodeURIComponent(url.pathname).replace(/^\/portfolio/, "") || "/";
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(root, path));
  if (!file.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
  try {
    let body = await readFile(file);
    const type = types[extname(file)] || "application/octet-stream";
    if (type.startsWith("text/html")) body = String(body).replace("</body>", RELOAD + "</body>");
    // Videos need range support for seeking/looping in Chrome and Safari.
    const range = req.headers.range && type === "video/mp4" && req.headers.range.match(/bytes=(\d*)-(\d*)/);
    if (range) {
      const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : body.length - 1;
      res.writeHead(206, { "content-type": type, "content-range": `bytes ${start}-${end}/${body.length}`, "accept-ranges": "bytes", "content-length": end - start + 1 });
      return res.end(body.subarray(start, end + 1));
    }
    res.writeHead(200, { "content-type": type, "cache-control": "no-store", "accept-ranges": "bytes" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`preview on http://127.0.0.1:${port}/`));

let timer;
watch(root, { recursive: true }, (_, name) => {
  if (!name || /^(\.git|\.taste-skill|tools)|\.DS_Store/.test(name) || name === "index.html") return reload(name);
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (/^(data\.js|build\.mjs)$/.test(name)) {
      execFile("node", ["build.mjs"], { cwd: root }, (err, out, errOut) => { console.log(err ? errOut : out.trim()); });
    } else reload(name);
  }, 120);
});
function reload(name) {
  if (name && /^(\.git|\.taste-skill)|\.DS_Store/.test(name)) return;
  clearTimeout(reload.t);
  reload.t = setTimeout(() => { for (const c of clients) c.write("data: reload\n\n"); console.log("reloaded:", name); }, 150);
}
