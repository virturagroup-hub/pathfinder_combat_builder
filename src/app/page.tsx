import { EncounterBuilder } from "@/components/encounter-builder";
import { decodeSessionSnapshot } from "@/lib/pathfinder/share";
import { seedMonsters } from "@/data/seed-monsters";
import { seedHazards } from "@/data/seed-hazards";

export default async function Home({
  searchParams
}: {
  searchParams?: Promise<{ snapshot?: string }>;
}) {
  const params = searchParams ? await searchParams : undefined;
  const snapshot = params?.snapshot ? decodeSessionSnapshot(params.snapshot) : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1800px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-[32px] border border-white/10 bg-white/[0.03] px-6 py-5 shadow-glow backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.28em] text-primary/90">Pathfinder 1e DM toolkit</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Combat-simulator encounter and session builder
            </h1>
            <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
              Build 1 to 3 encounter sessions with Pathfinder APL-adjusted budgets, tactical monster lineups,
              combat-first skill checks, and resource pressure notes for low-RP play.
            </p>
          </div>
          <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
            <StatPill label="Seed monsters" value={seedMonsters.length.toString()} />
            <StatPill label="Seed hazards" value={seedHazards.length.toString()} />
            <StatPill label="Mode" value="Combat simulator" />
          </div>
        </div>
      </div>

      <EncounterBuilder monsters={seedMonsters} hazards={seedHazards} initialSession={snapshot} />
    </main>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-lg text-primary">{value}</div>
    </div>
  );
}
