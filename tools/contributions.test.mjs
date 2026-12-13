// Run: node --test tools/contributions.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "./contributions.mjs";

// Trimmed from GitHub's real calendar markup: two days, one with work, plus their tooltips.
const day = (id, date, level) => `<td tabindex="0" style="width: 11px" data-date="${date}" id="contribution-day-component-${id}" data-level="${level}" role="gridcell" class="ContributionCalendar-day">`;
const tip = (id, text) => `<tool-tip id="t-${id}" for="contribution-day-component-${id}" popover="manual" class="sr-only">${text}</tool-tip>`;

test("counts each day from its tooltip and sorts by date", () => {
  const html = day("1-0", "2026-05-04", 2) + day("0-0", "2026-05-03", 0) + tip("0-0", "No contributions on May 3rd.") + tip("1-0", "17 contributions on May 4th.");
  const { total, days } = parse(html);
  assert.equal(total, 17);
  assert.deepEqual(days.map((d) => [d.date, d.count, d.weekday]), [["2026-05-03", 0, 0], ["2026-05-04", 17, 1]]);
});

test("refuses coloured days that have no readable counts", () => {
  assert.throws(() => parse(day("0-0", "2026-05-03", 3) + tip("0-0", "Seventeen things happened.")));
});
