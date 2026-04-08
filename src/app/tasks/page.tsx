import { AppShell } from "@/components/layout/app-shell";
import { TaskBoard } from "@/components/tasks/task-board";

export default function TasksPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <AppShell
        title="任務清單"
        description="先完成能跑的 MVP：快速記錄 instant 任務、開始與結算 focus 任務，並保留核心防刷規則。"
      >
        <TaskBoard />
      </AppShell>
    </main>
  );
}
