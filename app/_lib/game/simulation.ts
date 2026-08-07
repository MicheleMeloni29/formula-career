import {
  CATEGORIES,
  CHAMPIONSHIP_FORMATS,
  getCountryRegion,
  GAME_EVENTS,
  POINTS_TABLE,
  RIVAL_NAMES,
  ROLE_PROFILES,
  STYLE_PROFILES,
  TEAMS,
} from "./data";
import type {
  Category,
  Driver,
  DriverRole,
  EventChoice,
  EventOutcome,
  MarketOption,
  RaceHalf,
  RaceIncident,
  RaceResult,
  ResolvedEvent,
  SeasonModifiers,
  SeasonReport,
  StandingEntry,
  Team,
  TeamOffer,
} from "./types";

type RaceCompetitor = {
  id: string;
  driverName: string;
  teamName: string;
  score: number;
  qualifyingScore: number;
  dnf: boolean;
  incident: RaceIncident;
  isPlayer?: boolean;
};

type DevelopmentSwing = {
  delta: number;
  kind: "breakthrough" | "setback" | "normal";
};

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function createDriverDevelopmentProfile() {
  const exceptionalRoll = Math.random();
  const potential =
    exceptionalRoll < 0.04
      ? randomIntBetween(92, 97)
      : exceptionalRoll < 0.14
        ? randomIntBetween(60, 69)
        : Math.round(
            64 +
              ((Math.random() + Math.random() + Math.random()) / 3) * 28,
          );

  return {
    potential,
    form: randomIntBetween(-2, 2),
  };
}

export function getTeamsForCategory(category: Category) {
  return TEAMS[category];
}

export function getInitialTeamOffers(
  category: Category,
  nationalityCode: string,
  driverOverall: number,
  offerCount = 3,
): TeamOffer[] {
  const region = getCountryRegion(nationalityCode);

  const rankedOffers = [...TEAMS[category]]
    .map((team) => ({
      team,
      role: getDriverRole(team, driverOverall),
      score:
        10 +
        (team.affinityCountries.includes(nationalityCode) ? 24 : 0) +
        (team.affinityRegions.includes(region) ? 14 : 0) +
        Math.random() * 36,
    }))
    .sort((a, b) => b.score - a.score);
  const roleLeaders = rankedOffers.filter(
    (offer, index, offers) =>
      offers.findIndex((candidate) => candidate.role === offer.role) === index,
  );
  const selectedOffers = [...roleLeaders.slice(0, offerCount)];

  for (const offer of rankedOffers) {
    if (selectedOffers.length >= offerCount) {
      break;
    }

    if (!selectedOffers.some((selected) => selected.team.id === offer.team.id)) {
      selectedOffers.push(offer);
    }
  }

  return selectedOffers
    .sort((a, b) => b.score - a.score)
    .map(({ team, role }) => ({
      id: `${team.id}-${role}`,
      team,
      role,
    }));
}

export function getDriverRole(team: Team, driverOverall: number): DriverRole {
  const categoryBaseline: Record<Category, number> = {
    F3: 50,
    F2: 65,
    F1: 80,
  };
  const tierAdjustment: Record<Team["tier"], number> = {
    "front-runner": 6,
    midfield: 0,
    backmarker: -4,
  };
  const difference =
    driverOverall -
    (categoryBaseline[team.category] + tierAdjustment[team.tier]);

  if (difference >= 4) {
    return "Primo pilota";
  }

  if (team.category !== "F3" || difference >= -3) {
    return "Secondo pilota";
  }

  return "Terzo pilota";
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

export function resolveEventChoice(
  choice: EventChoice,
  driverOverall: number,
): ResolvedEvent {
  const succeeded = Math.random() <= choice.successChance;
  const outcome = resolveOutcome(succeeded ? choice.success : choice.failure);

  return {
    choiceLabel: choice.label,
    riskFree: choice.riskFree === true,
    succeeded,
    outcome: {
      ...outcome,
      overallDelta: normalizeEventOverallDelta(
        outcome.overallDelta,
        driverOverall,
      ),
    },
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
    performanceBonus: clamp(
      modifiers.performanceBonus + (event.outcome.performanceBonus ?? 0),
      -12,
      10,
    ),
    riskDelta: clamp(
      modifiers.riskDelta + (event.outcome.riskDelta ?? 0),
      -10,
      20,
    ),
    mechanicalRiskDelta: clamp(
      modifiers.mechanicalRiskDelta +
        (event.outcome.mechanicalRiskDelta ?? 0),
      -8,
      20,
    ),
    penaltyRiskDelta: clamp(
      modifiers.penaltyRiskDelta + (event.outcome.penaltyRiskDelta ?? 0),
      -8,
      20,
    ),
    trackFeel: clamp(
      modifiers.trackFeel + (event.outcome.trackFeelDelta ?? 0),
      -12,
      8,
    ),
    developmentBonusDelta:
      clamp(
        modifiers.developmentBonusDelta +
          (event.outcome.developmentBonusDelta ?? 0),
        -2,
        3,
      ),
  };
}

export function simulateHalfSeason(params: {
  driver: Driver;
  team: Team;
  category: Category;
  half: RaceHalf;
  role: DriverRole;
  previousStandings: StandingEntry[];
  modifiers: SeasonModifiers;
}): { raceResults: RaceResult[]; standings: StandingEntry[] } {
  const { driver, team, category, half, role, previousStandings, modifiers } =
    params;
  const raceOffset = getRaceOffset(category, half);
  const raceCount = getRaceCountForHalf(category, half);
  const standings = new Map<string, StandingEntry>();

  previousStandings.forEach((entry) => standings.set(entry.id, { ...entry }));

  const raceResults: RaceResult[] = [];

  for (let raceIndex = 1; raceIndex <= raceCount; raceIndex += 1) {
    const raceNumber = raceOffset + raceIndex;
    const competitors = buildCompetitors({
      driver,
      team,
      category,
      modifiers,
      raceNumber,
      role,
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
          incident: competitor.incident,
          pole: competitor.id === poleId,
          note: getRaceNote(
            competitor.incident,
            competitor.id === poleId,
            position,
          ),
        });
      }
    });
  }

  return {
    raceResults,
    standings: sortStandings([...standings.values()]),
  };
}

export function simulateSingleRace(params: {
  driver: Driver;
  team: Team;
  category: Category;
  half: RaceHalf;
  role: DriverRole;
  previousStandings: StandingEntry[];
  modifiers: SeasonModifiers;
  raceNumber: number;
}): { raceResult: RaceResult; standings: StandingEntry[] } {
  const { driver, team, category, half, role, previousStandings, modifiers, raceNumber } =
    params;
  const standings = new Map<string, StandingEntry>();

  previousStandings.forEach((entry) => standings.set(entry.id, { ...entry }));

  const competitors = buildCompetitors({
    driver,
    team,
    category,
    modifiers,
    raceNumber,
    role,
  });
  const poleId = competitors.reduce((best, competitor) =>
    competitor.qualifyingScore > best.qualifyingScore ? competitor : best,
  ).id;
  const raceOrder = competitors.sort((a, b) => b.score - a.score);

  let playerResult: RaceResult | null = null;

  raceOrder.forEach((competitor, index) => {
    const position = competitor.dnf ? raceOrder.length : index + 1;
    const points = competitor.dnf ? 0 : POINTS_TABLE[position - 1] ?? 0;
    const current =
      standings.get(competitor.id) ??
      createStandingEntry(
        competitor.id,
        competitor.driverName,
        competitor.teamName,
        competitor.isPlayer,
      );

    standings.set(competitor.id, {
      ...current,
      points: current.points + points,
      wins: current.wins + (position === 1 ? 1 : 0),
      bestPosition: Math.min(current.bestPosition, position),
    });

    if (competitor.isPlayer) {
      playerResult = {
        race: raceNumber,
        half,
        position,
        points,
        score: Math.round(competitor.score),
        dnf: competitor.dnf,
        incident: competitor.incident,
        pole: competitor.id === poleId,
        note: getRaceNote(
          competitor.incident,
          competitor.id === poleId,
          position,
        ),
      };
    }
  });

  return {
    raceResult: playerResult!,
    standings: sortStandings([...standings.values()]),
  };
}

export function buildSeasonReport(params: {
  driver: Driver;
  team: Team;
  role: DriverRole;
  standings: StandingEntry[];
  raceResults: RaceResult[];
  modifiers: SeasonModifiers;
  previousDeclineStreak: number;
  previousPerformanceRatings: number[];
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
    raceResults,
    modifiers,
    previousDeclineStreak,
    previousPerformanceRatings,
    role,
  } = params;
  const playerStanding = standings.find((entry) => entry.isPlayer);
  const position = playerStanding ? standings.indexOf(playerStanding) + 1 : 12;
  const points = playerStanding?.points ?? 0;
  const seasonWins = playerStanding?.wins ?? 0;
  const titleWon = position === 1;
  const oldAge = driver.age;
  const oldOverall = driver.overall;
  const ageGrowth = getAgeGrowthFactor(oldAge);
  const expectedPosition = getExpectedPosition(team);
  const performanceGap = expectedPosition - position;
  const podiums = raceResults.filter((race) => race.position <= 3).length;
  const incidents = raceResults.filter(
    (race) => race.incident === "incident",
  ).length;
  const penalties = raceResults.filter(
    (race) => race.incident === "penalty",
  ).length;
  const performanceRating = getSeasonPerformanceRating({
    team,
    position,
    wins: seasonWins,
    podiums,
    incidents,
    penalties,
  });
  const historicalPerformance = getRecentPerformanceTrend(
    previousPerformanceRatings,
  );
  const resultBonus = getResultBonus(
    performanceRating,
    historicalPerformance,
    titleWon,
  );
  const developmentBase = Math.max(
    0,
    team.developmentBonus +
      modifiers.developmentBonusDelta +
      ROLE_PROFILES[role].developmentBonus,
  );
  const developmentConsistency = clamp(
    1 + performanceRating * 0.1 + historicalPerformance * 0.08,
    0.55,
    1.25,
  );
  const development =
    developmentBase * ageGrowth * 0.23 * developmentConsistency;
  const potentialPressure = getPotentialPressure(
    driver.potential - oldOverall,
    ageGrowth,
  );
  const developmentSwing = getDevelopmentSwing(
    performanceRating,
    historicalPerformance,
  );
  const agePenalty = getAgePenalty(oldAge, position, titleWon);
  const rawDelta =
    development +
    potentialPressure +
    resultBonus +
    developmentSwing.delta +
    driver.form * 0.08 -
    agePenalty;
  const overallDelta = clamp(
    Math.round(rawDelta),
    -6,
    getSeasonGrowthCeiling(
      oldOverall,
      oldAge,
      titleWon,
      developmentSwing.kind === "breakthrough",
    ),
  );
  const newOverall = clamp(oldOverall + overallDelta, 35, 99);
  const nextForm = getNextSeasonForm(
    driver.form,
    performanceRating,
    historicalPerformance,
    developmentSwing.kind,
  );
  const nextPotential = clamp(
    driver.potential +
      getPotentialReassessment(performanceRating, historicalPerformance),
    55,
    97,
  );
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
      performanceRating,
      note: buildDevelopmentNote({
        age: oldAge,
        team,
        performanceGap,
        potentialGap: driver.potential - oldOverall,
        performanceRating,
        historicalPerformance,
        delta: newOverall - oldOverall,
        swing: developmentSwing.kind,
      }),
    },
    updatedDriver: {
      ...driver,
      age: oldAge + 1,
      overall: newOverall,
      potential: nextPotential,
      form: nextForm,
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
  const promotionThreshold = getPromotionFinishThreshold(currentTeam);
  const goodSeason = position <= promotionThreshold;
  const dismissalThreshold: Record<Team["tier"], number> = {
    "front-runner": 7,
    midfield: 9,
    backmarker: 11,
  };
  const badSeason = position >= dismissalThreshold[currentTeam.tier];

  if (badSeason) {
    return buildDismissalMarketOptions({
      currentTeam,
      category,
      driverOverall,
    });
  }

  const minimumPromotionOverall: Record<Category, number> = {
    F3: 57,
    F2: 70,
    F1: 99,
  };
  const promotionChance = clamp(
    0.34 +
      (promotionThreshold - position) * 0.1 +
      (driverOverall - minimumPromotionOverall[category]) * 0.015,
    0.2,
    0.82,
  );
  const surprisePromotion =
    position <= promotionThreshold + 2 &&
    driverOverall >= minimumPromotionOverall[category] + 4 &&
    Math.random() < 0.1;
  const promotionGranted =
    currentCategoryIndex < CATEGORIES.length - 1 &&
    driverOverall >= minimumPromotionOverall[category] &&
    ((goodSeason && Math.random() < promotionChance) || surprisePromotion);

  const targetCategory =
    promotionGranted
      ? CATEGORIES[currentCategoryIndex + 1]
      : category;
  const fallbackCategory = category;
  const targetTeamBase = pickTeam(
    targetCategory,
    goodSeason ? "front-runner" : "midfield",
    targetCategory === category ? [currentTeam.id] : [],
  );
  const fallbackTeamBase = pickTeam(
    fallbackCategory,
    "midfield",
    fallbackCategory === category
      ? [currentTeam.id, targetTeamBase.id]
      : [],
  );
  const projectedCurrentTeam = projectTeamForNextSeason(currentTeam);
  const targetTeam = projectTeamForNextSeason(targetTeamBase);
  const fallbackTeam = projectTeamForNextSeason(fallbackTeamBase);
  const stayRole = getDriverRole(projectedCurrentTeam, driverOverall);
  const targetIsUpgrade =
    targetCategory !== category ||
    targetTeam.carPerformance > projectedCurrentTeam.carPerformance;
  const fallbackIsDowngrade =
    fallbackCategory !== category ||
    fallbackTeam.carPerformance < projectedCurrentTeam.carPerformance;

  return [
    {
      id: `stay-${currentTeam.id}`,
      label: "Rimani",
      category,
      team: projectedCurrentTeam,
      role: stayRole,
      description: "Continuita tecnica con il team attuale e ruolo ricalcolato sui risultati.",
      tone: "neutral",
    },
    {
      id: `up-${targetTeam.id}`,
      label:
        targetCategory === category
          ? targetIsUpgrade
            ? "Firma con un team piu veloce"
            : "Cambia progetto"
          : `Promozione in ${targetCategory}`,
      category: targetCategory,
      team: targetTeam,
      role: getDriverRole(targetTeam, driverOverall),
      description:
        targetCategory === category
          ? targetIsUpgrade
            ? "Pacchetto piu competitivo, ma meno tempo di sviluppo personale."
            : "Una nuova struttura offre un ruolo diverso per rilanciare la carriera."
          : "Risultati convincenti: arriva una chiamata dalla categoria superiore.",
      tone: targetIsUpgrade ? "up" : "neutral",
    },
    {
      id: `down-${fallbackTeam.id}`,
      label:
        fallbackCategory === category
          ? fallbackIsDowngrade
            ? "Accetta un progetto formativo"
            : "Valuta un'altra opportunita"
          : `Retrocedi in ${fallbackCategory}`,
      category: fallbackCategory,
      team: fallbackTeam,
      role: getDriverRole(fallbackTeam, driverOverall),
      description:
        fallbackCategory === category
          ? fallbackIsDowngrade
            ? "Auto piu lenta, ma un ruolo piu centrale e maggiore lavoro sul talento."
            : "Un contratto alternativo cambia gerarchie e responsabilita nel box."
          : "La stagione e stata complicata: serve ricostruire fiducia.",
      tone: fallbackIsDowngrade ? "down" : "neutral",
    },
  ];
}

function buildDismissalMarketOptions({
  currentTeam,
  category,
  driverOverall,
}: {
  currentTeam: Team;
  category: Category;
  driverOverall: number;
}): MarketOption[] {
  const categoryIndex = CATEGORIES.indexOf(category);
  const lowerCategory =
    categoryIndex > 0 ? CATEGORIES[categoryIndex - 1] : category;
  const firstAlternative = pickTeam(category, "backmarker", [currentTeam.id]);
  const secondAlternative = pickTeam(category, "backmarker", [
    currentTeam.id,
    firstAlternative.id,
  ]);
  const rebuildTeamBase = pickTeam(
    lowerCategory,
    "midfield",
    lowerCategory === category
      ? [currentTeam.id, firstAlternative.id, secondAlternative.id]
      : [],
  );
  const projectedFirstAlternative = projectTeamForNextSeason(firstAlternative);
  const projectedSecondAlternative =
    projectTeamForNextSeason(secondAlternative);
  const rebuildTeam = projectTeamForNextSeason(rebuildTeamBase);

  return [
    {
      id: `released-${projectedFirstAlternative.id}`,
      label: "Trova un altro sedile",
      category,
      team: projectedFirstAlternative,
      role: getDriverRole(projectedFirstAlternative, driverOverall),
      description:
        "Il contratto attuale non viene rinnovato. Un team in difficolta ti offre una possibilita di restare nella categoria.",
      tone: "down",
    },
    {
      id: `reduced-${projectedSecondAlternative.id}`,
      label: "Accetta un ruolo ridotto",
      category,
      team: projectedSecondAlternative,
      role: getDriverRole(projectedSecondAlternative, driverOverall),
      description:
        "La stagione negativa riduce il potere contrattuale: il nuovo progetto parte con gerarchie meno favorevoli.",
      tone: "down",
    },
    {
      id: `rebuild-${rebuildTeam.id}`,
      label:
        lowerCategory === category
          ? "Riparti da un nuovo progetto"
          : `Retrocedi in ${lowerCategory}`,
      category: lowerCategory,
      team: rebuildTeam,
      role: getDriverRole(rebuildTeam, driverOverall),
      description:
        lowerCategory === category
          ? "Non puoi scendere oltre la F3: resta solo un progetto alternativo per ricostruire credibilita."
          : "Per continuare la carriera devi scendere di categoria e riconquistare la fiducia del mercato.",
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
  role: DriverRole;
}): RaceCompetitor[] {
  const { driver, team, category, modifiers, raceNumber, role } = params;
  const style = STYLE_PROFILES[driver.style];
  const roleProfile = ROLE_PROFILES[role];
  const rolePressure = role === "Primo pilota" ? 0.01 : 0;
  const incidentChance = clamp(
    style.dnfChance + modifiers.riskDelta / 100 + rolePressure,
    0,
    0.36,
  );
  const teamMechanicalBase =
    team.tier === "front-runner" ? 0.025 : team.tier === "midfield" ? 0.04 : 0.06;
  const mechanicalChance = clamp(
    teamMechanicalBase + modifiers.mechanicalRiskDelta / 100,
    0.01,
    0.28,
  );
  const stylePenaltyBase =
    driver.style === "Aggressivo"
      ? 0.06
      : driver.style === "Bilanciato"
        ? 0.035
        : 0.02;
  const penaltyChance = clamp(
    stylePenaltyBase + modifiers.penaltyRiskDelta / 100,
    0,
    0.34,
  );
  const incident: RaceIncident =
    Math.random() < incidentChance
      ? "incident"
      : Math.random() < mechanicalChance
        ? "mechanical"
        : Math.random() < penaltyChance
          ? "penalty"
          : "none";
  const playerDnf = incident === "incident" || incident === "mechanical";
  const trackFeelVariance = Math.max(0, -modifiers.trackFeel) * 1.4;
  const penaltyCost = incident === "penalty" ? randomBetween(7, 16) : 0;
  const playerScore = playerDnf
    ? -100
    : driver.overall +
      team.carPerformance +
      driver.form * 1.4 +
      modifiers.performanceBonus +
      modifiers.trackFeel +
      roleProfile.performanceBonus +
      style.scoreBonus +
      randomBetween(-25 - trackFeelVariance, 25 + style.randomBonus) -
      penaltyCost;
  const playerQualifyingScore =
    driver.overall +
    team.carPerformance +
    driver.form * 1.1 +
    modifiers.performanceBonus +
    modifiers.trackFeel * 0.6 +
    roleProfile.performanceBonus +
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
      incident,
      isPlayer: true,
    },
    ...buildRivalGrid(category, team, role).map(({ team: rivalTeam, slotIndex }, index) => {
      const rivalBase = getRivalBase(category, rivalTeam, slotIndex);
      const dnf = Math.random() < 0.04 + (index % 4) * 0.01;
      const rivalIncident: RaceIncident = dnf
        ? Math.random() < 0.55
          ? "mechanical"
          : "incident"
        : "none";

      return {
        id: `${category}-${rivalTeam.id}-${slotIndex}`,
        driverName: getRivalName(category, index),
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
        incident: rivalIncident,
      };
    }),
  ];
}

function getRaceCountForHalf(category: Category, half: RaceHalf) {
  const races = CHAMPIONSHIP_FORMATS[category].racesPerSeason;

  return half === "FIRST_HALF" ? Math.ceil(races / 2) : Math.floor(races / 2);
}

function getRaceOffset(category: Category, half: RaceHalf) {
  return half === "FIRST_HALF"
    ? 0
    : getRaceCountForHalf(category, "FIRST_HALF");
}

function buildRivalGrid(
  category: Category,
  playerTeam: Team,
  playerRole: DriverRole,
) {
  const { driversPerTeam } = CHAMPIONSHIP_FORMATS[category];
  const playerSlotIndex = getRoleSlotIndex(playerRole);

  return TEAMS[category].flatMap((team) =>
    Array.from({ length: driversPerTeam }, (_, slotIndex) => ({
      team,
      slotIndex,
    })).filter(
      (entry) =>
        entry.team.id !== playerTeam.id || entry.slotIndex !== playerSlotIndex,
    ),
  );
}

function getRoleSlotIndex(role: DriverRole) {
  if (role === "Primo pilota") {
    return 0;
  }

  if (role === "Secondo pilota") {
    return 1;
  }

  return 2;
}

function getRivalBase(category: Category, team: Team, slotIndex: number) {
  const categoryBase: Record<Category, number> = {
    F3: 53,
    F2: 66,
    F1: 81,
  };
  const tierBonus: Record<Team["tier"], number> = {
    "front-runner": 3,
    midfield: 0,
    backmarker: -2,
  };
  const slotBonus = [2, 0, -2][slotIndex] ?? -2;

  return categoryBase[category] + tierBonus[team.tier] + slotBonus;
}

const fallbackRivalFirstNames = [
  "Alex",
  "Nico",
  "Mateo",
  "Theo",
  "Daniel",
  "Gabriel",
  "Oliver",
  "Leon",
  "Roman",
  "Victor",
  "Enzo",
  "Yuto",
] as const;

const fallbackRivalLastNames = [
  "Moreau",
  "Keller",
  "Silva",
  "Novak",
  "Costa",
  "Rossi",
  "Brooks",
  "Sato",
  "Vega",
  "Hart",
  "Schuster",
  "Ramos",
] as const;

function getRivalName(category: Category, index: number) {
  const configuredName = RIVAL_NAMES[category][index];

  if (configuredName) {
    return configuredName;
  }

  const firstName = fallbackRivalFirstNames[index % fallbackRivalFirstNames.length];
  const lastName =
    fallbackRivalLastNames[
      Math.floor(index / fallbackRivalFirstNames.length) %
        fallbackRivalLastNames.length
    ];

  return `${firstName} ${lastName}`;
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

function getRaceNote(
  incident: RaceIncident,
  pole: boolean,
  position: number,
) {
  if (incident === "incident") {
    return "Incidente";
  }

  if (incident === "mechanical") {
    return "Guasto meccanico";
  }

  if (incident === "penalty") {
    return "Penalita";
  }

  if (pole && position === 1) {
    return "Pole e vittoria";
  }

  if (pole) {
    return "Pole position";
  }

  if (position <= 3) {
    return "Podio";
  }

  return position <= 6 ? "Zona punti" : "Gara difficile";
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

function pickTeam(
  category: Category,
  preferredTier: Team["tier"],
  excludedTeamIds: string[] = [],
) {
  const preferredTeams = TEAMS[category].filter(
    (team) =>
      team.tier === preferredTier && !excludedTeamIds.includes(team.id),
  );
  const fallbackTeams = TEAMS[category].filter(
    (team) => !excludedTeamIds.includes(team.id),
  );
  const pool = preferredTeams.length > 0 ? preferredTeams : fallbackTeams;

  return pool[Math.floor(Math.random() * pool.length)] ?? TEAMS[category][0];
}

function getAgeGrowthFactor(age: number) {
  if (age <= 18) {
    return 1;
  }

  if (age <= 22) {
    return 0.8;
  }

  if (age <= 27) {
    return 0.55;
  }

  if (age <= 31) {
    return 0.35;
  }

  if (age <= 34) {
    return 0.15;
  }

  return 0;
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

function getExpectedPosition(team: Team) {
  const tierExpectation: Record<Team["tier"], number> = {
    "front-runner": 3,
    midfield: 6,
    backmarker: 9,
  };

  return tierExpectation[team.tier];
}

function getSeasonPerformanceRating({
  team,
  position,
  wins,
  podiums,
  incidents,
  penalties,
}: {
  team: Team;
  position: number;
  wins: number;
  podiums: number;
  incidents: number;
  penalties: number;
}) {
  const expectationGap = getExpectedPosition(team) - position;
  const positionScore = expectationGap * 0.42;
  const resultQuality =
    Math.min(wins * 0.28, 0.84) + Math.min(podiums * 0.08, 0.4);
  const driverErrorCost = incidents * 0.16 + penalties * 0.1;

  return Math.round(
    clamp(positionScore + resultQuality - driverErrorCost, -3, 3) * 100,
  ) / 100;
}

function getRecentPerformanceTrend(ratings: number[]) {
  const recentRatings = ratings.slice(-3).reverse();
  const weights = [0.55, 0.3, 0.15];
  const totalWeight = recentRatings.reduce(
    (total, _rating, index) => total + weights[index],
    0,
  );

  if (totalWeight === 0) {
    return 0;
  }

  return recentRatings.reduce(
    (total, rating, index) => total + rating * weights[index],
    0,
  ) / totalWeight;
}

function getResultBonus(
  performanceRating: number,
  historicalPerformance: number,
  titleWon: boolean,
) {
  return (
    performanceRating * 0.62 +
    historicalPerformance * 0.38 +
    (titleWon ? 0.2 : 0)
  );
}

function getPotentialReassessment(
  performanceRating: number,
  historicalPerformance: number,
) {
  const sustainedSignal =
    performanceRating * 0.6 + historicalPerformance * 0.4;

  if (sustainedSignal >= 1.4 && Math.random() < 0.4) {
    return 1;
  }

  if (sustainedSignal <= -1.4 && Math.random() < 0.48) {
    return -1;
  }

  return 0;
}

function getPotentialPressure(potentialGap: number, ageGrowth: number) {
  if (potentialGap >= 0) {
    return clamp(potentialGap / 16, 0, 1.25) * ageGrowth;
  }

  return clamp(potentialGap / 8, -2, 0);
}

function getDevelopmentSwing(
  performanceRating: number,
  historicalPerformance: number,
): DevelopmentSwing {
  const performanceSignal =
    performanceRating * 0.7 + historicalPerformance * 0.3;
  const breakthroughChance = clamp(
    0.045 + Math.max(performanceSignal, 0) * 0.015,
    0.04,
    0.09,
  );
  const setbackChance = clamp(
    0.065 + Math.max(-performanceSignal, 0) * 0.02,
    0.06,
    0.14,
  );
  const roll = Math.random();

  if (roll < breakthroughChance) {
    return {
      delta: randomBetween(1, 1.9),
      kind: "breakthrough",
    };
  }

  if (roll < breakthroughChance + setbackChance) {
    return {
      delta: randomBetween(-2, -1),
      kind: "setback",
    };
  }

  return {
    delta: randomBetween(-0.45, 0.45),
    kind: "normal",
  };
}

function getNextSeasonForm(
  currentForm: number,
  performanceRating: number,
  historicalPerformance: number,
  swing: DevelopmentSwing["kind"],
) {
  const swingSignal = swing === "breakthrough" ? 1 : swing === "setback" ? -1 : 0;

  return Math.round(
    clamp(
      currentForm * 0.2 +
        performanceRating * 0.45 +
        historicalPerformance * 0.18 +
        swingSignal +
        randomBetween(-3.2, 3.2),
      -6,
      6,
    ),
  );
}

function getSeasonGrowthCeiling(
  overall: number,
  age: number,
  titleWon: boolean,
  breakthrough: boolean,
) {
  if (age >= 35 || overall >= 90) {
    return titleWon || breakthrough ? 1 : 0;
  }

  if (overall >= 80) {
    return breakthrough ? 2 : 1;
  }

  if (overall >= 70) {
    return breakthrough ? 3 : 2;
  }

  if (overall >= 60) {
    return 3;
  }

  return age <= 22 || breakthrough ? 4 : 3;
}

function buildDevelopmentNote({
  age,
  team,
  performanceGap,
  potentialGap,
  performanceRating,
  historicalPerformance,
  delta,
  swing,
}: {
  age: number;
  team: Team;
  performanceGap: number;
  potentialGap: number;
  performanceRating: number;
  historicalPerformance: number;
  delta: number;
  swing: DevelopmentSwing["kind"];
}) {
  if (age >= 35 && delta < 0) {
    return "L'eta pesa sulla curva fisica: servono stagioni eccellenti per fermare il calo.";
  }

  if (swing === "breakthrough" && delta > 0) {
    return "Una svolta tecnica e mentale produce un salto inatteso nella crescita del pilota.";
  }

  if (swing === "setback" && delta < 0) {
    return "Una battuta d'arresto interrompe la progressione: la prossima stagione puo cambiare nuovamente l'inerzia.";
  }

  if (potentialGap < -3 && delta <= 0) {
    return "Il pilota sembra aver superato il livello sostenibile attuale e attraversa una fase di assestamento.";
  }

  if (performanceRating >= 1 && historicalPerformance <= -0.8) {
    return "La stagione segna una ripresa concreta dopo risultati recenti difficili, ma serve continuita per consolidare l'overall.";
  }

  if (performanceRating <= -1 && historicalPerformance >= 0.8) {
    return "Un'annata sotto le attese interrompe la continuita delle stagioni precedenti e frena temporaneamente l'overall.";
  }

  if (performanceRating >= 1 && historicalPerformance >= 0.8 && delta > 0) {
    return "I risultati positivi si ripetono nel tempo: la continuita sostiene una crescita credibile dell'overall.";
  }

  if (performanceRating <= -1 && historicalPerformance <= -0.8 && delta <= 0) {
    return "Le difficolta si ripetono da piu stagioni e iniziano a pesare stabilmente sulla valutazione del pilota.";
  }

  if (team.developmentBonus >= 5 && delta > 0) {
    return "Il team non era il piu veloce, ma il programma sviluppo ha accelerato la crescita.";
  }

  if (performanceGap >= 3 && delta > 0) {
    return "Il pilota supera nettamente le aspettative della monoposto e consolida la propria crescita.";
  }

  if (performanceGap <= -3 && delta <= 0) {
    return "I risultati restano sotto il livello atteso dal team e rallentano lo sviluppo.";
  }

  if (delta <= 0) {
    return "La stagione non produce abbastanza progressi per aumentare l'overall.";
  }

  return "Progressione regolare tra lavoro tecnico, gare e chilometri completati.";
}

function getPromotionFinishThreshold(team: Team) {
  const thresholds: Record<Team["tier"], number> = {
    "front-runner": 3,
    midfield: 5,
    backmarker: 7,
  };

  return thresholds[team.tier];
}

function projectTeamForNextSeason(team: Team): Team {
  const baseTeam =
    TEAMS[team.category].find((candidate) => candidate.id === team.id) ?? team;
  const categoryBounds: Record<Category, [number, number]> = {
    F3: [52, 73],
    F2: [56, 83],
    F1: [64, 94],
  };
  const [minimumPerformance, maximumPerformance] =
    categoryBounds[team.category];
  const performanceRegression = (baseTeam.carPerformance - team.carPerformance) * 0.35;
  const developmentRegression =
    (baseTeam.developmentBonus - team.developmentBonus) * 0.4;

  return {
    ...team,
    carPerformance: Math.round(
      clamp(
        team.carPerformance + performanceRegression + randomBetween(-4, 4),
        minimumPerformance,
        maximumPerformance,
      ),
    ),
    developmentBonus: Math.round(
      clamp(
        team.developmentBonus +
          developmentRegression +
          randomBetween(-1.4, 1.4),
        1,
        7,
      ),
    ),
  };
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
    mechanicalRiskDelta:
      outcome.mechanicalRiskDelta ??
      resolveRange(outcome.mechanicalRiskDeltaRange),
    penaltyRiskDelta:
      outcome.penaltyRiskDelta ?? resolveRange(outcome.penaltyRiskDeltaRange),
    trackFeelDelta:
      outcome.trackFeelDelta ?? resolveRange(outcome.trackFeelDeltaRange),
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

function normalizeEventOverallDelta(
  delta: number | undefined,
  driverOverall: number,
) {
  if (delta === undefined || delta <= 0) {
    return delta;
  }

  if (driverOverall <= 54) {
    return Math.min(delta, 3);
  }

  if (driverOverall <= 64) {
    return Math.min(delta, 2);
  }

  if (driverOverall <= 74) {
    return Math.min(delta, 1);
  }

  const successChance =
    driverOverall < 85 ? 0.55 : driverOverall < 90 ? 0.25 : 0.1;

  return Math.random() <= successChance ? 1 : 0;
}

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}
