import {
  calculateAdjustedApl,
  crLabelToValue,
  difficultySequenceForPreset,
  difficultyToTargetCrLabel,
  xpForCr
} from "./cr";
import { deriveTerrainFeatures, getTerrainProfile } from "./terrain";
import { generateSkillChecks } from "./skills";
import type {
  Difficulty,
  EncounterGeneratorInput,
  GeneratedCombatant,
  GeneratedEncounter,
  GeneratedHazard,
  GeneratedSession,
  HazardSeed,
  MonsterSeed
} from "./types";

interface GenerationCatalog {
  monsters: MonsterSeed[];
  hazards: HazardSeed[];
}

function createSeededRng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }

  return function next() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function createId(prefix: string) {
  if (typeof globalThis.crypto !== "undefined" && "randomUUID" in globalThis.crypto) {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickWeighted<T extends { weight: number }>(items: T[], rng: () => number): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }

  return items[items.length - 1];
}

function scoreMonster(monster: MonsterSeed, input: EncounterGeneratorInput, difficulty: Difficulty) {
  let score = monster.crValue * 10;
  const normalizedTheme = input.theme.toLowerCase();
  const normalizedTerrain = input.terrain.toLowerCase();
  const normalizedType = input.monsterType.toLowerCase();

  if (normalizedTheme && monster.tags.some((tag) => normalizedTheme.includes(tag))) {
    score += 24;
  }

  if (normalizedTerrain && monster.environment.some((value) => value.toLowerCase().includes(normalizedTerrain))) {
    score += 20;
  }

  if (normalizedType && (monster.type.toLowerCase().includes(normalizedType) || monster.tags.includes(normalizedType))) {
    score += 30;
  }

  if (difficulty === "epic" && monster.roles.includes("brute")) {
    score += 12;
  }

  if (difficulty === "easy" && monster.crValue <= 2) {
    score += 18;
  }

  if (difficulty === "hard" && monster.roles.includes("controller")) {
    score += 10;
  }

  if (input.resourcePressure === "attrition" && monster.roles.includes("swarm")) {
    score += 14;
  }

  if (input.resourcePressure === "heavy" && monster.tags.includes("terrain-control")) {
    score += 12;
  }

  return score;
}

function scoreHazard(hazard: HazardSeed, input: EncounterGeneratorInput) {
  let score = hazard.crValue * 8;
  const normalizedTerrain = input.terrain.toLowerCase();
  const normalizedTheme = input.theme.toLowerCase();

  if (hazard.terrain.some((value) => value.toLowerCase().includes(normalizedTerrain))) {
    score += 18;
  }

  if (hazard.tags.some((tag) => normalizedTheme.includes(tag))) {
    score += 10;
  }

  return score;
}

function buildCombatant(
  monster: MonsterSeed,
  locked: boolean,
  notes: string
): GeneratedCombatant {
  return {
    id: createId(monster.id),
    monsterId: monster.id,
    name: monster.name,
    cr: monster.cr,
    crValue: monster.crValue,
    xp: monster.xp,
    type: monster.type,
    roles: monster.roles,
    tags: monster.tags,
    locked,
    source: monster.source,
    notes
  };
}

function buildHazard(hazard: HazardSeed, notes: string): GeneratedHazard {
  return {
    id: createId(hazard.id),
    name: hazard.name,
    cr: hazard.cr,
    crValue: hazard.crValue,
    xp: hazard.xp,
    tags: hazard.tags,
    skillChecks: hazard.skillChecks,
    notes
  };
}

function generateLineup(
  monsters: MonsterSeed[],
  hazards: HazardSeed[],
  input: EncounterGeneratorInput,
  difficulty: Difficulty,
  budget: number,
  encounterIndex: number,
  rng: () => number
) {
  const lockedIds = input.lockedMonsterIdsByEncounter?.[encounterIndex] ?? [];
  const lockedMonsters = monsters.filter((monster) => lockedIds.includes(monster.id));
  let xpUsed = lockedMonsters.reduce((sum, monster) => sum + monster.xp, 0);
  const generatedMonsters: GeneratedCombatant[] = lockedMonsters.map((monster) =>
    buildCombatant(
      monster,
      true,
      "Locked in by the DM. Keep this anchor and regenerate the rest of the encounter."
    )
  );

  const generatedHazards: GeneratedHazard[] = [];

  const candidateMonsters = monsters
    .filter((monster) => !lockedIds.includes(monster.id))
    .map((monster) => ({
      monster,
      weight: Math.max(
        1,
        100 - Math.abs(monster.crValue - budget / 1600) * 18 + scoreMonster(monster, input, difficulty)
      )
    }))
    .sort((left, right) => right.weight - left.weight);

  const candidateHazards = hazards
    .map((hazard) => ({
      hazard,
      weight: Math.max(1, 80 - Math.abs(hazard.crValue - budget / 2000) * 12 + scoreHazard(hazard, input))
    }))
    .sort((left, right) => right.weight - left.weight);

  const minHazardXp = hazards.length ? Math.min(...hazards.map((hazard) => hazard.xp)) : Infinity;

  const desiredHazardCount = input.resourcePressure === "attrition" ? 2 : input.resourcePressure === "heavy" ? 1 : 0;
  const hazardBudgetRatio = input.resourcePressure === "attrition" ? 0.22 : input.resourcePressure === "heavy" ? 0.15 : 0.08;
  const reservedHazardBudget = Math.floor(budget * hazardBudgetRatio);
  let hazardSlots = desiredHazardCount;

  while (
    hazardSlots > 0 &&
    candidateHazards.length > 0 &&
    xpUsed + candidateHazards[0].hazard.xp <= budget
  ) {
    const pick = pickWeighted(candidateHazards.slice(0, 8), rng);
    if (xpUsed + pick.hazard.xp > budget) {
      break;
    }

    xpUsed += pick.hazard.xp;
    generatedHazards.push(
      buildHazard(
        pick.hazard,
        "Terrain-driven hazard picked to keep the encounter mechanically busy."
      )
    );
    hazardSlots -= 1;
    if (xpUsed >= budget - reservedHazardBudget) {
      break;
    }
  }

  const maxMonsters = difficulty === "epic" ? 5 : difficulty === "hard" ? 4 : difficulty === "challenging" ? 4 : 3;
  let guard = 0;

  while (guard < 120 && xpUsed < budget) {
    guard += 1;
    const remaining = budget - xpUsed;
    const viable = candidateMonsters
      .filter((entry) => entry.monster.xp <= remaining)
      .sort((left, right) => right.weight - left.weight);

    if (!viable.length || generatedMonsters.filter((item) => !item.locked).length >= maxMonsters) {
      break;
    }

    const target = pickWeighted(viable.slice(0, 10), rng);
    const monster = target.monster;
    xpUsed += monster.xp;
    generatedMonsters.push(
      buildCombatant(monster, false, "Selected to fill the remaining XP budget while matching the theme.")
    );
  }

  const leftover = budget - xpUsed;
  if (leftover >= minHazardXp && candidateHazards.length > 0 && generatedHazards.length < 3) {
    const hazardPick = pickWeighted(candidateHazards.slice(0, 8), rng);
    if (hazardPick.hazard.xp <= leftover) {
      xpUsed += hazardPick.hazard.xp;
      generatedHazards.push(
        buildHazard(hazardPick.hazard, "Final hazard layered in to round out the battlefield.")
      );
    }
  }

  if (!generatedMonsters.length) {
    const fallbackMonster = [...monsters].sort((a, b) => b.xp - a.xp)[0];
    generatedMonsters.push(buildCombatant(fallbackMonster, false, "Fallback monster because no better theme match was available."));
    xpUsed = fallbackMonster.xp;
  }

  return { monsters: generatedMonsters, hazards: generatedHazards, xpUsed };
}

function buildEncounterName(theme: string, terrain: string, difficulty: Difficulty, index: number) {
  const descriptors = {
    easy: "Scout Sweep",
    average: "Pressure Point",
    challenging: "Threat Spike",
    hard: "Kill Zone",
    epic: "Boss Chamber"
  } as const;

  const label = descriptors[difficulty];
  const terrainWord = terrain ? terrain.replace(/_/g, " ") : "Battlefield";
  const themeWord = theme ? theme.split(/\s+/).slice(0, 3).join(" ") : "Combat";
  return `${index + 1}. ${themeWord || "Combat"} ${terrainWord} ${label}`;
}

function buildScalingNotes(
  targetCrValue: number,
  xpUsed: number,
  budget: number,
  difficulty: Difficulty,
  input: EncounterGeneratorInput
) {
  const notes = [
    `If the table is struggling, remove the lowest-CR support monster or reduce one hazard by one step.`,
    `If the party is snowballing, add a secondary skirmisher or increase the hazard DC by 2.`
  ];

  if (xpUsed < budget * 0.75) {
    notes.push("The encounter is intentionally under budget to keep the board dynamic and avoid slog.");
  }

  if (difficulty === "epic") {
    notes.push("Epic fights should emphasize positioning, terrain denial, and one decisive resource-taxing moment.");
  }

  if (input.resourcePressure === "attrition") {
    notes.push("Attrition mode expects the party to spend movement, healing, or condition removal before the final blow.");
  }

  notes.push(`Target CR ${targetCrValue} is a guidepost, not a hard promise. Stay flexible if the battlefield evolves.`);
  return notes;
}

function buildResourcePressureNotes(input: EncounterGeneratorInput, difficulty: Difficulty) {
  const notes = [
    "Low-RP campaign: do not assume shopping trips, long rests, or full inventory refreshes during the session."
  ];

  switch (input.resourcePressure) {
    case "light":
      notes.push("This fight taxes positioning first and only lightly taxes daily resources.");
      break;
    case "moderate":
      notes.push("Expect one meaningful resource spend before the fight ends.");
      break;
    case "heavy":
      notes.push("This encounter should pressure healing, mobility, or condition removal.");
      break;
    case "attrition":
      notes.push("The session is built to wear down healing, movement, and a few high-value combat tools.");
      break;
  }

  if (difficulty === "epic") {
    notes.push("Epic difficulty assumes the party may win only by using the room intelligently.");
  }

  return notes;
}

export function generateEncounterSession(
  input: EncounterGeneratorInput,
  catalog: GenerationCatalog
): GeneratedSession {
  const seed = input.seed ?? createId("session");
  const adjustedApl = calculateAdjustedApl(input.partySize, input.partyLevel);
  const difficulties = difficultySequenceForPreset(input.difficultyCurve, input.encounterCount);
  const terrainProfile = getTerrainProfile(input.terrain);
  const sessionId = createId("session");

  const encounters: GeneratedEncounter[] = difficulties.map((difficulty, index) => {
    const targetCrLabel = difficultyToTargetCrLabel(adjustedApl, difficulty);
    const targetCrValue = crLabelToValue(targetCrLabel);
    const xpBudget = xpForCr(targetCrLabel);
    const encounterSeed = createSeededRng(`${seed}:${index}:${difficulty}`);
    const { monsters: lineupMonsters, hazards: lineupHazards, xpUsed } = generateLineup(
      catalog.monsters,
      catalog.hazards,
      input,
      difficulty,
      xpBudget,
      index,
      encounterSeed
    );

    const monsterLead = lineupMonsters[0];
    const skillChecks = monsterLead
      ? generateSkillChecks(
          catalog.monsters.find((monster) => monster.id === monsterLead.monsterId) ?? catalog.monsters[0],
          input.terrain,
          input.theme
        )
      : [];

    const terrainFeatures = [
      ...terrainProfile.features,
      ...deriveTerrainFeatures(input.terrain, lineupMonsters)
    ];

    const startingPositions = terrainProfile.startingPositions;
    const tactics = [
      `${monsterLead?.name ?? "The enemy"} should open by forcing the party into ${input.terrain} lanes and denying easy back-line access.`,
      "Support pieces should exploit cover, concealment, or reach to punish overextension.",
      "If the party stalls, escalate with a flank, reposition, or hazard activation rather than more raw damage."
    ];

    const budgetNotes = xpUsed > xpBudget ? ["Encounter exceeds XP budget; consider trimming a hazard or the weakest monster."] : [];

    return {
      id: `${sessionId}-${index}`,
      name: buildEncounterName(input.theme, input.terrain, difficulty, index),
      theme: input.theme,
      targetCr: targetCrLabel,
      targetCrValue,
      xpBudget,
      xpUsed,
      overBudget: xpUsed > xpBudget,
      monsters: lineupMonsters,
      hazards: lineupHazards,
      terrainFeatures,
      startingPositions,
      tactics,
      skillChecks,
      scalingNotes: buildScalingNotes(targetCrValue, xpUsed, xpBudget, difficulty, input),
      resourcePressureNotes: buildResourcePressureNotes(input, difficulty),
      budgetNotes
    };
  });

  return {
    id: sessionId,
    seed,
    title: `${input.theme || "Themed"} Session`,
    adjustedApl,
    partySize: input.partySize,
    partyLevel: input.partyLevel,
    encounterCount: input.encounterCount,
    difficultyCurve: input.difficultyCurve,
    theme: input.theme,
    monsterType: input.monsterType,
    terrain: input.terrain,
    resourcePressure: input.resourcePressure,
    combatSimulatorMode: input.combatSimulatorMode,
    encounters
  };
}
