/** Uma saída de uma rodada (uma amostra do experimento, ou A/B no playground). */
export interface LabOutput {
  label: string;
  input?: string;
  text: string;
  tokens_in: number;
  tokens_out: number;
  ms: number;
  /** experimento: passou na correção? */
  ok?: boolean;
  reason?: string;
  /** a IA não respondeu esta parte */
  error?: string;
  truncated?: boolean;
}

export interface LabUsage {
  used: number;
  limit: number;
}

export interface LabRunResponse {
  outputs: LabOutput[];
  usage: LabUsage;
  passed?: boolean;
}

export interface LabRun {
  id: string;
  lab: string;
  system: string;
  prompt: string;
  system_b: string | null;
  result: LabOutput[] | null;
  passed: boolean | null;
  tokens_in: number | null;
  tokens_out: number | null;
  created_at: string;
}

export interface LabOverview {
  usage: LabUsage;
  progress: Record<string, string>;
  runs: LabRun[];
}

export type LabEffort = "low" | "high";
