// Saves the last year of GitHub contributions to contributions.json; main.js draws it in the browser.
// Run: node tools/contributions.mjs  (the daily workflow does this for you)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Each day is a <td id="contribution-day-component-WEEKDAY-WEEK" data-date data-level>; its count is in a <tool-tip for=id>.
export function parse(html) {
  const counts = {};
  for (const m of html.matchAll(/for="(contribution-day-component-\d+-\d+)"[^>]*>(\d+|No) contributions?/g)) counts[m[1]] = m[2] === "No" ? 0 : Number(m[2]);
  const days = [];
  for (const m of html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const td = m[0];
    const id = td.match(/id="([^"]+)"/)[1];
    days.push({ date: td.match(/data-date="([^"]+)"/)[1], level: Number(td.match(/data-level="(\d)"/)[1]), count: counts[id] ?? 0, weekday: Number(id.match(/-(\d+)-\d+$/)[1]) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const total = days.reduce((n, d) => n + d.count, 0);
  // Coloured days but no counts means GitHub reworded its tooltips; refuse rather than show "0 contributions".
  if (total === 0 && days.some((d) => d.level > 0)) throw new Error("Found active days but no counts; the tooltip wording may have changed");
  return { total, days };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const user = "PraveenGanapathy";
  const res = await fetch(`https://github.com/users/${user}/contributions`);
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const { total, days } = parse(await res.text());
  // GitHub changed its page if this fails; better to keep the old file than save an empty graph.
  if (days.length < 300) throw new Error(`Only found ${days.length} days; the page layout may have changed`);
  writeFileSync(new URL("../contributions.json", import.meta.url), JSON.stringify({ user, updated: new Date().toISOString().slice(0, 10), total, days }) + "\n");
  console.log(`contributions.json: ${total} contributions over ${days.length} days`);
}
