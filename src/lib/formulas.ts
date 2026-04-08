import {
  DIFFICULTY_ENERGY_WEIGHTS,
  DIFFICULTY_WEIGHTS,
  ENTERTAINMENT_DIMINISH_FACTOR,
  ENTERTAINMENT_DIMINISH_THRESHOLD_MINUTES,
  MAX_ENERGY,
  MORNING_ENERGY,
  RECOVERY_BASE_BY_MINUTES,
  RECOVERY_QUALITY_WEIGHTS,
  RESISTANCE_ENERGY_WEIGHTS,
  RESISTANCE_WEIGHTS,
  RESULT_MULTIPLIERS,
  VALUE_ENERGY_WEIGHTS,
  VALUE_WEIGHTS,
} from "@/lib/constants";
import { MorningState, RecoveryQuality, SessionResult, Task } from "@/lib/types";

export function calculateBaseXP(task: Task): number {
  if (task.impactType !== "task" || task.value === "D") {
    return 0;
  }

  return Math.round(
    20 *
      VALUE_WEIGHTS[task.value] *
      DIFFICULTY_WEIGHTS[task.difficulty] *
      RESISTANCE_WEIGHTS[task.resistance],
  );
}

export function calculateFinalXP(
  baseXP: number,
  result: SessionResult,
  streakMultiplier: number,
): number {
  return Math.round(baseXP * RESULT_MULTIPLIERS[result] * streakMultiplier);
}

export function calculateTaskEnergyCost(task: Task): number {
  if (task.impactType !== "task") {
    return 0;
  }

  return Math.round(
    8 *
      DIFFICULTY_ENERGY_WEIGHTS[task.difficulty] *
      RESISTANCE_ENERGY_WEIGHTS[task.resistance] *
      VALUE_ENERGY_WEIGHTS[task.value],
  );
}

function getBaseRecovery(minutes: number): number {
  for (const entry of RECOVERY_BASE_BY_MINUTES) {
    if (minutes >= entry.minutes) {
      return entry.value;
    }
  }

  return Math.round((Math.max(minutes, 0) / 15) * 6);
}

export function calculateEnergyGain(
  minutes: number,
  recoveryQuality: RecoveryQuality,
  entertainmentMinutesBefore: number,
): number {
  let gain = Math.round(
    getBaseRecovery(minutes) * RECOVERY_QUALITY_WEIGHTS[recoveryQuality],
  );

  if (
    recoveryQuality !== "recovery" &&
    entertainmentMinutesBefore >= ENTERTAINMENT_DIMINISH_THRESHOLD_MINUTES
  ) {
    gain = Math.round(gain * ENTERTAINMENT_DIMINISH_FACTOR);
  }

  return gain;
}

export function getMorningEnergy(state: MorningState): number {
  return MORNING_ENERGY[state];
}

export function getStreakMultiplier(streakDays: number): number {
  return Math.min(1 + 0.02 * Math.floor(streakDays / 5), 1.12);
}

export function xpRequired(level: number): number {
  return Math.round(120 + 45 * (level - 1) + 10 * (level - 1) ** 1.35);
}

export function clampEnergy(value: number): number {
  return Math.min(MAX_ENERGY, Math.max(0, value));
}
