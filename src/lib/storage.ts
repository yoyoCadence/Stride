import { APP_STATE_VERSION, STORAGE_KEY } from "@/lib/constants";
import { createInitialState } from "@/lib/engine";
import { ActiveFocusSession, AppState, Task } from "@/lib/types";

/**
 * A saved focus session is kept only if it points at a task that still exists and
 * its start time is a real moment that is not in the future. Anything else would show
 * NaN minutes or leave a session that no card can display or end.
 */
function readActiveFocusSession(value: unknown, tasks: Task[]): ActiveFocusSession | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const { taskId, startTime } = value as Partial<ActiveFocusSession>;
  if (typeof taskId !== "string" || typeof startTime !== "string") {
    return null;
  }

  const started = new Date(startTime).getTime();
  if (!Number.isFinite(started) || started > Date.now() + 60_000) {
    return null;
  }

  return tasks.some((task) => task.id === taskId) ? { taskId, startTime } : null;
}

export function loadState(): AppState {
  if (typeof window === "undefined") {
    return createInitialState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }

    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      parsed.version !== APP_STATE_VERSION ||
      !Array.isArray(parsed.tasks) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.dailyCheckIns)
    ) {
      return createInitialState();
    }

    return {
      version: parsed.version,
      tasks: parsed.tasks,
      sessions: parsed.sessions,
      dailyCheckIns: parsed.dailyCheckIns,
      activeFocusSession: readActiveFocusSession(parsed.activeFocusSession, parsed.tasks),
    };
  } catch {
    return createInitialState();
  }
}

/** Returns false when the browser refuses to store (quota full, storage blocked): the app keeps running. */
export function saveState(state: AppState): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
