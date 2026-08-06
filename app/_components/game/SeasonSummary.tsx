"use client";

import { canRetire } from "@/app/_lib/game/simulation";
import type { GameState, MarketOption } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";
import { TeamLogo } from "./TeamLogo";

type SeasonSummaryProps = {
  state: GameState;
  onMarketChoice: (option: MarketOption) => void;
  onRetire: () => void;
};

export function SeasonSummary({
  state,
  onMarketChoice,
  onRetire,
}: SeasonSummaryProps) {
  const { driver, career, seasonReport, marketOptions } = state;

  if (!driver || !seasonReport) {
    return null;
  }

  if (career.retired) {
    return (
      <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-4 md:p-5">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
          Carriera conclusa
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-50">
          {driver.name} si ritira
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {career.races} gare, {career.wins} vittorie, {career.titles} titoli.
        </p>
      </section>
    );
  }

  const renewalOffered = marketOptions.some(
    (option) => option.team.id === career.currentTeam?.id,
  );

  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-4 md:p-5">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Fine stagione
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50">
        Mercato piloti
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        {seasonReport.note}
      </p>

      {!renewalOffered && career.currentTeam ? (
        <div className="mt-4 border border-rose-300/30 bg-rose-300/[0.07] px-3 py-3 text-sm leading-6 text-rose-100">
          <strong className="font-semibold">Contratto non rinnovato.</strong>{" "}
          {career.currentTeam.name} non propone la permanenza dopo i risultati
          di questa stagione.
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
        {marketOptions.map((option) => (
          <button
            aria-label={`${option.category}, ${option.team.name}, ${option.role}`}
            className={`min-h-20 min-w-0 border bg-white/[0.03] p-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:min-h-24 sm:p-3 ${
              option.tone === "up"
                ? "border-lime-300/30 hover:border-lime-300/70 hover:bg-lime-300/[0.07]"
                : option.tone === "down"
                  ? "border-amber-300/30 hover:border-amber-300/70 hover:bg-amber-300/[0.07]"
                  : "border-cyan-300/25 hover:border-cyan-300/65 hover:bg-cyan-300/[0.06]"
            }`}
            key={option.id}
            onClick={() => onMarketChoice(option)}
            type="button"
          >
            <span
              className={`flex items-center gap-1 font-mono text-[0.48rem] uppercase tracking-[0.06em] sm:text-[0.58rem] sm:tracking-[0.12em] ${
                option.tone === "up"
                  ? "text-lime-300"
                  : option.tone === "down"
                    ? "text-amber-300"
                    : "text-cyan-300"
              }`}
            >
              <span>{option.category}</span>
              <TeamLogo
                className="ml-auto bg-white"
                size="sm"
                teamName={option.team.name}
              />
            </span>
            <span className="mt-2 block [overflow-wrap:anywhere] text-[0.65rem] font-semibold leading-3 text-slate-50 sm:text-sm sm:leading-5">
              {option.team.name}
            </span>
            <span className="mt-1.5 block [overflow-wrap:anywhere] border border-amber-300/20 bg-amber-300/[0.06] px-1 py-1 font-mono text-[0.48rem] uppercase leading-3 tracking-[0.03em] text-amber-200 sm:mt-2 sm:px-2 sm:py-1.5 sm:text-[0.58rem] sm:leading-4 sm:tracking-[0.08em]">
              {option.role}
            </span>
          </button>
        ))}
      </div>

      {canRetire(driver, career.declineStreak) ? (
        <ActionButton
          className="mt-4 w-full"
          onClick={onRetire}
          variant="danger"
        >
          Ritirati
        </ActionButton>
      ) : null}
    </section>
  );
}
