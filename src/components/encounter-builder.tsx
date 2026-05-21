"use client";

import { useState } from "react";
import { calculateAdjustedApl, difficultySequenceForPreset } from "@/lib/pathfinder/cr";
import { encodeSessionSnapshot } from "@/lib/pathfinder/share";
import { generateEncounterSession } from "@/lib/pathfinder/generator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  DifficultyCurvePreset,
  GeneratedEncounter,
  GeneratedSession,
  MonsterSeed,
  HazardSeed,
  ResourcePressure
} from "@/lib/pathfinder/types";

type BuilderProps = {
  monsters: MonsterSeed[];
  hazards: HazardSeed[];
  initialSession?: GeneratedSession | null;
};

const difficultyCurves: { value: DifficultyCurvePreset; label: string; hint: string }[] = [
  { value: "one-shot-dungeon-room", label: "One-shot dungeon room", hint: "Hard / Epic pressure" },
  { value: "two-fight-gauntlet", label: "Two-fight gauntlet", hint: "Challenging then Hard" },
  { value: "three-fight-attrition", label: "Three-fight attrition", hint: "Average, Challenging, Hard" },
  { value: "boss-rush", label: "Boss rush", hint: "Minions first, Epic boss" }
];

const resourcePressureOptions: { value: ResourcePressure; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "moderate", label: "Moderate" },
  { value: "heavy", label: "Heavy" },
  { value: "attrition", label: "Attrition" }
];

const monsterTypeOptions = [
  "Any",
  "undead",
  "humanoid",
  "giant",
  "dragon",
  "construct",
  "vermin",
  "outsider",
  "beast"
];

const terrainOptions = [
  "dungeon",
  "ruins",
  "forest",
  "swamp",
  "cavern",
  "urban"
];

function copyText(value: string) {
  return navigator.clipboard.writeText(value);
}

function budgetRatio(xpUsed: number, xpBudget: number) {
  if (xpBudget <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((xpUsed / xpBudget) * 100));
}

function splitTheme(theme: string) {
  const stopWords = new Set(["with", "and", "or", "the", "a", "an", "for", "of", "to", "on", "in"]);

  return theme
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((part) => part.trim())
    .filter((part) => part.length > 2 && !stopWords.has(part));
}

function filterMonsters(
  monsters: MonsterSeed[],
  query: string,
  minCr: string,
  maxCr: string,
  type: string,
  terrain: string,
  role: string,
  theme: string
) {
  const themeTerms = splitTheme(theme.toLowerCase());

  return monsters.filter((monster) => {
    const haystack = [
      monster.name,
      monster.type,
      monster.size,
      monster.environment.join(" "),
      monster.tags.join(" "),
      monster.roles.join(" "),
      monster.specialAbilities.join(" ")
    ]
      .join(" ")
      .toLowerCase();

    const matchesQuery = !query || haystack.includes(query.toLowerCase());
    const matchesMin = !minCr || monster.crValue >= Number(minCr);
    const matchesMax = !maxCr || monster.crValue <= Number(maxCr);
    const matchesType =
      !type || type === "Any" || monster.type.toLowerCase().includes(type.toLowerCase()) || monster.tags.includes(type);
    const matchesTerrain =
      !terrain || monster.environment.some((value) => value.toLowerCase().includes(terrain.toLowerCase()));
    const matchesRole = !role || monster.roles.some((value) => value.toLowerCase().includes(role.toLowerCase()));
    const matchesTheme =
      !themeTerms.length || themeTerms.some((term) => haystack.includes(term));

    return matchesQuery && matchesMin && matchesMax && matchesType && matchesTerrain && matchesRole && matchesTheme;
  });
}

export function EncounterBuilder({ monsters, hazards, initialSession }: BuilderProps) {
  const [partySize, setPartySize] = useState(initialSession?.partySize ?? 4);
  const [partyLevel, setPartyLevel] = useState(initialSession?.partyLevel ?? 5);
  const [encounterCount, setEncounterCount] = useState<1 | 2 | 3>(initialSession?.encounterCount ?? 2);
  const [difficultyCurve, setDifficultyCurve] = useState<DifficultyCurvePreset>(
    initialSession?.difficultyCurve ?? "two-fight-gauntlet"
  );
  const [theme, setTheme] = useState(initialSession?.theme ?? "Crypt ambush with necrotic pressure");
  const [monsterType, setMonsterType] = useState(initialSession?.monsterType ?? "undead");
  const [terrain, setTerrain] = useState(initialSession?.terrain ?? "dungeon");
  const [resourcePressure, setResourcePressure] = useState<ResourcePressure>(
    initialSession?.resourcePressure ?? "heavy"
  );
  const [combatSimulatorMode, setCombatSimulatorMode] = useState(
    initialSession?.combatSimulatorMode ?? true
  );
  const [query, setQuery] = useState("");
  const [minCr, setMinCr] = useState("0");
  const [maxCr, setMaxCr] = useState("10");
  const [role, setRole] = useState("");
  const [generatedSession, setGeneratedSession] = useState<GeneratedSession | null>(
    initialSession ?? null
  );
  const [copied, setCopied] = useState(false);

  const apl = calculateAdjustedApl(partySize, partyLevel);
  const difficultyPreview = difficultySequenceForPreset(difficultyCurve, encounterCount);

  const filteredMonsters = filterMonsters(monsters, query, minCr, maxCr, monsterType, terrain, role, theme);

  function handleGenerate() {
    const nextSession = generateEncounterSession(
      {
        partySize,
        partyLevel,
        encounterCount,
        difficultyCurve,
        theme,
        monsterType,
        terrain,
        resourcePressure,
        combatSimulatorMode,
        seed: initialSession?.seed ?? undefined,
        lockedMonsterIdsByEncounter: generatedSession
          ? generatedSession.encounters.map((encounter) =>
              encounter.monsters.filter((monster) => monster.locked).map((monster) => monster.monsterId)
            )
          : undefined
      },
      { monsters, hazards }
    );

    setGeneratedSession(nextSession);
  }

  function handleCopyShareLink() {
    if (!generatedSession || typeof window === "undefined") {
      return;
    }

    const snapshot = encodeSessionSnapshot(generatedSession);
    const url = `${window.location.origin}${window.location.pathname}?snapshot=${snapshot}`;
    void copyText(url)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
    window.setTimeout(() => setCopied(false), 1500);
  }

  function handlePrint() {
    window.print();
  }

  function rerollEncounter(encounterIndex: number) {
    if (!generatedSession) {
      return;
    }

    const nextLocked = generatedSession.encounters.map((encounter, index) =>
      index === encounterIndex
        ? encounter.monsters.filter((monster) => monster.locked).map((monster) => monster.monsterId)
        : encounter.monsters.filter((monster) => monster.locked).map((monster) => monster.monsterId)
    );

    const nextSession = generateEncounterSession(
      {
        partySize,
        partyLevel,
        encounterCount,
        difficultyCurve,
        theme,
        monsterType,
        terrain,
        resourcePressure,
        combatSimulatorMode,
        seed: `${generatedSession.seed}:${encounterIndex}:${Date.now()}`,
        lockedMonsterIdsByEncounter: nextLocked
      },
      { monsters, hazards }
    );

    setGeneratedSession(nextSession);
  }

  function toggleMonsterLock(encounterIndex: number, monsterId: string) {
    if (!generatedSession) {
      return;
    }

    const nextEncounters = generatedSession.encounters.map((encounter, index) => {
      if (index !== encounterIndex) {
        return encounter;
      }

      return {
        ...encounter,
        monsters: encounter.monsters.map((monster) =>
          monster.monsterId === monsterId ? { ...monster, locked: !monster.locked } : monster
        )
      };
    });

    setGeneratedSession({ ...generatedSession, encounters: nextEncounters });
  }

  function rerollSkillChecks() {
    if (!generatedSession) {
      return;
    }

    const nextSession = generateEncounterSession(
      {
        partySize,
        partyLevel,
        encounterCount,
        difficultyCurve,
        theme,
        monsterType,
        terrain,
        resourcePressure,
        combatSimulatorMode,
        seed: `${generatedSession.seed}:skills:${Date.now()}`,
        lockedMonsterIdsByEncounter: generatedSession.encounters.map((encounter) =>
          encounter.monsters.filter((monster) => monster.locked).map((monster) => monster.monsterId)
        )
      },
      { monsters, hazards }
    );

    setGeneratedSession(nextSession);
  }

  function rerollTerrain() {
    const terrainChoices = terrainOptions.filter((option) => option !== terrain);
    const fallback = terrainChoices[(Date.now() + terrainChoices.length) % terrainChoices.length] ?? terrain;
    setTerrain(fallback);

    if (!generatedSession) {
      return;
    }

    const nextSession = generateEncounterSession(
      {
        partySize,
        partyLevel,
        encounterCount,
        difficultyCurve,
        theme,
        monsterType,
        terrain: fallback,
        resourcePressure,
        combatSimulatorMode,
        seed: `${generatedSession.seed}:terrain:${Date.now()}`,
        lockedMonsterIdsByEncounter: generatedSession.encounters.map((encounter) =>
          encounter.monsters.filter((monster) => monster.locked).map((monster) => monster.monsterId)
        )
      },
      { monsters, hazards }
    );

    setGeneratedSession(nextSession);
  }

  const session = generatedSession;

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="space-y-6 rounded-[28px] border border-white/10 bg-white/[0.035] p-5 shadow-glow backdrop-blur">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary/90">
            Pathfinder 1e Combat Simulator
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">
            Session Builder
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Build 1 to 3 encounters around a party level, a theme, a terrain, and a resource pressure curve.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Party size</span>
            <input
              type="number"
              min={1}
              max={12}
              value={partySize}
              onChange={(event) => setPartySize(Number(event.target.value))}
              className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
            />
          </label>
          <label className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Party level</span>
            <input
              type="number"
              min={1}
              max={20}
              value={partyLevel}
              onChange={(event) => setPartyLevel(Number(event.target.value))}
              className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => setEncounterCount(count as 1 | 2 | 3)}
              className={`rounded-2xl border px-3 py-2 text-sm transition ${
                encounterCount === count
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-white/10 bg-background/60 text-foreground/80 hover:border-primary/40"
              }`}
            >
              {count} encounter{count > 1 ? "s" : ""}
            </button>
          ))}
        </div>

        <label className="space-y-2 block">
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Difficulty curve</span>
          <select
            value={difficultyCurve}
            onChange={(event) => setDifficultyCurve(event.target.value as DifficultyCurvePreset)}
            className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
          >
            {difficultyCurves.map((curve) => (
              <option key={curve.value} value={curve.value}>
                {curve.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            {difficultyCurves.find((curve) => curve.value === difficultyCurve)?.hint}
          </p>
        </label>

        <label className="space-y-2 block">
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Theme</span>
          <input
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
            placeholder="Example: necrotic crypt ambush"
            className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-2 block">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Monster type</span>
            <select
              value={monsterType}
              onChange={(event) => setMonsterType(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
            >
              {monsterTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 block">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Terrain</span>
            <select
              value={terrain}
              onChange={(event) => setTerrain(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
            >
              {terrainOptions.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-2 block">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Pressure</span>
            <select
              value={resourcePressure}
              onChange={(event) => setResourcePressure(event.target.value as ResourcePressure)}
              className="w-full rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
            >
              {resourcePressureOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 block">
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Mode</span>
            <button
              type="button"
              onClick={() => setCombatSimulatorMode((current) => !current)}
              className={`flex h-[42px] w-full items-center justify-center rounded-2xl border px-3 py-2 text-sm transition ${
                combatSimulatorMode
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-white/10 bg-background/60 text-foreground/80"
              }`}
            >
              {combatSimulatorMode ? "Combat simulator" : "Full notes"}
            </button>
          </label>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Adjusted APL</span>
            <span className="font-mono text-base text-primary">{apl}</span>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            Difficulty preview: {difficultyPreview.join(" → ")}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={handleGenerate}
            size="lg"
            className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
          >
            Generate session
          </Button>
          <Button
            type="button"
            onClick={rerollTerrain}
            variant="outline"
            size="lg"
            className="rounded-2xl border border-white/10 bg-background/60 px-4 py-3 text-sm font-medium transition hover:border-primary/40"
          >
            Reroll terrain
          </Button>
        </div>
      </aside>

      <section className="space-y-6">
        <div className="rounded-[28px] border border-white/10 bg-white/[0.035] p-5 shadow-glow backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Encounter library</p>
              <h2 className="text-2xl font-semibold">Filter and search monsters</h2>
              <p className="text-sm text-muted-foreground">
                Search by name, CR band, type, terrain, role, or theme tags. The current seed data is local and production-safe.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search monsters"
                className="rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
              />
              <input
                value={minCr}
                onChange={(event) => setMinCr(event.target.value)}
                placeholder="Min CR"
                className="rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
              />
              <input
                value={maxCr}
                onChange={(event) => setMaxCr(event.target.value)}
                placeholder="Max CR"
                className="rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
              />
              <input
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="Role tag"
                className="rounded-2xl border border-white/10 bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/70"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-3xl border border-white/10">
            <div className="grid grid-cols-4 bg-black/25 px-4 py-3 text-xs uppercase tracking-[0.22em] text-muted-foreground">
              <span>Name</span>
              <span>CR / XP</span>
              <span>Type / Terrain</span>
              <span>Tags</span>
            </div>
            <div className="max-h-[360px] divide-y divide-white/5 overflow-auto">
              {filteredMonsters.map((monster) => (
                <div key={monster.id} className="grid grid-cols-4 gap-4 px-4 py-3 text-sm">
                  <div>
                    <div className="font-medium text-foreground">{monster.name}</div>
                    <div className="text-xs text-muted-foreground">{monster.source.book} {monster.source.page}</div>
                  </div>
                  <div className="font-mono text-sm text-primary">
                    {monster.cr} / {monster.xp} XP
                  </div>
                  <div className="text-muted-foreground">
                    <div>{monster.type}</div>
                    <div className="text-xs">{monster.environment.join(", ")}</div>
                  </div>
                  <div className="text-muted-foreground">
                    <div className="text-xs">{monster.roles.join(", ")}</div>
                    <div className="text-xs text-primary/80">{monster.tags.join(", ")}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 text-xs text-muted-foreground">
            Showing {filteredMonsters.length} of {monsters.length} sample monsters.
          </div>
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/[0.035] p-5 shadow-glow backdrop-blur print:border-0 print:bg-transparent print:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Generated session</p>
              <h2 className="text-2xl font-semibold">{session?.title ?? "Waiting for a generated session"}</h2>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button
                type="button"
                onClick={rerollSkillChecks}
                variant="outline"
                className="rounded-2xl border border-white/10 bg-background/60 px-3 py-2 text-sm transition hover:border-primary/40"
              >
                Reroll skill checks
              </Button>
              <Button
                type="button"
                onClick={handleCopyShareLink}
                variant="outline"
                className="rounded-2xl border border-white/10 bg-background/60 px-3 py-2 text-sm transition hover:border-primary/40"
              >
                {copied ? "Link copied" : "Copy share link"}
              </Button>
              <Button
                type="button"
                onClick={handlePrint}
                variant="outline"
                className="rounded-2xl border border-white/10 bg-background/60 px-3 py-2 text-sm transition hover:border-primary/40"
              >
                Print DM sheet
              </Button>
            </div>
          </div>

          {session ? (
            <div className="mt-6 space-y-6">
              <div className="grid gap-4 lg:grid-cols-4">
                <MetricCard label="Adjusted APL" value={session.adjustedApl.toString()} hint={`${session.partySize} PCs at level ${session.partyLevel}`} />
                <MetricCard label="Session curve" value={`${session.encounterCount} fights`} hint={difficultyPreview.join(" → ")} />
                <MetricCard label="Theme" value={session.theme || "General combat"} hint={`${session.monsterType || "Any"} / ${session.terrain}`} />
                <MetricCard label="Pressure" value={session.resourcePressure} hint={session.combatSimulatorMode ? "Combat simulator mode" : "Full notes"} />
              </div>

              {session.encounters.map((encounter, index) => (
                <EncounterCard
                  key={encounter.id}
                  encounter={encounter}
                  onReroll={() => rerollEncounter(index)}
                  onToggleLock={(monsterId) => toggleMonsterLock(index, monsterId)}
                  combatSimulatorMode={combatSimulatorMode}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl border border-dashed border-white/15 bg-black/15 p-8 text-sm text-muted-foreground">
              Generate a session to see XP budgets, monster lineups, terrain, tactics, and combat-relevant skill checks.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
      <div className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{label}</div>
      <div className="mt-2 font-mono text-2xl text-primary">{value}</div>
      <div className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</div>
    </div>
  );
}

function EncounterCard({
  encounter,
  onReroll,
  onToggleLock,
  combatSimulatorMode
}: {
  encounter: GeneratedEncounter;
  onReroll: () => void;
  onToggleLock: (monsterId: string) => void;
  combatSimulatorMode: boolean;
}) {
  const ratio = budgetRatio(encounter.xpUsed, encounter.xpBudget);
  const tagClass = encounter.overBudget
    ? "border-destructive/40 bg-destructive/10 text-destructive"
    : "border-primary/30 bg-primary/10 text-primary";

  return (
    <article className="rounded-[28px] border border-white/10 bg-black/20 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-semibold">{encounter.name}</h3>
            <Badge className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${tagClass}`}>
              {encounter.targetCr}
            </Badge>
            {encounter.overBudget ? (
              <Badge variant="destructive" className="rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-destructive">
                Over budget
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {encounter.theme}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={onReroll}
              variant="outline"
              className="rounded-2xl border border-white/10 bg-background/60 px-3 py-2 text-sm transition hover:border-primary/40"
            >
              Regenerate rest
            </Button>
          </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-background/50 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">XP budget</span>
          <span className="font-mono">
            {encounter.xpUsed} / {encounter.xpBudget} XP
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full ${encounter.overBudget ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${Math.max(6, ratio)}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-4">
          <SectionTitle title="Monster lineup" />
          <div className="space-y-3">
            {encounter.monsters.map((monster) => (
              <div key={monster.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{monster.name}</span>
                      <Badge variant="secondary" className="font-mono text-[10px] text-primary">
                        {monster.cr}
                      </Badge>
                      {monster.locked ? (
                        <Badge className="rounded-full border border-accent/30 bg-accent/10 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-accent">
                          Locked
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {monster.type} / {monster.roles.join(", ")}
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">{monster.notes}</div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {monster.xp} XP | {monster.source.book} {monster.source.page}
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => onToggleLock(monster.monsterId)}
                    variant="outline"
                    size="sm"
                    className="rounded-xl border border-white/10 bg-background/60 px-3 py-2 text-xs transition hover:border-primary/40"
                  >
                    {monster.locked ? "Unlock" : "Lock"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <SectionTitle title="Battlefield" />
          <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
            <InfoList title="Terrain features" items={encounter.terrainFeatures} />
            <InfoList title="Starting positions" items={encounter.startingPositions} />
            <InfoList title="Tactics" items={encounter.tactics} />
          </div>

          {!combatSimulatorMode ? (
            <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
              <InfoList title="Scaling notes" items={encounter.scalingNotes} />
              <InfoList title="Resource pressure" items={encounter.resourcePressureNotes} />
              {encounter.budgetNotes.length ? <InfoList title="Budget warnings" items={encounter.budgetNotes} /> : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <SectionTitle title="Skill checks" />
          <div className="space-y-3">
            {encounter.skillChecks.map((skillCheck) => (
              <div key={`${skillCheck.skill}-${skillCheck.dc}-${skillCheck.purpose}`} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{skillCheck.skill}</span>
                  <span className="font-mono text-sm text-primary">DC {skillCheck.dc}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{skillCheck.purpose}</p>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground">Success:</span> {skillCheck.success}
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Failure:</span> {skillCheck.failure}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <SectionTitle title="Hazards & scaling" />
          <div className="space-y-3">
            {encounter.hazards.length ? (
              encounter.hazards.map((hazard) => (
                <div key={hazard.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{hazard.name}</span>
                    <span className="font-mono text-xs text-primary">{hazard.cr}</span>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">{hazard.notes}</div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Skill hooks: {hazard.skillChecks.join(", ") || "None"}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/15 p-4 text-sm text-muted-foreground">
                No optional hazard was needed. The room is already carrying enough pressure.
              </div>
            )}
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-muted-foreground">
              {encounter.scalingNotes.map((note) => (
                <p key={note} className="mb-2 last:mb-0">
                  {note}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <h4 className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{title}</h4>;
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-[0.22em] text-muted-foreground">{title}</div>
      <ul className="mt-2 space-y-2 text-sm text-foreground/85">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-[0.55rem] h-1.5 w-1.5 rounded-full bg-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
