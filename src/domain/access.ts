import type { AccessLevel } from "@/types/forge";

/** Hierarquia de acesso: cada nível inclui os anteriores. */
const RANK: Record<AccessLevel, number> = {
  public: 0,
  member: 1,
  prospect: 2,
  explorer: 3,
  builder: 4,
  pro: 5,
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
  prospect: "Prospecção Básico",
  explorer: "Explorer",
  builder: "Builder",
  pro: "Forge",
};
