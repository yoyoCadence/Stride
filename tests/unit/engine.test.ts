import test from "node:test";
import assert from "node:assert/strict";
import { buildSessionForFocusTask, buildSessionForInstantTask, createInitialState, createTask, validateTaskInput } from "@/lib/engine";
import { CreateTaskInput, Task } from "@/lib/types";

function makeInput(overrides: Partial<CreateTaskInput> = {}): CreateTaskInput {
  return {
    name: "寫作",
    category: "focus",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.2,
    minEffectiveMinutes: 15,
    cooldownMinutes: 30,
    dailyXpCap: 80,
    requiresReasonIfS: false,
    reason: "",
    successCriteria: "",
    hasDeliverable: true,
    defaultDurationMinutes: 30,
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  const now = "2026-04-08T00:00:00.000Z";
  return {
    id: "task-1",
    name: "寫作",
    category: "focus",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.2,
    minEffectiveMinutes: 15,
    cooldownMinutes: 30,
    dailyXpCap: 80,
    requiresReasonIfS: false,
    reason: "",
    successCriteria: "",
    hasDeliverable: true,
    defaultDurationMinutes: 30,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

test("validateTaskInput: S 任務必填欄位與數值邊界", () => {
  const errors = validateTaskInput(
    makeInput({
      value: "S",
      reason: "",
      successCriteria: "",
      defaultDurationMinutes: 999,
      minEffectiveMinutes: 50,
      dailyXpCap: 999,
    }),
    [],
  );

  assert.ok(errors.some((message) => message.includes("S 任務必須填寫原因")));
  assert.ok(errors.some((message) => message.includes("S 任務必須填寫成功標準")));
  assert.ok(errors.some((message) => message.includes("預設時長需介於")));
  assert.ok(errors.some((message) => message.includes("每日 XP 上限必須介於")));
});

test("validateTaskInput: 升級為 S 時會套用每日上限", () => {
  const today = new Date().toISOString().slice(0, 10);
  const existing: Task[] = [
    makeTask({
      id: "s-1",
      value: "S",
      createdAt: `${today}T01:00:00.000Z`,
      updatedAt: `${today}T01:00:00.000Z`,
    }),
    makeTask({
      id: "s-2",
      value: "S",
      createdAt: `${today}T02:00:00.000Z`,
      updatedAt: `${today}T02:00:00.000Z`,
    }),
    makeTask({
      id: "edit-target",
      value: "B",
      createdAt: `${today}T00:30:00.000Z`,
      updatedAt: `${today}T00:30:00.000Z`,
    }),
  ];

  const errors = validateTaskInput(
    makeInput({
      value: "S",
      reason: "高槓桿任務",
      successCriteria: "完成一篇文章",
    }),
    existing,
    "edit-target",
  );
  assert.ok(errors.some((message) => message.includes("今日新增或升級為 S 的任務已達上限")));
});

test("buildSessionForFocusTask: endTime 早於 startTime 時自動判 invalid", () => {
  const state = createInitialState();
  const task = createTask(
    makeInput({
      value: "A",
      minEffectiveMinutes: 10,
      successCriteria: "完成摘要",
    }),
  );
  const session = buildSessionForFocusTask(
    state,
    task,
    "2026-04-08T10:00:00.000Z",
    "2026-04-08T09:50:00.000Z",
    "completed",
  );
  assert.equal(session.result, "invalid");
  assert.equal(session.durationMinutes, 0);
  assert.equal(session.endTime, session.startTime);
  assert.equal(session.finalXP, 0);
});

test("dailyXpCap: the cap is for the whole day, across sessions of the same task", () => {
  const state = createInitialState();
  const probe = makeTask({ id: "cap-probe", category: "instant", dailyXpCap: 10_000 });
  const full = buildSessionForInstantTask(state, probe).finalXP;
  assert.ok(full > 1, "fixture task earns XP");

  const cap = full + Math.floor(full / 2);
  const task = makeTask({ id: "cap-task", category: "instant", dailyXpCap: cap });
  const first = buildSessionForInstantTask(state, task);
  assert.equal(first.finalXP, full);
  const afterOne = { ...state, sessions: [first] };
  const second = buildSessionForInstantTask(afterOne, task);
  assert.equal(second.finalXP, cap - full);          // only what is left of today's cap
  const afterTwo = { ...state, sessions: [first, second] };
  assert.equal(buildSessionForInstantTask(afterTwo, task).finalXP, 0);

  // a focus session of the same task draws on the same daily cap
  const focusTask = { ...task, category: "focus" as const };
  const end = new Date().toISOString();
  const start = new Date(Date.now() - 60 * 60_000).toISOString();
  assert.equal(buildSessionForFocusTask(afterTwo, focusTask, start, end, "completed").finalXP, 0);
  // another task is not affected
  const other = makeTask({ id: "other", category: "instant", dailyXpCap: cap });
  assert.equal(buildSessionForInstantTask(afterTwo, other).finalXP, full);
});
