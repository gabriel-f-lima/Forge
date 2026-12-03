/**
 * Dicas de venda aplicadas ao cliente do funil (funções puras: tela e testes).
 *
 * Cada dica olha a situação real do cartão (etapa, dias parado, site, valor, tarefas, motivo
 * da perda) e diz o próximo passo. Sem números inventados: só bom senso de quem vende site
 * para pequeno negócio. O Agente escreve a mensagem a partir da dica; nada é enviado sozinho.
 */
import { brl } from "@/features/payments/format";
import { daysInStage, fold, nicheLabel, stageInfo } from "./format";
import type { CrmLead } from "./types";

export type TipTone = "agora" | "dica";

export interface SalesTip {
  id: string;
  /** "agora": algo parado ou atrasado. "dica": próximo passo comum. */
  tone: TipTone;
  title: string;
  text: string;
  /** O que pedir ao Agente (vai junto com o resumo do cliente). */
  ask: string;
}

type TipLead = Pick<
  CrmLead,
  "id" | "name" | "contact" | "phone" | "niche" | "place" | "stage" | "site_id" | "site_name" | "site_slug" | "site_published" | "expected_cents" | "received_cents" | "late_tasks" | "open_tasks" | "lost_reason" | "stage_changed_at"
>;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Motivo da perda em poucas palavras (texto livre de quem marcou). */
function lostKind(reason: string | null): "preco" | "tem_site" | "sumiu" | "depois" | "outro" | null {
  if (!reason?.trim()) return null;
  const r = fold(reason);
  if (/(caro|preco|valor|dinheiro|orcamento|grana|barato)/.test(r)) return "preco";
  if (/(ja tem|tem site|outro site|sobrinho|instagram|ifood)/.test(r)) return "tem_site";
  if (/(sem resposta|nao respond|sumiu|visualiz|ignor|vacuo)/.test(r)) return "sumiu";
  if (/(depois|mais pra frente|mais para frente|agora nao|momento|ano que vem|mes que vem)/.test(r)) return "depois";
  return "outro";
}

/** Até 3 dicas para este cliente, da mais urgente para a mais comum. */
export function salesTips(lead: TipLead, today: string): SalesTip[] {
  const days = daysInStage(lead.stage_changed_at, today);
  const hasSite = !!lead.site_id;
  const live = lead.site_published && !!lead.site_slug;
  const tips: SalesTip[] = [];

  if (lead.late_tasks > 0 && lead.stage !== "fechado" && lead.stage !== "perdido") {
    tips.push({
      id: "atrasada",
      tone: "agora",
      title: plural(lead.late_tasks, "tarefa atrasada", "tarefas atrasadas"),
      text: "Resolva hoje ou mude a data. Cliente que espera resposta esfria rápido.",
      ask: "Tenho tarefa atrasada com este cliente. Escreva uma mensagem curta de WhatsApp retomando o assunto sem pedir desculpas demais.",
    });
  }

  switch (lead.stage) {
    case "contato":
      if (!hasSite) {
        tips.push({
          id: "prever-site",
          tone: "dica",
          title: "Chegue com o site pronto",
          text: "Crie uma prévia com o nome do negócio antes de falar. Mostrar o site dele convence mais que explicar o que você faz.",
          ask: "Vou criar uma prévia do site antes de abordar. Escreva a primeira mensagem de WhatsApp para marcar uma conversa rápida e mostrar a prévia.",
        });
      } else {
        tips.push({
          id: "mostrar-previa",
          tone: "dica",
          title: live ? "Mande o link do site" : "Publique e mostre a prévia",
          text: live
            ? "O site já está no ar: mande o link com uma pergunta simples, tipo “o que achou?”. Pergunta puxa resposta."
            : "Publique o site para ter um link que abre no celular dele. Print do editor não passa a mesma impressão.",
          ask: "Escreva a primeira mensagem de WhatsApp apresentando o site que fiz para este negócio e convidando a pessoa a dar uma olhada, sem parecer propaganda.",
        });
      }
      if (days >= 5) {
        tips.push({
          id: "contato-parado",
          tone: "agora",
          title: `Parado há ${plural(days, "dia", "dias")}`,
          text: "Tente outro canal: ligue ou passe lá no meio da manhã ou da tarde, fora do horário de pico do negócio.",
          ask: `Abordei este cliente há ${days} dias e não avancei. Escreva um roteiro curto de ligação e uma mensagem de WhatsApp para retomar.`,
        });
      }
      break;
    case "site":
      tips.push({
        id: "pedir-material",
        tone: "dica",
        title: "Peça fotos e horário",
        text: "Fotos reais do lugar e dos produtos, horário e endereço certos. Com o material do cliente o site fica dele, e ele se envolve.",
        ask: "Escreva uma mensagem de WhatsApp pedindo fotos, horário de funcionamento e as informações que faltam para o site, com uma lista fácil de responder.",
      });
      if (days >= 7) {
        tips.push({
          id: "site-parado",
          tone: "agora",
          title: `Site parado há ${plural(days, "dia", "dias")}`,
          text: "Publique com o que tem e mostre. Ajustar algo no ar anda mais rápido que esperar o material perfeito.",
          ask: "O site deste cliente está parado esperando material. Escreva uma mensagem mostrando o andamento e propondo publicar uma primeira versão.",
        });
      }
      break;
    case "proposta":
      if (!lead.expected_cents) {
        tips.push({
          id: "definir-valor",
          tone: "dica",
          title: "Defina o valor",
          text: "Coloque o valor esperado no cartão. Valor fechado, com o que está incluso, é mais fácil de aceitar que “a gente vê”.",
          ask: "Me ajude a definir quanto cobrar por este site e a escrever a proposta curta para mandar no WhatsApp, com o que está incluso.",
        });
      }
      if (days >= 3) {
        tips.push({
          id: "retomar",
          tone: "agora",
          title: `Proposta há ${plural(days, "dia", "dias")} sem resposta`,
          text: "Retome hoje com algo novo (um ajuste no site, uma ideia), não só “e aí?”. Leve e sem pressão.",
          ask: `Mandei a proposta há ${days} dias e não tive resposta. Escreva uma mensagem de WhatsApp para retomar trazendo algo novo, sem pressionar.`,
        });
      } else {
        tips.push({
          id: "facilitar-sim",
          tone: "dica",
          title: "Facilite o sim",
          text: lead.expected_cents
            ? `Diga o próximo passo concreto: “com ${brl(lead.expected_cents)} eu publico no seu endereço esta semana”. Ofereça Pix ou cartão.`
            : "Diga o próximo passo concreto: o que ele recebe, em quanto tempo e como paga. Ofereça Pix ou cartão.",
          ask: "Escreva a mensagem de fechamento para este cliente: o que ele recebe, o prazo e como pagar, de um jeito simples.",
        });
      }
      break;
    case "fechado":
      tips.push({
        id: "depoimento",
        tone: "dica",
        title: "Peça um depoimento e uma indicação",
        text: "Cliente satisfeito é a melhor propaganda. Uma frase dele vai para a sua vitrine, e o vizinho dele pode ser o próximo.",
        ask: "Escreva uma mensagem de WhatsApp agradecendo, pedindo um depoimento curto e perguntando se ele conhece outro negócio que precisa de site.",
      });
      tips.push({
        id: "manutencao",
        tone: "dica",
        title: "Ofereça a manutenção",
        text: "Atualizar cardápio, preços e fotos todo mês é trabalho recorrente. Proponha um valor mensal pequeno.",
        ask: "Escreva uma proposta curta de manutenção mensal do site (atualizar fotos, preços e informações) para mandar a este cliente.",
      });
      break;
    case "perdido": {
      const kind = lostKind(lead.lost_reason);
      if (kind === "preco") {
        tips.push({
          id: "perdido-preco",
          tone: "dica",
          title: "Achou caro? Ofereça menos",
          text: "Uma página só, com WhatsApp e endereço, por um valor menor. Ou parcele. Depois que der resultado, ele aumenta.",
          ask: "Este cliente achou caro. Escreva uma mensagem oferecendo uma versão mais simples do site por um valor menor, sem desvalorizar o trabalho.",
        });
      } else if (kind === "tem_site") {
        tips.push({
          id: "perdido-tem-site",
          tone: "dica",
          title: "Já tem site ou só Instagram",
          text: "Mostre o que o seu faz que o atual não faz: abrir rápido no celular, aparecer no Google, pedido direto no WhatsApp.",
          ask: "Este cliente disse que já tem site (ou só Instagram). Escreva uma mensagem mostrando, sem criticar, o que um site novo traria a mais.",
        });
      } else if (kind === "depois") {
        tips.push({
          id: "perdido-depois",
          tone: "dica",
          title: "Ficou para depois",
          text: "Crie uma tarefa para daqui a 30 dias e volte com o site atualizado. “Agora não” não é “não”.",
          ask: "Este cliente disse que agora não é o momento. Escreva uma mensagem para retomar daqui a um mês, leve e sem cobrança.",
        });
      } else {
        tips.push({
          id: "perdido-retomar",
          tone: "dica",
          title: kind === "sumiu" ? "Sumiu? Tente outro canal" : "Deixe a porta aberta",
          text:
            kind === "sumiu"
              ? "Uma ligação ou uma visita resolve o que a mensagem não resolveu. Se não der, uma última mensagem educada encerra bem."
              : "Agradeça o tempo e deixe o contato. Daqui a uns meses, um site novo do mesmo ramo é um bom motivo para voltar.",
          ask: "Não fechei com este cliente. Escreva uma última mensagem educada que deixe a porta aberta para uma conversa no futuro.",
        });
      }
      break;
    }
  }

  if (!lead.phone && lead.stage !== "perdido") {
    tips.push({
      id: "sem-whatsapp",
      tone: "dica",
      title: "Falta o WhatsApp",
      text: "Coloque o número no cartão para abrir a conversa com a mensagem pronta em um toque.",
      ask: "Ainda não tenho o WhatsApp deste cliente. Escreva um roteiro curto para pedir o contato pessoalmente ou por telefone.",
    });
  }

  // "agora" primeiro; no máximo 3
  return tips.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "agora" ? -1 : 1)).slice(0, 3);
}

/**
 * Atalho da dica, quando há um passo na própria FORGE: criar o site já ligado ao cartão
 * (sem cartão duplicado) ou abrir o site no editor para publicar.
 */
export function tipAction(lead: TipLead, tip: SalesTip): { label: string; href: string } | null {
  if (tip.id === "prever-site" && !lead.site_id) {
    const q = new URLSearchParams({ novo: "1", nome: lead.name.slice(0, 120), de: "funil", cliente: lead.id });
    if (lead.niche) q.set("nicho", lead.niche);
    return { label: "Criar o site agora", href: `/projetos?${q}#novo-site` };
  }
  if (tip.id === "mostrar-previa" && lead.site_id && !(lead.site_published && lead.site_slug)) {
    return { label: "Abrir no editor para publicar", href: `/editor/${lead.site_id}` };
  }
  return null;
}

/**
 * Pedido ao Agente com o resumo do cliente e a dica escolhida. Só fatos do cartão; sem
 * telefone (o Agente não precisa e o texto aparece na tela). A pessoa revisa e envia.
 */
export function tipQuestion(lead: TipLead, tip: SalesTip, today: string, origin: string): string {
  const days = daysInStage(lead.stage_changed_at, today);
  const url = lead.site_published && lead.site_slug ? `${origin.replace(/\/$/, "")}/sites/${lead.site_slug}` : null;
  const facts = [
    `Cliente: ${lead.name}`,
    lead.contact ? `Pessoa de contato: ${lead.contact.trim().split(/\s+/)[0]}` : null,
    nicheLabel(lead.niche) ? `Ramo: ${nicheLabel(lead.niche)}` : null,
    lead.place ? `Cidade/bairro: ${lead.place}` : null,
    `Etapa no funil: ${stageInfo(lead.stage).label}${days > 0 ? ` (há ${plural(days, "dia", "dias")})` : ""}`,
    url ? `Site no ar: ${url}` : lead.site_id ? "Site: em produção (ainda não publicado)" : "Site: ainda não criei",
    lead.site_id && lead.site_name ? `Nome do site na FORGE: ${lead.site_name}` : null,
    lead.expected_cents ? `Valor combinado: ${brl(lead.expected_cents)}` : null,
    lead.stage === "perdido" && lead.lost_reason ? `Motivo de não ter fechado: ${lead.lost_reason}` : null,
  ].filter(Boolean);
  return `${tip.ask}\n\n${facts.join("\n")}\n\nQuero um texto que eu possa revisar e mandar. Tom de conversa, curto, sem emoji em excesso.`;
}
