"use client";

import { useState } from "react";
import {
  DIFFICULTY_LABELS,
  IMPACT_TYPE_LABELS,
  MIN_EFFECTIVE_BY_DIFFICULTY,
  RESISTANCE_LABELS,
  TASK_CATEGORY_LABELS,
  TASK_COOLDOWN_MINUTES_MAX,
  TASK_DAILY_XP_CAP_MAX,
  TASK_DAILY_XP_CAP_MIN,
  TASK_DEFAULT_DURATION_MINUTES_MAX,
  TASK_DEFAULT_DURATION_MINUTES_MIN,
  TASK_NATURE_LABELS,
  TASK_NATURE_VALUE_LIMITS,
  VALUE_LABELS,
} from "@/lib/constants";
import { CreateTaskInput, Task } from "@/lib/types";
import { useStride } from "@/hooks/use-stride";

const DEFAULT_FORM: CreateTaskInput = {
  name: "",
  category: "instant",
  impactType: "task",
  taskNature: "maintenance",
  value: "B",
  difficulty: 0.4,
  resistance: 1.0,
  minEffectiveMinutes: MIN_EFFECTIVE_BY_DIFFICULTY[0.4],
  cooldownMinutes: 30,
  dailyXpCap: 20,
  requiresReasonIfS: false,
  reason: "",
  successCriteria: "",
  hasDeliverable: false,
  defaultDurationMinutes: 10,
};

function Hint({ text }: { text: string }) {
  return (
    <span
      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]"
      title={text}
    >
      !
    </span>
  );
}

export function TaskForm({
  editingTask,
  onDone,
}: {
  editingTask?: Task | null;
  onDone?: () => void;
}) {
  const { saveTask } = useStride();
  const [form, setForm] = useState<CreateTaskInput>(() =>
    editingTask
      ? {
          name: editingTask.name,
          category: editingTask.category,
          impactType: editingTask.impactType,
          taskNature: editingTask.taskNature,
          value: editingTask.value,
          difficulty: editingTask.difficulty,
          resistance: editingTask.resistance,
          minEffectiveMinutes: editingTask.minEffectiveMinutes,
          cooldownMinutes: editingTask.cooldownMinutes,
          dailyXpCap: editingTask.dailyXpCap,
          requiresReasonIfS: editingTask.requiresReasonIfS,
          reason: editingTask.reason,
          successCriteria: editingTask.successCriteria,
          hasDeliverable: editingTask.hasDeliverable,
          defaultDurationMinutes: editingTask.defaultDurationMinutes,
          recoveryQuality: editingTask.recoveryQuality,
        }
      : DEFAULT_FORM,
  );
  const [message, setMessage] = useState("");

  function patch<K extends keyof CreateTaskInput>(key: K, value: CreateTaskInput[K]) {
    setForm((current) => {
      const next = { ...current, [key]: value };

      if (key === "difficulty") {
        next.minEffectiveMinutes = MIN_EFFECTIVE_BY_DIFFICULTY[value as 0.4 | 0.7 | 1.0];
      }

      if (key === "impactType" && value !== "task") {
        next.value = "D";
      }

      if (key === "taskNature") {
        const allowed = TASK_NATURE_VALUE_LIMITS[value as CreateTaskInput["taskNature"]];
        if (!allowed.includes(next.value)) {
          next.value = allowed[0];
        }
      }

      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (form.value === "A") {
      const confirmed = window.confirm("A 級代表有實質幫助，請再次確認這個評級。");
      if (!confirmed) {
        return;
      }
    }

    const result = saveTask(
      {
        ...form,
        requiresReasonIfS: form.value === "S",
      },
      editingTask?.id,
    );
    setMessage(result.message);

    if (result.ok) {
      if (!editingTask) {
        setForm(DEFAULT_FORM);
      }
      onDone?.();
    }
  }

  const allowedValues = TASK_NATURE_VALUE_LIMITS[form.taskNature];

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--ink)]">
            {editingTask ? "編輯任務" : "建立新任務"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
            先做可操作的 MVP，所以表單保留核心規則與常數，之後再拆成更細緻的引導流程。
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 md:col-span-2">
          <span className="text-sm font-semibold text-[var(--ink)]">任務名稱</span>
          <input
            value={form.name}
            onChange={(event) => patch("name", event.target.value)}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3 outline-none transition focus:border-[var(--accent)]"
            placeholder="例如：寫一篇高品質文章"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">任務類型</span>
          <select
            value={form.category}
            onChange={(event) => patch("category", event.target.value as CreateTaskInput["category"])}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">影響類型</span>
          <select
            value={form.impactType}
            onChange={(event) =>
              patch("impactType", event.target.value as CreateTaskInput["impactType"])
            }
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {Object.entries(IMPACT_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">任務性質</span>
          <select
            value={form.taskNature}
            onChange={(event) =>
              patch("taskNature", event.target.value as CreateTaskInput["taskNature"])
            }
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {Object.entries(TASK_NATURE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            Value <Hint text="未來價值越高，XP 權重越高；娛樂固定為 D。" />
          </span>
          <select
            value={form.value}
            onChange={(event) => patch("value", event.target.value as CreateTaskInput["value"])}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {allowedValues.map((value) => (
              <option key={value} value={value}>
                {VALUE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            Difficulty <Hint text="越高代表越需要切換與專注，也會拉高最低有效時間。" />
          </span>
          <select
            value={form.difficulty}
            onChange={(event) =>
              patch("difficulty", Number(event.target.value) as CreateTaskInput["difficulty"])
            }
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            Resistance <Hint text="越抗拒代表主觀阻力越高，XP 與耗能都會更高。" />
          </span>
          <select
            value={form.resistance}
            onChange={(event) =>
              patch("resistance", Number(event.target.value) as CreateTaskInput["resistance"])
            }
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          >
            {Object.entries(RESISTANCE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">預設時長（分鐘）</span>
          <input
            type="number"
            min={TASK_DEFAULT_DURATION_MINUTES_MIN}
            max={TASK_DEFAULT_DURATION_MINUTES_MAX}
            value={form.defaultDurationMinutes}
            onChange={(event) => patch("defaultDurationMinutes", Number(event.target.value))}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">最低有效分鐘</span>
          <input
            type="number"
            min={0}
            max={TASK_DEFAULT_DURATION_MINUTES_MAX}
            value={form.minEffectiveMinutes}
            onChange={(event) => patch("minEffectiveMinutes", Number(event.target.value))}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">冷卻分鐘</span>
          <input
            type="number"
            min={0}
            max={TASK_COOLDOWN_MINUTES_MAX}
            value={form.cooldownMinutes}
            onChange={(event) => patch("cooldownMinutes", Number(event.target.value))}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-semibold text-[var(--ink)]">每日 XP 上限</span>
          <input
            type="number"
            min={TASK_DAILY_XP_CAP_MIN}
            max={TASK_DAILY_XP_CAP_MAX}
            value={form.dailyXpCap}
            onChange={(event) => patch("dailyXpCap", Number(event.target.value))}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
          />
        </label>

        <label className="grid gap-2 md:col-span-2">
          <span className="text-sm font-semibold text-[var(--ink)]">S 任務原因</span>
          <textarea
            rows={3}
            value={form.reason}
            onChange={(event) => patch("reason", event.target.value)}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
            placeholder="為什麼這件事明顯讓你變強？"
          />
        </label>

        <label className="grid gap-2 md:col-span-2">
          <span className="text-sm font-semibold text-[var(--ink)]">成功標準</span>
          <textarea
            rows={3}
            value={form.successCriteria}
            onChange={(event) => patch("successCriteria", event.target.value)}
            className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3"
            placeholder="例如：完成一份草稿、讀完一章並整理筆記"
          />
        </label>
      </div>

      <label className="mt-4 inline-flex items-center gap-3 text-sm text-[var(--muted)]">
        <input
          type="checkbox"
          checked={form.hasDeliverable}
          onChange={(event) => patch("hasDeliverable", event.target.checked)}
        />
        是否有明確可交付成果
      </label>

      {message ? <p className="mt-4 text-sm text-[var(--accent)]">{message}</p> : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded-full bg-[var(--ink)] px-5 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-92"
        >
          {editingTask ? "更新任務" : "建立任務"}
        </button>
        {onDone ? (
          <button
            type="button"
            onClick={onDone}
            className="rounded-full border border-black/10 px-5 py-3 text-sm font-semibold text-[var(--muted)] transition hover:border-black/20 hover:text-[var(--ink)]"
          >
            取消
          </button>
        ) : null}
      </div>
    </form>
  );
}
