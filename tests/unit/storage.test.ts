import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY } from "@/lib/constants";
import { createInitialState, createTask } from "@/lib/engine";
import { loadState, saveState } from "@/lib/storage";
import { AppState } from "@/lib/types";

function fakeStorage(initial: Record<string, string> = {}, { failWrites = false } = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      if (failWrites) {
        throw new Error("QuotaExceededError");
      }
      data[key] = value;
    },
  };
}

function withWindow<T>(storage: ReturnType<typeof fakeStorage>, run: () => T): T {
  const g = globalThis as { window?: unknown };
  const before = g.window;
  g.window = { localStorage: storage };
  try {
    return run();
  } finally {
    g.window = before;
  }
}

function savedState(overrides: Partial<AppState> = {}): AppState {
  const base = createInitialState();
  const task = createTask({
    name: "寫作", category: "focus", impactType: "task", taskNature: "growth", value: "A",
    difficulty: 0.7, resistance: 1.2, minEffectiveMinutes: 15, cooldownMinutes: 30, dailyXpCap: 80,
    requiresReasonIfS: false, reason: "", successCriteria: "", hasDeliverable: true, defaultDurationMinutes: 30,
  });
  return { ...base, tasks: [task], ...overrides };
}

test("saveState: a full or blocked storage returns false instead of throwing", () => {
  const storage = fakeStorage({}, { failWrites: true });
  assert.equal(withWindow(storage, () => saveState(createInitialState())), false);
  const ok = fakeStorage();
  assert.equal(withWindow(ok, () => saveState(createInitialState())), true);
  assert.ok(ok.data[STORAGE_KEY]);
});

test("loadState: a running focus session survives a reload", () => {
  const state = savedState();
  const startTime = new Date(Date.now() - 5 * 60_000).toISOString();
  state.activeFocusSession = { taskId: state.tasks[0].id, startTime };
  const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(state) });
  const loaded = withWindow(storage, () => loadState());
  assert.deepEqual(loaded.activeFocusSession, { taskId: state.tasks[0].id, startTime });
  assert.equal(loaded.tasks.length, 1);
});

test("loadState: a focus session for a missing task, a bad or future start time is dropped", () => {
  const state = savedState();
  const id = state.tasks[0].id;
  const cases = [
    { taskId: "gone", startTime: new Date().toISOString() },
    { taskId: id, startTime: "not a date" },
    { taskId: id, startTime: new Date(Date.now() + 3_600_000).toISOString() },
    { taskId: id },
    "running",
  ];
  for (const active of cases) {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ ...state, activeFocusSession: active }) });
    const loaded = withWindow(storage, () => loadState());
    assert.equal(loaded.activeFocusSession, null, JSON.stringify(active));
    assert.equal(loaded.tasks.length, 1);   // the rest of the save is kept
  }
});

test("loadState: null, foreign or broken saves start fresh", () => {
  for (const raw of ["null", "[]", "{\"version\":99}", "{not json"]) {
    const loaded = withWindow(fakeStorage({ [STORAGE_KEY]: raw }), () => loadState());
    assert.deepEqual(loaded, createInitialState(), raw);
  }
});
