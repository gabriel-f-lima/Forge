import Link from "next/link";
import { legalRoutes } from "@/config/legal";

/** Perguntas frequentes do Suporte: respostas fiéis às regras do produto e dos termos. */
export const SUPPORT_FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: "Como cancelo a renovação?",
    a: (
      <>
        Em <Link href="/configuracoes/plano">Configurações → Plano</Link>, toque em “Cancelar renovação”. Não há multa nem fidelidade, e o acesso continua até o fim do
        período já pago.
      </>
    ),
  },
  {
    q: "Posso desistir e receber o dinheiro de volta?",
    a: "Sim, em até 7 dias corridos do primeiro pagamento, sem justificar. O botão aparece em Configurações → Plano enquanto o prazo estiver aberto. Devolvemos 100%: no cartão, o valor volta na fatura; no Pix, para a conta que pagou.",
  },
  {
    q: "Onde vejo meus recibos?",
    a: "Em Configurações → Plano, na lista de pagamentos. “Ver recibo” abre o comprovante emitido pelo Asaas, que processa os pagamentos da FORGE.",
  },
  {
    q: "Meu limite de prospecção acabou. E agora?",
    a: "A cota é mensal e volta no dia 1. No plano Forge, o limite é de 300 requisições por mês. O uso de agora aparece em Configurações → Plano.",
  },
  {
    q: "Quem cobra o meu cliente: eu ou a FORGE?",
    a: "Você. Nas Cobranças, a FORGE usa a sua conta do Asaas: o dinheiro cai direto para você. A FORGE não fica com nenhuma parte do que seu cliente paga.",
  },
  {
    q: "Como os avisos no celular funcionam?",
    a: "Ligue em Configurações → Notificações (ou nas Cobranças). O aviso chega quando um cliente paga e, se você quiser, quando uma cobrança vence. No iPhone, instale o site na tela inicial primeiro (iOS 16.4 ou mais novo).",
  },
  {
    q: "A FORGE vende ou usa meus dados para anúncios?",
    a: (
      <>
        Não. Dentro da plataforma não há rastreador de anúncio, e seus dados não são vendidos nem usados para publicidade. Veja a{" "}
        <Link href={legalRoutes.privacy}>política de privacidade</Link>.
      </>
    ),
  },
  {
    q: "Como excluo minha conta?",
    a: "Em Configurações → Privacidade. Antes, cancele a assinatura. A conta fica desativada na hora e é apagada em 15 dias; se você entrar de novo nesse prazo, a exclusão é cancelada.",
  },
];
