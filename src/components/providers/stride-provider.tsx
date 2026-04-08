"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  buildSessionForFocusTask,
  buildSessionForInstantTask,
  createInitialState,
  createTask,
  deriveCurrentEnergy,
  deriveTodayMetrics,
  deriveUserProgress,
  deriveWeeklyBonusXP,
  deriveWeeklyReview,
  ensureTodayCheckIn,
  updateTask,
  validateTaskInput,
} from "@/lib/engine";
import { getTodayIso } from "@/lib/date";
import { loadState, saveState } from "@/lib/storage";
import {
  AppState,
  CreateTaskInput,
  MorningState,
  SessionResult,
  Task,
} from "@/lib/types";

interface StrideContextValue {
  state: AppState;
  ready: boolean;
  tasks: Task[];
  todayMetrics: ReturnType<typeof deriveTodayMetrics>;
  progress: ReturnType<typeof deriveUserProgress>;
  energy: ReturnType<typeof deriveCurrentEnergy>;
  weeklyReview: ReturnType<typeof deriveWeeklyReview>;
  weeklyBonusXP: number;
  setMorningState: (value: MorningState) => void;
  saveTask: (input: CreateTaskInput, editingTaskId?: string) => { ok: boolean; message: string };
  completeInstantTask: (taskId: string) => { ok: boolean; message: string };
  startFocusSession: (taskId: string) => { ok: boolean; message: string };
  finishFocusSession: (result: SessionResult) => { ok: boolean; message: string };
  cancelFocusSession: () => void;
  resetDemoData: () => void;
}

const StrideContext = createContext<StrideContextValue | null>(null);

export function StrideProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(createInitialState());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = ensureTodayCheckIn(loadState());
    // 初次 hydration 後才可讀取 localStorage，這裡做一次初始化。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    saveState(state);
  }, [ready, state]);

  const value = useMemo<StrideContextValue>(() => {
    const todayMetrics = deriveTodayMetrics(state);
    const progress = deriveUserProgress(state);
    const energy = deriveCurrentEnergy(state);
    const weeklyReview = deriveWeeklyReview(state);
    const weeklyBonusXP = deriveWeeklyBonusXP(state);

    return {
      state,
      ready,
      tasks: state.tasks,
      todayMetrics,
      progress,
      energy,
      weeklyReview,
      weeklyBonusXP,
      setMorningState: (morningState) => {
        setState((current) => {
          const today = getTodayIso();
          const filtered = current.dailyCheckIns.filter((entry) => entry.date !== today);
          return {
            ...current,
            dailyCheckIns: [
              ...filtered,
              {
                date: today,
                morningState,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        });
      },
      saveTask: (input, editingTaskId) => {
        const errors = validateTaskInput(input, state.tasks, editingTaskId);
        if (errors.length > 0) {
          return { ok: false, message: errors.join(" ") };
        }

        setState((current) => {
          const nextTasks = editingTaskId
            ? current.tasks.map((task) =>
                task.id === editingTaskId ? updateTask(task, input) : task,
              )
            : [...current.tasks, createTask(input)];

          return {
            ...current,
            tasks: nextTasks,
          };
        });

        return {
          ok: true,
          message: editingTaskId ? "任務已更新。" : "任務已建立。",
        };
      },
      completeInstantTask: (taskId) => {
        const task = state.tasks.find((entry) => entry.id === taskId);
        if (!task) {
          return { ok: false, message: "找不到任務。" };
        }

        setState((current) => ({
          ...current,
          sessions: [...current.sessions, buildSessionForInstantTask(current, task)],
        }));

        return { ok: true, message: "已記錄本次任務。" };
      },
      startFocusSession: (taskId) => {
        const task = state.tasks.find((entry) => entry.id === taskId);
        if (!task) {
          return { ok: false, message: "找不到任務。" };
        }

        if (state.activeFocusSession) {
          return { ok: false, message: "目前已有進行中的 focus 任務。" };
        }

        setState((current) => ({
          ...current,
          activeFocusSession: {
            taskId,
            startTime: new Date().toISOString(),
          },
        }));

        return { ok: true, message: "已開始計時。" };
      },
      finishFocusSession: (result) => {
        if (!state.activeFocusSession) {
          return { ok: false, message: "目前沒有進行中的 focus 任務。" };
        }

        const task = state.tasks.find((entry) => entry.id === state.activeFocusSession?.taskId);
        if (!task) {
          return { ok: false, message: "找不到任務。" };
        }

        setState((current) => {
          if (!current.activeFocusSession) {
            return current;
          }

          return {
            ...current,
            activeFocusSession: null,
            sessions: [
              ...current.sessions,
              buildSessionForFocusTask(
                current,
                task,
                current.activeFocusSession.startTime,
                new Date().toISOString(),
                result,
              ),
            ],
          };
        });

        return { ok: true, message: "focus session 已結算。" };
      },
      cancelFocusSession: () => {
        setState((current) => ({
          ...current,
          activeFocusSession: null,
        }));
      },
      resetDemoData: () => {
        setState(ensureTodayCheckIn(createInitialState()));
      },
    };
  }, [ready, state]);

  return <StrideContext.Provider value={value}>{children}</StrideContext.Provider>;
}

export function useStrideContext() {
  const context = useContext(StrideContext);
  if (!context) {
    throw new Error("useStrideContext 必須在 StrideProvider 中使用。");
  }
  return context;
}
