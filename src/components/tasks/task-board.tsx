"use client";

import { useMemo, useState } from "react";
import {
  DIFFICULTY_LABELS,
  IMPACT_TYPE_LABELS,
  RESISTANCE_LABELS,
  TASK_CATEGORY_LABELS,
  VALUE_LABELS,
} from "@/lib/constants";
import { getCooldownRemainingMinutes } from "@/lib/engine";
import { useStride } from "@/hooks/use-stride";
import { Task } from "@/lib/types";
import { TaskForm } from "@/components/tasks/task-form";
import { FocusSessionCard } from "@/components/tasks/focus-session-card";
import { runTaskPrimaryAction } from "@/components/tasks/task-actions";

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1">
      <h2 className="text-xl font-semibold text-[var(--ink)]">{title}</h2>
      <p className="text-sm leading-7 text-[var(--muted)]">{description}</p>
    </div>
  );
}

function TaskCard({
  task,
  onEdit,
  onActionMessage,
}: {
  task: Task;
  onEdit: (task: Task) => void;
  onActionMessage: (message: string) => void;
}) {
  const { state, completeInstantTask, startFocusSession } = useStride();
  const cooldown = getCooldownRemainingMinutes(task, state.sessions, new Date().toISOString());
  const disabled = cooldown > 0 || Boolean(state.activeFocusSession && task.category === "focus");

  return (
    <article className="rounded-[24px] border border-black/5 bg-white p-5 shadow-[0_16px_40px_rgba(31,41,55,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            {TASK_CATEGORY_LABELS[task.category]} / {IMPACT_TYPE_LABELS[task.impactType]}
          </p>
          <h3 className="mt-2 text-lg font-semibold text-[var(--ink)]">{task.name}</h3>
        </div>
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="rounded-full border border-black/10 px-3 py-2 text-xs font-semibold text-[var(--muted)]"
        >
          編輯
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-[var(--panel)] px-3 py-2">{VALUE_LABELS[task.value]}</span>
        <span className="rounded-full bg-[var(--panel)] px-3 py-2">
          難度 {DIFFICULTY_LABELS[task.difficulty]}
        </span>
        <span className="rounded-full bg-[var(--panel)] px-3 py-2">
          抗拒 {RESISTANCE_LABELS[task.resistance]}
        </span>
      </div>

      <div className="mt-4 space-y-2 text-sm text-[var(--muted)]">
        <p>最低有效：{task.minEffectiveMinutes} 分鐘</p>
        <p>冷卻：{task.cooldownMinutes} 分鐘</p>
        <p>每日 XP 上限：{task.dailyXpCap}</p>
        {task.successCriteria ? <p>成功標準：{task.successCriteria}</p> : null}
        {task.reason ? <p>S 原因：{task.reason}</p> : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            const result = runTaskPrimaryAction(task.category, task.id, {
              completeInstantTask,
              startFocusSession,
            });
            onActionMessage(result.message);
          }}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            disabled
              ? "cursor-not-allowed bg-black/8 text-black/35"
              : "bg-[var(--accent)] text-white hover:opacity-92"
          }`}
        >
          {task.category === "instant" ? "快速完成" : "開始計時"}
        </button>
        {cooldown > 0 ? (
          <span className="self-center text-xs font-semibold text-[var(--warning)]">
            冷卻中，剩餘 {cooldown} 分鐘
          </span>
        ) : null}
      </div>
    </article>
  );
}

export function TaskBoard() {
  const { tasks, ready } = useStride();
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const grouped = useMemo(
    () => ({
      focus: tasks.filter((task) => task.category === "focus"),
      instant: tasks.filter((task) => task.category === "instant"),
    }),
    [tasks],
  );

  if (!ready) {
    return <div className="rounded-[24px] bg-white p-6">載入任務中...</div>;
  }

  return (
    <div className="space-y-6">
      <FocusSessionCard />
      {actionMessage ? (
        <p className="rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent)]">
          {actionMessage}
        </p>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <TaskForm
          key={editingTask?.id ?? "new-task"}
          editingTask={editingTask}
          onDone={() => setEditingTask(null)}
        />

        <div className="space-y-6">
          <section className="space-y-4">
            <SectionTitle
              title="Focus 任務"
              description="需要計時與結算結果，只有達最低有效時間才不會被判成 invalid。"
            />
            <div className="grid gap-4">
              {grouped.focus.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={setEditingTask}
                  onActionMessage={setActionMessage}
                />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <SectionTitle
              title="Instant 任務"
              description="適合短任務、恢復與娛樂記錄；點一下就直接記錄。"
            />
            <div className="grid gap-4">
              {grouped.instant.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={setEditingTask}
                  onActionMessage={setActionMessage}
                />
              ))}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
