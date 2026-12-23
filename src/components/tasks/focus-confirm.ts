import { TaskSession } from "@/lib/types";

export type FocusEndChoice = TaskSession["result"] | "cancel";

/**
 * The question to ask before ending a focus session, or null when the choice loses nothing.
 * - Cancelling after at least a minute throws the time away with no record.
 * - Completing (or partly completing) before the minimum effective time is recorded as invalid.
 */
export function focusEndWarning(
  choice: FocusEndChoice,
  elapsedMinutes: number,
  minEffectiveMinutes: number,
): string | null {
  if (choice === "cancel") {
    return elapsedMinutes >= 1
      ? `取消會丟掉這次已投入的 ${elapsedMinutes} 分鐘，不留任何紀錄。確定取消？`
      : null;
  }

  if ((choice === "completed" || choice === "partial") && elapsedMinutes < minEffectiveMinutes) {
    return `還沒到最低有效時間（${elapsedMinutes}／${minEffectiveMinutes} 分鐘），現在結算會記為無效投入。確定結算？`;
  }

  return null;
}
