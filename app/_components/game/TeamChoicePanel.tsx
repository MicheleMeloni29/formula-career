"use client";

import { useMemo } from "react";
import { getInitialTeamOffers } from "@/app/_lib/game/simulation";
import type { Category, Team } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";

type TeamChoicePanelProps = {
  category: Category;
  nationalityCode: string;
  onChoose: (team: Team) => void;
};

export function TeamChoicePanel({
  category,
  nationalityCode,
  onChoose,
}: TeamChoicePanelProps) {
  const teams = useMemo(
    () => getInitialTeamOffers(category, nationalityCode),
    [category, nationalityCode],
  );

  return (
    <section className="border border-cyan-300/20 bg-slate-950/75 p-4 sm:p-5 lg:p-7">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Fase 1
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
        Scegli un team {category}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Le offerte partono da scouting nazionale e mercato piloti, con una
        quota di random su ogni nuova carriera.
      </p>
      <div className="mt-4 grid gap-2 border border-white/10 bg-white/[0.03] p-3 text-sm leading-5 text-slate-300 sm:grid-cols-2">
        <p>
          <span className="font-semibold text-cyan-100">Auto</span>: indica la
          velocita immediata della monoposto nelle simulazioni gara.
        </p>
        <p>
          <span className="font-semibold text-lime-100">Sviluppo</span>: indica
          quanto quel team aiuta la crescita dell&apos;OVR a fine stagione.
        </p>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        {teams.map((team) => (
          <article
            className="flex min-w-0 flex-col border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/50"
            key={team.id}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-50">
                  {team.name}
                </h3>
                <p className="mt-1 text-sm text-slate-400">{team.profile}</p>
              </div>
              <span className="border border-white/10 px-2 py-1 font-mono text-xs uppercase text-slate-300">
                {team.tier}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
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
            </div>
            <div className="mt-auto pt-4">
              <ActionButton
                className="w-full"
                onClick={() => onChoose(team)}
                variant="secondary"
              >
                Firma contratto
              </ActionButton>
            </div>
          </article>
        ))}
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
