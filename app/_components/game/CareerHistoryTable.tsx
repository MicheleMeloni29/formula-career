import type { CareerHistoryEntry } from "@/app/_lib/game/types";

type CareerHistoryTableProps = {
  entries: CareerHistoryEntry[];
};

export function CareerHistoryTable({ entries }: CareerHistoryTableProps) {
  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-4 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
            Career log
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-50">
            Storico carriera
          </h2>
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-500">
          Una riga per stagione
        </p>
      </div>

      <div className="mt-5 grid gap-3 md:hidden">
        {entries.length > 0 ? (
          entries.map((entry) => (
            <article
              className="border border-white/10 bg-white/[0.03] p-3"
              key={`${entry.season}-${entry.teamName}-mobile`}
            >
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-cyan-200">
                    {entry.season} / {entry.category} / {entry.age} anni
                  </p>
                  <h3 className="mt-1 truncate text-sm font-semibold text-slate-50">
                    {entry.teamName}
                  </h3>
                </div>
                <StatusBadge status={entry.status} />
              </div>
              <dl className="mt-3 grid grid-cols-5 gap-1 border-t border-white/10 pt-3 text-center">
                <MobileStat
                  label="Pos."
                  value={entry.position ? `P${entry.position}` : "--"}
                />
                <MobileStat label="Win" value={String(entry.wins)} />
                <MobileStat label="P2" value={String(entry.secondPlaces)} />
                <MobileStat label="P3" value={String(entry.thirdPlaces)} />
                <MobileStat label="Pole" value={String(entry.polePositions)} />
              </dl>
            </article>
          ))
        ) : (
          <p className="border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-500">
            Lo storico iniziera dopo la firma del primo contratto.
          </p>
        )}
      </div>

      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left font-mono text-[0.65rem] uppercase tracking-[0.16em] text-slate-500">
              <th className="py-2 pr-3">Anno</th>
              <th className="px-3 py-2">Eta</th>
              <th className="px-3 py-2">Campionato</th>
              <th className="px-3 py-2">Team</th>
              <th className="px-3 py-2 text-right">Pos.</th>
              <th className="px-3 py-2 text-right">Vittorie</th>
              <th className="px-3 py-2 text-right">2 posti</th>
              <th className="px-3 py-2 text-right">3 posti</th>
              <th className="px-3 py-2 text-right">Pole</th>
              <th className="px-3 py-2 text-right">Stato</th>
            </tr>
          </thead>
          <tbody>
            {entries.length > 0 ? (
              entries.map((entry) => (
                <tr
                  className="border-b border-white/5 text-slate-300 last:border-b-0"
                  key={`${entry.season}-${entry.teamName}`}
                >
                  <td className="py-2 pr-3 font-mono text-slate-100">
                    {entry.season}
                  </td>
                  <td className="px-3 py-2 font-mono">{entry.age}</td>
                  <td className="px-3 py-2 font-mono text-cyan-100">
                    {entry.category}
                  </td>
                  <td className="px-3 py-2">{entry.teamName}</td>
                  <td className="px-3 py-2 text-right font-mono">
                    {entry.position ? `P${entry.position}` : "--"}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {entry.wins}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {entry.secondPlaces}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {entry.thirdPlaces}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {entry.polePositions}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <StatusBadge status={entry.status} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="py-5 text-slate-500" colSpan={10}>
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

function StatusBadge({ status }: { status: CareerHistoryEntry["status"] }) {
  return (
    <span
      className={`shrink-0 border px-2 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${
        status === "Finale"
          ? "border-lime-300/30 text-lime-200"
          : "border-amber-300/30 text-amber-200"
      }`}
    >
      {status}
    </span>
  );
}

function MobileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate font-mono text-[0.55rem] uppercase tracking-[0.08em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 truncate font-mono text-sm font-bold text-slate-100">
        {value}
      </dd>
    </div>
  );
}
