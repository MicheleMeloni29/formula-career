"use client";

import { useMemo } from "react";
import { GameProvider, useGame } from "@/app/_lib/game/GameProvider";
import { buildRandomEvent } from "@/app/_lib/game/simulation";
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
      <main className="mx-auto w-full max-w-[90rem] px-3 pb-10 pt-28 sm:px-5 md:pt-24 lg:px-8 2xl:px-0">
        {state.lastEvent ? (
          <div
            className={`mb-4 min-w-0 border p-3 text-sm sm:p-4 ${
              state.lastEvent.succeeded
                ? "border-lime-300/30 bg-lime-300/10 text-lime-50"
                : "border-rose-300/30 bg-rose-300/10 text-rose-50"
            }`}
          >
            <p className="font-semibold">
              {state.lastEvent.succeeded ? "Esito positivo" : "Esito negativo"}:
              {" "}
              {state.lastEvent.outcome.title}
            </p>
            <p className="mt-1 opacity-80">
              {state.lastEvent.outcome.description}
            </p>
            <p className="mt-3 break-words font-mono text-xs uppercase leading-5 tracking-[0.1em] opacity-80 sm:tracking-[0.14em]">
              {formatOutcomeDelta(state.lastEvent.outcome)}
            </p>
          </div>
        ) : null}

        {state.phase === "CREAZIONE" ? <DriverCreationForm /> : null}

        {state.phase === "INIZIO_STAGIONE" && !currentTeam ? (
          <TeamChoicePanel
            category={career.category}
            nationalityCode={driver?.nationalityCode ?? "IT"}
            onChoose={(team) => dispatch({ type: "SELECT_TEAM", payload: team })}
          />
        ) : null}

        {state.phase === "INIZIO_STAGIONE" && currentTeam ? (
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(16rem,0.7fr)_minmax(0,1.3fr)]">
            <div className="grid gap-4">
              <TelemetryPanel
                caption={currentTeam.name}
                title="Team attuale"
                value={career.category}
              />
              <TelemetryPanel
                caption="Velocita auto contro margine di crescita"
                title="Car / Dev"
                tone="amber"
                value={`${currentTeam.carPerformance}/${currentTeam.developmentBonus}`}
              />
            </div>
            <EventChoiceCard
              event={seasonStartEvent}
              onChoose={(choice) =>
                dispatch({ type: "RESOLVE_START_EVENT", payload: choice })
              }
            />
          </div>
        ) : null}

        {state.phase === "SIM_PRIMA_META" ? (
          <SimPanel
            caption="Cinque gare, RNG pesante e stile guida applicato a ogni round."
            cta="Simula prima meta"
            onSimulate={() => dispatch({ type: "SIMULATE_FIRST_HALF" })}
            title="Prima meta stagione"
          />
        ) : null}

        {state.phase === "SCELTA_PAUSA_ESTIVA" ? (
          <div className="grid gap-4">
            <CareerHistoryTable entries={state.careerHistory} />
            <EventChoiceCard
              event={summerBreakEvent}
              onChoose={(choice) =>
                dispatch({ type: "RESOLVE_SUMMER_EVENT", payload: choice })
              }
            />
          </div>
        ) : null}

        {state.phase === "SIM_SECONDA_META" ? (
          <div className="grid gap-4">
            <CareerHistoryTable entries={state.careerHistory} />
            <SimPanel
              caption="La seconda meta chiude il campionato e apre il mercato."
              cta="Simula seconda meta"
              onSimulate={() => dispatch({ type: "SIMULATE_SECOND_HALF" })}
              title="Seconda meta stagione"
            />
          </div>
        ) : null}

        {state.phase === "FINE_STAGIONE" ? (
          <SeasonSummary
            onMarketChoice={(option) =>
              dispatch({ type: "CHOOSE_MARKET_OPTION", payload: option })
            }
            onReset={() => dispatch({ type: "RESET_GAME" })}
            onRetire={() => dispatch({ type: "RETIRE" })}
            state={state}
          />
        ) : null}

        {driver ? (
          <footer className="mt-8 border-t border-white/10 pt-4 text-xs text-slate-500">
            {driver.nationality} - stile {driver.style} - RNG attivo su eventi e
            risultati gara.
          </footer>
        ) : null}
      </main>
    </div>
  );
}

function formatOutcomeDelta(outcome: {
  overallDelta?: number;
  performanceBonus?: number;
  riskDelta?: number;
  developmentBonusDelta?: number;
}) {
  const parts = [
    formatDelta("OVR", outcome.overallDelta),
    formatDelta("Passo", outcome.performanceBonus),
    formatDelta("Rischio gara", outcome.riskDelta),
    formatDelta("Sviluppo", outcome.developmentBonusDelta),
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" / ") : "Nessun impatto numerico";
}

function formatDelta(label: string, value: number | undefined) {
  if (!value) {
    return "";
  }

  return `${label} ${value > 0 ? "+" : ""}${value}`;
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
    <section className="border border-cyan-300/20 bg-slate-950/75 p-4 md:p-6">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Sim engine
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
        {caption}
      </p>
      <div className="mt-6 grid gap-3 lg:grid-cols-3 lg:gap-4">
        <TelemetryPanel
          caption="Formula: OVR + auto + stile + random"
          title="Input score"
          value="+/-25"
        />
        <TelemetryPanel
          caption="Il rischio puo creare DNF o exploit"
          title="Varianza"
          tone="amber"
          value="Alta"
        />
        <TelemetryPanel
          caption="Ogni run produce una carriera diversa"
          title="RNG"
          tone="lime"
          value="Live"
        />
      </div>
      <ActionButton className="mt-6 w-full sm:w-auto" onClick={onSimulate}>
        {cta}
      </ActionButton>
    </section>
  );
}
