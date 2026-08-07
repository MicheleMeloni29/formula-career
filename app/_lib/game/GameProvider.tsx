"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  getChampionshipFormat,
  POINTS_TABLE,
  TEAMS,
} from "./data";
import {
  applyEventOutcomeToDriver,
  applyEventOutcomeToModifiers,
  buildMarketOptions,
  buildSeasonReport,
  createDriverDevelopmentProfile,
  simulateHalfSeason,
  simulateSingleRace,
} from "./simulation";
import type {
  Category,
  CareerHistoryEntry,
  Driver,
  DriverRole,
  GameAction,
  GameState,
  MarketOption,
  RaceResult,
  SeasonModifiers,
  StandingEntry,
  Team,
} from "./types";

const SAVE_KEY = "formula-career-save-v4";
const SAVE_VERSION = 4;

const emptyModifiers: SeasonModifiers = {
  performanceBonus: 0,
  riskDelta: 0,
  mechanicalRiskDelta: 0,
  penaltyRiskDelta: 0,
  trackFeel: 0,
  developmentBonusDelta: 0,
};

const initialState: GameState = {
  phase: "CREAZIONE",
  driver: null,
  career: {
    season: 1,
    category: "F3",
    currentTeam: null,
    currentRole: null,
    races: 0,
    wins: 0,
    titles: 0,
    declineStreak: 0,
    retired: false,
  },
  seasonModifiers: emptyModifiers,
  raceResults: [],
  standings: [],
  careerHistory: [],
  lastEvent: null,
  seasonReport: null,
  marketOptions: [],
};

type GameContextValue = {
  state: GameState;
  dispatch: Dispatch<GameAction>;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const saveReadyRef = useRef(false);
  const value = useMemo(() => ({ state, dispatch }), [state]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const serializedSave = window.localStorage.getItem(SAVE_KEY);

        if (serializedSave) {
          const savedGame = JSON.parse(serializedSave) as {
            version?: number;
            state?: GameState;
          };

          if (savedGame.version === SAVE_VERSION && savedGame.state) {
            dispatch({ type: "LOAD_GAME", payload: savedGame.state });
          }
        }
      } catch {
        window.localStorage.removeItem(SAVE_KEY);
      } finally {
        saveReadyRef.current = true;
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!saveReadyRef.current) {
      return;
    }

    const isResetState =
      state.phase === "CREAZIONE" &&
      state.driver === null &&
      state.careerHistory.length === 0;

    if (isResetState) {
      window.localStorage.removeItem(SAVE_KEY);
      return;
    }

    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: SAVE_VERSION, state }),
    );
  }, [state]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);

  if (!context) {
    throw new Error("useGame must be used inside GameProvider");
  }

  return context;
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "LOAD_GAME":
      return normalizeSavedState(action.payload);

    case "CREATE_DRIVER": {
      const developmentProfile = createDriverDevelopmentProfile();

      return {
        ...initialState,
        phase: "INIZIO_STAGIONE",
        driver: {
          ...action.payload,
          age: 14,
          overall: 50,
          ...developmentProfile,
        },
      };
    }

    case "SELECT_TEAM":
      return {
        ...state,
        phase: "INIZIO_STAGIONE",
        career: {
          ...state.career,
          category: action.payload.team.category,
          currentTeam: action.payload.team,
          currentRole: action.payload.role,
        },
        seasonModifiers: emptyModifiers,
        raceResults: [],
        standings: [],
        careerHistory: state.driver
          ? [
              ...state.careerHistory,
              createCareerHistoryEntry({
                age: state.driver.age,
                overall: state.driver.overall,
                season: state.career.season,
                team: action.payload.team,
                role: action.payload.role,
              }),
            ]
          : state.careerHistory,
        lastEvent: null,
        seasonReport: null,
        marketOptions: [],
      };

    case "RESOLVE_START_EVENT": {
      if (!state.driver) {
        return state;
      }

      const event = action.payload;
      const updatedDriver = applyEventOutcomeToDriver(state.driver, event);

      return {
        ...state,
        phase: "SIM_PRIMA_META",
        driver: updatedDriver,
        careerHistory: updateCurrentCareerHistoryOverall(
          state.careerHistory,
          state.career.season,
          updatedDriver.overall,
        ),
        seasonModifiers: applyEventOutcomeToModifiers(
          state.seasonModifiers,
          event,
        ),
        lastEvent: event,
      };
    }

    case "SIMULATE_FIRST_HALF": {
      const simulation = simulateCurrentHalf(state, "FIRST_HALF");

      if (!simulation) {
        return state;
      }

      const combineRaceResults = [
        ...state.raceResults,
        ...simulation.raceResults,
      ];

      return {
        ...state,
        phase: "SCELTA_PAUSA_ESTIVA",
        raceResults: combineRaceResults,
        standings: simulation.standings,
        careerHistory: updateCurrentCareerHistoryEntry({
          history: state.careerHistory,
          raceResults: combineRaceResults,
          season: state.career.season,
          standings: simulation.standings,
          status: "In corso",
        }),
        lastEvent: null,
      };
    }

    case "RESOLVE_SUMMER_EVENT": {
      if (!state.driver) {
        return state;
      }

      const event = action.payload;
      const updatedDriver = applyEventOutcomeToDriver(state.driver, event);

      return {
        ...state,
        phase: "SIM_SECONDA_META",
        driver: updatedDriver,
        careerHistory: updateCurrentCareerHistoryOverall(
          state.careerHistory,
          state.career.season,
          updatedDriver.overall,
        ),
        seasonModifiers: applyEventOutcomeToModifiers(
          state.seasonModifiers,
          event,
        ),
        lastEvent: event,
      };
    }

    case "SIMULATE_SECOND_HALF": {
      const simulation = simulateCurrentHalf(state, "SECOND_HALF");

      if (
        !simulation ||
        !state.driver ||
        !state.career.currentTeam ||
        !state.career.currentRole
      ) {
        return state;
      }

      const standings = simulation.standings;
      const raceResults = [...state.raceResults, ...simulation.raceResults];
      const season = buildSeasonReport({
        driver: state.driver,
        team: state.career.currentTeam,
        role: state.career.currentRole,
        standings,
        raceResults,
        modifiers: state.seasonModifiers,
        previousDeclineStreak: state.career.declineStreak,
        previousPerformanceRatings: state.careerHistory
          .filter((entry) => entry.status === "Finale")
          .slice(-3)
          .map((entry) => entry.performanceRating),
      });
      const marketOptions = buildMarketOptions({
        currentTeam: state.career.currentTeam,
        category: state.career.category,
        position: season.report.position,
        driverOverall: season.updatedDriver.overall,
      });

      return {
        ...state,
        phase: "FINE_STAGIONE",
        driver: season.updatedDriver,
        career: {
          ...state.career,
          races: state.career.races + raceResults.length,
          wins: state.career.wins + season.winsToAdd,
          titles: state.career.titles + season.titlesToAdd,
          declineStreak: season.newDeclineStreak,
        },
        raceResults,
        standings,
        careerHistory: updateCurrentCareerHistoryEntry({
          history: state.careerHistory,
          raceResults,
          season: state.career.season,
          standings,
          status: "Finale",
          performanceRating: season.report.performanceRating,
          overallEnd: season.updatedDriver.overall,
        }),
        seasonReport: season.report,
        marketOptions,
        lastEvent: null,
      };
    }

    case "SIMULATE_RACE_STEP": {
      if (
        !state.driver ||
        !state.career.currentTeam ||
        !state.career.currentRole
      ) {
        return state;
      }

      const format = getChampionshipFormat(state.career.category);
      const firstHalfCount = Math.ceil(format.racesPerSeason / 2);
      const totalRaces = format.racesPerSeason;
      const currentRaceNumber = state.raceResults.length + 1;

      if (state.phase === "SIM_PRIMA_META") {
        if (currentRaceNumber > firstHalfCount) {
          return {
            ...state,
            phase: "SCELTA_PAUSA_ESTIVA",
          };
        }

        const simulation = simulateSingleRace({
          driver: state.driver,
          team: state.career.currentTeam,
          category: state.career.category,
          half: "FIRST_HALF",
          role: state.career.currentRole,
          previousStandings: state.standings,
          modifiers: state.seasonModifiers,
          raceNumber: currentRaceNumber,
        });

        const combineRaceResults = [
          ...state.raceResults,
          simulation.raceResult,
        ];
        const isFirstHalfDone = combineRaceResults.length >= firstHalfCount;

        return {
          ...state,
          phase: isFirstHalfDone ? "SCELTA_PAUSA_ESTIVA" : "SIM_PRIMA_META",
          raceResults: combineRaceResults,
          standings: simulation.standings,
          careerHistory: updateCurrentCareerHistoryEntry({
            history: state.careerHistory,
            raceResults: combineRaceResults,
            season: state.career.season,
            standings: simulation.standings,
            status: "In corso",
          }),
          lastEvent: isFirstHalfDone ? null : state.lastEvent,
        };
      }

      if (state.phase === "SIM_SECONDA_META") {
        if (currentRaceNumber > totalRaces) {
          return state;
        }

        const simulation = simulateSingleRace({
          driver: state.driver,
          team: state.career.currentTeam,
          category: state.career.category,
          half: "SECOND_HALF",
          role: state.career.currentRole,
          previousStandings: state.standings,
          modifiers: state.seasonModifiers,
          raceNumber: currentRaceNumber,
        });

        const combineRaceResults = [
          ...state.raceResults,
          simulation.raceResult,
        ];
        const isSecondHalfDone = combineRaceResults.length >= totalRaces;

        if (isSecondHalfDone) {
          const season = buildSeasonReport({
            driver: state.driver,
            team: state.career.currentTeam,
            role: state.career.currentRole,
            standings: simulation.standings,
            raceResults: combineRaceResults,
            modifiers: state.seasonModifiers,
            previousDeclineStreak: state.career.declineStreak,
            previousPerformanceRatings: state.careerHistory
              .filter((entry) => entry.status === "Finale")
              .slice(-3)
              .map((entry) => entry.performanceRating),
          });
          const marketOptions = buildMarketOptions({
            currentTeam: state.career.currentTeam,
            category: state.career.category,
            position: season.report.position,
            driverOverall: season.updatedDriver.overall,
          });

          return {
            ...state,
            phase: "FINE_STAGIONE",
            driver: season.updatedDriver,
            career: {
              ...state.career,
              races: state.career.races + combineRaceResults.length,
              wins: state.career.wins + season.winsToAdd,
              titles: state.career.titles + season.titlesToAdd,
              declineStreak: season.newDeclineStreak,
            },
            raceResults: combineRaceResults,
            standings: simulation.standings,
            careerHistory: updateCurrentCareerHistoryEntry({
              history: state.careerHistory,
              raceResults: combineRaceResults,
              season: state.career.season,
              standings: simulation.standings,
              status: "Finale",
              performanceRating: season.report.performanceRating,
              overallEnd: season.updatedDriver.overall,
            }),
            seasonReport: season.report,
            marketOptions,
            lastEvent: null,
          };
        }

        return {
          ...state,
          phase: "SIM_SECONDA_META",
          raceResults: combineRaceResults,
          standings: simulation.standings,
          careerHistory: updateCurrentCareerHistoryEntry({
            history: state.careerHistory,
            raceResults: combineRaceResults,
            season: state.career.season,
            standings: simulation.standings,
            status: "In corso",
          }),
        };
      }

      return state;
    }

    case "CHOOSE_MARKET_OPTION":
      return startNextSeason(state, action.payload);

    case "RETIRE":
      return {
        ...state,
        career: {
          ...state.career,
          retired: true,
        },
      };

    case "RESET_GAME":
      return initialState;

    default:
      return state;
  }
}

function simulateCurrentHalf(
  state: GameState,
  half: "FIRST_HALF" | "SECOND_HALF",
) {
  if (
    !state.driver ||
    !state.career.currentTeam ||
    !state.career.currentRole
  ) {
    return null;
  }

  return simulateHalfSeason({
    driver: state.driver,
    team: state.career.currentTeam,
    category: state.career.category,
    half,
    role: state.career.currentRole,
    previousStandings: state.standings,
    modifiers: state.seasonModifiers,
  });
}

function startNextSeason(state: GameState, option: MarketOption): GameState {
  const { role, team } = option;

  return {
    ...state,
    phase: "INIZIO_STAGIONE",
    career: {
      ...state.career,
      season: state.career.season + 1,
      category: team.category,
      currentTeam: team,
      currentRole: role,
    },
    seasonModifiers: emptyModifiers,
    raceResults: [],
    standings: [],
    careerHistory: state.driver
      ? [
          ...state.careerHistory,
          createCareerHistoryEntry({
            age: state.driver.age,
            overall: state.driver.overall,
            season: state.career.season + 1,
            team,
            role,
          }),
        ]
      : state.careerHistory,
    lastEvent: null,
    seasonReport: null,
    marketOptions: [],
  };
}

function createCareerHistoryEntry({
  age,
  overall,
  season,
  team,
  role,
}: {
  age: number;
  overall: number;
  season: number;
  team: Team;
  role: DriverRole;
}): CareerHistoryEntry {
  return {
    season,
    age,
    overallStart: overall,
    overallEnd: overall,
    races: 0,
    points: 0,
    category: team.category,
    teamName: team.name,
    role,
    position: null,
    wins: 0,
    secondPlaces: 0,
    thirdPlaces: 0,
    polePositions: 0,
    incidents: 0,
    mechanicalFailures: 0,
    penalties: 0,
    performanceRating: 0,
    status: "In corso",
  };
}

function updateCurrentCareerHistoryEntry({
  history,
  raceResults,
  season,
  standings,
  status,
  performanceRating,
  overallEnd,
}: {
  history: CareerHistoryEntry[];
  raceResults: RaceResult[];
  season: number;
  standings: StandingEntry[];
  status: CareerHistoryEntry["status"];
  performanceRating?: number;
  overallEnd?: number;
}) {
  return history.map((entry) => {
    if (entry.season !== season) {
      return entry;
    }

    const raceStats = summarizeRaceResults(raceResults);

    return {
      ...entry,
      overallEnd: overallEnd ?? entry.overallEnd,
      races: raceStats.races,
      points: raceStats.points,
      position: getPlayerStandingPosition(standings),
      wins: raceStats.wins,
      secondPlaces: raceStats.secondPlaces,
      thirdPlaces: raceStats.thirdPlaces,
      polePositions: raceStats.polePositions,
      incidents: raceStats.incidents,
      mechanicalFailures: raceStats.mechanicalFailures,
      penalties: raceStats.penalties,
      performanceRating: performanceRating ?? entry.performanceRating,
      status,
    };
  });
}

function summarizeRaceResults(raceResults: RaceResult[]) {
  return raceResults.reduce(
    (summary, race) => ({
      races: summary.races + 1,
      points: summary.points + race.points,
      wins: summary.wins + (race.position === 1 ? 1 : 0),
      secondPlaces: summary.secondPlaces + (race.position === 2 ? 1 : 0),
      thirdPlaces: summary.thirdPlaces + (race.position === 3 ? 1 : 0),
      polePositions: summary.polePositions + (race.pole ? 1 : 0),
      incidents: summary.incidents + (race.incident === "incident" ? 1 : 0),
      mechanicalFailures:
        summary.mechanicalFailures + (race.incident === "mechanical" ? 1 : 0),
      penalties: summary.penalties + (race.incident === "penalty" ? 1 : 0),
    }),
    {
      races: 0,
      points: 0,
      wins: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
      polePositions: 0,
      incidents: 0,
      mechanicalFailures: 0,
      penalties: 0,
    },
  );
}

function updateCurrentCareerHistoryOverall(
  history: CareerHistoryEntry[],
  season: number,
  overallEnd: number,
) {
  return history.map((entry) =>
    entry.season === season ? { ...entry, overallEnd } : entry,
  );
}

function getPlayerStandingPosition(standings: StandingEntry[]) {
  const index = standings.findIndex((entry) => entry.isPlayer);

  return index >= 0 ? index + 1 : null;
}

function normalizeSavedState(state: GameState): GameState {
  const savedDriver = state.driver as
    | (Driver & { potential?: number; form?: number })
    | null;
  const currentSeasonStats =
    state.raceResults.length > 0 ? summarizeRaceResults(state.raceResults) : null;

  return {
    ...state,
    driver: savedDriver
      ? {
          ...savedDriver,
          potential: Number.isFinite(savedDriver.potential)
            ? Math.max(55, Math.min(97, savedDriver.potential ?? 75))
            : Math.max(62, Math.min(90, savedDriver.overall + 14)),
          form: Number.isFinite(savedDriver.form)
            ? Math.max(-6, Math.min(6, savedDriver.form ?? 0))
            : 0,
        }
      : null,
    career: {
      ...state.career,
      currentTeam: normalizeSavedTeam(state.career.currentTeam),
      currentRole: state.career.currentRole
        ? normalizeDriverRole(state.career.currentRole, state.career.category)
        : null,
    },
    careerHistory: state.careerHistory.map((entry) => {
      const savedEntry = entry as CareerHistoryEntry & {
        performanceRating?: number;
        overallStart?: number;
        overallEnd?: number;
        races?: number;
        points?: number;
      };
      const fallbackOverall = savedDriver
        ? Math.max(
            35,
            Math.min(
              99,
              savedDriver.overall -
                Math.round(Math.max(0, savedDriver.age - savedEntry.age) * 0.9),
            ),
          )
        : 50;
      const normalizedRaces = Number.isFinite(savedEntry.races)
        ? Math.max(0, savedEntry.races)
        : savedEntry.status === "Finale"
          ? getChampionshipFormat(savedEntry.category).racesPerSeason
          : savedEntry.position
            ? getChampionshipFormat(savedEntry.category).racesPerSeason / 2
            : 0;

      return {
        ...savedEntry,
        overallStart: Number.isFinite(savedEntry.overallStart)
          ? savedEntry.overallStart
          : fallbackOverall,
        overallEnd: Number.isFinite(savedEntry.overallEnd)
          ? savedEntry.overallEnd
          : fallbackOverall,
        races: normalizedRaces,
        points: currentSeasonStats && savedEntry.season === state.career.season
          ? currentSeasonStats.points
          : Number.isFinite(savedEntry.points)
          ? savedEntry.points
          : estimateLegacyPoints(savedEntry, normalizedRaces),
        role: normalizeDriverRole(savedEntry.role, savedEntry.category),
        performanceRating: Number.isFinite(savedEntry.performanceRating)
          ? Math.max(-3, Math.min(3, savedEntry.performanceRating ?? 0))
          : estimateLegacyPerformanceRating(savedEntry.position),
      };
    }),
    marketOptions: state.marketOptions.map((option) => ({
      ...option,
      team: normalizeSavedTeam(option.team) ?? option.team,
      role: normalizeDriverRole(option.role, option.category),
    })),
  };
}

function normalizeSavedTeam(team: Team | null): Team | null {
  if (!team) {
    return null;
  }

  const currentTeam =
    TEAMS[team.category].find((candidate) => candidate.id === team.id) ??
    TEAMS[team.category].find((candidate) => candidate.name === team.name);

  return currentTeam ? { ...currentTeam } : team;
}

function estimateLegacyPerformanceRating(position: number | null) {
  if (!position) {
    return 0;
  }

  return Math.max(-2.5, Math.min(2.5, (6 - position) * 0.4));
}

function estimateLegacyPoints(
  entry: CareerHistoryEntry,
  races: number,
) {
  if (!Number.isFinite(races) || races <= 0) {
    return 0;
  }

  const podiumPoints =
    entry.wins * (POINTS_TABLE[0] ?? 0) +
    entry.secondPlaces * (POINTS_TABLE[1] ?? 0) +
    entry.thirdPlaces * (POINTS_TABLE[2] ?? 0);
  const averageRacePoints = entry.position
    ? (POINTS_TABLE[entry.position - 1] ?? 0)
    : 0;
  const estimatedPoints = Math.max(podiumPoints, averageRacePoints * races);

  return Math.round(Math.min(estimatedPoints, races * (POINTS_TABLE[0] ?? 25)));
}

function normalizeDriverRole(role: unknown, category: Category): DriverRole {
  if (role === "Primo pilota" || role === "Secondo pilota") {
    return role;
  }

  if (role === "Terzo pilota") {
    return category === "F3" ? role : "Secondo pilota";
  }

  if (role === "Prima guida" || role === "Pilota di punta") {
    return "Primo pilota";
  }

  if (role === "Prospetto" && category === "F3") {
    return "Terzo pilota";
  }

  return "Secondo pilota";
}
