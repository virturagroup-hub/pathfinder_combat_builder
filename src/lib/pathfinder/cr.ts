import type { CrLabel, Difficulty } from "./types";

export const CR_XP_TABLE: Record<CrLabel, number> = {
  "1/8": 50,
  "1/6": 65,
  "1/4": 100,
  "1/3": 135,
  "1/2": 200,
  "1": 400,
  "2": 600,
  "3": 800,
  "4": 1200,
  "5": 1600,
  "6": 2400,
  "7": 3200,
  "8": 4800,
  "9": 6400,
  "10": 9600,
  "11": 12800,
  "12": 19200,
  "13": 25600,
  "14": 38400,
  "15": 51200,
  "16": 76800,
  "17": 102400,
  "18": 153600,
  "19": 204800,
  "20": 307200
};

export const DIFFICULTY_OFFSETS: Record<Difficulty, number> = {
  easy: -1,
  average: 0,
  challenging: 1,
  hard: 2,
  epic: 3
};

const orderedCrLabels: CrLabel[] = [
  "1/8",
  "1/6",
  "1/4",
  "1/3",
  "1/2",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20"
];

export function crLabelToValue(cr: CrLabel): number {
  switch (cr) {
    case "1/8":
      return 0.125;
    case "1/6":
      return 0.1666666667;
    case "1/4":
      return 0.25;
    case "1/3":
      return 0.3333333333;
    case "1/2":
      return 0.5;
    default:
      return Number(cr);
  }
}

export function crValueToLabel(value: number): CrLabel {
  if (value <= 0.125) {
    return "1/8";
  }

  if (value <= 0.1666666667) {
    return "1/6";
  }

  if (value <= 0.25) {
    return "1/4";
  }

  if (value <= 0.3333333333) {
    return "1/3";
  }

  if (value <= 0.5) {
    return "1/2";
  }

  return String(Math.max(1, Math.round(value))) as CrLabel;
}

export function xpForCr(cr: CrLabel): number {
  return CR_XP_TABLE[cr];
}

export function formatCrLabel(cr: CrLabel): string {
  return cr;
}

export function calculateAdjustedApl(partySize: number, partyLevel: number) {
  const adjustment = partySize >= 6 ? 1 : partySize <= 3 ? -1 : 0;
  return Math.max(1, partyLevel + adjustment);
}

export function difficultyToTargetCrLabel(
  adjustedApl: number,
  difficulty: Difficulty
): CrLabel {
  const targetValue = Math.max(0.125, adjustedApl + DIFFICULTY_OFFSETS[difficulty]);
  return crValueToLabel(targetValue);
}

export function difficultySequenceForPreset(
  preset: string,
  encounterCount: 1 | 2 | 3
): Difficulty[] {
  const sequences: Record<string, Difficulty[]> = {
    "one-shot-dungeon-room": ["hard", "epic", "epic"],
    "two-fight-gauntlet": ["challenging", "hard", "hard"],
    "three-fight-attrition": ["average", "challenging", "hard"],
    "boss-rush": ["easy", "average", "epic"]
  };

  const sequence = sequences[preset] ?? sequences["three-fight-attrition"];
  return sequence.slice(0, encounterCount) as Difficulty[];
}

export function crLabelsAscending(): CrLabel[] {
  return [...orderedCrLabels];
}
