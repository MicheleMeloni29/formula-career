"use client";

import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  applyEventOutcomeToDriver,
  applyEventOutcomeToModifiers,
  buildMarketOptions,
  buildSeasonReport,
  resolveEventChoice,
  simulateHalfSeason,
} from "./simulation";
import type {
  CareerHistoryEntry,
  GameAction,
  GameState,
  RaceResult,
  SeasonModifiers,
  StandingEntry,
  Team,
} from "./types";

const emptyModifiers: SeasonModifiers = {
  performanceBonus: 0,
  riskDelta: 0,
  developmentBonusDelta: 0,
};

const initialState: GameState = {
  phase: "CREAZIONE",
  driver: null,
  career: {
    season: 1,
    category: "F3",
    currentTeam: null,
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
  const value = useMemo(() => ({ state, dispatch }), [state]);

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
    case "CREATE_DRIVER":
      return {
        ...initialState,
        phase: "INIZIO_STAGIONE",
        driver: {
          ...action.payload,
          age: 14,
          overall: 50,
        },
      };

    case "SELECT_TEAM":
      return {
        ...state,
        phase: "INIZIO_STAGIONE",
        career: {
          ...state.career,
          category: action.payload.category,
          currentTeam: action.payload,
        },
        seasonModifiers: emptyModifiers,
        raceResults: [],
        standings: [],
        careerHistory: state.driver
          ? [
              ...state.careerHistory,
              createCareerHistoryEntry({
                age: state.driver.age,
                season: state.career.season,
                team: action.payload,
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

      const event = resolveEventChoice(action.payload);

      return {
        ...state,
        phase: "SIM_PRIMA_META",
        driver: applyEventOutcomeToDriver(state.driver, event),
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

      const event = resolveEventChoice(action.payload);

      return {
        ...state,
        phase: "SIM_SECONDA_META",
        driver: applyEventOutcomeToDriver(state.driver, event),
        seasonModifiers: applyEventOutcomeToModifiers(
          state.seasonModifiers,
          event,
        ),
        lastEvent: event,
      };
    }

    case "SIMULATE_SECOND_HALF": {
      const simulation = simulateCurrentHalf(state, "SECOND_HALF");

      if (!simulation || !state.driver || !state.career.currentTeam) {
        return state;
      }

      const standings = simulation.standings;
      const raceResults = [...state.raceResults, ...simulation.raceResults];
      const season = buildSeasonReport({
        driver: state.driver,
        team: state.career.currentTeam,
        careerWins: state.career.wins,
        careerTitles: state.career.titles,
        category: state.career.category,
        standings,
        modifiers: state.seasonModifiers,
        previousDeclineStreak: state.career.declineStreak,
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
          races: state.career.races + 10,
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
        }),
        seasonReport: season.report,
        marketOptions,
        lastEvent: null,
      };
    }

    case "CHOOSE_MARKET_OPTION":
      return startNextSeason(state, action.payload.team);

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
  if (!state.driver || !state.career.currentTeam) {
    return null;
  }

  return simulateHalfSeason({
    driver: state.driver,
    team: state.career.currentTeam,
    category: state.career.category,
    half,
    previousStandings: state.standings,
    modifiers: state.seasonModifiers,
  });
}

function startNextSeason(state: GameState, team: Team): GameState {
  return {
    ...state,
    phase: "INIZIO_STAGIONE",
    career: {
      ...state.career,
      season: state.career.season + 1,
      category: team.category,
      currentTeam: team,
    },
    seasonModifiers: emptyModifiers,
    raceResults: [],
    standings: [],
    careerHistory: state.driver
      ? [
          ...state.careerHistory,
          createCareerHistoryEntry({
            age: state.driver.age,
            season: state.career.season + 1,
            team,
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
  season,
  team,
}: {
  age: number;
  season: number;
  team: Team;
}): CareerHistoryEntry {
  return {
    season,
    age,
    category: team.category,
    teamName: team.name,
    position: null,
    wins: 0,
    secondPlaces: 0,
    thirdPlaces: 0,
    polePositions: 0,
    status: "In corso",
  };
}

function updateCurrentCareerHistoryEntry({
  history,
  raceResults,
  season,
  standings,
  status,
}: {
  history: CareerHistoryEntry[];
  raceResults: RaceResult[];
  season: number;
  standings: StandingEntry[];
  status: CareerHistoryEntry["status"];
}) {
  return history.map((entry) => {
    if (entry.season !== season) {
      return entry;
    }

    return {
      ...entry,
      position: getPlayerStandingPosition(standings),
      wins: raceResults.filter((race) => race.position === 1).length,
      secondPlaces: raceResults.filter((race) => race.position === 2).length,
      thirdPlaces: raceResults.filter((race) => race.position === 3).length,
      polePositions: raceResults.filter((race) => race.pole).length,
      status,
    };
  });
}

function getPlayerStandingPosition(standings: StandingEntry[]) {
  const index = standings.findIndex((entry) => entry.isPlayer);

  return index >= 0 ? index + 1 : null;
}
