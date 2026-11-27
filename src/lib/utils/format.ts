/** "3" → "03" */
export function pad(n: number, size = 2): string {
  return String(n).padStart(size, "0");
}

export function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}
