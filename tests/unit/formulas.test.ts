import test from "node:test";
import assert from "node:assert/strict";
import { calculateBaseXP, calculateEnergyGain, calculateFinalXP, getStreakMultiplier } from "@/lib/formulas";
import { Task } from "@/lib/types";

const baseTask: Task = {
  id: "task-1",
  name: "深度學習",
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
  successCriteria: "完成一頁筆記",
  hasDeliverable: true,
  defaultDurationMinutes: 30,
  createdAt: "2026-04-08T00:00:00.000Z",
  updatedAt: "2026-04-08T00:00:00.000Z",
};

test("calculateBaseXP: D 級或非 task 不給 XP", () => {
  assert.equal(calculateBaseXP({ ...baseTask, value: "D" }), 0);
  assert.equal(calculateBaseXP({ ...baseTask, impactType: "recovery" }), 0);
});

test("calculateFinalXP: 正確套用結果倍率與 streak", () => {
  assert.equal(calculateFinalXP(37, "completed", 1.08), 40);
  assert.equal(calculateFinalXP(37, "partial", 1), 22);
  assert.equal(calculateFinalXP(37, "invalid", 1.12), 0);
});

test("calculateEnergyGain: 娛樂在閾值後有遞減", () => {
  const normal = calculateEnergyGain(30, "entertainment", 20);
  const diminished = calculateEnergyGain(30, "entertainment", 80);
  assert.ok(diminished < normal);
});

test("getStreakMultiplier: 每 5 天加成且有上限", () => {
  assert.equal(getStreakMultiplier(0), 1);
  assert.equal(getStreakMultiplier(9), 1.02);
  assert.equal(getStreakMultiplier(30), 1.12);
  assert.equal(getStreakMultiplier(200), 1.12);
});
