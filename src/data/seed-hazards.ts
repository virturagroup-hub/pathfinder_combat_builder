import { xpForCr } from "@/lib/pathfinder/cr";
import type { HazardSeed } from "@/lib/pathfinder/types";

export const seedHazards: HazardSeed[] = [
  {
    id: "collapsing-bridge",
    name: "Collapsing Bridge",
    cr: "1",
    crValue: 1,
    xp: xpForCr("1"),
    tags: ["bridge", "terrain-control", "dungeon"],
    terrain: ["dungeon", "ruins", "cavern"],
    skillChecks: ["Acrobatics DC 11", "Perception DC 13", "Disable Device DC 15"],
    source: { book: "Pathfinder SRD", page: "Seed H1" }
  },
  {
    id: "necrotic-ward",
    name: "Necrotic Ward",
    cr: "2",
    crValue: 2,
    xp: xpForCr("2"),
    tags: ["necrotic", "ward", "magic"],
    terrain: ["dungeon", "crypt", "urban"],
    skillChecks: ["Spellcraft DC 17", "Disable Device DC 17"],
    source: { book: "Pathfinder SRD", page: "Seed H2" }
  },
  {
    id: "quicksand-pocket",
    name: "Quicksand Pocket",
    cr: "1/2",
    crValue: 0.5,
    xp: xpForCr("1/2"),
    tags: ["swamp", "terrain-control", "sink"],
    terrain: ["swamp", "forest"],
    skillChecks: ["Survival DC 12", "Acrobatics DC 12"],
    source: { book: "Pathfinder SRD", page: "Seed H3" }
  }
];
