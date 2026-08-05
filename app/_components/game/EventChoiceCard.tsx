"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { formatOutcomeImpact } from "@/app/_lib/game/outcome-format";
import type {
  EventChoice,
  EventOutcome,
  GameEvent,
  ResolvedEvent,
} from "@/app/_lib/game/types";

type OutcomeSide = "positive" | "negative" | "neutral";

type RouletteState = {
  activeSide: OutcomeSide | null;
  choice: EventChoice;
  phase: "spinning" | "settled";
  resolved: ResolvedEvent;
};

type EventChoiceCardProps = {
  event: GameEvent;
  onComplete: (event: ResolvedEvent) => void;
  resolveChoice: (choice: EventChoice) => ResolvedEvent;
};

export function EventChoiceCard({
  event,
  onComplete,
  resolveChoice,
}: EventChoiceCardProps) {
  const [roulette, setRoulette] = useState<RouletteState | null>(null);
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
      }

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  function startRoulette(choice: EventChoice) {
    if (roulette) {
      return;
    }

    const resolved = resolveChoice(choice);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (choice.riskFree) {
      setRoulette({
        activeSide: null,
        choice,
        phase: "spinning",
        resolved,
      });
      timeoutRef.current = window.setTimeout(
        () => {
          setRoulette({
            activeSide: "neutral",
            choice,
            phase: "settled",
            resolved,
          });
          scheduleAutomaticAdvance(resolved, reducedMotion);
        },
        reducedMotion ? 120 : 650,
      );
      return;
    }

    let activeSide: OutcomeSide = "positive";
    setRoulette({ activeSide, choice, phase: "spinning", resolved });

    if (!reducedMotion) {
      intervalRef.current = window.setInterval(() => {
        activeSide = activeSide === "positive" ? "negative" : "positive";
        setRoulette({ activeSide, choice, phase: "spinning", resolved });
      }, 105);
    }

    timeoutRef.current = window.setTimeout(
      () => {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        setRoulette({
          activeSide: resolved.succeeded ? "positive" : "negative",
          choice,
          phase: "settled",
          resolved,
        });
        scheduleAutomaticAdvance(resolved, reducedMotion);
      },
      reducedMotion ? 120 : 1575,
    );
  }

  function scheduleAutomaticAdvance(
    resolved: ResolvedEvent,
    reducedMotion: boolean,
  ) {
    timeoutRef.current = window.setTimeout(
      () => onComplete(resolved),
      reducedMotion ? 180 : 900,
    );
  }

  function handleChoiceKeyDown(
    event: KeyboardEvent<HTMLElement>,
    choice: EventChoice,
  ) {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    startRoulette(choice);
  }

  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-3 lg:p-4">
      <p className="font-mono text-[0.65rem] font-bold uppercase tracking-[0.18em] text-cyan-300">
        Evento RNG
      </p>
      <h2 className="mt-1.5 text-xl font-semibold text-slate-50 sm:text-2xl">
        {event.title}
      </h2>
      <p className="mt-1.5 max-w-3xl text-xs leading-5 text-slate-400 sm:text-sm">
        {event.description}
      </p>

      <div className="mt-4 grid gap-2.5 lg:grid-cols-3">
        {event.choices.map((choice) => {
          const isSelected = roulette?.choice.id === choice.id;
          const isSettled = isSelected && roulette.phase === "settled";
          const isDisabled = roulette !== null && !isSelected;

          return (
            <article
              aria-busy={isSelected && roulette.phase === "spinning"}
              className={`flex min-w-0 flex-col border bg-white/[0.03] p-3 transition duration-200 ${
                isSelected
                  ? roulette.phase === "spinning"
                    ? "cursor-wait border-white/30"
                    : "border-white/30"
                  : isDisabled
                    ? "cursor-default border-white/5 opacity-40"
                    : "cursor-pointer border-white/10 hover:border-cyan-300/50 hover:bg-cyan-300/[0.04]"
              }`}
              key={choice.id}
              onClick={() => startRoulette(choice)}
              onKeyDown={(event) => handleChoiceKeyDown(event, choice)}
              role={roulette === null ? "button" : undefined}
              tabIndex={roulette === null ? 0 : -1}
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-50">
                  {choice.label}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  {choice.description}
                </p>
              </div>

              <div
                className={`mt-3 grid flex-1 gap-1.5 ${
                  choice.riskFree
                    ? "grid-cols-1"
                    : "grid-cols-2"
                }`}
              >
                {choice.riskFree ? (
                  <OutcomePreview
                    active={isSelected && roulette.activeSide === "neutral"}
                    outcome={
                      isSettled ? roulette.resolved.outcome : choice.success
                    }
                    resolved={isSettled}
                    tone="neutral"
                  />
                ) : (
                  <>
                    <OutcomePreview
                      active={
                        isSelected && roulette.activeSide === "positive"
                      }
                      outcome={
                        isSettled && roulette.resolved.succeeded
                          ? roulette.resolved.outcome
                          : choice.success
                      }
                      resolved={isSettled && roulette.resolved.succeeded}
                      tone="positive"
                    />
                    <OutcomePreview
                      active={
                        isSelected && roulette.activeSide === "negative"
                      }
                      outcome={
                        isSettled && !roulette.resolved.succeeded
                          ? roulette.resolved.outcome
                          : choice.failure
                      }
                      resolved={isSettled && !roulette.resolved.succeeded}
                      tone="negative"
                    />
                  </>
                )}
              </div>

              {!isSettled && isSelected ? (
                <p className="mt-auto pt-3 text-center font-mono text-[0.58rem] uppercase tracking-[0.12em] text-cyan-200">
                  Estrazione...
                </p>
              ) : null}
            </article>
          );
        })}
      </div>

      <p aria-live="polite" className="sr-only" role="status">
        {roulette?.phase === "spinning"
          ? `Estrazione in corso per ${roulette.choice.label}`
          : roulette?.phase === "settled"
            ? `Esito: ${roulette.resolved.outcome.title}`
            : ""}
      </p>
    </section>
  );
}

function OutcomePreview({
  active,
  outcome,
  resolved,
  tone,
}: {
  active: boolean;
  outcome: EventOutcome;
  resolved: boolean;
  tone: OutcomeSide;
}) {
  const activeClasses: Record<OutcomeSide, string> = {
    positive:
      "border-lime-300 bg-lime-300/15 text-lime-50 shadow-[0_0_20px_rgba(190,242,100,0.32)]",
    negative:
      "border-rose-300 bg-rose-300/15 text-rose-50 shadow-[0_0_20px_rgba(253,164,175,0.32)]",
    neutral:
      "border-cyan-300 bg-cyan-300/15 text-cyan-50 shadow-[0_0_20px_rgba(103,232,249,0.32)]",
  };
  const idleClasses: Record<OutcomeSide, string> = {
    positive: "border-emerald-950 bg-black/35 text-slate-400 shadow-none",
    negative: "border-rose-950 bg-black/35 text-slate-400 shadow-none",
    neutral: "border-cyan-950 bg-black/35 text-slate-400 shadow-none",
  };

  return (
    <div
      aria-label={
        tone === "positive"
          ? "Esito positivo"
          : tone === "negative"
            ? "Esito negativo"
            : "Esito della scelta"
      }
      className={`min-h-24 min-w-0 border p-2 transition-[color,background-color,border-color,box-shadow] duration-75 ${active ? activeClasses[tone] : idleClasses[tone]}`}
    >
      <p className="text-[0.7rem] font-semibold leading-4 text-current">
        {outcome.title}
      </p>
      <p className="mt-1.5 break-words font-mono text-[0.55rem] uppercase leading-4 opacity-70">
        {formatOutcomeImpact(outcome, resolved ? "resolved" : "preview")}
      </p>
    </div>
  );
}
