"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { GameProvider, useGame } from "@/app/_lib/game/GameProvider";
import { getChampionshipFormat } from "@/app/_lib/game/data";
import {
  buildRandomEvent,
  resolveEventChoice,
} from "@/app/_lib/game/simulation";
import type { CareerHistoryEntry, GameState } from "@/app/_lib/game/types";
import { CareerHistoryTable } from "./CareerHistoryTable";
import { DriverCreationForm } from "./DriverCreationForm";
import { EventChoiceCard } from "./EventChoiceCard";
import { SeasonSummary } from "./SeasonSummary";
import { TeamChoicePanel } from "./TeamChoicePanel";
import { TopBar } from "./TopBar";

export function GameShell() {
  return (
    <GameProvider>
      <GameDashboard />
    </GameProvider>
  );
}

function GameDashboard() {
  const { state, dispatch } = useGame();
  const { career, driver } = state;
  const currentTeam = career.currentTeam;
  const seasonStartEvent = useMemo(
    () =>
      buildRandomEvent(
        "season-start",
        3,
        `${career.season}-${currentTeam?.id ?? "no-team"}`,
      ),
    [career.season, currentTeam?.id],
  );
  const summerBreakEvent = useMemo(
    () => buildRandomEvent("summer-break", 3, career.season),
    [career.season],
  );

  useEffect(() => {
    if (
      state.phase !== "SIM_PRIMA_META" &&
      state.phase !== "SIM_SECONDA_META"
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      dispatch({ type: "SIMULATE_RACE_STEP" });
    }, 110);

    return () => window.clearInterval(interval);
  }, [state.phase, dispatch]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-950 text-slate-100 telemetry-grid">
      <TopBar />
      <main className="mx-auto flex w-full flex-1 min-w-0 max-w-[90rem] flex-col gap-3 px-2 pb-3 pt-16 sm:px-4 lg:px-6">
        {/* Metà Superiore: Storico Carriera sempre presente (50% altezza schermo) */}
        <div className="h-[calc(48vh-2rem)] min-h-[170px] w-full shrink-0">
          <CareerHistoryTable entries={state.careerHistory} />
        </div>

        {/* Metà Inferiore: Scelte e Fasi di gioco (50% altezza schermo) */}
        <div className="career-scrollbar h-[calc(52vh-2rem)] min-h-[220px] w-full flex-1 overflow-y-auto pr-1">
          {state.phase === "CREAZIONE" ? <DriverCreationForm /> : null}

          {state.phase === "INIZIO_STAGIONE" && !currentTeam ? (
            <TeamChoicePanel
              category={career.category}
              driverOverall={driver?.overall ?? 50}
              nationalityCode={driver?.nationalityCode ?? "IT"}
              onChoose={(offer) =>
                dispatch({ type: "SELECT_TEAM", payload: offer })
              }
            />
          ) : null}

          {state.phase === "INIZIO_STAGIONE" && currentTeam ? (
            <EventChoiceCard
              event={seasonStartEvent}
              onComplete={(event) =>
                dispatch({ type: "RESOLVE_START_EVENT", payload: event })
              }
              resolveChoice={(choice) =>
                resolveEventChoice(choice, driver?.overall ?? 50)
              }
            />
          ) : null}

          {state.phase === "SIM_PRIMA_META" || state.phase === "SIM_SECONDA_META" ? (
            <ActiveSimulationPanel state={state} />
          ) : null}

          {state.phase === "SCELTA_PAUSA_ESTIVA" ? (
            <EventChoiceCard
              event={summerBreakEvent}
              onComplete={(event) =>
                dispatch({ type: "RESOLVE_SUMMER_EVENT", payload: event })
              }
              resolveChoice={(choice) =>
                resolveEventChoice(choice, driver?.overall ?? 50)
              }
            />
          ) : null}

          {state.phase === "FINE_STAGIONE" ? (
            <SeasonSummary
              onMarketChoice={(option) =>
                dispatch({ type: "CHOOSE_MARKET_OPTION", payload: option })
              }
              onRetire={() => dispatch({ type: "RETIRE" })}
              state={state}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}

function ActiveSimulationPanel({ state }: { state: GameState }) {
  const format = getChampionshipFormat(state.career.category);
  const totalRaces = format.racesPerSeason;
  const currentRaceCount = state.raceResults.length;
  const latestRace = state.raceResults.at(-1);

  return (
    <section className="min-w-0 border border-cyan-400/40 bg-slate-950/85 p-3 sm:p-4 shadow-[0_0_25px_rgba(34,211,238,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex h-3 w-3 rounded-full bg-cyan-500"></span>
          </span>
          <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-cyan-300 sm:text-base">
            {state.phase === "SIM_PRIMA_META"
              ? "Simulazione In Corso (1ª Metà)"
              : "Simulazione In Corso (2ª Metà)"}
          </h2>
        </div>
        <div className="font-mono text-xs font-bold text-slate-200 bg-cyan-950/60 border border-cyan-500/30 px-2.5 py-1 rounded">
          Gara {currentRaceCount} / {totalRaces}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-mono text-xs text-slate-300">
          {latestRace ? (
            <span>
              <span className="text-cyan-400 font-semibold">
                GP {latestRace.race}:
              </span>{" "}
              P{latestRace.position} ({latestRace.points} pt){" "}
              {latestRace.note ? (
                <span className="text-slate-400 font-normal">
                  — {latestRace.note}
                </span>
              ) : null}
            </span>
          ) : (
            <span className="text-slate-400 italic">
              Avvio telemetria di gara in corso...
            </span>
          )}
        </p>
        <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-900 border border-cyan-500/30">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-lime-400 transition-all duration-200 ease-out"
            style={{ width: `${(currentRaceCount / totalRaces) * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
