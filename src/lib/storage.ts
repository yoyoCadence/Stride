import { APP_STATE_VERSION, STORAGE_KEY } from "@/lib/constants";
import { createInitialState } from "@/lib/engine";
import { AppState } from "@/lib/types";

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
      activeFocusSession: parsed.activeFocusSession ?? null,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
