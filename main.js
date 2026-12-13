// Light and dark mode switch, project videos that play only while on screen, and the GitHub graph.
const root = document.documentElement;
document.querySelector(".theme").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {} // storage blocked: the switch still works, it just isn't remembered
});

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting && !e.target.dataset.paused) e.target.play().catch(() => {}); else e.target.pause();
});
document.querySelectorAll(".project video").forEach((v) => {
  if (!still) io.observe(v);
  // click, Enter or Space pauses or plays, so no video runs against the visitor's wishes
  const toggle = () => { if (v.paused) { delete v.dataset.paused; v.play().catch(() => {}); } else { v.dataset.paused = "1"; v.pause(); } };
  v.addEventListener("click", toggle);
  v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
});

// Years of experience: months from finished jobs (counted at build time) plus the current job up to this month.
const now = new Date();
document.querySelectorAll("[data-months]").forEach((el) => {
  const months = Number(el.dataset.months) + (el.dataset.from ? now.getFullYear() * 12 + now.getMonth() - Number(el.dataset.from) + 1 : 0);
  const years = `${Math.floor(months / 12)}+ years`;
  if (el.hasAttribute("data-years")) el.firstChild.textContent = `${years}, ${el.firstChild.textContent.replace(/ since \d{4}$/, "")}`;
  else el.textContent = `, ${years} of experience`;
});

// contributions.json is refreshed daily by .github/workflows/contributions.yml; the section stays hidden if it is missing.
fetch("contributions.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((gh) => {
  const section = document.getElementById("github");
  const when = new Date(gh.updated + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const note = section.querySelector("p");
  note.append(`${gh.total} contributions in the last year, `);
  const a = Object.assign(document.createElement("a"), { href: `https://github.com/${gh.user}`, target: "_blank", rel: "noopener", textContent: `@${gh.user}` });
  note.append(a, `. Last refreshed ${when}.`);
  const grid = section.querySelector(".contrib");
  grid.setAttribute("aria-label", `${gh.total} GitHub contributions in the last year`);
  for (let i = 0; i < gh.days[0].weekday; i++) grid.append(document.createElement("i"));
  for (const d of gh.days) {
    const cell = Object.assign(document.createElement("i"), { title: `${d.count} on ${d.date}` });
    cell.dataset.l = d.level;
    grid.append(cell);
  }
  section.hidden = false;
}).catch(() => {});

// Sticky-note wall: the "read the wall" button opens a corkboard of every note, with a blank note to write in.
// Notes come from the board's Cloudflare Worker (board/worker.js) and are shown as text, never as HTML.
// We ask before saving anything.
const env = window.ENV || {};
if (env.BOARD_URL) {
  const api = `${env.BOARD_URL.replace(/\/$/, "")}/notes`;
  const wallButton = document.querySelector(".wall-open");
  const wall = document.querySelector(".wall");
  const form = wall.querySelector(".sticky-new");
  const status = form.querySelector(".status");
  let notes = [];

  // Reactions: one of each emoji per note per browser (remembered in localStorage); the counts are shared.
  const EMOJI = { like: "👍", dislike: "👎", love: "❤️", laugh: "😂", fire: "🔥", wow: "😮" };
  const remembered = (key) => { try { return localStorage.getItem(key) === "1"; } catch { return false; } };
  const remember = (key) => { try { localStorage.setItem(key, "1"); } catch {} };
  const reactions = (n) => {
    const row = Object.assign(document.createElement("div"), { className: "reacts" });
    const draw = () => row.replaceChildren(...Object.entries(EMOJI).map(([name, emoji]) => {
      const count = (n.reactions || {})[name] || 0;
      const mine = remembered(`react:${n.id}:${name}`);
      const b = Object.assign(document.createElement("button"), { type: "button", disabled: mine || !n.id });
      b.setAttribute("aria-label", `${name}, ${count}`);
      b.setAttribute("aria-pressed", String(mine));
      b.append(Object.assign(document.createElement("span"), { className: "e", textContent: emoji }), Object.assign(document.createElement("span"), { className: "n", textContent: count || "" }));
      b.addEventListener("click", async () => {
        b.disabled = true;
        const res = await fetch(`${api}/${n.id}/react`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ emoji: name }) }).catch(() => null);
        if (!res || !res.ok) { b.disabled = false; b.title = ((res && (await res.json().catch(() => ({}))).error) || "Couldn't save that. Try again in a minute."); return; }
        n.reactions = await res.json();
        remember(`react:${n.id}:${name}`);
        draw();
        row.querySelector(`[aria-label^="${name},"]`).focus();
      });
      return b;
    }));
    draw();
    return row;
  };
  const sticky = (n) => {
    const el = Object.assign(document.createElement("figure"), { className: "sticky" });
    el.style.setProperty("--r", `${(n.id * 37) % 7 - 3}deg`); // a slightly different tilt per note, the same on every visit
    el.append(Object.assign(document.createElement("blockquote"), { textContent: n.message }));
    if (n.name) el.append(Object.assign(document.createElement("figcaption"), { textContent: `– ${n.name}` }));
    el.append(reactions(n));
    return el;
  };
  const showCount = () => { wallButton.querySelector(".wall-count").textContent = `${notes.length}${notes.length === 200 ? "+" : ""} note${notes.length === 1 ? "" : "s"}`; };

  wallButton.addEventListener("click", () => {
    wall.querySelectorAll("figure").forEach((el) => el.remove());
    form.after(...notes.map(sticky));
    wall.showModal();
  });
  wall.querySelector(".wall-close").addEventListener("click", () => wall.close());
  wall.addEventListener("click", (e) => { if (e.target === wall) wall.close(); }); // a click on the dark backdrop closes it

  fetch(`${api}?limit=200`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((list) => { notes = list; showCount(); wallButton.hidden = false; })
    .catch(() => {});

  const ask = (on) => { form.classList.toggle("asking", on); form.querySelector(on ? "[data-yes]" : "textarea").focus(); };
  form.addEventListener("submit", (e) => { e.preventDefault(); if (form.elements.message.value.trim()) { status.textContent = ""; ask(true); } });
  form.querySelector("[data-no]").addEventListener("click", () => { form.reset(); ask(false); status.textContent = "No problem, nothing was saved."; });
  form.querySelector("[data-yes]").addEventListener("click", async () => {
    status.textContent = "Pinning…";
    const body = JSON.stringify({ message: form.elements.message.value, name: form.elements.author.value });
    const res = await fetch(api, { method: "POST", headers: { "content-type": "application/json" }, body }).catch(() => null);
    const data = res && (await res.json().catch(() => ({})));
    ask(false);
    if (!res || !res.ok) { status.textContent = (data && data.error) || "Couldn't pin it. Try again in a minute."; return; }
    notes.unshift(data);
    showCount();
    form.after(sticky(data));
    form.reset();
    status.textContent = "Pinned! Thanks for stopping by.";
  });
}
