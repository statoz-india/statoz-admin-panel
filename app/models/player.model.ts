import type { Paginated } from "@/app/interface/pagination.interface";
import type { Tournament } from "@/app/models/tournament.model";

/** The expanded team a player entry carries in *responses*. */
export interface PlayerTeam {
  _id: string;
  name: string;
  displayName?: string;
  abbreviation?: string;
  logo?: string;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: string;
  secondaryTextColor?: string;
}

/** The expanded tournament a season entry carries in *responses*. */
export type PlayerTournament = Pick<
  Tournament,
  "_id" | "tournament" | "tournamentName"
>;

/** One `{ tournament, team, season }` entry of a player's history (response shape). */
export interface PlayerSeasonEntry {
  /** Expanded in responses — `null` when the tournament has since been removed. */
  tournament: PlayerTournament | null;
  /** Expanded in responses — but guard for a team that has since been removed. */
  team: PlayerTeam | null;
  /** `"2026"` or `"2026/27"`. */
  season: string;
}

/** A document from the backend player dictionary. */
export interface Player {
  _id: string;
  playerName: string;
  /** Short form of the name, e.g. `VER`. */
  playerAbbreviation?: string | null;
  playerCode?: string | null;
  seasonYear: PlayerSeasonEntry[];
  playerImage: string[];
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A shop player card linked to a player. */
export interface LinkedPlayerCard {
  _id: string;
  playerId?: string;
  name?: string;
  shortName?: string;
  image?: string;
  teamAbbreviation?: string;
  cardType?: string;
  ratings?: number;
  finalRating?: number;
  position?: string;
  playerType?: string;
  coinValue?: number;
  isVisible?: boolean;
}

/** A profile pic linked to a player. */
export interface LinkedProfilePic {
  _id: string;
  ppId?: string;
  ppName?: string;
  ppUrl?: string;
  teamAbbreviation?: string;
  coinValue?: number;
  isVisible?: boolean;
}

/** `GET /player-dictionary/:id`; older players lack the optional fields. */
export interface PlayerDetails extends Player {
  sports?: string;
  country?: string;
  countryCode?: string;
  position?: string;
  role?: string;
  rating?: string;
  trait?: string;
  tier?: string;
  playerCards?: LinkedPlayerCard[];
  playerProfilePics?: LinkedProfilePic[];
}

/** The distinct tournaments a player has entries in. */
export function playerTournaments(player: Player): PlayerTournament[] {
  const byId = new Map<string, PlayerTournament>();
  for (const { tournament } of player.seasonYear ?? []) {
    if (tournament) byId.set(tournament._id, tournament);
  }
  return [...byId.values()];
}

export type PaginatedPlayers = Paginated<Player>;

/** Page size the players table asks for (backend default 20, max 100). */
export const PLAYERS_PAGE_SIZE = 20;

/** One entry as *sent*: `tournament` and `team` are just their ids. */
export interface PlayerSeasonPayload {
  tournament: string;
  team: string;
  season: string;
}

/** Body for `POST /players`. */
export interface CreatePlayerPayload {
  playerName: string;
  playerAbbreviation?: string;
  playerCode?: string;
  seasonYear: PlayerSeasonPayload[];
  playerImage?: string[];
  description?: string;
}

/**
 * Body for `PATCH /players/:id`: only the fields being changed, at least one.
 * `seasonYear` and `playerImage` *replace* the whole list; `""`/`null` clears
 * `description`, `playerAbbreviation` and `playerCode`.
 */
export interface UpdatePlayerPayload {
  playerName?: string;
  playerAbbreviation?: string | null;
  playerCode?: string | null;
  description?: string | null;
  playerImage?: string[];
  seasonYear?: PlayerSeasonPayload[];
}
