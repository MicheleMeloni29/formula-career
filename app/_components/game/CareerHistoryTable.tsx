"use client";

import { useEffect, useRef } from "react";
import type { CareerHistoryEntry } from "@/app/_lib/game/types";

type CareerHistoryTableProps = {
  entries: CareerHistoryEntry[];
};

export function CareerHistoryTable({ entries }: CareerHistoryTableProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const latestEntry = entries.at(-1);

  useEffect(() => {
    const animationFrame = window.requestAnimationFrame(() => {
      const container = scrollContainerRef.current;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [entries.length, latestEntry?.overallEnd, latestEntry?.races]);

  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 py-2 sm:p-3">
      <div className="flex items-end justify-between gap-3 px-2 sm:px-0">
        <div>
          <p className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.16em] text-cyan-300">
            Career log
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-50 sm:text-xl">
            Storico carriera
          </h2>
        </div>
        <p className="hidden font-mono text-[0.55rem] uppercase tracking-[0.1em] text-slate-500 sm:block">
          Una riga per stagione
        </p>
      </div>

      <div
        className="career-scrollbar mt-2 max-h-[clamp(8rem,28dvh,16rem)] overflow-auto overscroll-contain"
        ref={scrollContainerRef}
      >
        <table
          aria-label="Storico annuale della carriera"
          className="w-full min-w-[520px] table-fixed border-collapse"
        >
          <colgroup>
            <col className="w-9" />
            <col className="w-11" />
            <col className="w-16" />
            <col className="w-10" />
            <col className="w-10" />
            <col className="w-8" />
            <col className="w-8" />
            <col className="w-10" />
            <col className="w-11" />
            <col className="w-12" />
            <col className="w-12" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-950">
            <tr className="border-b border-white/10 text-center font-mono text-[0.5rem] uppercase tracking-[0.04em] text-slate-500">
              <th className="px-0.5 py-1.5">Eta</th>
              <th className="px-0.5 py-1.5">Team</th>
              <th className="px-0.5 py-1.5">OVR</th>
              <th className="px-0.5 py-1.5">Gare</th>
              <th className="px-0.5 py-1.5">Pos.</th>
              <th className="px-0.5 py-1.5 text-amber-300">1</th>
              <th className="px-0.5 py-1.5 text-slate-300">2</th>
              <th className="px-0.5 py-1.5">Pole</th>
              <th className="px-0.5 py-1.5">Crash</th>
              <th className="px-0.5 py-1.5">Guasti</th>
              <th className="px-0.5 py-1.5">Penalty</th>
            </tr>
          </thead>
          <tbody>
            {entries.length > 0 ? (
              entries.map((entry) => (
                <tr
                  className={`border-b border-white/5 text-center font-mono text-[0.65rem] text-slate-300 last:border-b-0 ${
                    entry.status === "In corso" ? "bg-cyan-300/[0.035]" : ""
                  }`}
                  key={entry.season}
                >
                  <td className="px-0.5 py-1.5">{entry.age}</td>
                  <td className="px-0.5 py-1.5">
                    <TeamIcon teamName={entry.teamName} />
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
                  <td className="px-0.5 py-1.5">{entry.races}</td>
                  <td
                    className="px-0.5 py-1.5"
                    title={
                      entry.status === "Finale"
                        ? "Posizione finale"
                        : "Posizione parziale"
                    }
                  >
                    {entry.position ? `P${entry.position}` : "--"}
                  </td>
                  <td className="px-0.5 py-1.5 font-bold text-amber-300">
                    {entry.wins}
                  </td>
                  <td className="px-0.5 py-1.5 font-bold text-slate-200">
                    {entry.secondPlaces}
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
              ))
            ) : (
              <tr>
                <td
                  className="py-4 text-center text-xs text-slate-500"
                  colSpan={11}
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

const teamBadgeTones = [
  "border-cyan-300/50 bg-cyan-300/10 text-cyan-100",
  "border-lime-300/50 bg-lime-300/10 text-lime-100",
  "border-amber-300/50 bg-amber-300/10 text-amber-100",
  "border-rose-300/50 bg-rose-300/10 text-rose-100",
] as const;

function TeamIcon({ teamName }: { teamName: string }) {
  const words = teamName
    .replace(/\b(racing|motorsport|formula|team)\b/gi, "")
    .trim()
    .split(/\s+/);
  const initials = (
    words.length === 1
      ? words[0].slice(0, 3)
      : words
          .slice(0, 3)
          .map((word) => word[0])
          .join("")
  ).toUpperCase();
  const toneIndex =
    [...teamName].reduce(
      (total, character) => total + character.charCodeAt(0),
      0,
    ) % teamBadgeTones.length;

  return (
    <span
      aria-label={`Team ${teamName}`}
      className={`mx-auto inline-flex h-6 w-6 shrink-0 items-center justify-center border font-mono text-[0.48rem] font-bold ${teamBadgeTones[toneIndex]}`}
      role="img"
      title={teamName}
    >
      {initials || teamName.slice(0, 2).toUpperCase()}
    </span>
  );
}
