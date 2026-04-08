import test from "node:test";
import assert from "node:assert/strict";
import { runTaskPrimaryAction } from "@/components/tasks/task-actions";

test("runTaskPrimaryAction: instant 任務走 completeInstantTask", () => {
  let instantCalled = 0;
  let focusCalled = 0;
  const result = runTaskPrimaryAction("instant", "task-1", {
    completeInstantTask: () => {
      instantCalled += 1;
      return { ok: true, message: "instant ok" };
    },
    startFocusSession: () => {
      focusCalled += 1;
      return { ok: true, message: "focus ok" };
    },
  });

  assert.equal(instantCalled, 1);
  assert.equal(focusCalled, 0);
  assert.equal(result.message, "instant ok");
});

test("runTaskPrimaryAction: focus 任務走 startFocusSession", () => {
  let instantCalled = 0;
  let focusCalled = 0;
  const result = runTaskPrimaryAction("focus", "task-2", {
    completeInstantTask: () => {
      instantCalled += 1;
      return { ok: true, message: "instant ok" };
    },
    startFocusSession: () => {
      focusCalled += 1;
      return { ok: false, message: "focus blocked" };
    },
  });

  assert.equal(instantCalled, 0);
  assert.equal(focusCalled, 1);
  assert.equal(result.ok, false);
  assert.equal(result.message, "focus blocked");
});
