import test from "node:test";
import assert from "node:assert/strict";
import { focusEndWarning } from "@/components/tasks/focus-confirm";

test("focusEndWarning: cancelling after a minute or more asks first", () => {
  assert.equal(focusEndWarning("cancel", 0, 15), null);
  assert.match(focusEndWarning("cancel", 12, 15) ?? "", /丟掉這次已投入的 12 分鐘/);
});

test("focusEndWarning: completing before the minimum asks first, after it does not", () => {
  assert.match(focusEndWarning("completed", 9, 15) ?? "", /9／15 分鐘.*無效投入/);
  assert.match(focusEndWarning("partial", 14, 15) ?? "", /無效投入/);
  assert.equal(focusEndWarning("completed", 15, 15), null);
  assert.equal(focusEndWarning("partial", 40, 15), null);
});

test("focusEndWarning: choosing invalid on purpose needs no question", () => {
  assert.equal(focusEndWarning("invalid", 3, 15), null);
  assert.equal(focusEndWarning("invalid", 30, 15), null);
});
