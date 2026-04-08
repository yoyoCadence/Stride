import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSessionForFocusTask,
  buildSessionForInstantTask,
  createInitialState,
  createTask,
  deriveTodayMetrics,
  ensureTodayCheckIn,
} from "@/lib/engine";

test("關鍵流程：建立任務 -> instant 完成 -> focus 完成 -> 今日指標更新", () => {
  const base = ensureTodayCheckIn(createInitialState(), "normal");

  const instantTask = createTask({
    name: "讀書 10 分鐘",
    category: "instant",
    impactType: "task",
    taskNature: "maintenance",
    value: "B",
    difficulty: 0.4,
    resistance: 1.0,
    minEffectiveMinutes: 5,
    cooldownMinutes: 0,
    dailyXpCap: 50,
    requiresReasonIfS: false,
    reason: "",
    successCriteria: "",
    hasDeliverable: false,
    defaultDurationMinutes: 10,
  });

  const focusTask = createTask({
    name: "深度寫作",
    category: "focus",
    impactType: "task",
    taskNature: "growth",
    value: "A",
    difficulty: 0.7,
    resistance: 1.2,
    minEffectiveMinutes: 15,
    cooldownMinutes: 0,
    dailyXpCap: 120,
    requiresReasonIfS: false,
    reason: "",
    successCriteria: "完成草稿",
    hasDeliverable: true,
    defaultDurationMinutes: 30,
  });

  const withTasks = { ...base, tasks: [...base.tasks, instantTask, focusTask] };
  const instantSession = buildSessionForInstantTask(withTasks, instantTask);
  const focusSession = buildSessionForFocusTask(
    withTasks,
    focusTask,
    "2026-04-08T08:00:00.000Z",
    "2026-04-08T08:30:00.000Z",
    "completed",
  );

  const finalState = {
    ...withTasks,
    sessions: [...withTasks.sessions, instantSession, focusSession],
  };
  const todayMetrics = deriveTodayMetrics(finalState);

  assert.ok(instantSession.finalXP > 0);
  assert.ok(focusSession.finalXP > 0);
  assert.ok(todayMetrics.totalXP >= instantSession.finalXP + focusSession.finalXP);
  assert.equal(todayMetrics.invalidSessions, 0);
});
