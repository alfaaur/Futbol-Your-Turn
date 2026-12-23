import type { Side } from './catalog';

export interface Skill { id: string; ring?: number }

export interface ChainEntry { picks: number[]; sk: Skill[]; lead: number; dlead: number }

export interface User {
  id: string;
  name: string;
  team: number;
  xp: number;
  pts: number;
  matches: number;
  W: number;
  D: number;
  L: number;
  gf: number;
  ga: number;
  bot: boolean;
  retired?: boolean;
  salt?: string;
  hash?: string;
  /** Sezon başına sınırlı özelliklerin kullanım sayacı */
  su: Record<string, number>;
}

export interface PlayerDay {
  cls: number;
  xp: number;
  chains: ChainEntry[];
  used: Record<string, number>;
  matchId: string | null;
  botDone?: boolean;
}

export interface RingDetail {
  n: string;
  aLabel: string | null;
  dLabel: string;
  stopLabel: string | null;
  res: string;
  p?: number;
  wins?: number;
  need?: number;
  flips?: number[];
}

export interface ChainResult {
  stopAt: number | null;
  goal: boolean;
  atkPts: number;
  defPts: number;
  len: number;
  via: string;
  rings?: RingDetail[];
}

export interface MatchChain extends ChainResult { k: number; atk: string; def: string }

export interface MatchSide {
  pts: number;
  bonus: number;
  gf: number;
  ga: number;
  avg: number;
  xp: number;
  result: 'W' | 'D' | 'L' | '-';
  teamBonus: number;
  chains: number;
}

export type MatchKind = 'instant' | 'closing' | 'lower' | 'flat';

export interface Match {
  id: string;
  day: string;
  kind: MatchKind;
  a: string;
  b: string | null;
  lower: string | null;
  res: Record<string, MatchSide>;
  penalty: Record<string, number>;
  chains: MatchChain[];
}

export interface TeamAgg { gf: number; ga: number; pp: number; res?: string }

export interface DayState {
  players: Record<string, PlayerDay>;
  paired: boolean;
  finalized: boolean;
  teamAgg: Record<string, TeamAgg>;
}

export interface LeagueRow { lp: number; gf: number; ga: number; pp: number; W: number; D: number; L: number }

export interface Season { no: number; startDay: string; length: number; daysDone: number; over: boolean; champion: string | null }

export interface SeasonArchive { no: number; days: number; over: boolean; champion: string | null; table: { name: string; lp: number; gf: number; ga: number; pp: number }[] }

export interface World {
  v: number;
  offsetMs: number;
  seq: number;
  users: Record<string, User>;
  tokens: Record<string, string>;
  days: Record<string, DayState>;
  matches: Record<string, Match>;
  league: Record<string, LeagueRow>;
  season: Season;
  seasons: SeasonArchive[];
  seasonLen: number;
  botsPerTeam: number;
}

/* ---------- istemciye giden görünümler ---------- */
export interface RingView { n: string; labels: string[] }
export interface ChainView { no: number; role: Side; len: number; done: boolean; rings: RingView[] }

export interface FeatureView {
  id: string; name: string; side: Side; type: 'act' | 'pas'; xp: number; bonus: number; desc: string;
  unlocked: boolean; info: boolean; kind?: string; per?: 'match' | 'season'; limit?: number; remaining?: number;
}

export interface MatchView {
  id: string;
  day: string;
  kind: MatchKind;
  mine: MatchSide;
  opp: { name: string; team: number; cls: number; bot: boolean } | null;
  oppRes: MatchSide | null;
  penalty: number;
  oppPenalty: number;
  lowerMe: boolean;
  chains?: { k: number; mineAtk: boolean; stopAt: number | null; goal: boolean; atkPts: number; defPts: number; len: number; via: string; rings?: RingDetail[] }[];
}

export interface StateView {
  me: { id: string; name: string; team: number; xp: number; cls: number; pts: number; matches: number; W: number; D: number; L: number; gf: number; ga: number };
  day: string;
  clock: string;
  pairHour: number;
  paired: boolean;
  chains: ChainView[];
  done: number;
  locked: boolean;
  match: MatchView | null;
  lastMatch: MatchView | null;
  history: MatchView[];
  season: Season;
  features: FeatureView[];
  atkPass: number;
  defPass: number;
  realPlayers: number;
  botTeams: number;
}

export interface LeagueView {
  teams: { i: number; name: string; lp: number; gf: number; ga: number; pp: number; W: number; D: number; L: number; avg: number; real: boolean }[];
  live: Record<string, TeamAgg>;
  players: { id: string; name: string; team: number; cls: number; xp: number; pts: number; matches: number; bot: boolean }[];
  season: Season;
  seasons: SeasonArchive[];
}
