import type { LabEffort, LabRunResponse, LabUsage } from "./types";

export type RunResult = { ok: true; data: LabRunResponse } | { ok: false; error: string; usage?: LabUsage };

/** Uma rodada no servidor (playground ou experimento). */
export async function runLab(input: { lab: string; system: string; prompt?: string; systemB?: string | null; effort?: LabEffort }): Promise<RunResult> {
  try {
    const res = await fetch("/api/laboratorios/rodar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) return { ok: false, error: data?.error ?? "Não foi possível rodar agora. Tente de novo.", usage: data?.usage };
    return { ok: true, data: data as LabRunResponse };
  } catch {
    return { ok: false, error: "Sem conexão. Confira a internet e tente de novo." };
  }
}

/** Rascunho por experimento, só neste navegador (pode não existir em janela anônima). */
export const drafts = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(`forge-lab:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      window.localStorage.setItem(`forge-lab:${key}`, value);
    } catch {
      /* sem armazenamento: segue sem rascunho */
    }
  },
};
