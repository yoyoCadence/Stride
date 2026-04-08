import {
  Difficulty,
  MorningState,
  RecoveryQuality,
  Resistance,
  SessionResult,
  TaskCategory,
  TaskNature,
  TaskValue,
} from "@/lib/types";

export const APP_STATE_VERSION = 1;
export const STORAGE_KEY = "stride-app-state";
export const MAX_ENERGY = 100;
export const B_DAILY_XP_CAP = 100;
export const SAME_TASK_DAILY_XP_LIMIT = 3;
export const DAILY_S_LIMIT = 2;
export const WEEKLY_S_LIMIT = 5;
export const TASK_DAILY_XP_CAP_MIN = 0;
export const TASK_DAILY_XP_CAP_MAX = 300;
export const TASK_DEFAULT_DURATION_MINUTES_MIN = 1;
export const TASK_DEFAULT_DURATION_MINUTES_MAX = 480;
export const TASK_COOLDOWN_MINUTES_MAX = 1440;
export const WEEKLY_CONSISTENCY_BONUS_XP = 60;
export const EFFECTIVE_DAY_MIN_PRODUCTIVE_XP = 50;
export const ENTERTAINMENT_STREAK_LIMIT_MINUTES = 120;
export const ENTERTAINMENT_DIMINISH_THRESHOLD_MINUTES = 60;
export const ENTERTAINMENT_DIMINISH_FACTOR = 0.7;

export const VALUE_WEIGHTS: Record<TaskValue, number> = {
  S: 3.2,
  A: 2.2,
  B: 1.2,
  D: 0,
};

export const DIFFICULTY_WEIGHTS: Record<Difficulty, number> = {
  0.4: 0.4,
  0.7: 0.7,
  1.0: 1.0,
};

export const RESISTANCE_WEIGHTS: Record<Resistance, number> = {
  1.0: 1.0,
  1.2: 1.2,
  1.4: 1.4,
};

export const DIFFICULTY_ENERGY_WEIGHTS: Record<Difficulty, number> = {
  0.4: 0.6,
  0.7: 1.0,
  1.0: 1.4,
};

export const RESISTANCE_ENERGY_WEIGHTS: Record<Resistance, number> = {
  1.0: 1.0,
  1.2: 1.15,
  1.4: 1.3,
};

export const VALUE_ENERGY_WEIGHTS: Record<TaskValue, number> = {
  S: 1.2,
  A: 1.0,
  B: 0.8,
  D: 0,
};

export const RESULT_MULTIPLIERS: Record<SessionResult, number> = {
  completed: 1.0,
  partial: 0.6,
  invalid: 0,
};

export const MORNING_ENERGY: Record<MorningState, number> = {
  good: 100,
  normal: 90,
  tired: 75,
};

export const RECOVERY_BASE_BY_MINUTES = [
  { minutes: 45, value: 14 },
  { minutes: 30, value: 10 },
  { minutes: 15, value: 6 },
] as const;

export const RECOVERY_QUALITY_WEIGHTS: Record<RecoveryQuality, number> = {
  recovery: 1.3,
  entertainment: 0.8,
  "low-quality-entertainment": 0.4,
};

export const MIN_EFFECTIVE_BY_DIFFICULTY: Record<Difficulty, number> = {
  0.4: 5,
  0.7: 15,
  1.0: 25,
};

export const TASK_NATURE_VALUE_LIMITS: Record<TaskNature, TaskValue[]> = {
  growth: ["S", "A", "B", "D"],
  maintenance: ["A", "B", "D"],
  recovery: ["D"],
  entertainment: ["D"],
  obligation: ["A", "B", "D"],
};

export const VALUE_LABELS: Record<TaskValue, string> = {
  S: "S 級",
  A: "A 級",
  B: "B 級",
  D: "D 級",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  0.4: "低",
  0.7: "中",
  1.0: "高",
};

export const RESISTANCE_LABELS: Record<Resistance, string> = {
  1.0: "低",
  1.2: "中",
  1.4: "高",
};

export const MORNING_STATE_LABELS: Record<MorningState, string> = {
  good: "狀態好",
  normal: "一般",
  tired: "疲憊",
};

export const IMPACT_TYPE_LABELS = {
  task: "成長 / 生產",
  recovery: "恢復",
  entertainment: "娛樂",
} as const;

export const TASK_CATEGORY_LABELS: Record<TaskCategory, string> = {
  instant: "快速任務",
  focus: "專注任務",
};

export const TASK_NATURE_LABELS: Record<TaskNature, string> = {
  growth: "成長",
  maintenance: "維持",
  obligation: "義務",
  recovery: "恢復",
  entertainment: "娛樂",
};
