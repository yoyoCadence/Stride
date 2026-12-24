import test from "node:test";
import assert from "node:assert/strict";

// A zone with daylight saving: the US switched to summer time on 2026-03-08 and back on 2026-11-01.
process.env.TZ = "America/New_York";
const { addDays, getWeekKey, isWithinLastNDays } = await import("@/lib/date");

test("isWithinLastNDays: 視窗天數不受日光節約時間影響", () => {
  // the week ending 2026-03-09 spans the spring change (one 23-hour day)
  assert.equal(isWithinLastNDays("2026-03-03", 7, "2026-03-09"), true);
  assert.equal(isWithinLastNDays("2026-03-02", 7, "2026-03-09"), false);
  // the week ending 2026-11-07 spans the autumn change (one 25-hour day)
  assert.equal(isWithinLastNDays("2026-11-01", 7, "2026-11-08"), false);
  assert.equal(isWithinLastNDays("2026-11-02", 7, "2026-11-08"), true);
  // same day counts, a future day does not
  assert.equal(isWithinLastNDays("2026-03-09", 7, "2026-03-09"), true);
  assert.equal(isWithinLastNDays("2026-03-10", 7, "2026-03-09"), false);
});

test("addDays 與 getWeekKey: 跨日光節約時間仍是日曆日", () => {
  assert.equal(addDays("2026-03-07", 2), "2026-03-09");
  assert.equal(addDays("2026-11-01", -1), "2026-10-31");
  assert.equal(getWeekKey("2026-03-08"), "2026-03-02");   // Sunday belongs to the week starting Monday
  assert.equal(getWeekKey("2026-03-09"), "2026-03-09");
});
