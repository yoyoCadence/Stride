"use client";

import { useEffect, useState } from "react";
import { useStride } from "@/hooks/use-stride";
import { FocusEndChoice, focusEndWarning } from "@/components/tasks/focus-confirm";

export function FocusSessionCard() {
  const { state, tasks, finishFocusSession, cancelFocusSession, ready } = useStride();
  const [elapsedMinutes, setElapsedMinutes] = useState(0);

  const activeTask = tasks.find((task) => task.id === state.activeFocusSession?.taskId);

  useEffect(() => {
    if (!state.activeFocusSession) {
      return;
    }

    const update = () => {
      const diff = Math.max(
        0,
        Math.round(
          (Date.now() - new Date(state.activeFocusSession!.startTime).getTime()) / 60000,
        ),
      );
      setElapsedMinutes(diff);
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [state.activeFocusSession]);

  if (!ready || !state.activeFocusSession || !activeTask) {
    return null;
  }

  const meetsMinimum = elapsedMinutes >= activeTask.minEffectiveMinutes;

  // ask first when a choice would throw time away or turn it into an invalid session
  const end = (choice: FocusEndChoice) => {
    const warning = focusEndWarning(choice, elapsedMinutes, activeTask.minEffectiveMinutes);
    if (warning && !window.confirm(warning)) {
      return;
    }
    if (choice === "cancel") {
      cancelFocusSession();
    } else {
      finishFocusSession(choice);
    }
  };

  return (
    <section className="rounded-[28px] border border-black/5 bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_24px_80px_rgba(31,41,55,0.18)]">
      <p className="text-sm uppercase tracking-[0.24em] text-white/65">進行中的 focus session</p>
      <h2 className="mt-3 text-2xl font-semibold">{activeTask.name}</h2>
      <p className="mt-3 text-sm text-white/75">
        已投入 {elapsedMinutes} 分鐘，最低有效時間為 {activeTask.minEffectiveMinutes} 分鐘。
      </p>
      <p className="mt-2 text-sm text-white/75">
        {meetsMinimum ? "已達最低有效時間，可以結算。" : "尚未達最低有效時間，提前結束會記為無效投入。"}
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => end("completed")}
          className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)]"
        >
          完成
        </button>
        <button
          type="button"
          onClick={() => end("partial")}
          className="rounded-full bg-white/14 px-4 py-2 text-sm font-semibold text-white"
        >
          部分完成
        </button>
        <button
          type="button"
          onClick={() => end("invalid")}
          className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white"
        >
          無效投入
        </button>
        <button
          type="button"
          onClick={() => end("cancel")}
          className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80"
        >
          取消本次計時
        </button>
      </div>
    </section>
  );
}
