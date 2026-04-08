"use client";

import { MORNING_STATE_LABELS } from "@/lib/constants";
import { xpRequired } from "@/lib/formulas";
import { useStride } from "@/hooks/use-stride";

function MetricCard({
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

export function HomeDashboard() {
  const {
    ready,
    todayMetrics,
    progress,
    energy,
    weeklyBonusXP,
    setMorningState,
    state,
    resetDemoData,
  } = useStride();

  if (!ready) {
    return <div className="rounded-[24px] bg-white p-6">載入資料中...</div>;
  }

  const nextLevelRequired = xpRequired(progress.currentLevel);
  const effectiveTodayText = todayMetrics.isEffectiveDay ? "今日已達有效日條件" : "今日尚未達有效日條件";

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="今日 productiveXP"
          value={`${todayMetrics.productiveXP}`}
          hint={effectiveTodayText}
        />
        <MetricCard
          label="目前等級"
          value={`Lv. ${progress.currentLevel}`}
          hint={`本級 ${progress.currentLevelXP} / ${nextLevelRequired} XP`}
        />
        <MetricCard
          label="節奏分數"
          value={`${progress.streakDays} 天`}
          hint={progress.lastEffectiveDate ? `最近有效日：${progress.lastEffectiveDate}` : "還沒有有效日"}
        />
        <MetricCard
          label="今日精力"
          value={`${energy.currentEnergy} / ${energy.maxEnergy}`}
          hint={`晨間狀態：${MORNING_STATE_LABELS[energy.morningState]}`}
        />
        <MetricCard
          label="今日娛樂分鐘"
          value={`${todayMetrics.entertainmentMinutes} 分`}
          hint={todayMetrics.entertainmentMinutes > 120 ? "今天已無法成立有效日" : "120 分內仍可保住 streak"}
        />
        <MetricCard
          label="本週穩定 bonus"
          value={`${weeklyBonusXP} XP`}
          hint="每個曆週有效日達 5 天才結算一次"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-[28px] border border-black/5 bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_24px_80px_rgba(31,41,55,0.18)]">
          <p className="text-sm uppercase tracking-[0.24em] text-white/60">今日判定</p>
          <h2 className="mt-3 text-2xl font-semibold">
            {todayMetrics.completedASCount >= 1
              ? "你今天已經有真正重要的投入。"
              : "今天還缺 1 個 A / S 級完成任務。"}
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/8 p-4">
              <p className="text-sm text-white/70">A / S 完成數</p>
              <p className="mt-2 text-2xl font-semibold">{todayMetrics.completedASCount}</p>
            </div>
            <div className="rounded-2xl bg-white/8 p-4">
              <p className="text-sm text-white/70">無效投入</p>
              <p className="mt-2 text-2xl font-semibold">{todayMetrics.invalidSessions}</p>
            </div>
            <div className="rounded-2xl bg-white/8 p-4">
              <p className="text-sm text-white/70">總 XP</p>
              <p className="mt-2 text-2xl font-semibold">{todayMetrics.totalXP}</p>
            </div>
          </div>
        </article>

        <article className="rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)]">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--ink)]">晨間精力設定</h2>
            <button
              type="button"
              onClick={resetDemoData}
              className="rounded-full border border-black/10 px-3 py-2 text-xs font-semibold text-[var(--muted)] transition hover:border-black/20 hover:text-[var(--ink)]"
            >
              重置示範資料
            </button>
          </div>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
            這會決定今天的起始 Energy。MVP 先手動設定，後續可改成每天晨間問卷。
          </p>
          <div className="mt-5 grid gap-3">
            {Object.entries(MORNING_STATE_LABELS).map(([key, label]) => {
              const active = state.dailyCheckIns.find(
                (entry) => entry.date === new Date().toLocaleDateString("sv-SE"),
              )?.morningState === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMorningState(key as keyof typeof MORNING_STATE_LABELS)}
                  className={`rounded-2xl border px-4 py-3 text-left transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                      : "border-black/8 bg-[var(--panel)] text-[var(--muted)] hover:border-black/15 hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="block text-sm font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
}
