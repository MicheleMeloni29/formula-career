import type { EventOutcome } from "./types";

type Impact = {
  label: string;
  range?: [number, number];
  value?: number;
};

export function formatOutcomeImpact(
  outcome: EventOutcome,
  mode: "preview" | "resolved" = "resolved",
) {
  const impacts: Impact[] = [
    {
      label: "OVR",
      value: outcome.overallDelta,
      range: outcome.overallDeltaRange,
    },
    {
      label: "Passo",
      value: outcome.performanceBonus,
      range: outcome.performanceBonusRange,
    },
    {
      label: "Feeling",
      value: outcome.trackFeelDelta,
      range: outcome.trackFeelDeltaRange,
    },
    {
      label: "Incidenti",
      value: outcome.riskDelta,
      range: outcome.riskDeltaRange,
    },
    {
      label: "Guasti",
      value: outcome.mechanicalRiskDelta,
      range: outcome.mechanicalRiskDeltaRange,
    },
    {
      label: "Penalita",
      value: outcome.penaltyRiskDelta,
      range: outcome.penaltyRiskDeltaRange,
    },
    {
      label: "Sviluppo",
      value: outcome.developmentBonusDelta,
      range: outcome.developmentBonusDeltaRange,
    },
  ];
  const formatted = impacts
    .map((impact) => formatImpact(impact, mode))
    .filter(Boolean);

  return formatted.length > 0
    ? formatted.join(" / ")
    : "Nessuna variazione alle statistiche";
}

function formatImpact(impact: Impact, mode: "preview" | "resolved") {
  if (mode === "preview" && impact.range) {
    const [minimum, maximum] = impact.range;

    if (minimum === 0 && maximum === 0) {
      return "";
    }

    return `${impact.label} ${formatSigned(minimum)} a ${formatSigned(maximum)}`;
  }

  if (!impact.value) {
    return "";
  }

  return `${impact.label} ${formatSigned(impact.value)}`;
}

function formatSigned(value: number) {
  return `${value > 0 ? "+" : ""}${value}`;
}
