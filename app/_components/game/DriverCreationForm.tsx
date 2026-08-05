"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DRIVING_STYLES,
  STYLE_PROFILES,
  getNationalityOptions,
} from "@/app/_lib/game/data";
import { useGame } from "@/app/_lib/game/GameProvider";
import type { DrivingStyle } from "@/app/_lib/game/types";
import { ActionButton } from "./ActionButton";

export function DriverCreationForm() {
  const { dispatch } = useGame();
  const [nationalityOptions, setNationalityOptions] = useState<
    NationalityOption[]
  >([]);
  const [name, setName] = useState("");
  const [nationalityCode, setNationalityCode] = useState("");
  const [nationalitySearch, setNationalitySearch] = useState("");
  const [isNationalityOpen, setIsNationalityOpen] = useState(false);
  const [number, setNumber] = useState("27");
  const [style, setStyle] = useState<DrivingStyle>("Bilanciato");
  const parsedNumber = Number(number);
  const selectedNationality = nationalityOptions.find(
    (option) => option.code === nationalityCode,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNationalityOptions(getNationalityOptions());
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);
  const filteredNationalityOptions = useMemo(() => {
    const search = nationalitySearch.trim().toLowerCase();

    if (!search) {
      return nationalityOptions;
    }

    return nationalityOptions.filter(
      (option) =>
        option.name.toLowerCase().includes(search) ||
        option.code.toLowerCase().includes(search),
    );
  }, [nationalityOptions, nationalitySearch]);
  const error = useMemo(() => {
    if (!name.trim()) {
      return "Inserisci il nome pilota.";
    }

    if (!selectedNationality) {
      return "Seleziona la nazionalita.";
    }

    if (!Number.isInteger(parsedNumber) || parsedNumber < 1 || parsedNumber > 99) {
      return "Il numero deve essere tra 1 e 99.";
    }

    return "";
  }, [name, parsedNumber, selectedNationality]);

  return (
    <section className="min-w-0 border border-cyan-300/20 bg-slate-950/75 p-2 sm:p-4 lg:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
            Fase 0
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
            Crea il pilota
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Parti da 14 anni, 50 OVR e una carriera tutta da costruire dalla F3.
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-[auto_auto] items-baseline gap-x-3 border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 sm:block sm:min-w-28 sm:text-right">
          <span className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-cyan-300">
            OVR iniziale
          </span>
          <strong className="font-mono text-xl text-cyan-100 sm:mt-1 sm:block sm:text-2xl">
            50
          </strong>
        </div>
      </div>

      <form
        className="mt-6 grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();

          if (error) {
            return;
          }

          dispatch({
            type: "CREATE_DRIVER",
            payload: {
              name: name.trim(),
              nationality: selectedNationality?.name ?? nationalityCode,
              nationalityCode,
              number: parsedNumber,
              style,
            },
          });
        }}
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_9rem]">
          <Field htmlFor="driver-name" label="Nome">
            <input
              className="input-telemetry"
              id="driver-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="M. Rossi"
              value={name}
            />
          </Field>
          <Field htmlFor="driver-number" label="Numero">
            <input
              className="input-telemetry"
              id="driver-number"
              max="99"
              min="1"
              onChange={(event) => setNumber(event.target.value)}
              type="number"
              value={number}
            />
          </Field>
        </div>

        <div className="grid min-w-0 gap-2 text-sm font-medium text-slate-300">
          <span>Nazionalita</span>
          <NationalityPicker
            isOpen={isNationalityOpen}
            options={filteredNationalityOptions}
            search={nationalitySearch}
            selectedCode={nationalityCode}
            selectedNationality={selectedNationality}
            totalOptions={nationalityOptions.length}
            onOpenChange={setIsNationalityOpen}
            onSearchChange={setNationalitySearch}
            onSelect={(code) => {
              setNationalityCode(code);
              setNationalitySearch("");
              setIsNationalityOpen(false);
            }}
          />
        </div>

        <Field htmlFor="driving-style" label="Stile guida">
          <select
            className="input-telemetry"
            id="driving-style"
            onChange={(event) => setStyle(event.target.value as DrivingStyle)}
            value={style}
          >
            {DRIVING_STYLES.map((drivingStyle) => (
              <option key={drivingStyle} value={drivingStyle}>
                {drivingStyle} - {STYLE_PROFILES[drivingStyle].label}
              </option>
            ))}
          </select>
        </Field>

        {error ? <p className="text-sm text-amber-200">{error}</p> : null}

        <ActionButton
          className="w-full sm:w-auto sm:justify-self-start"
          disabled={Boolean(error)}
          type="submit"
        >
          Avvia carriera
        </ActionButton>
      </form>
    </section>
  );
}

type NationalityOption = {
  code: string;
  name: string;
};

type NationalityPickerProps = {
  isOpen: boolean;
  options: NationalityOption[];
  search: string;
  selectedCode: string;
  selectedNationality?: NationalityOption;
  totalOptions: number;
  onOpenChange: (open: boolean) => void;
  onSearchChange: (value: string) => void;
  onSelect: (code: string) => void;
};

function NationalityPicker({
  isOpen,
  options,
  search,
  selectedCode,
  selectedNationality,
  totalOptions,
  onOpenChange,
  onSearchChange,
  onSelect,
}: NationalityPickerProps) {
  return (
    <div
      className="grid min-w-0 gap-3"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onOpenChange(false);
        }
      }}
    >
      <button
        aria-controls="nationality-options"
        aria-expanded={isOpen}
        className={`flex min-h-12 w-full items-center justify-between gap-3 border px-3 py-2.5 text-left transition ${
          isOpen
            ? "border-cyan-300 bg-cyan-300/10"
            : "border-cyan-300/25 bg-slate-950/80 hover:border-cyan-300/60"
        }`}
        onClick={() => onOpenChange(!isOpen)}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-3">
          {selectedNationality ? (
            <FlagIcon
              code={selectedNationality.code}
              name={selectedNationality.name}
            />
          ) : (
            <span
              aria-hidden="true"
              className="h-5 w-7 shrink-0 border border-dashed border-slate-500"
            />
          )}
          <span
            className={
              selectedNationality
                ? "truncate font-semibold text-slate-50"
                : "text-slate-400"
            }
          >
            {selectedNationality?.name ?? "Seleziona nazionalita"}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 shrink-0 border-b-2 border-r-2 border-cyan-300 transition-transform ${
            isOpen ? "-rotate-135" : "rotate-45"
          }`}
        />
      </button>

      {isOpen ? (
        <div
          className="grid gap-3 border border-cyan-300/20 bg-slate-950/95 p-2.5 sm:p-3"
          id="nationality-options"
        >
        <input
          aria-label="Cerca nazionalita"
          autoFocus
          className="input-telemetry text-base"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Cerca nazionalita"
          value={search}
        />

          <div className="max-h-[55vh] overflow-y-auto border border-white/10 bg-slate-950/70 p-2 sm:max-h-80">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {options.map((option) => {
                const selected = option.code === selectedCode;

                return (
                  <button
                    aria-pressed={selected}
                    className={`flex min-h-12 min-w-0 items-center gap-2.5 border px-2.5 py-2 text-left text-xs leading-4 transition sm:text-sm ${
                      selected
                        ? "border-cyan-300 bg-cyan-300/15 text-cyan-50"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-300/50 hover:bg-cyan-300/10"
                    }`}
                    key={option.code}
                    onClick={() => onSelect(option.code)}
                    type="button"
                  >
                    <FlagIcon code={option.code} name={option.name} />
                    <span className="min-w-0 break-words">{option.name}</span>
                  </button>
                );
              })}
            </div>

            {options.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">
                {totalOptions === 0
                  ? "Caricamento nazionalita..."
                  : "Nessuna nazionalita trovata."}
              </p>
            ) : null}
          </div>

          <p className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-slate-500">
            {options.length}/{totalOptions} nazionalita
          </p>
        </div>
      ) : null}
    </div>
  );
}

function FlagIcon({ code, name }: { code: string; name: string }) {
  return (
    <span
      aria-label={`Bandiera ${name}`}
      className={`country-flag fi fi-${code.toLowerCase()}`}
      role="img"
    />
  );
}

function Field({
  children,
  htmlFor,
  label,
}: {
  children: React.ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className="grid min-w-0 gap-2 text-sm font-medium text-slate-300">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}
