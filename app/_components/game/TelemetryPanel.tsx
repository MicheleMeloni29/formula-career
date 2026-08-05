type TelemetryPanelProps = {
  title: string;
  value: string;
  caption: string;
  tone?: "cyan" | "lime" | "amber" | "rose";
};

const toneClasses = {
  cyan: "text-cyan-200 border-cyan-300/30",
  lime: "text-lime-200 border-lime-300/30",
  amber: "text-amber-200 border-amber-300/30",
  rose: "text-rose-200 border-rose-300/30",
};

export function TelemetryPanel({
  title,
  value,
  caption,
  tone = "cyan",
}: TelemetryPanelProps) {
  return (
    <section
      className={`min-w-0 overflow-hidden border bg-slate-950/70 p-3 shadow-[0_0_24px_rgba(34,211,238,0.08)] sm:p-4 ${toneClasses[tone]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-slate-500">
            {title}
          </p>
          <p className="mt-2 font-mono text-3xl font-bold">{value}</p>
          <p className="mt-1 text-sm text-slate-400">{caption}</p>
        </div>
        <svg
          aria-hidden="true"
          className="hidden h-16 w-24 shrink-0 text-current opacity-70 min-[390px]:block"
          viewBox="0 0 120 72"
        >
          <path
            d="M9 47 C21 13, 46 12, 55 32 S87 64, 106 37 C119 19, 92 6, 72 13"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="4"
          />
          <path
            d="M13 52 L104 52"
            fill="none"
            stroke="currentColor"
            strokeDasharray="4 7"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <circle cx="56" cy="33" fill="currentColor" r="4" />
        </svg>
      </div>
      <div className="mt-4 grid grid-cols-12 gap-1">
        {Array.from({ length: 12 }, (_, index) => (
          <span
            className="h-1.5 bg-current opacity-30"
            key={index}
            style={{ opacity: 0.15 + ((index % 5) + 1) * 0.12 }}
          />
        ))}
      </div>
    </section>
  );
}
