"use client";

import { useStride } from "@/hooks/use-stride";

function ReviewCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <article className="rounded-[24px] border border-black/5 bg-white p-5 shadow-[0_16px_40px_rgba(31,41,55,0.06)]">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-[var(--ink)]">{value}</p>
      <p className="mt-2 text-sm text-[var(--muted)]">{hint}</p>
    </article>
  );
}

export function WeeklyReview() {
  const { weeklyReview, ready } = useStride();

  if (!ready) {
    return <div className="rounded-[24px] bg-white p-6">整理週回顧中...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ReviewCard
          label="本週 productiveXP"
          value={`${weeklyReview.productiveXP}`}
          hint={`本週總 XP ${weeklyReview.totalXP}`}
        />
        <ReviewCard
          label="本週有效日數"
          value={`${weeklyReview.effectiveDays} 天`}
          hint="有效日需同時滿足 productiveXP、A/S 任務與娛樂限制"
        />
        <ReviewCard
          label="恢復 / 娛樂"
          value={`${weeklyReview.recoveryMinutes} / ${weeklyReview.entertainmentMinutes}`}
          hint="單位：分鐘"
        />
        <ReviewCard
          label="無效投入"
          value={`${weeklyReview.invalidSessions}`}
          hint="focus 任務低於最低有效時間會被判為 invalid"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)]">
          <h2 className="text-xl font-semibold text-[var(--ink)]">S / A / B 任務占比</h2>
          <div className="mt-5 space-y-4">
            {Object.entries(weeklyReview.valueDistribution).map(([key, count]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[var(--ink)]">{key}</span>
                  <span className="text-[var(--muted)]">{count} 次</span>
                </div>
                <div className="mt-2 h-3 rounded-full bg-[var(--panel)]">
                  <div
                    className="h-3 rounded-full bg-[var(--accent)]"
                    style={{
                      width: `${Math.min(100, count * 12)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)]">
          <h2 className="text-xl font-semibold text-[var(--ink)]">最常完成任務</h2>
          <div className="mt-5 space-y-3">
            {weeklyReview.topTasks.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">本週還沒有資料。</p>
            ) : (
              weeklyReview.topTasks.map((task) => (
                <div
                  key={task.taskId}
                  className="flex items-center justify-between rounded-2xl bg-[var(--panel)] px-4 py-3"
                >
                  <span className="font-semibold text-[var(--ink)]">{task.name}</span>
                  <span className="text-sm text-[var(--muted)]">{task.count} 次</span>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)]">
        <h2 className="text-xl font-semibold text-[var(--ink)]">待校準任務</h2>
        <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
          若高價值任務的實際行為模式不健康，系統會把它列出來提醒你重新校準。
        </p>
        <div className="mt-5 grid gap-3">
          {weeklyReview.calibrationTasks.length === 0 ? (
            <p className="rounded-2xl bg-[var(--panel)] px-4 py-4 text-sm text-[var(--muted)]">
              目前沒有需要校準的 A / S 任務。
            </p>
          ) : (
            weeklyReview.calibrationTasks.map((task) => (
              <article key={task.taskId} className="rounded-2xl bg-[var(--panel)] px-4 py-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-semibold text-[var(--ink)]">
                    valueConfidence {task.score} / 100
                  </p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--warning)]">
                    {task.status}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[var(--muted)]">{task.reasons.join("、")}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
