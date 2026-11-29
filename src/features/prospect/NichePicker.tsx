"use client";

import { cn } from "@/lib/utils/cn";
import { prospectCategories, prospectGroups } from "./config";

const GROUPS = prospectGroups.map((group) => ({
  group,
  types: prospectCategories.filter((c) => c.group === group).map(({ id, label }) => ({ id, label })),
}));

/**
 * Nichos em botões agrupados (no lugar de um <select>). Rádios de verdade por baixo:
 * funcionam com teclado e, com `name`, entram no FormData.
 */
export function NichePicker({
  value,
  onChange,
  otherId,
  name = "nicho",
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  /** Valor da opção "Outro" (texto livre ou sem nicho). */
  otherId: string;
  name?: string;
  className?: string;
}) {
  const groups = GROUPS.map((g, i) => (i === GROUPS.length - 1 ? { ...g, types: [...g.types, { id: otherId, label: "Outro" }] } : g));
  return (
    <fieldset className={className}>
      <legend className="label-sys text-[0.625rem] text-ink-400">Nicho</legend>
      <div className="mt-3 grid gap-4 lg:grid-cols-2 lg:gap-x-8">
        {groups.map(({ group, types }) => (
          <div key={group}>
            <p className="font-mono text-[0.625rem] text-ink-500">{group}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {types.map((t) => {
                const on = value === t.id;
                return (
                  <label
                    key={t.id || "outro"}
                    className={cn(
                      "cursor-pointer border px-3 py-2 text-[0.8125rem] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal",
                      on ? "border-signal bg-signal-ghost text-signal" : "border-ink-600 text-ink-200 hover:border-ink-400 hover:text-ink-50",
                    )}
                  >
                    <input type="radio" name={name} value={t.id} checked={on} onChange={() => onChange(t.id)} className="sr-only" />
                    {t.label}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
