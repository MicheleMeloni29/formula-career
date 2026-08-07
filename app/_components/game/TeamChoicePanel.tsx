"use client";

import { useMemo } from "react";
import { ROLE_PROFILES } from "@/app/_lib/game/data";
import { getInitialTeamOffers } from "@/app/_lib/game/simulation";
import type { Category, TeamOffer } from "@/app/_lib/game/types";
import { TeamLogo } from "./TeamLogo";

type TeamChoicePanelProps = {
  category: Category;
  driverOverall: number;
  nationalityCode: string;
  onChoose: (offer: TeamOffer) => void;
};

const roleStyles = {
  "Primo pilota": {
    badge: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    glow: "group-hover:border-amber-400/60 group-hover:shadow-[0_0_20px_rgba(251,191,36,0.15)]",
    line: "from-amber-400 via-orange-400 to-amber-500",
  },
  "Secondo pilota": {
    badge: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
    glow: "group-hover:border-cyan-400/60 group-hover:shadow-[0_0_20px_rgba(34,211,238,0.15)]",
    line: "from-cyan-400 via-teal-400 to-emerald-400",
  },
  "Terzo pilota": {
    badge: "border-slate-400/40 bg-slate-400/10 text-slate-300",
    glow: "group-hover:border-slate-300/60 group-hover:shadow-[0_0_20px_rgba(148,163,184,0.15)]",
    line: "from-slate-400 via-slate-500 to-cyan-400",
  },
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

  return (
    <section className="min-w-0 border border-cyan-400/20 bg-slate-950/80 p-2.5 sm:p-5 lg:p-6 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 pb-3 sm:pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[0.6rem] sm:text-xs font-bold uppercase tracking-[0.16em] text-cyan-400">
            <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-cyan-400 animate-pulse" />
            Mercato Piloti — {category}
          </span>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
            Scegli la tua scuderia
          </h2>
        </div>
      </div>

      {/* Grid a 3 colonne affiancate sia su Mobile che su Desktop */}
      <div className="mt-3 sm:mt-5 grid grid-cols-3 gap-2 sm:gap-4 lg:gap-5">
        {offers.map((offer) => {
          const { team } = offer;
          const style = roleStyles[offer.role];

          return (
            <article
              className={`group relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden border border-white/10 bg-slate-900/50 p-2.5 sm:p-4 lg:p-5 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-slate-900/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 ${style.glow}`}
              key={offer.id}
              onClick={() => onChoose(offer)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onChoose(offer);
                }
              }}
              role="button"
              tabIndex={0}
            >
              {/* Top Accent Line */}
              <div
                className={`absolute left-0 right-0 top-0 h-1 bg-gradient-to-r ${style.line} opacity-50 transition-opacity duration-300 group-hover:opacity-100`}
              />

              <div>
                {/* Header Scuderia */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3">
                  <div className="flex h-9 w-9 sm:h-12 sm:w-12 shrink-0 items-center justify-center border border-white/10 bg-slate-950/80 p-1.5 shadow-inner">
                    <TeamLogo size="md" teamName={team.name} />
                  </div>
                  <div className="min-w-0 w-full">
                    <h3 className="truncate text-xs sm:text-base lg:text-lg font-bold text-slate-50 transition-colors duration-200 group-hover:text-cyan-300">
                      {team.name}
                    </h3>
                  </div>
                </div>

                {/* Blocco Ruolo Proposto */}
                <div className="mt-2.5 sm:mt-4  p-2 sm:p-3">
                  <span
                    className={`inline-block px-1.5 py-0.5 font-mono text-[0.55rem] sm:text-[0.65rem] font-bold uppercase tracking-wider text-center ${style.badge}`}
                  >
                    {offer.role}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
