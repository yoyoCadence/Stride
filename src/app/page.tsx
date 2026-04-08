import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import { AppShell } from "@/components/layout/app-shell";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col">
      <AppShell
        title="你的節奏，不只是待辦清單"
        description="Stride 把任務拆成 XP、Energy 與 Streak 三條線，讓成長、恢復與娛樂不再混在一起。"
      >
        <HomeDashboard />
      </AppShell>
    </main>
  );
}
