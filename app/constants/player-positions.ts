export interface PositionGroup {
  /** Heading in the dropdown; left out when a sport has a single list. */
  label?: string;
  positions: string[];
}

/**
 * Positions by sport, spelled as stored: the backend matches the whole value.
 * For racing the position is the player's team.
 */
export const POSITIONS_BY_SPORT: Record<string, PositionGroup[]> = {
  football: [
    {
      label: "Single",
      positions: ["CB", "CM", "GK", "ST", "CDM", "RW", "CAM", "LW", "RB", "LB"],
    },
    {
      label: "Mixed",
      positions: [
        "ST/SS",
        "CAM/RW",
        "RW/CAM",
        "CAM/LW",
        "LW/ST",
        "LW/RW",
        "CM/CDM",
        "RB/LB",
        "CB/LB",
        "LW/SS",
        "ST/LW",
        "CAM/CM",
        "CM/CAM",
        "RW/RWB",
        "RB/CB",
        "RB/RWB",
        "CDM/CB",
        "CB/RB",
        "ST/CAM",
        "RW/LW",
        "LW/LWB",
        "CM/RW",
        "LW/LB",
        "CDM/CM",
        "CDM/RB",
        "LB/LW",
        "LB/LWB",
      ],
    },
  ],
  cricket: [{ positions: ["BOWL", "AR", "BAT", "WK"] }],
  basketball: [
    { label: "Single", positions: ["C", "G", "F", "PG", "SF", "PF", "SG"] },
    {
      label: "Mixed",
      positions: ["G/F", "F/C", "PF/C", "SF/PF", "SG/SF", "C/F", "C/PF"],
    },
  ],
  tennis: [
    {
      positions: [
        "POWER BASELINER",
        "ALL-ROUNDER",
        "SPEED DEFENDER",
        "SPIN SPECIALIST",
        "SERVE & VOLLEY",
        "ALL-COURT RIVAL",
      ],
    },
  ],
  racing: [
    {
      label: "F1",
      positions: [
        "Alpine",
        "Aston Martin",
        "Audi",
        "Cadillac",
        "Ferrari",
        "Haas",
        "McLaren",
        "Mercedes",
        "Racing Bulls",
        "Red Bull Racing",
        "Williams",
      ],
    },
    {
      label: "F2",
      positions: [
        "AIX Racing",
        "ART Grand Prix",
        "Campos Racing",
        "DAMS Lucas Oil",
        "Hitech",
        "Invicta Racing",
        "MP Motorsport",
        "Prema Racing",
        "Rodin Motorsport",
        "Trident",
        "Van Amersfoort Racing",
      ],
    },
    {
      label: "NASCAR",
      positions: [
        "23XI Racing",
        "Front Row Motorsports",
        "Haas Factory Team",
        "Hendrick Motorsports",
        "Hyak Motorsports",
        "Joe Gibbs Racing",
        "Kaulig Racing",
        "Legacy Motor Club",
        "RFK Racing",
        "Richard Childress Racing",
        "Rick Ware Racing",
        "Spire Motorsports",
        "Team Penske",
        "Trackhouse Racing",
        "Wood Brothers Racing",
      ],
    },
    {
      label: "IndyCar",
      positions: [
        "A. J. Foyt Enterprises",
        "Andretti Global",
        "Arrow McLaren",
        "Chip Ganassi Racing",
        "Dale Coyne Racing",
        "Ed Carpenter Racing",
        "Juncos Hollinger Racing",
        "Meyer Shank Racing",
        "Rahal Letterman Lanigan Racing",
        "Team Penske",
      ],
    },
  ],
};

/** Full names for the codes that aren't obvious. */
export const POSITION_LABELS: Record<string, string> = {
  BOWL: "BOWL — bowler",
  AR: "AR — all-rounder",
  BAT: "BAT — batter",
  WK: "WK — wicketkeeper",
};
