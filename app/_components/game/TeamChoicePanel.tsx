"use client";

import { useMemo } from "react";
import {
  getChampionshipFormat,
  ROLE_PROFILES,
  TEAMS,
} from "@/app/_lib/game/data";
import { getInitialTeamOffers } from "@/app/_lib/game/simulation";
import type { Category, TeamOffer } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";
import { TeamLogo } from "./TeamLogo";

type TeamChoicePanelProps = {
  category: Category;
  driverOverall: number;
  nationalityCode: string;
  onChoose: (offer: TeamOffer) => void;
};

export function TeamChoicePanel({
  category,
  driverOverall,
  nationalityCode,
  onChoose,
}: TeamChoicePanelProps) {
  const offers = useMemo(
    () => getInitialTeamOffers(category, nationalityCode, driverOverall),
    [category, driverOverall, nationalityCode],
  );
  const championshipFormat = getChampionshipFormat(category);
  const teamCount = TEAMS[category].length;

  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-4 lg:p-5">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Fase 1
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
        Scegli un team {category}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Le offerte partono da scouting nazionale e mercato piloti, con una
        quota di casualita a ogni partita.
      </p>
      <div className="mt-4 grid gap-2 border border-white/10 bg-white/[0.03] p-3 text-sm leading-5 text-slate-300 sm:grid-cols-3">
        <p>
          <span className="font-semibold text-slate-100">Formato</span>:{" "}
          {teamCount} team, {championshipFormat.driversPerTeam} piloti/team,{" "}
          {championshipFormat.racesPerSeason} gare.
        </p>
        <p>
          <span className="font-semibold text-cyan-100">Auto</span>: indica la
          velocita immediata della monoposto nelle simulazioni gara.
        </p>
        <p>
          <span className="font-semibold text-lime-100">Sviluppo</span>: indica
          quanto quel team aiuta la crescita dell&apos;OVR a fine stagione.
        </p>
        <p>
          <span className="font-semibold text-amber-100">Ruolo</span>: stabilisce
          responsabilita, priorita tecnica e spazio di crescita nel team.
        </p>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        {offers.map((offer) => {
          const { team } = offer;

          return (
            <article
              className="flex min-w-0 flex-col border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/50"
              key={offer.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <TeamLogo size="lg" teamName={team.name} />
                  <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-slate-50">
                    {team.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">{team.profile}</p>
                  </div>
                </div>
                <span className="shrink-0 border border-white/10 px-2 py-1 font-mono text-xs uppercase text-slate-300">
                  {team.tier}
                </span>
              </div>
              <div className="mt-4 border border-amber-300/20 bg-amber-300/[0.06] p-3">
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-amber-300">
                  Ruolo proposto
                </p>
                <p className="mt-1 font-semibold text-amber-50">{offer.role}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  {ROLE_PROFILES[offer.role].description}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Metric
                  caption="Performance in pista"
                  label="Auto"
                  value={team.carPerformance}
                />
                <Metric
                  caption="Crescita pilota"
                  label="Sviluppo"
                  value={team.developmentBonus}
                />
                <Metric
                  caption="Posti nel team"
                  label="Piloti"
                  value={championshipFormat.driversPerTeam}
                />
              </div>
              <div className="mt-auto pt-4">
                <ActionButton
                  className="w-full"
                  onClick={() => onChoose(offer)}
                  variant="secondary"
                >
                  Firma contratto
                </ActionButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Metric({
  caption,
  label,
  value,
}: {
  caption: string;
  label: string;
  value: number;
}) {
  return (
    <div className="border border-white/10 bg-slate-950/70 p-3">
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 font-mono text-xl font-bold text-cyan-100">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{caption}</p>
    </div>
  );
}
