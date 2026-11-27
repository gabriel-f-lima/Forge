/** Lógica do editor de templates de prompt (pura, executa de verdade no navegador). */

const VAR = /\{\{\s*([A-Za-z_][\w]*)\s*\}\}/g;

export function extractVariables(template: string): string[] {
  const seen = new Set<string>();
  for (const m of template.matchAll(VAR)) seen.add(m[1]);
  return [...seen];
}

export type TemplatePart = { kind: "text"; value: string } | { kind: "var"; name: string; value: string | null };

export function renderParts(template: string, values: Record<string, string>): TemplatePart[] {
  const parts: TemplatePart[] = [];
  let last = 0;
  for (const m of template.matchAll(VAR)) {
    const index = m.index ?? 0;
    if (index > last) parts.push({ kind: "text", value: template.slice(last, index) });
    const v = values[m[1]];
    parts.push({ kind: "var", name: m[1], value: v && v.length ? v : null });
    last = index + m[0].length;
  }
  if (last < template.length) parts.push({ kind: "text", value: template.slice(last) });
  return parts;
}

export function renderText(parts: TemplatePart[]): string {
  return parts.map((p) => (p.kind === "text" ? p.value : p.value ?? `{{${p.name}}}`)).join("");
}

/** Variáveis que não estão delimitadas por uma tag na linha anterior. */
export function undelimited(template: string): string[] {
  const lines = template.split("\n");
  const out = new Set<string>();
  lines.forEach((line, i) => {
    for (const m of line.matchAll(VAR)) {
      const inline = /<[\w-]+>[^<]*\{\{/.test(line);
      const prev = lines.slice(0, i).reverse().find((l) => l.trim().length > 0) ?? "";
      if (!inline && !/^\s*<[\w-]+>\s*$/.test(prev)) out.add(m[1]);
    }
  });
  return [...out];
}

export const templatePresets = [
  {
    id: "suporte",
    label: "Classificar suporte",
    template: `Você classifica mensagens de suporte de uma loja online.

<mensagem>
{{mensagem}}
</mensagem>

Classifique a mensagem acima em UMA categoria: {{categorias}}.
Responda apenas com o nome da categoria, sem explicação.`,
    values: { mensagem: "Meu pedido chegou com a tela trincada, quero trocar.", categorias: "troca, entrega, pagamento, outro" },
  },
  {
    id: "produto",
    label: "Descrição de produto",
    template: `Você escreve descrições de produto para {{loja}}, com tom {{tom}}.

<produto>
{{dados}}
</produto>

Escreva uma descrição de até 80 palavras para o produto acima.
Termine com uma linha "Ideal para:" listando dois perfis de cliente.`,
    values: { loja: "uma loja de equipamentos de café", tom: "direto e caloroso", dados: "Moedor manual, mó cerâmica, 40g de capacidade, regulagem em 18 níveis" },
  },
  {
    id: "ata",
    label: "Ata de reunião",
    template: `Você é assistente de um time de produto.

Contexto do time: {{contexto}}

<transcricao>
{{transcricao}}
</transcricao>

Escreva a ata da reunião acima com as seções Decisões, Próximas ações e Pontos em aberto.
Use apenas informações presentes na transcrição.`,
    values: { contexto: "Time de 4 pessoas construindo um SaaS de agendamento.", transcricao: "" },
  },
] as const;
