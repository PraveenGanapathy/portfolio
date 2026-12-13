// Sticky-note board API, run on Cloudflare Workers with a D1 database (schema.sql).
// GET /notes?limit=N -> the N newest visible notes (default 40, at most 200).   POST /notes {message, name?} -> saves one note.
// Visitors cannot edit, delete or hide notes; the owner hides one with:
//   npx wrangler d1 execute portfolio-board --remote --command "UPDATE notes SET hidden = 1 WHERE id = 5"

const ORIGINS = ["https://praveenganapathy.github.io", "http://127.0.0.1:8765", "http://localhost:8000"];
const PER_MINUTE = 10; // notes accepted per minute across the whole site

// Returns the cleaned note, or an error message for the visitor.
export function check(body) {
  if (!body || typeof body.message !== "string") return { error: "Write something first." };
  const message = body.message.trim();
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : null;
  if (!message) return { error: "Write something first." };
  if (message.length > 280) return { error: "Keep it under 280 characters." };
  if (name && name.length > 40) return { error: "Keep your name under 40 characters." };
  if (/https?:|www\./i.test(message + (name || ""))) return { error: "Links aren't allowed on the board." };
  return { message, name };
}

const reply = (data, status, origin) => new Response(data === null ? null : JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json", "access-control-allow-origin": origin, "access-control-allow-headers": "content-type", vary: "origin" },
});

export default {
  async fetch(request, env) {
    const origin = ORIGINS.includes(request.headers.get("origin")) ? request.headers.get("origin") : ORIGINS[0];
    const { pathname } = new URL(request.url);
    if (request.method === "OPTIONS") return reply(null, 204, origin);
    if (pathname !== "/notes") return reply({ error: "Not found" }, 404, origin);

    if (request.method === "GET") {
      const limit = Math.min(200, Math.max(1, Math.floor(Number(new URL(request.url).searchParams.get("limit"))) || 40));
      const { results } = await env.DB.prepare("SELECT id, message, name FROM notes WHERE hidden = 0 ORDER BY id DESC LIMIT ?").bind(limit).all();
      return reply(results, 200, origin);
    }
    if (request.method !== "POST") return reply({ error: "Not allowed" }, 405, origin);

    const raw = await request.text();
    if (raw.length > 2000) return reply({ error: "That note is too long." }, 413, origin);
    let body;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Write something first." }, 400, origin); }
    const note = check(body);
    if (note.error) return reply(note, 400, origin);

    // shortcut: count-then-insert can let a few extra notes through if many arrive in the same instant; fine for a portfolio board.
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM notes WHERE created_at > datetime('now', '-1 minute')").first();
    if (recent.n >= PER_MINUTE) return reply({ error: "The board is busy, try again in a minute." }, 429, origin);

    const saved = await env.DB.prepare("INSERT INTO notes (message, name) VALUES (?, ?) RETURNING id, message, name").bind(note.message, note.name).first();
    return reply(saved, 201, origin);
  },
};
