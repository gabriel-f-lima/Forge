"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { syncChargesAction } from "./actions";

/** Ao abrir a tela, confere no Asaas as cobranças em aberto (caso um aviso tenha se perdido). */
export function AutoSync() {
  const router = useRouter();
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    syncChargesAction()
      .then((r) => {
        if (r.changed > 0) router.refresh();
      })
      .catch(() => null);
  }, [router]);
  return null;
}
