"use client";

import { useGame } from "@/app/_lib/game/GameProvider";

export function TopBar() {
  const { state } = useGame();
  const { driver, career } = state;

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-300/20 bg-slate-950/90 px-2.5 py-2 backdrop-blur sm:px-4 lg:px-8">
      <div className="mx-auto grid w-full max-w-[90rem] gap-2 md:flex md:items-center md:justify-between md:gap-6">
        <div className="flex min-w-0 items-baseline justify-between gap-3 md:block">
          <p className="font-mono text-[0.65rem] font-bold uppercase tracking-[0.22em] text-cyan-300">
            Formula Career
          </p>
          <h1 className="min-w-0 truncate text-sm font-semibold text-slate-50 sm:text-base md:mt-1 md:text-lg">
            {driver ? `${driver.name} #${driver.number}` : "Driver Academy"}
          </h1>
        </div>
        <dl className="grid w-full grid-cols-6 gap-1 text-center text-xs md:w-auto md:gap-2 md:text-right">
          <Stat label="Eta" value={driver ? String(driver.age) : "--"} />
          <Stat label="OVR" value={driver ? String(driver.overall) : "--"} />
          <Stat label="Stag." value={String(career.season)} />
          <Stat label="Cat." value={career.category} />
          <Stat label="Win" value={String(career.wins)} />
          <Stat label="Titoli" value={String(career.titles)} />
        </dl>
      </div>
    </header>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border border-white/10 bg-white/[0.03] px-1 py-1 md:min-w-14 md:px-2">
      <dt className="truncate font-mono text-[0.5rem] uppercase tracking-[0.1em] text-slate-500 sm:text-[0.55rem] md:text-[0.6rem] md:tracking-[0.16em]">
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-mono text-xs font-bold text-slate-100 sm:text-sm">
        {value}
      </dd>
    </div>
  );
}
