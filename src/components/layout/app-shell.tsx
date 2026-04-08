import { TopNav } from "@/components/layout/top-nav";

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-[28px] border border-black/5 bg-white/80 p-6 shadow-[0_20px_60px_rgba(31,41,55,0.08)] backdrop-blur">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--muted)]">
              Stride
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
              {title}
            </h1>
            <p className="max-w-3xl text-sm leading-7 text-[var(--muted)]">
              {description}
            </p>
          </div>
          <TopNav />
        </div>
      </header>
      {children}
    </div>
  );
}
