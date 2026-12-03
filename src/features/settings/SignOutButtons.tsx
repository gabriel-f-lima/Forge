"use client";

import { useState, useTransition } from "react";
import { signOut } from "@/auth/actions";
import { buttonClass } from "@/components/ui/Button";
import { clearSavedSearches } from "@/features/prospect/saved-search";
import { signOutScopeAction } from "./actions";
import { Notice } from "./ui";

/** Sair deste aparelho, dos outros ou de todos. */
export function SignOutButtons({ others }: { others: number | null }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = (scope: "others" | "global") =>
    start(async () => {
      if (scope === "global") {
        if (!window.confirm("Sair da conta em todos os aparelhos, inclusive neste?")) return;
        clearSavedSearches();
      }
      const r = await signOutScopeAction(scope);
      setMsg(r.ok ? { ok: true, text: r.message ?? "Pronto." } : { ok: false, text: r.error });
    });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <form action={signOut} onSubmit={() => clearSavedSearches()}>
          <button type="submit" className={buttonClass("secondary", "sm")}>
            Sair deste aparelho
          </button>
        </form>
        <button type="button" disabled={pending || others === 0} onClick={() => run("others")} className={buttonClass("secondary", "sm")}>
          {others === null ? "Sair dos outros aparelhos" : others === 0 ? "Nenhum outro aparelho" : others === 1 ? "Sair do outro aparelho" : `Sair dos outros ${others} aparelhos`}
        </button>
        <button type="button" disabled={pending} onClick={() => run("global")} className={buttonClass("danger", "sm")}>
          Sair de todos
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
    </div>
  );
}
