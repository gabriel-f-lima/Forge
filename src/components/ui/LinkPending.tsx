"use client";

import { useLinkStatus } from "next/link";

/** Faixa de quadrados que corre no rodapé do botão enquanto a próxima tela carrega. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={pending ? "link-pending is-pending" : "link-pending"} />;
}
