// Sticky-note board API, run on Cloudflare Workers with a D1 database (schema.sql).
// GET  /notes?limit=N        -> the N newest visible notes (default 40, at most 200), each with its reaction counts
// POST /notes {message, name?} -> saves one note
// POST /notes/ID/react {emoji} -> adds one reaction (like, dislike, love, laugh, fire or wow); returns the note's counts
// Visitors cannot edit, delete or hide notes; the owner hides one with:
//   npx wrangler d1 execute portfolio-board --remote --command "UPDATE notes SET hidden = 1 WHERE id = 5"

const ORIGINS = ["https://praveenganapathy.github.io", "http://127.0.0.1:8765", "http://localhost:8000"];
const PER_MINUTE = 10; // notes accepted per minute across the whole site
export const EMOJIS = ["like", "dislike", "love", "laugh", "fire", "wow"];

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

const readJSON = async (request) => {
  const raw = await request.text();
  if (raw.length > 2000) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

// { noteId: { like: 3, love: 1 } } for every visible note
const reactionCounts = async (db, noteId = null) => {
  const { results } = await db.prepare(
    "SELECT r.note_id, r.emoji, r.count FROM reactions r JOIN notes n ON n.id = r.note_id WHERE n.hidden = 0 AND (? IS NULL OR r.note_id = ?)",
  ).bind(noteId, noteId).all();
  const byNote = {};
  for (const r of results) (byNote[r.note_id] ||= {})[r.emoji] = r.count;
  return byNote;
};

export default {
  async fetch(request, env) {
    const origin = ORIGINS.includes(request.headers.get("origin")) ? request.headers.get("origin") : ORIGINS[0];
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return reply(null, 204, origin);

    const react = url.pathname.match(/^\/notes\/(\d+)\/react$/);
    if (react) {
      if (request.method !== "POST") return reply({ error: "Not allowed" }, 405, origin);
      const id = Number(react[1]);
      const body = await readJSON(request);
      if (!body || !EMOJIS.includes(body.emoji)) return reply({ error: "Pick one of the reactions." }, 400, origin);
      const note = await env.DB.prepare("SELECT id FROM notes WHERE id = ? AND hidden = 0").bind(id).first();
      if (!note) return reply({ error: "That note is gone." }, 404, origin);
      // shortcut: reactions are not rate-limited or tied to a visitor, so a script could inflate a count; they carry no text, so the harm is a silly number.
      await env.DB.prepare("INSERT INTO reactions (note_id, emoji, count) VALUES (?, ?, 1) ON CONFLICT (note_id, emoji) DO UPDATE SET count = count + 1")
        .bind(id, body.emoji).run();
      return reply((await reactionCounts(env.DB, id))[id] || {}, 200, origin);
    }

    if (url.pathname !== "/notes") return reply({ error: "Not found" }, 404, origin);

    if (request.method === "GET") {
      const limit = Math.min(200, Math.max(1, Math.floor(Number(url.searchParams.get("limit"))) || 40));
      const { results } = await env.DB.prepare("SELECT id, message, name FROM notes WHERE hidden = 0 ORDER BY id DESC LIMIT ?").bind(limit).all();
      const counts = await reactionCounts(env.DB);
      return reply(results.map((n) => ({ ...n, reactions: counts[n.id] || {} })), 200, origin);
    }
    if (request.method !== "POST") return reply({ error: "Not allowed" }, 405, origin);

    const body = await readJSON(request);
    if (!body) return reply({ error: "Write something first." }, 400, origin);
    const note = check(body);
    if (note.error) return reply(note, 400, origin);

    // shortcut: count-then-insert can let a few extra notes through if many arrive in the same instant; fine for a portfolio board.
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM notes WHERE created_at > datetime('now', '-1 minute')").first();
    if (recent.n >= PER_MINUTE) return reply({ error: "The board is busy, try again in a minute." }, 429, origin);

    const saved = await env.DB.prepare("INSERT INTO notes (message, name) VALUES (?, ?) RETURNING id, message, name").bind(note.message, note.name).first();
    return reply({ ...saved, reactions: {} }, 201, origin);
  },
};
