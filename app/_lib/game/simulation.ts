import {
  CATEGORIES,
  getCountryRegion,
  GAME_EVENTS,
  POINTS_TABLE,
  RIVAL_NAMES,
  STYLE_PROFILES,
  TEAMS,
} from "./data";
import type {
  Category,
  Driver,
  EventChoice,
  EventOutcome,
  MarketOption,
  RaceHalf,
  RaceResult,
  ResolvedEvent,
  SeasonModifiers,
  SeasonReport,
  StandingEntry,
  Team,
} from "./types";

const RACES_PER_HALF = 5;

type RaceCompetitor = {
  id: string;
  driverName: string;
  teamName: string;
  score: number;
  qualifyingScore: number;
  dnf: boolean;
  isPlayer?: boolean;
};

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function getTeamsForCategory(category: Category) {
  return TEAMS[category];
}

export function getInitialTeamOffers(
  category: Category,
  nationalityCode: string,
  offerCount = 3,
) {
  const region = getCountryRegion(nationalityCode);

  return [...TEAMS[category]]
    .map((team) => ({
      team,
      score:
        10 +
        (team.affinityCountries.includes(nationalityCode) ? 24 : 0) +
        (team.affinityRegions.includes(region) ? 14 : 0) +
        Math.random() * 30,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, offerCount)
    .map((offer) => offer.team);
}

export function getEvent(eventId: keyof typeof GAME_EVENTS) {
  return GAME_EVENTS[eventId];
}

export function buildRandomEvent(
  eventId: keyof typeof GAME_EVENTS,
  choiceCount = 3,
  variationKey?: string | number,
) {
  void variationKey;
  const event = GAME_EVENTS[eventId];

  return {
    ...event,
    choices: shuffle(event.choices).slice(0, choiceCount),
  };
}

export function resolveEventChoice(choice: EventChoice): ResolvedEvent {
  const succeeded = Math.random() <= choice.successChance;

  return {
    choiceLabel: choice.label,
    succeeded,
    outcome: resolveOutcome(succeeded ? choice.success : choice.failure),
  };
}

export function applyEventOutcomeToDriver(
  driver: Driver,
  event: ResolvedEvent,
) {
  const delta = event.outcome.overallDelta ?? 0;

  if (delta === 0) {
    return driver;
  }

  return {
    ...driver,
    overall: clamp(driver.overall + delta, 35, 99),
  };
}

export function applyEventOutcomeToModifiers(
  modifiers: SeasonModifiers,
  event: ResolvedEvent,
): SeasonModifiers {
  return {
    performanceBonus:
      modifiers.performanceBonus + (event.outcome.performanceBonus ?? 0),
    riskDelta: modifiers.riskDelta + (event.outcome.riskDelta ?? 0),
    developmentBonusDelta:
      modifiers.developmentBonusDelta +
      (event.outcome.developmentBonusDelta ?? 0),
  };
}

export function simulateHalfSeason(params: {
  driver: Driver;
  team: Team;
  category: Category;
  half: RaceHalf;
  previousStandings: StandingEntry[];
  modifiers: SeasonModifiers;
}): { raceResults: RaceResult[]; standings: StandingEntry[] } {
  const { driver, team, category, half, previousStandings, modifiers } = params;
  const raceOffset = half === "FIRST_HALF" ? 0 : RACES_PER_HALF;
  const standings = new Map<string, StandingEntry>();

  previousStandings.forEach((entry) => standings.set(entry.id, { ...entry }));

  const raceResults: RaceResult[] = [];

  for (let raceIndex = 1; raceIndex <= RACES_PER_HALF; raceIndex += 1) {
    const raceNumber = raceOffset + raceIndex;
    const competitors = buildCompetitors({
      driver,
      team,
      category,
      modifiers,
      raceNumber,
    });
    const poleId = competitors.reduce((best, competitor) =>
      competitor.qualifyingScore > best.qualifyingScore ? competitor : best,
    ).id;
    const raceOrder = competitors.sort((a, b) => b.score - a.score);

    raceOrder.forEach((competitor, index) => {
      const position = competitor.dnf ? raceOrder.length : index + 1;
      const points = competitor.dnf ? 0 : POINTS_TABLE[position - 1] ?? 0;
      const current =
        standings.get(competitor.id) ??
        createStandingEntry(competitor.id, competitor.driverName, competitor.teamName, competitor.isPlayer);

      standings.set(competitor.id, {
        ...current,
        points: current.points + points,
        wins: current.wins + (position === 1 ? 1 : 0),
        bestPosition: Math.min(current.bestPosition, position),
      });

      if (competitor.isPlayer) {
        raceResults.push({
          race: raceNumber,
          half,
          position,
          points,
          score: Math.round(competitor.score),
          dnf: competitor.dnf,
          pole: competitor.id === poleId,
          note: competitor.dnf
            ? "DNF"
            : competitor.id === poleId && position === 1
              ? "Pole e vittoria"
              : competitor.id === poleId
                ? "Pole position"
                : position <= 3
                  ? "Podio"
                  : position <= 6
                    ? "Zona punti"
                    : "Gara difficile",
        });
      }
    });
  }

  return {
    raceResults,
    standings: sortStandings([...standings.values()]),
  };
}

export function buildSeasonReport(params: {
  driver: Driver;
  team: Team;
  careerWins: number;
  careerTitles: number;
  category: Category;
  standings: StandingEntry[];
  modifiers: SeasonModifiers;
  previousDeclineStreak: number;
}): {
  report: SeasonReport;
  updatedDriver: Driver;
  newDeclineStreak: number;
  winsToAdd: number;
  titlesToAdd: number;
} {
  const {
    driver,
    team,
    standings,
    modifiers,
    previousDeclineStreak,
  } = params;
  const playerStanding = standings.find((entry) => entry.isPlayer);
  const position = playerStanding ? standings.indexOf(playerStanding) + 1 : 12;
  const points = playerStanding?.points ?? 0;
  const seasonWins = playerStanding?.wins ?? 0;
  const titleWon = position === 1;
  const oldAge = driver.age;
  const oldOverall = driver.overall;
  const ageGrowth = getAgeGrowthFactor(oldAge);
  const resultBonus = getResultBonus(position, seasonWins, titleWon);
  const development =
    (team.developmentBonus + modifiers.developmentBonusDelta) * ageGrowth;
  const agePenalty = getAgePenalty(oldAge, position, titleWon);
  const rawDelta = development + resultBonus - agePenalty + randomBetween(-1.25, 1.25);
  const overallDelta = Math.round(rawDelta);
  const newOverall = clamp(oldOverall + overallDelta, 35, 99);
  const newDeclineStreak =
    newOverall < oldOverall ? previousDeclineStreak + 1 : 0;

  return {
    report: {
      oldAge,
      newAge: oldAge + 1,
      oldOverall,
      newOverall,
      overallDelta: newOverall - oldOverall,
      position,
      points,
      seasonWins,
      titleWon,
      note: buildDevelopmentNote(oldAge, team, position, newOverall - oldOverall),
    },
    updatedDriver: {
      ...driver,
      age: oldAge + 1,
      overall: newOverall,
    },
    newDeclineStreak,
    winsToAdd: seasonWins,
    titlesToAdd: titleWon ? 1 : 0,
  };
}

export function buildMarketOptions(params: {
  currentTeam: Team;
  category: Category;
  position: number;
  driverOverall: number;
}): MarketOption[] {
  const { currentTeam, category, position, driverOverall } = params;
  const currentCategoryIndex = CATEGORIES.indexOf(category);
  const goodSeason = position <= 3 || (position <= 5 && driverOverall >= 68);
  const badSeason = position >= 9;
  const targetCategory =
    goodSeason && currentCategoryIndex < CATEGORIES.length - 1
      ? CATEGORIES[currentCategoryIndex + 1]
      : category;
  const fallbackCategory =
    badSeason && currentCategoryIndex > 0
      ? CATEGORIES[currentCategoryIndex - 1]
      : category;

  return [
    {
      id: `stay-${currentTeam.id}`,
      label: "Rimani",
      category,
      team: currentTeam,
      description: "Continuita tecnica con il team attuale.",
      tone: "neutral",
    },
    {
      id: `up-${targetCategory}`,
      label:
        targetCategory === category
          ? "Firma con un team piu veloce"
          : `Promozione in ${targetCategory}`,
      category: targetCategory,
      team: pickTeam(targetCategory, goodSeason ? "front-runner" : "midfield"),
      description:
        targetCategory === category
          ? "Pacchetto piu competitivo, ma meno tempo di sviluppo personale."
          : "Risultati convincenti: arriva una chiamata dalla categoria superiore.",
      tone: "up",
    },
    {
      id: `down-${fallbackCategory}`,
      label:
        fallbackCategory === category
          ? "Accetta un progetto formativo"
          : `Retrocedi in ${fallbackCategory}`,
      category: fallbackCategory,
      team: pickTeam(fallbackCategory, badSeason ? "backmarker" : "midfield"),
      description:
        fallbackCategory === category
          ? "Auto piu lenta, ma molto lavoro sul talento grezzo."
          : "La stagione e stata complicata: serve ricostruire fiducia.",
      tone: "down",
    },
  ];
}

export function canRetire(driver: Driver | null, declineStreak: number) {
  if (!driver) {
    return false;
  }

  return driver.age >= 40 || declineStreak >= 2;
}

function buildCompetitors(params: {
  driver: Driver;
  team: Team;
  category: Category;
  modifiers: SeasonModifiers;
  raceNumber: number;
}): RaceCompetitor[] {
  const { driver, team, category, modifiers, raceNumber } = params;
  const style = STYLE_PROFILES[driver.style];
  const riskChance = clamp(style.dnfChance + modifiers.riskDelta / 100, 0, 0.32);
  const playerDnf = Math.random() < riskChance;
  const playerScore = playerDnf
    ? -100
    : driver.overall +
      team.carPerformance +
      modifiers.performanceBonus +
      style.scoreBonus +
      randomBetween(-25, 25 + style.randomBonus);
  const playerQualifyingScore =
    driver.overall +
    team.carPerformance +
    modifiers.performanceBonus +
    style.scoreBonus +
    randomBetween(-24, 24 + style.randomBonus);

  return [
    {
      id: "player",
      driverName: driver.name,
      teamName: team.name,
      score: playerScore,
      qualifyingScore: playerQualifyingScore,
      dnf: playerDnf,
      isPlayer: true,
    },
    ...RIVAL_NAMES[category].map((name, index) => {
      const rivalTeam = TEAMS[category][index % TEAMS[category].length];
      const rivalBase =
        category === "F1" ? 74 + index * 1.2 : category === "F2" ? 62 + index : 52 + index;
      const dnf = Math.random() < 0.04 + (index % 4) * 0.01;

      return {
        id: `${category}-${index}`,
        driverName: name,
        teamName: rivalTeam.name,
        score: dnf
          ? -100
          : rivalBase +
            rivalTeam.carPerformance +
            randomBetween(-23, 23) +
            Math.sin(raceNumber + index) * 2,
        qualifyingScore:
          rivalBase +
          rivalTeam.carPerformance +
          randomBetween(-22, 22) +
          Math.cos(raceNumber + index) * 2,
        dnf,
      };
    }),
  ];
}

function createStandingEntry(
  id: string,
  driverName: string,
  teamName: string,
  isPlayer?: boolean,
): StandingEntry {
  return {
    id,
    driverName,
    teamName,
    points: 0,
    wins: 0,
    bestPosition: 99,
    isPlayer,
  };
}

function sortStandings(standings: StandingEntry[]) {
  return standings.sort((a, b) => {
    if (b.points !== a.points) {
      return b.points - a.points;
    }

    if (b.wins !== a.wins) {
      return b.wins - a.wins;
    }

    return a.bestPosition - b.bestPosition;
  });
}

function pickTeam(category: Category, preferredTier: Team["tier"]) {
  return (
    TEAMS[category].find((team) => team.tier === preferredTier) ??
    TEAMS[category][0]
  );
}

function getAgeGrowthFactor(age: number) {
  if (age <= 22) {
    return 1.25;
  }

  if (age <= 31) {
    return 0.7;
  }

  if (age <= 34) {
    return 0.3;
  }

  return 0.05;
}

function getAgePenalty(age: number, position: number, titleWon: boolean) {
  if (age < 32) {
    return 0;
  }

  if (age <= 34) {
    return position <= 3 ? 0 : 1.5;
  }

  if (titleWon || position <= 2) {
    return 1;
  }

  return age >= 38 ? 5 : 3;
}

function getResultBonus(position: number, wins: number, titleWon: boolean) {
  if (titleWon) {
    return 3 + Math.min(wins, 3) * 0.4;
  }

  if (position <= 3) {
    return 2;
  }

  if (position <= 6) {
    return 0.5;
  }

  if (position >= 10) {
    return -1.5;
  }

  return 0;
}

function buildDevelopmentNote(
  age: number,
  team: Team,
  position: number,
  delta: number,
) {
  if (age >= 35 && delta < 0) {
    return "L'eta pesa sulla curva fisica: servono stagioni eccellenti per fermare il calo.";
  }

  if (team.developmentBonus >= 5 && delta > 0) {
    return "Il team non era il piu veloce, ma il programma sviluppo ha accelerato la crescita.";
  }

  if (position <= 3 && delta > 0) {
    return "I risultati di vertice aggiungono fiducia e reputazione al pacchetto tecnico.";
  }

  if (delta <= 0) {
    return "La stagione non produce abbastanza progressi per aumentare l'overall.";
  }

  return "Progressione regolare tra lavoro tecnico, gare e chilometri completati.";
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function randomIntBetween(min: number, max: number) {
  return Math.floor(randomBetween(min, max + 1));
}

function resolveOutcome(outcome: EventOutcome): EventOutcome {
  return {
    title: outcome.title,
    description: outcome.description,
    overallDelta:
      outcome.overallDelta ??
      resolveRange(outcome.overallDeltaRange),
    performanceBonus:
      outcome.performanceBonus ??
      resolveRange(outcome.performanceBonusRange),
    riskDelta: outcome.riskDelta ?? resolveRange(outcome.riskDeltaRange),
    developmentBonusDelta:
      outcome.developmentBonusDelta ??
      resolveRange(outcome.developmentBonusDeltaRange),
  };
}

function resolveRange(range: [number, number] | undefined) {
  if (!range) {
    return undefined;
  }

  return randomIntBetween(range[0], range[1]);
}

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}
