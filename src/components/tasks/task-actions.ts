import { TaskCategory } from "@/lib/types";

type ActionResult = { ok: boolean; message: string };

interface TaskActionHandlers {
  completeInstantTask: (taskId: string) => ActionResult;
  startFocusSession: (taskId: string) => ActionResult;
}

export function runTaskPrimaryAction(
  taskCategory: TaskCategory,
  taskId: string,
  handlers: TaskActionHandlers,
): ActionResult {
  if (taskCategory === "instant") {
    return handlers.completeInstantTask(taskId);
  }

  return handlers.startFocusSession(taskId);
}
