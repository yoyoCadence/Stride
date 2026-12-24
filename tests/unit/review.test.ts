import test from "node:test";
import assert from "node:assert/strict";

// Session dates are read in local time; pin the zone so the calendar days below are exact.
process.env.TZ = "Asia/Taipei";
const { createInitialState, deriveWeeklyReview, getCooldownRemainingMinutes, getValueConfidence, updateTask } =
  await import("@/lib/engine");
const { addDays, getTodayIso } = await import("@/lib/date");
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

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-a",
    name: "寫作",
    category: "focus",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.0,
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

function state(sessions: TaskSession[], tasks: Task[] = []): AppState {
  return { ...createInitialState(), tasks, sessions };
}

const TODAY = "2026-12-20";

test("價值可信度：B 任務與沒有疑點的 A 任務不列出", () => {
  assert.equal(getValueConfidence(task({ value: "B" }), [session(TODAY, { durationMinutes: 3 })], TODAY), null);
  assert.equal(getValueConfidence(task(), [session(TODAY)], TODAY), null);
});

test("價值可信度：短時長、本週超過 10 次、S 沒完成、非 growth 的 S 各扣 20 分", () => {
  const short = getValueConfidence(task(), [session(TODAY, { durationMinutes: 5 })], TODAY)!;
  assert.deepEqual(short.reasons, ["平均時長低於 10 分鐘"]);
  assert.equal(short.score, 80);
  assert.equal(short.status, "可信");

  const many = Array.from({ length: 11 }, () => session(TODAY));
  assert.deepEqual(getValueConfidence(task(), many, TODAY)!.reasons, ["本週次數超過 10 次"]);
  // the 11th session eight days ago is outside the week
  assert.equal(getValueConfidence(task(), [...many.slice(0, 10), session(addDays(TODAY, -8))], TODAY), null);

  const sNoResult = getValueConfidence(task({ value: "S" }), [session(TODAY, { result: "partial" })], TODAY)!;
  assert.deepEqual(sNoResult.reasons, ["S 任務近 14 天沒有完成成果"]);
  // a completed S session 13 days ago still counts, 14 days ago does not
  assert.equal(getValueConfidence(task({ value: "S" }), [session(addDays(TODAY, -13))], TODAY), null);
  assert.ok(getValueConfidence(task({ value: "S" }), [session(addDays(TODAY, -14))], TODAY));

  const all = getValueConfidence(task({ value: "S", taskNature: "maintenance" }), [session(TODAY, { durationMinutes: 5, result: "partial" })], TODAY)!;
  assert.equal(all.reasons.length, 3);
  assert.equal(all.score, 40);
  assert.equal(all.status, "建議校準");
});

test("價值可信度：成功標準、高阻力與長時長加分，分數在 0–100 之間", () => {
  const bonus = getValueConfidence(
    task({ successCriteria: "交出一頁草稿", resistance: 1.2 }),
    Array.from({ length: 11 }, () => session(TODAY, { durationMinutes: 30 })),
    TODAY,
  )!;
  // 100 - 20 (11 times this week) + 10 + 5 + 10 = 105, capped at 100
  assert.equal(bonus.score, 100);
  const mid = getValueConfidence(task({ value: "S", taskNature: "maintenance" }), [session(TODAY, { durationMinutes: 5 })], TODAY)!;
  // 100 - 20 (short) - 20 (non-growth S) = 60
  assert.equal(mid.score, 60);
  assert.equal(mid.status, "需留意");
});

test("冷卻時間：依最後一次結束算剩餘分鐘，讀不到時間時視為沒有冷卻", () => {
  const t = task({ cooldownMinutes: 60 });
  const end = (iso: string) => session(TODAY, { endTime: iso });
  assert.equal(getCooldownRemainingMinutes(task(), [end("2026-12-20T10:00:00+08:00")], "2026-12-20T10:10:00+08:00"), 0);
  assert.equal(getCooldownRemainingMinutes(t, [], "2026-12-20T10:10:00+08:00"), 0);
  assert.equal(
    getCooldownRemainingMinutes(t, [end("2026-12-20T09:00:00+08:00"), end("2026-12-20T10:00:00+08:00")], "2026-12-20T10:10:00+08:00"),
    50,
  );
  assert.equal(getCooldownRemainingMinutes(t, [end("2026-12-20T08:00:00+08:00")], "2026-12-20T10:10:00+08:00"), 0);
  assert.equal(getCooldownRemainingMinutes(t, [end("not a time")], "2026-12-20T10:10:00+08:00"), 0);
});

test("週回顧：只算最近 7 天，分出價值、恢復、娛樂與最常做的任務", () => {
  const today = getTodayIso();
  const old = addDays(today, -7);
  const review = deriveWeeklyReview(state([
    session(today, { finalXP: 60 }),
    session(addDays(today, -6), { finalXP: 40 }, { value: "S" }),
    session(today, { taskId: "task-b", finalXP: 20 }, { name: "整理", value: "B" }),
    session(today, { taskId: "rest", durationMinutes: 25, finalXP: 0 }, { name: "散步", impactType: "recovery", value: "D" }),
    session(today, { taskId: "game", durationMinutes: 45, finalXP: 0, result: "invalid" }, { name: "遊戲", impactType: "entertainment", value: "D" }),
    session(old, { finalXP: 999 }),
  ]));
  assert.equal(review.productiveXP, 120);
  assert.equal(review.totalXP, 120);
  assert.deepEqual(review.valueDistribution, { S: 1, A: 1, B: 1 });
  assert.equal(review.recoveryMinutes, 25);
  assert.equal(review.entertainmentMinutes, 45);
  assert.equal(review.invalidSessions, 1);
  assert.equal(review.topTasks[0]!.taskId, "task-a");
  assert.equal(review.topTasks[0]!.count, 2);
  assert.equal(review.topTasks.length, 4);
});

test("週回顧：需要校準的任務列在 calibrationTasks", () => {
  const today = getTodayIso();
  const review = deriveWeeklyReview(state([session(today, { durationMinutes: 5 })], [task(), task({ id: "task-b", value: "B" })]));
  assert.deepEqual(review.calibrationTasks.map((r) => r.taskId), ["task-a"]);
});

test("更新任務：保留 id 與建立時間，修剪文字並更新修改時間", () => {
  const before = task({ name: "舊名" });
  const { id, createdAt, updatedAt, ...input } = task({ name: "  新名  ", reason: " 原因 ", successCriteria: " 標準 " });
  const after = updateTask(before, input);
  assert.equal(after.id, before.id);
  assert.equal(after.createdAt, before.createdAt);
  assert.equal(after.name, "新名");
  assert.equal(after.reason, "原因");
  assert.equal(after.successCriteria, "標準");
  assert.notEqual(after.updatedAt, before.updatedAt);
  void id; void createdAt; void updatedAt;
});
