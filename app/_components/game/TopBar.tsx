"use client";

import { useGame } from "@/app/_lib/game/GameProvider";

type StatTone = "neutral" | "cyan" | "lime" | "amber";

const statTones: Record<StatTone, string> = {
  neutral: "text-slate-100",
  cyan: "text-cyan-200",
  lime: "text-lime-300",
  amber: "text-amber-300",
};

export function TopBar() {
  const { state } = useGame();
  const { driver, career } = state;

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-300/15 bg-slate-950/95 px-3 py-2 backdrop-blur sm:px-5 lg:px-8">
      <div className="mx-auto grid w-full max-w-[90rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[0.52rem] font-bold uppercase tracking-[0.16em] text-cyan-400 sm:text-[0.58rem] sm:tracking-[0.2em]">
            Lewis Max Kimi
          </p>

          {driver ? (
            <div className="mt-1 flex min-w-0 items-center gap-1.5">
              <h1 className="min-w-0 truncate text-sm font-semibold leading-5 text-slate-50 sm:text-base">
                {driver.name}
              </h1>
              <span className="shrink-0 font-mono text-[0.62rem] font-bold text-cyan-300 sm:text-xs">
                #{driver.number}
              </span>
              <span
                aria-label={driver.nationality}
                className={`topbar-flag fi fi-${driver.nationalityCode.toLowerCase()}`}
                role="img"
                title={driver.nationality}
              />
            </div>
          ) : (
            <h1 className="mt-1 truncate text-sm font-semibold leading-5 text-slate-50 sm:text-base">
              Driver Academy
            </h1>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-2 gap-y-1 border-l border-white/10 pl-2.5 sm:gap-x-4 sm:pl-4">
          <Stat label="Eta" value={driver ? String(driver.age) : "--"} />
          <Stat
            label="Overall"
            tone="lime"
            value={driver ? String(driver.overall) : "--"}
          />
          <Stat label="Categoria" tone="cyan" value={career.category} />
          <Stat label="Titoli" tone="amber" value={String(career.titles)} />
        </dl>
      </div>
    </header>
  );
}

function Stat({
  label,
  tone = "neutral",
  value,
}: {
  label: string;
  tone?: StatTone;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-baseline justify-end gap-1">
      <dt className="font-mono text-[0.43rem] uppercase tracking-[0.04em] text-slate-600 sm:text-[0.5rem]">
        {label}
      </dt>
      <dd
        className={`truncate font-mono text-[0.62rem] font-bold sm:text-xs ${statTones[tone]}`}
      >
        {value}
      </dd>
    </div>
  );
}
