export type Difficulty =
  | "easy"
  | "average"
  | "challenging"
  | "hard"
  | "epic";

export type DifficultyCurvePreset =
  | "one-shot-dungeon-room"
  | "two-fight-gauntlet"
  | "three-fight-attrition"
  | "boss-rush";

export type ResourcePressure =
  | "light"
  | "moderate"
  | "heavy"
  | "attrition";

export type MonsterRole =
  | "brute"
  | "controller"
  | "artillery"
  | "skirmisher"
  | "ambusher"
  | "caster"
  | "swarm"
  | "tank"
  | "support"
  | "hazard";

export type CrLabel =
  | "1/8"
  | "1/6"
  | "1/4"
  | "1/3"
  | "1/2"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "11"
  | "12"
  | "13"
  | "14"
  | "15"
  | "16"
  | "17"
  | "18"
  | "19"
  | "20";

export interface AttackLine {
  name: string;
  bonus: number;
  damage: string;
  notes?: string;
}

export interface SkillLine {
  name: string;
  bonus: number;
}

export interface SourceReference {
  book: string;
  page: string;
}

export interface MonsterSeed {
  id: string;
  name: string;
  cr: CrLabel;
  crValue: number;
  xp: number;
  type: string;
  subtypes: string[];
  size: string;
  environment: string[];
  ac: number;
  hp: number;
  saves: {
    fort: number;
    reflex: number;
    will: number;
  };
  attacks: AttackLine[];
  skills: SkillLine[];
  specialAbilities: string[];
  tags: string[];
  roles: MonsterRole[];
  source: SourceReference;
}

export interface HazardSeed {
  id: string;
  name: string;
  cr: CrLabel;
  crValue: number;
  xp: number;
  tags: string[];
  terrain: string[];
  skillChecks: string[];
  source: SourceReference;
}

export interface EncounterGeneratorInput {
  partySize: number;
  partyLevel: number;
  encounterCount: 1 | 2 | 3;
  difficultyCurve: DifficultyCurvePreset;
  theme: string;
  monsterType: string;
  terrain: string;
  resourcePressure: ResourcePressure;
  combatSimulatorMode: boolean;
  seed?: string;
  lockedMonsterIdsByEncounter?: string[][];
}

export interface GeneratedSkillCheck {
  skill: string;
  dc: number;
  purpose: string;
  success: string;
  failure: string;
}

export interface GeneratedCombatant {
  id: string;
  monsterId: string;
  name: string;
  cr: CrLabel;
  crValue: number;
  xp: number;
  type: string;
  roles: MonsterRole[];
  tags: string[];
  locked: boolean;
  source: SourceReference;
  notes: string;
}

export interface GeneratedHazard {
  id: string;
  name: string;
  cr: CrLabel;
  crValue: number;
  xp: number;
  tags: string[];
  skillChecks: string[];
  notes: string;
}

export interface GeneratedEncounter {
  id: string;
  name: string;
  theme: string;
  targetCr: CrLabel;
  targetCrValue: number;
  xpBudget: number;
  xpUsed: number;
  overBudget: boolean;
  monsters: GeneratedCombatant[];
  hazards: GeneratedHazard[];
  terrainFeatures: string[];
  startingPositions: string[];
  tactics: string[];
  skillChecks: GeneratedSkillCheck[];
  scalingNotes: string[];
  resourcePressureNotes: string[];
  budgetNotes: string[];
}

export interface GeneratedSession {
  id: string;
  seed: string;
  title: string;
  adjustedApl: number;
  partySize: number;
  partyLevel: number;
  encounterCount: 1 | 2 | 3;
  difficultyCurve: DifficultyCurvePreset;
  theme: string;
  monsterType: string;
  terrain: string;
  resourcePressure: ResourcePressure;
  combatSimulatorMode: boolean;
  encounters: GeneratedEncounter[];
}
