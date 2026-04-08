import { AppShell } from "@/components/layout/app-shell";
import { WeeklyReview } from "@/components/review/weekly-review";

export default function ReviewPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <AppShell
        title="週回顧"
        description="先用最近 7 天的資料做 MVP 版本週回顧，觀察高價值任務是否真的對齊你想要的成長。"
      >
        <WeeklyReview />
      </AppShell>
    </main>
  );
}
