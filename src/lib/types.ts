export type TaskCategory = "instant" | "focus";
export type ImpactType = "task" | "recovery" | "entertainment";
export type TaskNature =
  | "growth"
  | "maintenance"
  | "recovery"
  | "entertainment"
  | "obligation";
export type TaskValue = "S" | "A" | "B" | "D";
export type Difficulty = 0.4 | 0.7 | 1.0;
export type Resistance = 1.0 | 1.2 | 1.4;
export type SessionResult = "completed" | "partial" | "invalid";
export type MorningState = "good" | "normal" | "tired";
export type RecoveryQuality =
  | "recovery"
  | "entertainment"
  | "low-quality-entertainment";

export interface Task {
  id: string;
  name: string;
  category: TaskCategory;
  impactType: ImpactType;
  taskNature: TaskNature;
  value: TaskValue;
  difficulty: Difficulty;
  resistance: Resistance;
  minEffectiveMinutes: number;
  cooldownMinutes: number;
  dailyXpCap: number;
  requiresReasonIfS: boolean;
  reason: string;
  successCriteria: string;
  hasDeliverable: boolean;
  defaultDurationMinutes: number;
  recoveryQuality?: RecoveryQuality;
  createdAt: string;
  updatedAt: string;
}

export interface TaskSnapshot {
  name: string;
  category: TaskCategory;
  impactType: ImpactType;
  taskNature: TaskNature;
  value: TaskValue;
  difficulty: Difficulty;
  resistance: Resistance;
  hasDeliverable: boolean;
  recoveryQuality?: RecoveryQuality;
}

export interface TaskSession {
  id: string;
  taskId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  result: SessionResult;
  baseXP: number;
  finalXP: number;
  energyCost: number;
  energyGain: number;
  streakMultiplier: number;
  createdAt: string;
  taskSnapshot: TaskSnapshot;
}

export interface DailyCheckIn {
  date: string;
  morningState: MorningState;
  createdAt: string;
}

export interface UserProgress {
  currentLevel: number;
  currentLevelXP: number;
  totalXP: number;
  streakDays: number;
  lastEffectiveDate: string | null;
}

export interface UserEnergy {
  currentEnergy: number;
  maxEnergy: number;
  lastResetDate: string;
  morningState: MorningState;
}

export interface ValueConfidenceReport {
  taskId: string;
  score: number;
  status: "可信" | "需留意" | "建議校準";
  reasons: string[];
}

export interface DailyMetrics {
  date: string;
  productiveXP: number;
  totalXP: number;
  entertainmentMinutes: number;
  recoveryMinutes: number;
  invalidSessions: number;
  completedASCount: number;
  isEffectiveDay: boolean;
}

export interface WeeklyReview {
  productiveXP: number;
  totalXP: number;
  effectiveDays: number;
  invalidSessions: number;
  valueDistribution: Record<"S" | "A" | "B", number>;
  recoveryMinutes: number;
  entertainmentMinutes: number;
  topTasks: Array<{ taskId: string; name: string; count: number }>;
  calibrationTasks: ValueConfidenceReport[];
}

export interface ActiveFocusSession {
  taskId: string;
  startTime: string;
}

export interface AppState {
  version: number;
  tasks: Task[];
  sessions: TaskSession[];
  dailyCheckIns: DailyCheckIn[];
  activeFocusSession: ActiveFocusSession | null;
}

export interface CreateTaskInput {
  name: string;
  category: TaskCategory;
  impactType: ImpactType;
  taskNature: TaskNature;
  value: TaskValue;
  difficulty: Difficulty;
  resistance: Resistance;
  minEffectiveMinutes: number;
  cooldownMinutes: number;
  dailyXpCap: number;
  requiresReasonIfS: boolean;
  reason: string;
  successCriteria: string;
  hasDeliverable: boolean;
  defaultDurationMinutes: number;
  recoveryQuality?: RecoveryQuality;
}
