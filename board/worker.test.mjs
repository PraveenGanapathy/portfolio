// Run: node --test board/worker.test.mjs   (Node 22.13+; uses the built-in SQLite, which D1 is built on)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker, { check } from "./worker.js";

// A small stand-in for D1's API over a real SQLite database built from schema.sql, so the worker's SQL really runs.
const d1 = () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args),
  });
  return { prepare: (sql) => statement(sql), sql: db };
};
const PAGES = "https://praveenganapathy.github.io";
const call = (env, path, method = "GET", body) => worker.fetch(new Request(`https://board.example${path}`, {
  method, headers: { origin: PAGES }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
}), env);
const json = async (res) => JSON.parse(JSON.stringify(await res.json())); // plain objects for deepEqual

test("check cleans a good note and refuses bad ones", () => {
  assert.deepEqual(check({ message: "  hi there  ", name: " Sam " }), { message: "hi there", name: "Sam" });
  assert.deepEqual(check({ message: "no name", name: "  " }), { message: "no name", name: null });
  for (const bad of [{}, { message: "   " }, { message: "a".repeat(281) }, { message: "hi", name: "n".repeat(41) },
    { message: "see https://spam.example" }, { message: "hi", name: "www.spam.example" }, { message: 42 }]) {
    assert.ok(check(bad).error, JSON.stringify(bad));
  }
});

test("saves a note and lists visible notes newest first, with reactions", async () => {
  const env = { DB: d1() };
  assert.equal((await call(env, "/notes", "POST", { message: "first" })).status, 201);
  const res = await call(env, "/notes", "POST", { message: "second", name: "Sam" });
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("access-control-allow-origin"), PAGES);
  env.DB.sql.exec("UPDATE notes SET hidden = 1 WHERE message = 'first'");
  assert.deepEqual(await json(await call(env, "/notes")), [{ id: 2, message: "second", name: "Sam", reactions: {} }]);
});

test("reactions add up per emoji, and refuse unknown emoji and hidden notes", async () => {
  const env = { DB: d1() };
  await call(env, "/notes", "POST", { message: "react to me" });
  await call(env, "/notes/1/react", "POST", { emoji: "like" });
  await call(env, "/notes/1/react", "POST", { emoji: "like" });
  assert.deepEqual(await json(await call(env, "/notes/1/react", "POST", { emoji: "fire" })), { like: 2, fire: 1 });
  assert.deepEqual((await json(await call(env, "/notes")))[0].reactions, { like: 2, fire: 1 });
  assert.equal((await call(env, "/notes/1/react", "POST", { emoji: "poop" })).status, 400);
  assert.equal((await call(env, "/notes/99/react", "POST", { emoji: "like" })).status, 404);
  env.DB.sql.exec("UPDATE notes SET hidden = 1");
  assert.equal((await call(env, "/notes/1/react", "POST", { emoji: "like" })).status, 404);
});

test("refuses notes once 10 arrived in the last minute, and refuses bad JSON", async () => {
  const env = { DB: d1() };
  for (let i = 0; i < 10; i++) env.DB.sql.exec(`INSERT INTO notes (message) VALUES ('note ${i}')`);
  assert.equal((await call(env, "/notes", "POST", { message: "one more" })).status, 429);
  assert.equal((await call(env, "/notes", "POST", "{not json")).status, 400);
});

test("the list size defaults to 40 and is kept between 1 and 200", async () => {
  const env = { DB: d1() };
  for (let i = 0; i < 205; i++) env.DB.sql.exec(`INSERT INTO notes (message) VALUES ('note ${i}')`);
  const sizes = [];
  for (const q of ["", "?limit=200", "?limit=5000", "?limit=0", "?limit=abc", "?limit=-3"]) sizes.push((await json(await call(env, `/notes${q}`))).length);
  assert.deepEqual(sizes, [40, 200, 200, 40, 40, 1]);
});

test("answers the browser's CORS pre-check without a body", async () => {
  const res = await worker.fetch(new Request("https://board.example/notes", { method: "OPTIONS", headers: { origin: "http://127.0.0.1:8765" } }), { DB: d1() });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "http://127.0.0.1:8765");
});
