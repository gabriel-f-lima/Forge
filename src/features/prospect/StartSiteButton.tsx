"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { createSiteAction } from "@/features/sites/actions";

/** Cria o site da empresa escolhida (só com o nome) e abre o editor. */
export function StartSiteButton({ name, niche }: { name: string; niche: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <Button
        arrow
        className="h-11"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await createSiteAction({ name, niche });
            if (res.ok) router.push(`/editor/${res.id}?gerar=1`);
            else setError(res.error);
          })
        }
      >
        {pending ? "Criando…" : "Começar a produzir"}
      </Button>
      {error && (
        <p role="alert" className="text-[0.75rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
