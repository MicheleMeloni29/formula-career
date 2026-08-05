"use client";

import { useMemo, type ReactNode } from "react";
import { GameProvider, useGame } from "@/app/_lib/game/GameProvider";
import {
  buildRandomEvent,
  resolveEventChoice,
} from "@/app/_lib/game/simulation";
import type { CareerHistoryEntry } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";
import { CareerHistoryTable } from "./CareerHistoryTable";
import { DriverCreationForm } from "./DriverCreationForm";
import { EventChoiceCard } from "./EventChoiceCard";
import { SeasonSummary } from "./SeasonSummary";
import { TeamChoicePanel } from "./TeamChoicePanel";
import { TelemetryPanel } from "./TelemetryPanel";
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 telemetry-grid">
      <TopBar />
      <main className="mx-auto w-full min-w-0 max-w-[90rem] px-0 pb-10 pt-20 sm:px-3 lg:px-6 2xl:px-0">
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
          <CareerPhase entries={state.careerHistory}>
            <div className="grid min-w-0 gap-3">
              <EventChoiceCard
                event={seasonStartEvent}
                onComplete={(event) =>
                  dispatch({ type: "RESOLVE_START_EVENT", payload: event })
                }
                resolveChoice={(choice) =>
                  resolveEventChoice(choice, driver?.overall ?? 50)
                }
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <TelemetryPanel
                  caption={currentTeam.name}
                  title="Ruolo attuale"
                  value={career.currentRole ?? "--"}
                />
                <TelemetryPanel
                  caption="Velocita auto contro margine di crescita"
                  title="Car / Dev"
                  tone="amber"
                  value={`${currentTeam.carPerformance}/${currentTeam.developmentBonus}`}
                />
              </div>
            </div>
          </CareerPhase>
        ) : null}

        {state.phase === "SIM_PRIMA_META" ? (
          <CareerPhase entries={state.careerHistory}>
            <SimPanel
              caption="Cinque gare con stile di guida applicato a ogni round."
              cta="Simula prima meta"
              onSimulate={() => dispatch({ type: "SIMULATE_FIRST_HALF" })}
              title="Prima meta stagione"
            />
          </CareerPhase>
        ) : null}

        {state.phase === "SCELTA_PAUSA_ESTIVA" ? (
          <CareerPhase entries={state.careerHistory}>
            <EventChoiceCard
              event={summerBreakEvent}
              onComplete={(event) =>
                dispatch({ type: "RESOLVE_SUMMER_EVENT", payload: event })
              }
              resolveChoice={(choice) =>
                resolveEventChoice(choice, driver?.overall ?? 50)
              }
            />
          </CareerPhase>
        ) : null}

        {state.phase === "SIM_SECONDA_META" ? (
          <CareerPhase entries={state.careerHistory}>
            <SimPanel
              caption="La seconda meta chiude il campionato e apre il mercato."
              cta="Simula seconda meta"
              onSimulate={() => dispatch({ type: "SIMULATE_SECOND_HALF" })}
              title="Seconda meta stagione"
            />
          </CareerPhase>
        ) : null}

        {state.phase === "FINE_STAGIONE" ? (
          <CareerPhase entries={state.careerHistory}>
            <SeasonSummary
              onMarketChoice={(option) =>
                dispatch({ type: "CHOOSE_MARKET_OPTION", payload: option })
              }
              onRetire={() => dispatch({ type: "RETIRE" })}
              state={state}
            />
          </CareerPhase>
        ) : null}

        {driver ? (
          <footer className="mt-8 border-t border-white/10 px-2 pt-4 text-xs text-slate-500 sm:px-0">
            <p>
              {driver.nationality} - stile {driver.style} - RNG attivo su eventi
              e risultati gara.
            </p>
          </footer>
        ) : null}
      </main>
    </div>
  );
}

function CareerPhase({
  children,
  entries,
}: {
  children: ReactNode;
  entries: CareerHistoryEntry[];
}) {
  return (
    <div className="grid min-w-0 gap-3">
      <CareerHistoryTable entries={entries} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function SimPanel({
  caption,
  cta,
  onSimulate,
  title,
}: {
  caption: string;
  cta: string;
  onSimulate: () => void;
  title: string;
}) {
  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-4 md:p-5">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Sim engine
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
        {caption}
      </p>
      <ActionButton className="mt-6 w-full sm:w-auto" onClick={onSimulate}>
        {cta}
      </ActionButton>
    </section>
  );
}
