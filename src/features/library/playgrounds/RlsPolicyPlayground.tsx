"use client";

import { useMemo, useState } from "react";
import { tokenizeLines } from "@/lib/code/highlight";
import { cn } from "@/lib/utils/cn";
import { CodeSurface } from "../blocks/code";
import { Panel, Segmented } from "./ui";

/**
 * Playground: simula Row Level Security em uma tabela do Postgres (Supabase).
 * Mostra quais linhas cada usuário enxerga e se uma escrita indevida é bloqueada.
 */

type User = "anon" | "ana" | "bruno";
type Policy = "off" | "none" | "own" | "auth-read";

const USERS: { id: User; label: string; uid: string | null }[] = [
  { id: "anon", label: "Visitante", uid: null },
  { id: "ana", label: "Ana", uid: "a1f3…" },
  { id: "bruno", label: "Bruno", uid: "b7c2…" },
];

const ROWS = [
  { id: 1, nome: "Landing do curso", owner: "ana" as User },
  { id: 2, nome: "App de agendamento", owner: "bruno" as User },
  { id: 3, nome: "Bot de atendimento", owner: "ana" as User },
  { id: 4, nome: "Dashboard financeiro", owner: "bruno" as User },
];

const POLICIES: { id: Policy; label: string }[] = [
  { id: "off", label: "RLS desligado" },
  { id: "none", label: "RLS sem políticas" },
  { id: "own", label: "Cada um o seu" },
  { id: "auth-read", label: "Logados leem tudo" },
];

function sqlFor(p: Policy) {
  const enable = "alter table projetos enable row level security;";
  switch (p) {
    case "off":
      return "-- RLS desligado: a tabela fica aberta para quem\n-- tiver a chave pública do projeto.\nalter table projetos disable row level security;";
    case "none":
      return `${enable}\n\n-- Nenhuma política: o acesso é negado a todos\n-- (exceto ao service role, que ignora RLS).`;
    case "own":
      return `${enable}\n\ncreate policy "dono acessa os próprios projetos"\non projetos for all\nto authenticated\nusing ( (select auth.uid()) = owner_id )\nwith check ( (select auth.uid()) = owner_id );`;
    case "auth-read":
      return `${enable}\n\ncreate policy "logados leem todos os projetos"\non projetos for select\nto authenticated\nusing ( true );`;
  }
}

function canSelect(p: Policy, user: User, owner: User) {
  if (p === "off") return true;
  if (p === "none") return false;
  if (user === "anon") return false;
  if (p === "auth-read") return true;
  return user === owner;
}

function canInsert(p: Policy, user: User, owner: User) {
  if (p === "off") return true;
  if (p === "own") return user !== "anon" && user === owner;
  return false;
}

export default function RlsPolicyPlayground() {
  const [policy, setPolicy] = useState<Policy>("off");
  const [user, setUser] = useState<User>("bruno");
  const sql = sqlFor(policy);
  const lines = useMemo(() => tokenizeLines(sql, "sql"), [sql]);
  const visible = ROWS.filter((r) => canSelect(policy, user, r.owner));
  const insertOk = canInsert(policy, user, "ana");
  const self = canInsert(policy, user, user);
  const danger = policy === "off";

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] lg:grid-cols-2">
      <div className="flex flex-col gap-px bg-ink-700">
        <Panel title="Política da tabela projetos" className="border-0">
          <div className="border-b border-white/[0.05]">
            <Segmented label="Política" value={policy} onChange={setPolicy} options={POLICIES} />
          </div>
          <CodeSurface lines={lines} numbered={false} />
        </Panel>
        <Panel title="Quem está acessando" className="border-0">
          <div className="grid grid-cols-3 gap-px bg-ink-800 p-px">
            {USERS.map((u) => (
              <button
                key={u.id}
                type="button"
                aria-pressed={user === u.id}
                onClick={() => setUser(u.id)}
                className={cn("flex flex-col items-start gap-1 px-3 py-3 text-left transition-colors", user === u.id ? "bg-ink-800" : "bg-ink-950 hover:bg-ink-900")}
              >
                <span className={cn("text-[0.8125rem]", user === u.id ? "text-ink-50" : "text-ink-300")}>{u.label}</span>
                <span className="font-mono text-[0.625rem] text-ink-400">auth.uid() = {u.uid ?? "null"}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-px bg-ink-700">
        <Panel title={`select * from projetos · ${visible.length} linha(s)`} className="border-0">
          <table className="w-full text-left text-[0.8125rem]">
            <thead className="text-[0.75rem] text-ink-400 font-medium">
              <tr>
                <th className="border-b border-white/[0.05] px-4 py-2 font-normal">id</th>
                <th className="border-b border-white/[0.05] px-4 py-2 font-normal">nome</th>
                <th className="border-b border-white/[0.05] px-4 py-2 font-normal">owner_id</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => {
                const on = visible.includes(r);
                return (
                  <tr key={r.id} className={cn("border-b border-white/[0.05] transition-opacity", on ? "opacity-100" : "opacity-25")}>
                    <td className="px-4 py-2 font-mono text-ink-400">{r.id}</td>
                    <td className="px-4 py-2 text-ink-100">{on ? r.nome : "— oculto —"}</td>
                    <td className="px-4 py-2 font-mono text-[0.75rem] text-ink-400">{USERS.find((u) => u.id === r.owner)?.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
        <Panel title="Tentativas de escrita" className="border-0">
          <ul className="text-[0.8125rem]">
            <li className="flex items-start justify-between gap-4 border-b border-white/[0.05] px-4 py-3">
              <span className="text-ink-300">Criar um projeto em nome próprio</span>
              <span className={cn("font-mono text-[0.75rem]", self ? "text-signal" : "text-danger")}>{self ? "permitido" : "bloqueado"}</span>
            </li>
            <li className="flex items-start justify-between gap-4 px-4 py-3">
              <span className="text-ink-300">
                Criar um projeto com <code className="font-mono text-[0.75rem] text-ink-100">owner_id</code> da Ana
              </span>
              <span className={cn("font-mono text-[0.75rem]", insertOk && user !== "ana" ? "text-danger" : insertOk ? "text-signal" : "text-ink-400")}>
                {insertOk ? (user === "ana" ? "permitido" : "permitido ⚠") : "bloqueado"}
              </span>
            </li>
          </ul>
          <p className={cn("border-t px-4 py-3 text-[0.75rem] leading-relaxed", danger ? "border-danger/40 bg-danger/[0.06] text-danger" : "border-ink-800 text-ink-400")}>
            {policy === "off" && "Perigoso: com RLS desligado, qualquer pessoa com a chave pública lê e altera todas as linhas — inclusive visitantes."}
            {policy === "none" && "Seguro, mas inútil para o app: com RLS ligado e nenhuma política, ninguém acessa nada pela API."}
            {policy === "own" && (
              <>
                O padrão para dados de usuário: cada pessoa lê e escreve apenas o que é dela. <code className="font-mono">with check</code> impede gravar em nome de outra
                pessoa.
              </>
            )}
            {policy === "auth-read" && "Útil para conteúdo compartilhado entre usuários logados. Repare que não há política de escrita: inserções continuam bloqueadas."}
          </p>
        </Panel>
      </div>
    </div>
  );
}
