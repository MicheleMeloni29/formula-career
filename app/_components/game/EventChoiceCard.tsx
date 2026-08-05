"use client";

import type { EventChoice, GameEvent } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";

type EventChoiceCardProps = {
  event: GameEvent;
  onChoose: (choice: EventChoice) => void;
};

export function EventChoiceCard({ event, onChoose }: EventChoiceCardProps) {
  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-4 sm:p-5 lg:p-6">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
        Evento RNG
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-50">
        {event.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        {event.description}
      </p>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        {event.choices.map((choice) => (
          <article
            className="flex min-w-0 flex-col border border-white/10 bg-white/[0.03] p-4"
            key={choice.id}
          >
            <div>
              <h3 className="text-base font-semibold text-slate-50">
                {choice.label}
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                {choice.description}
              </p>
            </div>
            <div className="mt-auto pt-4">
              <ActionButton
                className="w-full"
                onClick={() => onChoose(choice)}
                variant="ghost"
              >
                Scegli
              </ActionButton>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
