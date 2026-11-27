/**
 * Divisão em trechos e busca por relevância (BM25 simplificado) — executa de
 * verdade no navegador. Em produção, combine com busca semântica (embeddings).
 */

const STOP = new Set(
  "a o e de da do das dos em no na nos nas um uma uns umas para por com sem que se ao aos à às é ser são foi como mais menos ou também já não sim seu sua seus suas meu minha eu você ele ela isso esse essa este esta qual quais quando onde até após depois antes sobre entre pelo pela pelos pelas há tem ter".split(" "),
);

export function normalizeWord(w: string) {
  return w
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function terms(text: string): string[] {
  return text
    .split(/\s+/)
    .map(normalizeWord)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

export interface Chunk {
  index: number;
  text: string;
  start: number;
  end: number;
}

/** Divide por palavras, com sobreposição (em palavras). */
export function chunkText(text: string, size: number, overlap: number): Chunk[] {
  const words = text.split(/\s+/).filter(Boolean);
  const step = Math.max(1, size - overlap);
  const out: Chunk[] = [];
  for (let start = 0; start < words.length; start += step) {
    const end = Math.min(words.length, start + size);
    out.push({ index: out.length, text: words.slice(start, end).join(" "), start, end });
    if (end === words.length) break;
  }
  return out;
}

export interface Ranked {
  chunk: Chunk;
  score: number;
  matched: string[];
}

export function rank(chunks: Chunk[], query: string): Ranked[] {
  const q = [...new Set(terms(query))];
  if (!q.length) return chunks.map((chunk) => ({ chunk, score: 0, matched: [] }));
  const docs = chunks.map((c) => terms(c.text));
  const avg = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
  const k1 = 1.4;
  const b = 0.75;
  const df = (t: string) => docs.filter((d) => d.includes(t)).length;
  return chunks.map((chunk, i) => {
    const d = docs[i];
    let score = 0;
    const matched: string[] = [];
    for (const t of q) {
      const tf = d.filter((x) => x === t).length;
      if (!tf) continue;
      matched.push(t);
      const idf = Math.log(1 + (docs.length - df(t) + 0.5) / (df(t) + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avg)));
    }
    return { chunk, score, matched };
  });
}

export const sampleDocument = `Política de trocas e suporte — Loja Exemplo (documento fictício para estudo).

Prazo de troca: o cliente pode solicitar a troca de qualquer produto em até 30 dias corridos após o recebimento, desde que o item esteja sem sinais de uso e na embalagem original. Produtos personalizados não podem ser trocados, exceto em caso de defeito de fabricação.

Produtos com defeito: se o produto chegar danificado ou apresentar defeito em até 90 dias, a loja envia uma etiqueta de devolução gratuita. Após a análise técnica, que leva até 7 dias úteis, o cliente escolhe entre um produto novo ou o reembolso integral.

Reembolso: reembolsos de compras no cartão de crédito são estornados na fatura em até duas faturas seguintes. Compras via Pix são reembolsadas na mesma chave em até 5 dias úteis após a aprovação da devolução. O frete original é reembolsado apenas em casos de defeito ou erro da loja.

Entrega: pedidos aprovados até 14h são despachados no mesmo dia útil. O código de rastreio é enviado por e-mail assim que a transportadora coleta o pacote. Em caso de atraso superior a 5 dias úteis em relação à previsão, o cliente recebe um cupom de 10% para a próxima compra.

Atendimento: o suporte funciona de segunda a sexta, das 9h às 18h, pelo chat do site e pelo e-mail suporte@exemplo.com. Solicitações recebidas fora desse horário são respondidas no próximo dia útil, em ordem de chegada.`;

export const sampleQuestions = [
  "Em quanto tempo recebo o reembolso de uma compra no Pix?",
  "Posso trocar um produto personalizado?",
  "O que acontece se a entrega atrasar?",
];
