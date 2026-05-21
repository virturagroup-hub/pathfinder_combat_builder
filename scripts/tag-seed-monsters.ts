import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { seedMonsters } from "../src/data/seed-monsters";
import { deriveMonsterTags } from "../src/lib/pathfinder/tagging";

function main() {
  const payload = seedMonsters.map((monster) => ({
    ...monster,
    derivedTags: deriveMonsterTags(monster)
  }));

  const outDir = join(process.cwd(), "data");
  const outPath = join(outDir, "seed-monsters.generated.json");

  writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Wrote ${payload.length} monsters to ${outPath}`);
}

main();
