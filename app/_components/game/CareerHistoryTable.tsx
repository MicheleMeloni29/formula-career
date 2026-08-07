"use client";

import { useEffect, useRef } from "react";
import type { CareerHistoryEntry } from "@/app/_lib/game/types";
import { TeamLogo } from "./TeamLogo";

type CareerHistoryTableProps = {
  entries: CareerHistoryEntry[];
};

export function CareerHistoryTable({ entries }: CareerHistoryTableProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const latestEntry = entries.at(-1);
  const isLive = latestEntry?.status === "In corso";

  useEffect(() => {
    const animationFrame = window.requestAnimationFrame(() => {
      const container = scrollContainerRef.current;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [
    entries.length,
    latestEntry?.overallEnd,
    latestEntry?.points,
    latestEntry?.races,
    latestEntry?.thirdPlaces,
  ]);

  return (
    <section className="flex h-full min-w-0 flex-col border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-3">
      <div className="flex items-center justify-between gap-3 px-2 sm:px-0">
        <div className="flex items-center gap-2">
          <h2 className="mt-1 text-lg font-semibold text-slate-50 sm:text-xl">
            Storico carriera
          </h2>
        </div>
      </div>

      <div
        className="career-scrollbar mt-2 flex-1 overflow-auto overscroll-contain"
        ref={scrollContainerRef}
      >
        <table
          aria-label="Storico annuale della carriera"
          className="w-full min-w-[610px] table-fixed border-collapse"
        >
          <colgroup>
            <col className="w-9" />
            <col className="w-11" />
            <col className="w-16" />
            <col className="w-10" />
            <col className="w-10" />
            <col className="w-12" />
            <col className="w-8" />
            <col className="w-8" />
            <col className="w-8" />
            <col className="w-10" />
            <col className="w-11" />
            <col className="w-12" />
            <col className="w-12" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-950">
            <tr className="border-b border-white/10 text-center font-mono text-[0.5rem] uppercase tracking-[0.04em] text-slate-500 tabular-nums">
              <th className="px-0.5 py-1.5">Eta</th>
              <th className="px-0.5 py-1.5">Team</th>
              <th className="px-0.5 py-1.5">OVR</th>
              <th className="px-0.5 py-1.5 text-cyan-300">Gare</th>
              <th className="px-0.5 py-1.5">Pos.</th>
              <th className="px-0.5 py-1.5 text-cyan-300">Pt</th>
              <th className="px-0.5 py-1.5 text-amber-300">1</th>
              <th className="px-0.5 py-1.5 text-slate-300">2</th>
              <th className="px-0.5 py-1.5 text-orange-300">3</th>
              <th className="px-0.5 py-1.5">Pole</th>
              <th className="px-0.5 py-1.5">Crash</th>
              <th className="px-0.5 py-1.5">Guasti</th>
              <th className="px-0.5 py-1.5">Penalty</th>
            </tr>
          </thead>
          <tbody>
            {entries.length > 0 ? (
              entries.map((entry) => {
                const isCurrentActive = entry.status === "In corso";
                return (
                  <tr
                    className={`border-b border-white/5 text-center font-mono text-[0.65rem] tabular-nums text-slate-300 transition-colors duration-150 last:border-b-0 ${isCurrentActive
                        ? "bg-gradient-to-r from-cyan-950/60 via-slate-900 to-cyan-950/60 text-cyan-100 shadow-[inset_0_0_12px_rgba(34,211,238,0.15)] border-y border-cyan-500/30"
                        : ""
                      }`}
                    key={entry.season}
                  >
                    <td className="px-0.5 py-1.5">{entry.age}</td>
                    <td className="px-0.5 py-1.5">
                      <TeamLogo
                        className="mx-auto"
                        size="sm"
                        teamName={entry.teamName}
                      />
                    </td>
                    <td
                      className={
                        entry.overallEnd > entry.overallStart
                          ? "px-0.5 py-1.5 text-lime-300"
                          : entry.overallEnd < entry.overallStart
                            ? "px-0.5 py-1.5 text-rose-300"
                            : "px-0.5 py-1.5"
                      }
                      title={`Overall stagione ${entry.overallStart} a ${entry.overallEnd}`}
                    >
                      {formatOverall(entry)}
                    </td>
                    <td
                      className={`px-0.5 py-1.5 font-bold ${isCurrentActive ? "text-cyan-300 font-extrabold" : ""
                        }`}
                    >
                      {entry.races}
                    </td>
                    <td
                      className="px-0.5 py-1.5 font-medium"
                      title={
                        entry.status === "Finale"
                          ? "Posizione finale"
                          : "Posizione parziale"
                      }
                    >
                      {entry.position ? `P${entry.position}` : "--"}
                    </td>
                    <td
                      className="px-0.5 py-1.5 font-bold text-cyan-200"
                      title="Punti stagionali"
                    >
                      {entry.points}
                    </td>
                    <td className="px-0.5 py-1.5 font-bold text-amber-300">
                      {entry.wins}
                    </td>
                    <td className="px-0.5 py-1.5 font-bold text-slate-200">
                      {entry.secondPlaces}
                    </td>
                    <td className="px-0.5 py-1.5 font-bold text-orange-200">
                      {entry.thirdPlaces}
                    </td>
                    <td className="px-0.5 py-1.5">{entry.polePositions}</td>
                    <td className="px-0.5 py-1.5 text-rose-200">
                      {entry.incidents}
                    </td>
                    <td className="px-0.5 py-1.5 text-amber-200">
                      {entry.mechanicalFailures}
                    </td>
                    <td className="px-0.5 py-1.5 text-orange-200">
                      {entry.penalties}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  className="py-4 text-center text-xs text-slate-500"
                  colSpan={13}
                >
                  Lo storico iniziera dopo la firma del primo contratto.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function formatOverall(entry: CareerHistoryEntry) {
  return entry.overallStart === entry.overallEnd
    ? String(entry.overallStart)
    : `${entry.overallStart}>${entry.overallEnd}`;
}
