"use client";

import { canRetire } from "@/app/_lib/game/simulation";
import type { GameState, MarketOption } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";
import { CareerHistoryTable } from "./CareerHistoryTable";
import { TelemetryPanel } from "./TelemetryPanel";

type SeasonSummaryProps = {
  state: GameState;
  onMarketChoice: (option: MarketOption) => void;
  onRetire: () => void;
  onReset: () => void;
};

export function SeasonSummary({
  state,
  onMarketChoice,
  onRetire,
  onReset,
}: SeasonSummaryProps) {
  const { driver, career, seasonReport, marketOptions } = state;

  if (!driver || !seasonReport) {
    return null;
  }

  if (career.retired) {
    return (
      <section className="border border-cyan-300/20 bg-slate-950/75 p-4 md:p-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
          Carriera conclusa
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-50">
          {driver.name} si ritira
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {career.races} gare, {career.wins} vittorie, {career.titles} titoli.
        </p>
        <ActionButton className="mt-6" onClick={onReset} variant="secondary">
          Nuova carriera
        </ActionButton>
      </section>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        <TelemetryPanel
          caption={`Posizione finale: P${seasonReport.position}`}
          title="Punti stagione"
          value={String(seasonReport.points)}
        />
        <TelemetryPanel
          caption={`${seasonReport.oldOverall} -> ${seasonReport.newOverall}`}
          title="Delta OVR"
          tone={seasonReport.overallDelta >= 0 ? "lime" : "rose"}
          value={
            seasonReport.overallDelta >= 0
              ? `+${seasonReport.overallDelta}`
              : String(seasonReport.overallDelta)
          }
        />
        <TelemetryPanel
          caption={`${seasonReport.oldAge} -> ${seasonReport.newAge} anni`}
          title="Eta"
          tone="amber"
          value={String(seasonReport.newAge)}
        />
      </div>

      <section className="border border-cyan-300/20 bg-slate-950/75 p-4 md:p-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
          Fine stagione
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-50">
          Mercato piloti
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {seasonReport.note}
        </p>

        <div className="mt-6 grid gap-3 lg:grid-cols-3">
          {marketOptions.map((option) => (
            <article
              className="border border-white/10 bg-white/[0.03] p-4"
              key={option.id}
            >
              <span
                className={`font-mono text-[0.65rem] uppercase tracking-[0.16em] ${
                  option.tone === "up"
                    ? "text-lime-300"
                    : option.tone === "down"
                      ? "text-amber-300"
                      : "text-cyan-300"
                }`}
              >
                {option.category}
              </span>
              <h3 className="mt-2 text-lg font-semibold text-slate-50">
                {option.label}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                {option.team.name}
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                {option.description}
              </p>
              <ActionButton
                className="mt-4 w-full"
                onClick={() => onMarketChoice(option)}
                variant={option.tone === "up" ? "secondary" : "ghost"}
              >
                Scegli opzione
              </ActionButton>
            </article>
          ))}
        </div>

        {canRetire(driver, career.declineStreak) ? (
          <ActionButton className="mt-4 w-full" onClick={onRetire} variant="danger">
            Ritirati
          </ActionButton>
        ) : null}
      </section>

      <CareerHistoryTable entries={state.careerHistory} />
    </div>
  );
}
