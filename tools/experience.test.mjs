// Run: node --test tools/experience.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { experienceMonths, month } from "./experience.mjs";

test("overlapping jobs count once, and a running job is returned as its start", () => {
  // Jan–Jun 2020 and Apr–Sep 2020 overlap: Jan–Sep is 9 months. Then a current job from Mar 2021.
  const r = experienceMonths(["Apr 2020 – Sep 2020", "Jan 2020 – Jun 2020", "Mar 2021 – Present"]);
  assert.deepEqual(r, { closed: 9, current: month("Mar 2021") });
});

test("a job inside another adds nothing", () => {
  assert.equal(experienceMonths(["Jan 2020 – Dec 2020", "Mar 2020 – Apr 2020"]).closed, 12);
});

test("dates it cannot read stop the build instead of showing NaN", () => {
  for (const bad of ["Sept 2026 – Present", "Summer 2026 – Present", "2026 – Present", "Feb 2020 – sometime"]) {
    assert.throws(() => experienceMonths([bad]), /Can't read the date/, bad);
  }
});
