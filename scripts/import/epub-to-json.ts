import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const workspaceRoot = process.cwd();
const sourcePath = join(workspaceRoot, "PathfinderPRDv4.epub");

function main() {
  const message = [
    "Development-only EPUB importer scaffold.",
    `Source file: ${sourcePath}`,
    "This MVP intentionally does not parse the full PRD yet.",
    "Once the schema and calculator are validated, this script can extract XHTML sections, normalize tables, and emit structured JSON."
  ].join("\n");

  const outPath = join(workspaceRoot, "data", "import-plan.txt");
  writeFileSync(outPath, message, "utf8");
  console.log(message);
}

main();
