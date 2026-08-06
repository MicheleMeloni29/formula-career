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
  const { state, dispatch } = useGame();
  const { driver, career } = state;

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-300/15 bg-slate-950/95 px-3 py-2 backdrop-blur sm:px-5 lg:px-8">
      <div className="mx-auto grid w-full max-w-[90rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1
            className="min-w-0 truncate text-xs font-semibold uppercase leading-5 tracking-[0.16em] text-cyan-400 sm:text-sm sm:tracking-[0.2em] cursor-pointer transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            onClick={() => dispatch({ type: 'RESET_GAME' })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                dispatch({ type: 'RESET_GAME' });
              }
            }}
            role="button"
            tabIndex={0}
          >
            Lewis Max Kimi
          </h1>
          {driver ? (
            <div className="mt-1 flex min-w-0 items-center gap-1.5">
              <span className="min-w-0 truncate text-base font-semibold leading-6 text-slate-50 sm:text-lg sm:leading-7">
                {driver.name}
              </span>
              <span className="shrink-0 font-mono text-[0.62rem] font-bold text-cyan-300 sm:text-xs">
                #{driver.number}
              </span>
              <span
                aria-label={driver.nationality}
                className={`topbar-flag fi fi-${driver.nationalityCode.toLowerCase()}`}
                role="img"
                title={driver.nationality}
              />
              {career.currentRole ? (
                <span
                  className="max-w-32 shrink-0 truncate border border-amber-300/30 bg-amber-300/10 px-1.5 py-0.5 font-mono text-[0.5rem] font-bold uppercase leading-4 text-amber-200 sm:max-w-40 sm:px-2 sm:text-[0.58rem]"
                  title={career.currentRole}
                >
                  {career.currentRole}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="mt-1 truncate text-base font-semibold leading-6 text-slate-50 sm:text-lg sm:leading-7">
              Driver Academy
            </span>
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
