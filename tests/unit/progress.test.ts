import test from "node:test";
import assert from "node:assert/strict";

// Session dates are read in local time; pin the zone so the calendar days below are exact.
process.env.TZ = "Asia/Taipei";
const { buildSessionForInstantTask, createInitialState, deriveCurrentEnergy, deriveTodayMetrics, deriveUserProgress, deriveWeeklyBonusXP } =
  await import("@/lib/engine");
const { B_DAILY_XP_CAP, SAME_TASK_DAILY_XP_LIMIT, WEEKLY_CONSISTENCY_BONUS_XP } = await import("@/lib/constants");
const { xpRequired } = await import("@/lib/formulas");
const { getTodayIso } = await import("@/lib/date");
import type { AppState, Task, TaskSession, TaskSnapshot } from "@/lib/types";

let nextId = 0;

function snapshot(overrides: Partial<TaskSnapshot> = {}): TaskSnapshot {
  return {
    name: "寫作",
    category: "focus",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.2,
    hasDeliverable: true,
    ...overrides,
  };
}

/** A session that ended at noon (Taipei) on `date`. */
function session(date: string, overrides: Partial<TaskSession> = {}, snap: Partial<TaskSnapshot> = {}): TaskSession {
  const end = `${date}T12:00:00+08:00`;
  return {
    id: `s-${++nextId}`,
    taskId: "task-a",
    startTime: end,
    endTime: end,
    durationMinutes: 30,
    result: "completed",
    baseXP: 50,
    finalXP: 50,
    energyCost: 0,
    energyGain: 0,
    streakMultiplier: 1,
    createdAt: end,
    taskSnapshot: snapshot(snap),
    ...overrides,
  };
}

/** One completed A task worth 50 XP: enough for an effective day on its own. */
const effectiveDay = (date: string) => session(date);

function state(sessions: TaskSession[], extra: Partial<AppState> = {}): AppState {
  return { ...createInitialState(), sessions, ...extra };
}

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-a",
    name: "寫作",
    category: "instant",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.2,
    minEffectiveMinutes: 0,
    cooldownMinutes: 0,
    dailyXpCap: 200,
    requiresReasonIfS: false,
    reason: "",
    successCriteria: "",
    hasDeliverable: true,
    defaultDurationMinutes: 15,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

test("有效日：需要 50 productive XP、至少一個完成的 S/A 任務，且娛樂不超過 120 分鐘", () => {
  const day = "2026-12-07";
  const effective = (sessions: TaskSession[]) => deriveUserProgress(state(sessions)).lastEffectiveDate === day;

  assert.equal(effective([session(day)]), true);
  // 50 XP from a B task alone has no completed S/A task
  assert.equal(effective([session(day, {}, { value: "B" })]), false);
  // a partial A session counts toward XP but not as a completed S/A task
  assert.equal(effective([session(day, { result: "partial" }), session(day, {}, { value: "B" })]), false);
  assert.equal(effective([session(day, { finalXP: 49 })]), false);
  // entertainment: 120 minutes is still fine, 121 is not
  const play = (minutes: number) => session(day, { durationMinutes: minutes, finalXP: 0 }, { impactType: "entertainment", value: "D" });
  assert.equal(effective([session(day), play(120)]), true);
  assert.equal(effective([session(day), play(121)]), false);
  // XP from recovery or entertainment is not productive
  assert.equal(effective([session(day, { finalXP: 10 }), session(day, { finalXP: 40 }, { impactType: "recovery" })]), false);
});

test("週獎勵：同一週（週一到週日）有 5 個有效日才加，跨週不合併", () => {
  // 2026-12-07 is a Monday
  const monToFri = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];
  assert.equal(deriveWeeklyBonusXP(state(monToFri.map(effectiveDay))), WEEKLY_CONSISTENCY_BONUS_XP);
  assert.equal(deriveWeeklyBonusXP(state(monToFri.slice(0, 4).map(effectiveDay))), 0);
  // five days in a row, but Thu–Sun fall in one week and Monday in the next
  const acrossWeeks = ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"];
  assert.equal(deriveWeeklyBonusXP(state(acrossWeeks.map(effectiveDay))), 0);
  // two full weeks earn the bonus twice, and seven days in one week still earn it once
  const twoWeeks = [...monToFri, "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"];
  assert.equal(deriveWeeklyBonusXP(state(twoWeeks.map(effectiveDay))), 2 * WEEKLY_CONSISTENCY_BONUS_XP);
  const wholeWeek = [...monToFri, "2026-12-12", "2026-12-13"];
  assert.equal(deriveWeeklyBonusXP(state(wholeWeek.map(effectiveDay))), WEEKLY_CONSISTENCY_BONUS_XP);
});

test("streak：每個有效日加 1，有紀錄但未達標的日子扣 2，不會低於 0", () => {
  const days = ["2026-12-07", "2026-12-08", "2026-12-09"];
  assert.equal(deriveUserProgress(state(days.map(effectiveDay))).streakDays, 3);
  const missed = session("2026-12-10", { finalXP: 10 });
  assert.equal(deriveUserProgress(state([...days.map(effectiveDay), missed])).streakDays, 1);
  const twoMissed = [missed, session("2026-12-11", { finalXP: 10 })];
  assert.equal(deriveUserProgress(state([...days.map(effectiveDay), ...twoMissed])).streakDays, 0);
  // the order sessions are stored in does not matter
  assert.equal(deriveUserProgress(state([missed, ...days.map(effectiveDay).reverse()])).streakDays, 1);
});

test("等級：總 XP（含週獎勵）剛好等於門檻時升級，剩餘 XP 歸零", () => {
  const exact = deriveUserProgress(state([session("2026-12-07", { finalXP: xpRequired(1) })]));
  assert.deepEqual([exact.currentLevel, exact.currentLevelXP], [2, 0]);
  const short = deriveUserProgress(state([session("2026-12-07", { finalXP: xpRequired(1) - 1 })]));
  assert.deepEqual([short.currentLevel, short.currentLevelXP], [1, xpRequired(1) - 1]);
  // five effective days of 50 XP = 250, plus the weekly bonus
  const week = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"].map(effectiveDay);
  const progress = deriveUserProgress(state(week));
  assert.equal(progress.totalXP, 250 + WEEKLY_CONSISTENCY_BONUS_XP);
  assert.equal(progress.currentLevel, 3);
  assert.equal(progress.currentLevelXP, 250 + WEEKLY_CONSISTENCY_BONUS_XP - xpRequired(1) - xpRequired(2));
});

test("Energy：今天的早晨狀態加上今天的恢復與消耗，限制在 0 到 100", () => {
  const today = getTodayIso();
  const checkIn = (morningState: "good" | "normal" | "tired") => ({
    dailyCheckIns: [{ date: today, morningState, createdAt: `${today}T08:00:00+08:00` }],
  });
  const todaySession = (gain: number, cost: number) => session(today, { energyGain: gain, energyCost: cost });

  assert.equal(deriveCurrentEnergy(state([])).currentEnergy, 90);              // no check-in: normal
  assert.equal(deriveCurrentEnergy(state([todaySession(30, 10)], checkIn("tired"))).currentEnergy, 95);
  assert.equal(deriveCurrentEnergy(state([todaySession(30, 0)], checkIn("good"))).currentEnergy, 100);
  assert.equal(deriveCurrentEnergy(state([todaySession(0, 200)], checkIn("good"))).currentEnergy, 0);
  // yesterday's sessions do not count today
  const yesterday = session("2020-01-01", { energyCost: 50 });
  assert.equal(deriveCurrentEnergy(state([yesterday], checkIn("good"))).currentEnergy, 100);
  assert.equal(deriveTodayMetrics(state([yesterday])).totalXP, 0);
});

test("同一任務每天最多 3 次給 XP；沒拿到 XP 的紀錄不算次數", () => {
  const today = getTodayIso();
  const done = (finalXP: number) => session(today, { finalXP });
  const earned = Array.from({ length: SAME_TASK_DAILY_XP_LIMIT }, () => done(10));
  assert.equal(buildSessionForInstantTask(state(earned), task()).finalXP, 0);
  const withZero = [...earned.slice(1), done(0), done(0)];
  assert.ok(buildSessionForInstantTask(state(withZero), task()).finalXP > 0);
  // another task is not affected
  assert.ok(buildSessionForInstantTask(state(earned), task({ id: "task-b" })).finalXP > 0);
});

test("B 任務每天合計最多 100 XP，A 任務不受這個上限影響", () => {
  const today = getTodayIso();
  const bTask = task({ id: "task-b", value: "B", difficulty: 1.0, resistance: 1.4 });
  const bEarlier = session(today, { taskId: "task-other", finalXP: B_DAILY_XP_CAP - 10 }, { value: "B" });
  const next = buildSessionForInstantTask(state([bEarlier]), bTask);
  assert.equal(next.finalXP, 10);
  const full = session(today, { taskId: "task-other", finalXP: B_DAILY_XP_CAP }, { value: "B" });
  assert.equal(buildSessionForInstantTask(state([full]), bTask).finalXP, 0);
  assert.ok(buildSessionForInstantTask(state([full]), task()).finalXP > 0);
});
