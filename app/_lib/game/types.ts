export type Category = "F3" | "F2" | "F1";

export type DrivingStyle =
  | "Aggressivo"
  | "Bilanciato"
  | "Tecnico"
  | "Conservativo";

export type GamePhase =
  | "CREAZIONE"
  | "INIZIO_STAGIONE"
  | "SIM_PRIMA_META"
  | "SCELTA_PAUSA_ESTIVA"
  | "SIM_SECONDA_META"
  | "FINE_STAGIONE";

export type RaceHalf = "FIRST_HALF" | "SECOND_HALF";

export type RaceIncident =
  | "none"
  | "incident"
  | "mechanical"
  | "penalty";

export type TeamTier = "backmarker" | "midfield" | "front-runner";

export type DriverRole =
  | "Primo pilota"
  | "Secondo pilota"
  | "Terzo pilota";

export type Team = {
  id: string;
  name: string;
  category: Category;
  carPerformance: number;
  developmentBonus: number;
  tier: TeamTier;
  profile: string;
  affinityCountries: string[];
  affinityRegions: string[];
};

export type ChampionshipFormat = {
  racesPerSeason: number;
  driversPerTeam: number;
};

export type TeamOffer = {
  id: string;
  team: Team;
  role: DriverRole;
};

export type Driver = {
  name: string;
  nationality: string;
  nationalityCode: string;
  number: number;
  style: DrivingStyle;
  age: number;
  overall: number;
  potential: number;
  form: number;
};

export type Career = {
  season: number;
  category: Category;
  currentTeam: Team | null;
  currentRole: DriverRole | null;
  races: number;
  wins: number;
  titles: number;
  declineStreak: number;
  retired: boolean;
};

export type RaceResult = {
  race: number;
  half: RaceHalf;
  position: number;
  points: number;
  score: number;
  dnf: boolean;
  incident: RaceIncident;
  pole: boolean;
  note: string;
};

export type StandingEntry = {
  id: string;
  driverName: string;
  teamName: string;
  points: number;
  wins: number;
  bestPosition: number;
  isPlayer?: boolean;
};

export type EventOutcome = {
  title: string;
  description: string;
  overallDelta?: number;
  overallDeltaRange?: [number, number];
  performanceBonus?: number;
  performanceBonusRange?: [number, number];
  riskDelta?: number;
  riskDeltaRange?: [number, number];
  mechanicalRiskDelta?: number;
  mechanicalRiskDeltaRange?: [number, number];
  penaltyRiskDelta?: number;
  penaltyRiskDeltaRange?: [number, number];
  trackFeelDelta?: number;
  trackFeelDeltaRange?: [number, number];
  developmentBonusDelta?: number;
  developmentBonusDeltaRange?: [number, number];
};

export type EventChoice = {
  id: string;
  label: string;
  description: string;
  riskFree?: boolean;
  successChance: number;
  success: EventOutcome;
  failure: EventOutcome;
};

export type GameEvent = {
  id: "season-start" | "summer-break";
  title: string;
  description: string;
  choices: EventChoice[];
};

export type ResolvedEvent = {
  choiceLabel: string;
  riskFree?: boolean;
  succeeded: boolean;
  outcome: EventOutcome;
};

export type SeasonModifiers = {
  performanceBonus: number;
  riskDelta: number;
  mechanicalRiskDelta: number;
  penaltyRiskDelta: number;
  trackFeel: number;
  developmentBonusDelta: number;
};

export type SeasonReport = {
  oldAge: number;
  newAge: number;
  oldOverall: number;
  newOverall: number;
  overallDelta: number;
  position: number;
  points: number;
  seasonWins: number;
  titleWon: boolean;
  performanceRating: number;
  note: string;
};

export type CareerHistoryEntry = {
  season: number;
  age: number;
  overallStart: number;
  overallEnd: number;
  races: number;
  points: number;
  category: Category;
  teamName: string;
  role: DriverRole;
  position: number | null;
  wins: number;
  secondPlaces: number;
  thirdPlaces: number;
  polePositions: number;
  incidents: number;
  mechanicalFailures: number;
  penalties: number;
  performanceRating: number;
  status: "In corso" | "Finale";
};

export type MarketOption = {
  id: string;
  label: string;
  category: Category;
  team: Team;
  role: DriverRole;
  description: string;
  tone: "neutral" | "up" | "down";
};

export type GameState = {
  phase: GamePhase;
  driver: Driver | null;
  career: Career;
  seasonModifiers: SeasonModifiers;
  raceResults: RaceResult[];
  standings: StandingEntry[];
  careerHistory: CareerHistoryEntry[];
  lastEvent: ResolvedEvent | null;
  seasonReport: SeasonReport | null;
  marketOptions: MarketOption[];
};

export type CreateDriverInput = Pick<
  Driver,
  "name" | "nationality" | "nationalityCode" | "number" | "style"
>;

export type GameAction =
  | { type: "LOAD_GAME"; payload: GameState }
  | { type: "CREATE_DRIVER"; payload: CreateDriverInput }
  | { type: "SELECT_TEAM"; payload: TeamOffer }
  | { type: "RESOLVE_START_EVENT"; payload: ResolvedEvent }
  | { type: "SIMULATE_FIRST_HALF" }
  | { type: "RESOLVE_SUMMER_EVENT"; payload: ResolvedEvent }
  | { type: "SIMULATE_SECOND_HALF" }
  | { type: "SIMULATE_RACE_STEP" }
  | { type: "CHOOSE_MARKET_OPTION"; payload: MarketOption }
  | { type: "RETIRE" }
  | { type: "RESET_GAME" };
