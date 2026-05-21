import type { GeneratedCombatant, GeneratedHazard } from "./types";

export interface TerrainProfile {
  name: string;
  features: string[];
  startingPositions: string[];
  tacticalHooks: string[];
  hazardPool: GeneratedHazard[];
}

export const terrainProfiles: Record<string, TerrainProfile> = {
  dungeon: {
    name: "Dungeon",
    features: [
      "10-foot corridors with broken sight lines",
      "Cold stone floors, carved pillars, and hard cover from doorframes",
      "Choke points that favor ambushes and front-line control"
    ],
    startingPositions: [
      "Party enters from a single secured doorway.",
      "Front-line enemies start 20 feet ahead of the entrance.",
      "Controllers and ranged threats begin behind cover or around a bend."
    ],
    tacticalHooks: [
      "Use narrow lanes to reward reach, trip attempts, and readied actions.",
      "Force Perception checks for hidden alcoves, murder holes, or pressure plates."
    ],
    hazardPool: []
  },
  ruins: {
    name: "Ruins",
    features: [
      "Collapsed masonry, broken staircases, and unstable balconies",
      "Partial cover from columns and rubble piles",
      "Multiple elevation bands and falling-debris threats"
    ],
    startingPositions: [
      "Party begins at the edge of a collapsed courtyard.",
      "Skirmishers occupy broken walls or upper floors.",
      "A brute or hazard anchors the center objective."
    ],
    tacticalHooks: [
      "Acrobatics and Climb checks matter for repositioning and pursuit.",
      "Give ranged enemies a reason to exploit high ground."
    ],
    hazardPool: []
  },
  forest: {
    name: "Forest",
    features: [
      "Dense undergrowth, uneven roots, and intermittent visibility",
      "Tree cover that can hide movement and ambush lines",
      "Soft ground that punishes charges and overcommitment"
    ],
    startingPositions: [
      "Party approaches along a trail or clearing edge.",
      "Ambushers begin hidden in the canopy or brush.",
      "A secondary threat circles wide through difficult terrain."
    ],
    tacticalHooks: [
      "Perception and Survival checks reveal tracks, disturbed brush, and hostile movement.",
      "Stealthy monsters gain room to reposition."
    ],
    hazardPool: []
  },
  swamp: {
    name: "Swamp",
    features: [
      "Deep mud, standing water, and concealed sinkholes",
      "Heavy concealment from reeds and mist",
      "Sickly air that favors poison, disease, and attrition pressure"
    ],
    startingPositions: [
      "Party wades in from a narrow raised path.",
      "Aquatic or amphibious threats emerge from water pockets.",
      "Controllers contest the route with terrain denial."
    ],
    tacticalHooks: [
      "Swim and Acrobatics checks are often more important than raw damage.",
      "Perception can expose false ground and submerged hazards."
    ],
    hazardPool: []
  },
  cavern: {
    name: "Cavern",
    features: [
      "Stalactites, uneven footing, and lightless side tunnels",
      "Echo chambers that reward sound-based clues",
      "Vertical routes for flyers or climbing creatures"
    ],
    startingPositions: [
      "Party enters from a narrow tunnel opening.",
      "Flying or climbing threats start on vertical surfaces.",
      "A hidden side tunnel supports an ambush or escape path."
    ],
    tacticalHooks: [
      "Spellcraft and Perception checks expose magical glows, tremors, or cave-ins.",
      "Use darkness to justify ambushers and artillery."
    ],
    hazardPool: []
  },
  urban: {
    name: "Urban",
    features: [
      "Streets, rooftops, market clutter, and angled sight lines",
      "Civilian structures that create hard cover and escape lanes",
      "Doors, ladders, and alleyways that shape engagement distance"
    ],
    startingPositions: [
      "Party enters from a street corner, gate, or alley mouth.",
      "Skirmishers use rooftops or balcony rails.",
      "Controllers protect a target point such as a ward, vault, or hostage route."
    ],
    tacticalHooks: [
      "Disable Device and Perception checks can expose hidden mechanisms or traps.",
      "Stealth and Intimidate matter more in tightly packed streets."
    ],
    hazardPool: []
  }
};

export function getTerrainProfile(terrain: string): TerrainProfile {
  return terrainProfiles[terrain] ?? terrainProfiles.dungeon;
}

export function deriveTerrainFeatures(terrain: string, combatants: GeneratedCombatant[]) {
  const profile = getTerrainProfile(terrain);
  const features = [...profile.features];

  if (combatants.some((combatant) => combatant.tags.includes("flying"))) {
    features.push("Flying threats can ignore some floor-level obstacles and pressure backliners.");
  }

  if (combatants.some((combatant) => combatant.tags.includes("undead"))) {
    features.push("Unholy or necrotic flavor can justify morale suppression and healing pressure.");
  }

  if (combatants.some((combatant) => combatant.tags.includes("swarm"))) {
    features.push("Swarm movement can force area control and tight positioning choices.");
  }

  return features;
}
