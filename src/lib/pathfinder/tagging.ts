import type { MonsterSeed } from "./types";

const typeTagMap: Record<string, string[]> = {
  undead: ["undead"],
  construct: ["construct"],
  vermin: ["vermin"],
  outsider: ["outsider"],
  elemental: ["elemental"],
  aberration: ["aberration"],
  ooze: ["ooze"],
  plant: ["plant"],
  dragon: ["dragon"],
  humanoid: ["humanoid"],
  fey: ["fey"],
  giant: ["giant"]
};

export function deriveMonsterTags(monster: MonsterSeed): string[] {
  const tags = new Set<string>(monster.tags.map((tag) => tag.toLowerCase()));

  tags.add(monster.type.toLowerCase());

  monster.subtypes.forEach((subtype) => tags.add(subtype.toLowerCase()));
  monster.roles.forEach((role) => tags.add(role.toLowerCase()));
  monster.environment.forEach((environment) => tags.add(environment.toLowerCase()));

  const mapped = typeTagMap[monster.type.toLowerCase()];
  mapped?.forEach((tag) => tags.add(tag));

  if (monster.attacks.some((attack) => /ranged|bow|ray|breath/i.test(attack.name))) {
    tags.add("artillery");
  }

  if (monster.attacks.some((attack) => /bite|claw|slam|gore|trample/i.test(attack.name))) {
    tags.add("brute");
  }

  if (monster.specialAbilities.some((ability) => /fly|hover/i.test(ability))) {
    tags.add("flying");
  }

  if (monster.specialAbilities.some((ability) => /burrow/i.test(ability))) {
    tags.add("burrow");
  }

  if (monster.specialAbilities.some((ability) => /swim|water/i.test(ability))) {
    tags.add("aquatic");
  }

  if (monster.specialAbilities.some((ability) => /poison/i.test(ability))) {
    tags.add("poison");
  }

  return Array.from(tags).sort();
}
