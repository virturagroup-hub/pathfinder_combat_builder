import type { GeneratedSkillCheck, MonsterSeed } from "./types";
import { crLabelToValue } from "./cr";

const knowledgeByType: Record<string, string> = {
  undead: "Knowledge (religion)",
  construct: "Knowledge (engineering)",
  elemental: "Knowledge (planes)",
  outsider: "Knowledge (planes)",
  aberration: "Knowledge (dungeoneering)",
  ooze: "Knowledge (dungeoneering)",
  vermin: "Knowledge (nature)",
  plant: "Knowledge (nature)",
  fey: "Knowledge (nature)",
  dragon: "Knowledge (arcana)",
  magical_beast: "Knowledge (arcana)",
  humanoid: "Knowledge (local)",
  giant: "Knowledge (local)"
};

function pickKnowledge(monster: MonsterSeed): string {
  return knowledgeByType[monster.type.toLowerCase()] ?? "Knowledge (local)";
}

function baseDc(crLabel: MonsterSeed["cr"], offset = 0) {
  return Math.max(10, Math.round(10 + crLabelToValue(crLabel) + offset));
}

export function generateSkillChecks(
  monster: MonsterSeed,
  terrain: string,
  theme: string
): GeneratedSkillCheck[] {
  const checks: GeneratedSkillCheck[] = [];
  const knowledgeSkill = pickKnowledge(monster);
  const crValue = crLabelToValue(monster.cr);

  checks.push({
    skill: knowledgeSkill,
    dc: Math.round(10 + crValue),
    purpose: "Identify the creature, its type, and common combat profile.",
    success: "Reveal its basic attacks, defenses, and likely role in the fight.",
    failure: "The party identifies only the creature's name or broad category."
  });

  checks.push({
    skill: knowledgeSkill,
    dc: Math.round(15 + crValue),
    purpose: "Recall weaknesses, resistances, immunities, or unusual special attacks.",
    success: "Expose one weakness or resistance and one special ability the monster relies on.",
    failure: "The party still has to learn those details through trial and error."
  });

  checks.push({
    skill: "Perception",
    dc: baseDc(monster.cr, 2),
    purpose: "Spot ambush signs, hazard edges, hidden doors, or invisible pressure points.",
    success: "The party notices the threat before the monsters fully commit.",
    failure: "The enemy gains a cleaner opening round or positional advantage."
  });

  if (terrain === "dungeon" || terrain === "urban" || terrain === "ruins") {
    checks.push({
      skill: "Disable Device",
      dc: Math.round(15 + crValue),
      purpose: "Shut down traps, sealed controls, or hazardous mechanisms.",
      success: "The hazard is suppressed or partially bypassed.",
      failure: "The mechanism remains active and may trigger again next round."
    });
  }

  if (terrain === "forest" || terrain === "swamp" || terrain === "cavern") {
    checks.push({
      skill: "Survival",
      dc: Math.round(10 + crValue),
      purpose: "Read tracks, disturbance, spoor, or terrain clues.",
      success: "The party predicts enemy vectors or identifies a safer route.",
      failure: "The opposition keeps the initiative advantage or path control."
    });
  }

  if (terrain === "ruins" || terrain === "cavern") {
    checks.push({
      skill: "Acrobatics",
      dc: Math.round(10 + crValue),
      purpose: "Cross rubble, ledges, ruined balconies, or threatened spaces.",
      success: "The mover keeps speed and position without drawing free attacks.",
      failure: "Movement slows or risks a fall, slide, or opportunity attack."
    });
  }

  if (terrain === "swamp" || terrain === "forest") {
    checks.push({
      skill: "Climb / Swim / Fly",
      dc: Math.round(10 + crValue),
      purpose: "Negotiate vertical trees, boggy ground, water channels, or canopy angles.",
      success: "The party holds formation despite awkward terrain.",
      failure: "The terrain fractures formation and isolates a front liner."
    });
  }

  if (/arcane|ritual|ward|device|mage|wizard|spell|magic/i.test(theme)) {
    checks.push({
      skill: "Spellcraft",
      dc: Math.round(15 + crValue),
      purpose: "Identify magical hazards, active effects, or conjured threats.",
      success: "Reveal the active magical threat and how to suppress it.",
      failure: "The party still gets clues, but not the full interaction pattern."
    });
  }

  if (/morale|sonic|ritual|festival|performance/i.test(theme)) {
    checks.push({
      skill: "Perform",
      dc: Math.round(15 + crValue),
      purpose: "Disrupt a ritual cadence, rally allies, or counter a sonic field.",
      success: "The enemy cadence falters or the party gains a morale edge.",
      failure: "The ritual or sonic pressure continues uninterrupted."
    });
  }

  if (/ward|wand|relic|device|mechanism|siege/i.test(theme)) {
    checks.push({
      skill: "Use Magic Device",
      dc: Math.round(18 + crValue),
      purpose: "Activate or safely redirect an unstable magical device.",
      success: "The device changes hands or grants a tactical advantage.",
      failure: "The relic sputters, lashes out, or remains unusable this round."
    });
  }

  if (/ambush|hunter|stalker|infiltration|infiltrate|stealth/i.test(theme)) {
    checks.push({
      skill: "Stealth",
      dc: Math.round(12 + crValue),
      purpose: "Take pre-combat positions or set a counter-ambush.",
      success: "The party gets a tactical opening before full engagement.",
      failure: "The opposition detects the positioning attempt."
    });
  }

  if (/fear|terror|cult|discourage|disrupt/i.test(theme)) {
    checks.push({
      skill: "Intimidate",
      dc: Math.round(12 + crValue),
      purpose: "Demoralize a foe or interrupt enemy cohesion.",
      success: "One hostile unit loses some confidence or action economy.",
      failure: "The target holds its ground and keeps pressuring the front line."
    });
  }

  if (/track|hunt|trail|predator|wilderness|scout/i.test(theme)) {
    checks.push({
      skill: "Survival",
      dc: Math.round(12 + crValue),
      purpose: "Read the battlefield trail, enemy route, or likely retreat lane.",
      success: "The party predicts the monster path or cuts off retreat.",
      failure: "The enemy keeps its escape and chase advantage."
    });
  }

  return checks.slice(0, 5);
}
