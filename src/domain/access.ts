import type { AccessLevel } from "@/types/forge";

/** Hierarquia de acesso: cada nível inclui os anteriores. */
const RANK: Record<AccessLevel, number> = {
  public: 0,
  member: 1,
  builder: 2,
  pro: 3,
};

export function accessRank(level: AccessLevel): number {
  return RANK[level];
}

export function satisfies(granted: AccessLevel, required: AccessLevel): boolean {
  return RANK[granted] >= RANK[required];
}

export const accessLabels: Record<AccessLevel, string> = {
  public: "Aberto",
  member: "Membro",
  builder: "Builder",
  pro: "Forge",
};
