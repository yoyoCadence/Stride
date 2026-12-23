import {
  APP_STATE_VERSION,
  B_DAILY_XP_CAP,
  DAILY_S_LIMIT,
  EFFECTIVE_DAY_MIN_PRODUCTIVE_XP,
  ENTERTAINMENT_STREAK_LIMIT_MINUTES,
  MAX_ENERGY,
  SAME_TASK_DAILY_XP_LIMIT,
  TASK_COOLDOWN_MINUTES_MAX,
  TASK_DAILY_XP_CAP_MAX,
  TASK_DAILY_XP_CAP_MIN,
  TASK_DEFAULT_DURATION_MINUTES_MAX,
  TASK_DEFAULT_DURATION_MINUTES_MIN,
  TASK_NATURE_VALUE_LIMITS,
  WEEKLY_CONSISTENCY_BONUS_XP,
  WEEKLY_S_LIMIT,
} from "@/lib/constants";
import { addDays, getDateFromDateTime, getTodayIso, getWeekKey, isWithinLastNDays } from "@/lib/date";
import {
  calculateBaseXP,
  calculateEnergyGain,
  calculateFinalXP,
  calculateTaskEnergyCost,
  clampEnergy,
  getMorningEnergy,
  getStreakMultiplier,
  xpRequired,
} from "@/lib/formulas";
import { DEFAULT_TASK_TEMPLATES } from "@/lib/templates";
import {
  AppState,
  CreateTaskInput,
  DailyCheckIn,
  DailyMetrics,
  Task,
  TaskSession,
  TaskSnapshot,
  UserEnergy,
  UserProgress,
  ValueConfidenceReport,
  WeeklyReview,
} from "@/lib/types";

export function createInitialState(): AppState {
  return {
    version: APP_STATE_VERSION,
    tasks: DEFAULT_TASK_TEMPLATES,
    sessions: [],
    dailyCheckIns: [],
    activeFocusSession: null,
  };
}

export function ensureTodayCheckIn(
  state: AppState,
  morningState: DailyCheckIn["morningState"] = "normal",
): AppState {
  const today = getTodayIso();
  if (state.dailyCheckIns.some((entry) => entry.date === today)) {
    return state;
  }

  return {
    ...state,
    dailyCheckIns: [
      ...state.dailyCheckIns,
      {
        date: today,
        morningState,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function validateTaskInput(
  input: CreateTaskInput,
  existingTasks: Task[],
  editingTaskId?: string,
): string[] {
  const errors: string[] = [];
  const allowedValues = TASK_NATURE_VALUE_LIMITS[input.taskNature];
  const editingTask = editingTaskId
    ? existingTasks.find((task) => task.id === editingTaskId)
    : undefined;

  if (!input.name.trim()) {
    errors.push("請輸入任務名稱。");
  }

  if (!allowedValues.includes(input.value)) {
    errors.push("目前任務性質不允許這個價值等級。");
  }

  if (input.impactType === "entertainment" && input.value !== "D") {
    errors.push("娛樂任務固定為 D。");
  }

  if (input.value === "S" && input.taskNature !== "growth") {
    errors.push("S 任務必須屬於 growth。");
  }

  if (input.value === "S" && !input.reason.trim()) {
    errors.push("S 任務必須填寫原因。");
  }

  if (input.value === "S" && !input.successCriteria.trim()) {
    errors.push("S 任務必須填寫成功標準。");
  }

  if (
    input.defaultDurationMinutes < TASK_DEFAULT_DURATION_MINUTES_MIN ||
    input.defaultDurationMinutes > TASK_DEFAULT_DURATION_MINUTES_MAX
  ) {
    errors.push(
      `預設時長需介於 ${TASK_DEFAULT_DURATION_MINUTES_MIN} 到 ${TASK_DEFAULT_DURATION_MINUTES_MAX} 分鐘。`,
    );
  }

  if (input.minEffectiveMinutes < 0 || input.minEffectiveMinutes > input.defaultDurationMinutes) {
    errors.push("最低有效分鐘必須介於 0 到預設時長之間。");
  }

  if (input.cooldownMinutes < 0 || input.cooldownMinutes > TASK_COOLDOWN_MINUTES_MAX) {
    errors.push(`冷卻分鐘必須介於 0 到 ${TASK_COOLDOWN_MINUTES_MAX} 分鐘。`);
  }

  if (input.dailyXpCap < TASK_DAILY_XP_CAP_MIN || input.dailyXpCap > TASK_DAILY_XP_CAP_MAX) {
    errors.push(`每日 XP 上限必須介於 ${TASK_DAILY_XP_CAP_MIN} 到 ${TASK_DAILY_XP_CAP_MAX}。`);
  }

  const targetDate = getTodayIso();
  const sTaskActionsToday = existingTasks.filter(
    (task) =>
      task.value === "S" &&
      task.id !== editingTaskId &&
      (getDateFromDateTime(task.createdAt) === targetDate ||
        (task.updatedAt !== task.createdAt && getDateFromDateTime(task.updatedAt) === targetDate)),
  ).length;
  const sTaskActionsThisWeek = existingTasks.filter(
    (task) =>
      task.value === "S" &&
      task.id !== editingTaskId &&
      (getWeekKey(getDateFromDateTime(task.createdAt)) === getWeekKey(targetDate) ||
        (task.updatedAt !== task.createdAt &&
          getWeekKey(getDateFromDateTime(task.updatedAt)) === getWeekKey(targetDate))),
  ).length;
  const pendingSAction =
    input.value === "S" && (!editingTask || (editingTask && editingTask.value !== "S")) ? 1 : 0;
  const nextDailySCount = sTaskActionsToday + pendingSAction;
  const nextWeeklySCount = sTaskActionsThisWeek + pendingSAction;

  if (input.value === "S" && nextDailySCount > DAILY_S_LIMIT) {
    errors.push("今日新增或升級為 S 的任務已達上限。");
  }

  if (input.value === "S" && nextWeeklySCount > WEEKLY_S_LIMIT) {
    errors.push("本週新增或升級為 S 的任務已達上限。");
  }

  return errors;
}

function buildSnapshot(task: Task): TaskSnapshot {
  return {
    name: task.name,
    category: task.category,
    impactType: task.impactType,
    taskNature: task.taskNature,
    value: task.value,
    difficulty: task.difficulty,
    resistance: task.resistance,
    hasDeliverable: task.hasDeliverable,
    recoveryQuality: task.recoveryQuality,
  };
}

function getSessionsByDate(sessions: TaskSession[], date: string): TaskSession[] {
  return sessions.filter((session) => getDateFromDateTime(session.endTime) === date);
}

function getDailyBXP(sessions: TaskSession[], date: string): number {
  return getSessionsByDate(sessions, date)
    .filter((session) => session.taskSnapshot.value === "B")
    .reduce((sum, session) => sum + session.finalXP, 0);
}

function getDailyXpCountForTask(sessions: TaskSession[], taskId: string, date: string): number {
  return getSessionsByDate(sessions, date).filter(
    (session) => session.taskId === taskId && session.finalXP > 0,
  ).length;
}

/** XP a task has already earned on a date: its dailyXpCap is for the whole day, not each session. */
function getDailyXpForTask(sessions: TaskSession[], taskId: string, date: string): number {
  return getSessionsByDate(sessions, date)
    .filter((session) => session.taskId === taskId)
    .reduce((sum, session) => sum + session.finalXP, 0);
}

export function getCooldownRemainingMinutes(
  task: Task,
  sessions: TaskSession[],
  nowIso: string,
): number {
  if (!task.cooldownMinutes) {
    return 0;
  }

  const lastSession = [...sessions]
    .filter((session) => session.taskId === task.id)
    .sort((a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime())[0];

  if (!lastSession) {
    return 0;
  }

  const elapsed = Math.round(
    (new Date(nowIso).getTime() - new Date(lastSession.endTime).getTime()) / 60000,
  );
  return Math.max(0, task.cooldownMinutes - elapsed);
}

function getDailyMetricsMap(sessions: TaskSession[]): Record<string, DailyMetrics> {
  const map: Record<string, DailyMetrics> = {};

  for (const session of sessions) {
    const date = getDateFromDateTime(session.endTime);
    if (!map[date]) {
      map[date] = {
        date,
        productiveXP: 0,
        totalXP: 0,
        entertainmentMinutes: 0,
        recoveryMinutes: 0,
        invalidSessions: 0,
        completedASCount: 0,
        isEffectiveDay: false,
      };
    }

    const entry = map[date];
    entry.totalXP += session.finalXP;

    if (
      session.taskSnapshot.impactType === "task" &&
      ["S", "A", "B"].includes(session.taskSnapshot.value)
    ) {
      entry.productiveXP += session.finalXP;
    }

    if (session.taskSnapshot.impactType === "entertainment") {
      entry.entertainmentMinutes += session.durationMinutes;
    }

    if (session.taskSnapshot.impactType === "recovery") {
      entry.recoveryMinutes += session.durationMinutes;
    }

    if (session.result === "invalid") {
      entry.invalidSessions += 1;
    }

    if (
      session.result === "completed" &&
      ["S", "A"].includes(session.taskSnapshot.value) &&
      session.taskSnapshot.impactType === "task"
    ) {
      entry.completedASCount += 1;
    }
  }

  for (const entry of Object.values(map)) {
    entry.isEffectiveDay =
      entry.productiveXP >= EFFECTIVE_DAY_MIN_PRODUCTIVE_XP &&
      entry.completedASCount >= 1 &&
      entry.entertainmentMinutes <= ENTERTAINMENT_STREAK_LIMIT_MINUTES;
  }

  return map;
}

function getWeekBonusXP(metricsMap: Record<string, DailyMetrics>): number {
  const weekCounts = new Map<string, number>();
  for (const entry of Object.values(metricsMap)) {
    if (!entry.isEffectiveDay) {
      continue;
    }
    const weekKey = getWeekKey(entry.date);
    weekCounts.set(weekKey, (weekCounts.get(weekKey) ?? 0) + 1);
  }

  let bonus = 0;
  weekCounts.forEach((count) => {
    if (count >= 5) {
      bonus += WEEKLY_CONSISTENCY_BONUS_XP;
    }
  });

  return bonus;
}

export function deriveUserProgress(state: AppState): UserProgress {
  const metricsMap = getDailyMetricsMap(state.sessions);
  const baseXP = state.sessions.reduce((sum, session) => sum + session.finalXP, 0);
  const weeklyBonusXP = getWeekBonusXP(metricsMap);
  const totalXP = baseXP + weeklyBonusXP;
  const orderedDates = Object.keys(metricsMap).sort();
  let streakDays = 0;
  let lastEffectiveDate: string | null = null;

  for (const date of orderedDates) {
    const day = metricsMap[date];
    if (day.isEffectiveDay) {
      streakDays += 1;
      lastEffectiveDate = date;
    } else {
      streakDays = Math.max(0, streakDays - 2);
    }
  }

  let currentLevel = 1;
  let currentLevelXP = totalXP;
  while (currentLevelXP >= xpRequired(currentLevel)) {
    currentLevelXP -= xpRequired(currentLevel);
    currentLevel += 1;
  }

  return {
    currentLevel,
    currentLevelXP,
    totalXP,
    streakDays,
    lastEffectiveDate,
  };
}

export function deriveCurrentEnergy(state: AppState): UserEnergy {
  const today = getTodayIso();
  const todayCheckIn = state.dailyCheckIns.find((entry) => entry.date === today);
  const morningState = todayCheckIn?.morningState ?? "normal";
  const todaySessions = getSessionsByDate(state.sessions, today);
  const currentEnergy = clampEnergy(
    getMorningEnergy(morningState) +
      todaySessions.reduce((sum, session) => sum + session.energyGain - session.energyCost, 0),
  );

  return {
    currentEnergy,
    maxEnergy: MAX_ENERGY,
    lastResetDate: today,
    morningState,
  };
}

export function deriveTodayMetrics(state: AppState): DailyMetrics {
  const map = getDailyMetricsMap(state.sessions);
  return (
    map[getTodayIso()] ?? {
      date: getTodayIso(),
      productiveXP: 0,
      totalXP: 0,
      entertainmentMinutes: 0,
      recoveryMinutes: 0,
      invalidSessions: 0,
      completedASCount: 0,
      isEffectiveDay: false,
    }
  );
}

export function deriveWeeklyBonusXP(state: AppState): number {
  return getWeekBonusXP(getDailyMetricsMap(state.sessions));
}

export function deriveWeeklyReview(state: AppState): WeeklyReview {
  const today = getTodayIso();
  const dates = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const weeklySessions = state.sessions.filter((session) =>
    dates.includes(getDateFromDateTime(session.endTime)),
  );
  const metricsMap = getDailyMetricsMap(weeklySessions);
  const valueDistribution: WeeklyReview["valueDistribution"] = { S: 0, A: 0, B: 0 };
  const taskCount = new Map<string, { name: string; count: number }>();

  for (const session of weeklySessions) {
    if (["S", "A", "B"].includes(session.taskSnapshot.value)) {
      valueDistribution[session.taskSnapshot.value as "S" | "A" | "B"] += 1;
    }

    const current = taskCount.get(session.taskId) ?? {
      name: session.taskSnapshot.name,
      count: 0,
    };
    current.count += 1;
    taskCount.set(session.taskId, current);
  }

  return {
    productiveXP: weeklySessions
      .filter(
        (session) =>
          session.taskSnapshot.impactType === "task" &&
          ["S", "A", "B"].includes(session.taskSnapshot.value),
      )
      .reduce((sum, session) => sum + session.finalXP, 0),
    totalXP: weeklySessions.reduce((sum, session) => sum + session.finalXP, 0),
    effectiveDays: Object.values(metricsMap).filter((entry) => entry.isEffectiveDay).length,
    invalidSessions: weeklySessions.filter((session) => session.result === "invalid").length,
    valueDistribution,
    recoveryMinutes: weeklySessions
      .filter((session) => session.taskSnapshot.impactType === "recovery")
      .reduce((sum, session) => sum + session.durationMinutes, 0),
    entertainmentMinutes: weeklySessions
      .filter((session) => session.taskSnapshot.impactType === "entertainment")
      .reduce((sum, session) => sum + session.durationMinutes, 0),
    topTasks: [...taskCount.entries()]
      .map(([taskId, value]) => ({ taskId, name: value.name, count: value.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    calibrationTasks: state.tasks
      .map((task) => getValueConfidence(task, state.sessions, today))
      .filter((report) => report !== null),
  };
}

export function getValueConfidence(
  task: Task,
  sessions: TaskSession[],
  today = getTodayIso(),
): ValueConfidenceReport | null {
  const taskSessions = sessions.filter((session) => session.taskId === task.id);
  const avgDuration =
    taskSessions.length > 0
      ? taskSessions.reduce((sum, session) => sum + session.durationMinutes, 0) / taskSessions.length
      : 0;
  const weeklyCount = taskSessions.filter((session) =>
    isWithinLastNDays(getDateFromDateTime(session.endTime), 7, today),
  ).length;
  const completedLast14Days = taskSessions.some(
    (session) =>
      session.result === "completed" &&
      isWithinLastNDays(getDateFromDateTime(session.endTime), 14, today),
  );

  let score = 100;
  const reasons: string[] = [];

  if (avgDuration > 0 && avgDuration < 10) {
    score -= 20;
    reasons.push("平均時長低於 10 分鐘");
  }

  if (weeklyCount > 10) {
    score -= 20;
    reasons.push("本週次數超過 10 次");
  }

  if (task.value === "S" && !completedLast14Days) {
    score -= 20;
    reasons.push("S 任務近 14 天沒有完成成果");
  }

  if (task.taskNature !== "growth" && task.value === "S") {
    score -= 20;
    reasons.push("非 growth 任務卻標成 S");
  }

  if (task.successCriteria.trim()) {
    score += 10;
  }

  if (task.resistance >= 1.2) {
    score += 5;
  }

  if (avgDuration >= 25) {
    score += 10;
  }

  score = Math.max(0, Math.min(100, score));
  const status = score >= 80 ? "可信" : score >= 60 ? "需留意" : "建議校準";
  const shouldFlag =
    ["S", "A"].includes(task.value) &&
    ((avgDuration > 0 && avgDuration < 10) ||
      weeklyCount > 10 ||
      (task.value === "S" && !completedLast14Days) ||
      (task.taskNature !== "growth" && task.value === "S"));

  if (!shouldFlag) {
    return null;
  }

  return {
    taskId: task.id,
    score,
    status,
    reasons,
  };
}

export function createTask(input: CreateTaskInput): Task {
  const timestamp = new Date().toISOString();
  return {
    ...input,
    id: crypto.randomUUID(),
    name: input.name.trim(),
    reason: input.reason.trim(),
    successCriteria: input.successCriteria.trim(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function updateTask(existing: Task, input: CreateTaskInput): Task {
  return {
    ...existing,
    ...input,
    name: input.name.trim(),
    reason: input.reason.trim(),
    successCriteria: input.successCriteria.trim(),
    updatedAt: new Date().toISOString(),
  };
}

export function buildSessionForInstantTask(state: AppState, task: Task): TaskSession {
  const now = new Date().toISOString();
  const today = getDateFromDateTime(now);
  const progress = deriveUserProgress(state);
  const todaySessions = getSessionsByDate(state.sessions, today);
  const baseXP = calculateBaseXP(task);
  let finalXP = calculateFinalXP(baseXP, "completed", getStreakMultiplier(progress.streakDays));
  const energyCost = calculateTaskEnergyCost(task);
  const entertainmentMinutesBefore = todaySessions
    .filter((session) => session.taskSnapshot.impactType === "entertainment")
    .reduce((sum, session) => sum + session.durationMinutes, 0);
  const energyGain =
    task.impactType === "task"
      ? 0
      : calculateEnergyGain(
          task.defaultDurationMinutes,
          task.recoveryQuality ?? "recovery",
          entertainmentMinutesBefore,
        );

  if (task.impactType !== "task" || task.value === "D") {
    finalXP = 0;
  }

  const sameTaskCount = getDailyXpCountForTask(state.sessions, task.id, today);
  if (sameTaskCount >= SAME_TASK_DAILY_XP_LIMIT) {
    finalXP = 0;
  }

  const taskCapLeft = Math.max(0, task.dailyXpCap - getDailyXpForTask(state.sessions, task.id, today));
  if (task.value === "B") {
    const remaining = Math.max(0, B_DAILY_XP_CAP - getDailyBXP(state.sessions, today));
    finalXP = Math.min(finalXP, remaining, taskCapLeft);
  } else {
    finalXP = Math.min(finalXP, taskCapLeft);
  }

  return {
    id: crypto.randomUUID(),
    taskId: task.id,
    startTime: now,
    endTime: now,
    durationMinutes: task.defaultDurationMinutes,
    result: "completed",
    baseXP,
    finalXP,
    energyCost,
    energyGain,
    streakMultiplier: getStreakMultiplier(progress.streakDays),
    createdAt: now,
    taskSnapshot: buildSnapshot(task),
  };
}

export function buildSessionForFocusTask(
  state: AppState,
  task: Task,
  startTime: string,
  endTime: string,
  requestedResult: TaskSession["result"],
): TaskSession {
  const today = getDateFromDateTime(endTime);
  const progress = deriveUserProgress(state);
  const startTimestamp = new Date(startTime).getTime();
  const endTimestamp = new Date(endTime).getTime();
  const isInvalidRange =
    Number.isNaN(startTimestamp) || Number.isNaN(endTimestamp) || endTimestamp < startTimestamp;
  const safeDurationMinutes = isInvalidRange
    ? 0
    : Math.max(0, Math.round((endTimestamp - startTimestamp) / 60000));
  const result =
    isInvalidRange || safeDurationMinutes < task.minEffectiveMinutes ? "invalid" : requestedResult;
  const baseXP = calculateBaseXP(task);
  let finalXP = calculateFinalXP(baseXP, result, getStreakMultiplier(progress.streakDays));
  const sameTaskCount = getDailyXpCountForTask(state.sessions, task.id, today);

  if (sameTaskCount >= SAME_TASK_DAILY_XP_LIMIT) {
    finalXP = 0;
  }

  const taskCapLeft = Math.max(0, task.dailyXpCap - getDailyXpForTask(state.sessions, task.id, today));
  if (task.value === "B") {
    const remaining = Math.max(0, B_DAILY_XP_CAP - getDailyBXP(state.sessions, today));
    finalXP = Math.min(finalXP, remaining, taskCapLeft);
  } else {
    finalXP = Math.min(finalXP, taskCapLeft);
  }

  return {
    id: crypto.randomUUID(),
    taskId: task.id,
    startTime,
    endTime: isInvalidRange ? startTime : endTime,
    durationMinutes: safeDurationMinutes,
    result,
    baseXP,
    finalXP,
    energyCost: calculateTaskEnergyCost(task),
    energyGain: 0,
    streakMultiplier: getStreakMultiplier(progress.streakDays),
    createdAt: endTime,
    taskSnapshot: buildSnapshot(task),
  };
}
