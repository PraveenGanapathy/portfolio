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
