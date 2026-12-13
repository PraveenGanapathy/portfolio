// Run: node --test board/worker.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { check } from "./worker.js";

test("check cleans a good note and refuses bad ones", () => {
  assert.deepEqual(check({ message: "  hi there  ", name: " Sam " }), { message: "hi there", name: "Sam" });
  assert.deepEqual(check({ message: "no name", name: "  " }), { message: "no name", name: null });
  for (const bad of [{}, { message: "   " }, { message: "a".repeat(281) }, { message: "hi", name: "n".repeat(41) },
    { message: "see https://spam.example" }, { message: "hi", name: "www.spam.example" }, { message: 42 }]) {
    assert.ok(check(bad).error, JSON.stringify(bad));
  }
});

// A stand-in for D1 that answers the worker's three queries from an array.
const fakeDB = (notes, recentCount = 0, binds = []) => ({
  prepare: (sql) => ({
    bind: (...args) => {
      binds.push(args);
      return {
        first: async () => { const n = { id: notes.length + 1, message: args[0], name: args[1] }; notes.push(n); return n; },
        all: async () => ({ results: notes.slice().reverse().slice(0, args[0]) }),
      };
    },
    first: async () => ({ n: recentCount }),
  }),
});
const post = (body) => new Request("https://board.example/notes", { method: "POST", body: JSON.stringify(body), headers: { origin: "https://praveenganapathy.github.io" } });

test("saves a valid note and lists notes newest first", async () => {
  const notes = [{ id: 1, message: "old", name: null }];
  const env = { DB: fakeDB(notes) };
  const res = await worker.fetch(post({ message: "hello" }), env);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("access-control-allow-origin"), "https://praveenganapathy.github.io");
  const list = await (await worker.fetch(new Request("https://board.example/notes"), env)).json();
  assert.deepEqual(list.map((n) => n.message), ["hello", "old"]);
});

test("refuses notes once 10 arrived in the last minute, and refuses bad JSON", async () => {
  assert.equal((await worker.fetch(post({ message: "one more" }), { DB: fakeDB([], 10) })).status, 429);
  const broken = new Request("https://board.example/notes", { method: "POST", body: "{not json" });
  assert.equal((await worker.fetch(broken, { DB: fakeDB([]) })).status, 400);
});

test("answers the browser's CORS pre-check without a body", async () => {
  const res = await worker.fetch(new Request("https://board.example/notes", { method: "OPTIONS", headers: { origin: "http://127.0.0.1:8765" } }), { DB: fakeDB([]) });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "http://127.0.0.1:8765");
});

test("the list size defaults to 40 and is kept between 1 and 200", async () => {
  const binds = [];
  const env = { DB: fakeDB([], 0, binds) };
  for (const q of ["", "?limit=200", "?limit=5000", "?limit=0", "?limit=abc", "?limit=-3"]) await worker.fetch(new Request(`https://board.example/notes${q}`), env);
  assert.deepEqual(binds.map((b) => b[0]), [40, 200, 200, 40, 40, 1]);
});
