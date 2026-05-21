import { chromium } from "playwright";
import { generateEncounterSession } from "../src/lib/pathfinder/generator";
import { encodeSessionSnapshot } from "../src/lib/pathfinder/share";
import { seedMonsters } from "../src/data/seed-monsters";
import { seedHazards } from "../src/data/seed-hazards";

async function main() {
  const session = generateEncounterSession(
    {
      partySize: 4,
      partyLevel: 5,
      encounterCount: 2,
      difficultyCurve: "two-fight-gauntlet",
      theme: "Crypt ambush with necrotic pressure",
      monsterType: "undead",
      terrain: "dungeon",
      resourcePressure: "heavy",
      combatSimulatorMode: true,
      seed: "verify-session"
    },
    { monsters: seedMonsters, hazards: seedHazards }
  );

  const snapshot = encodeSessionSnapshot(session);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });

  await page.goto(`http://localhost:3002/?snapshot=${snapshot}`, {
    waitUntil: "networkidle"
  });

  await page.screenshot({ path: ".playwright-generated-session.png", fullPage: true });
  await browser.close();

  console.log(`captured snapshot with ${session.encounters.length} encounters`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
