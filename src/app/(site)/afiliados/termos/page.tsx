import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/content/LegalPage";
import { legal, legalRoutes } from "@/config/legal";
import { AFFILIATE_TERMS_VERSION } from "@/features/affiliates/config";

export const metadata: Metadata = {
  title: "Termos do programa de afiliados",
  description: "Regras do programa de afiliados da FORGE: comissões, pagamentos, divulgação permitida, proibições e penalidades.",
  alternates: { canonical: legalRoutes.affiliates },
};

export default function AffiliateTermsPage() {
  return (
    <LegalPage title="Programa de afiliados" current={legalRoutes.affiliates}>
      <p>
        Versão {AFFILIATE_TERMS_VERSION}. Estas regras valem para quem participa do programa de afiliados da FORGE, operada por{" "}
        <strong>{legal.company}</strong>, e completam os <Link href={legalRoutes.terms}>Termos de uso</Link> e a{" "}
        <Link href={legalRoutes.privacy}>Política de privacidade</Link>. Ao se cadastrar como afiliado, você declara que leu e aceita
        tudo abaixo.
      </p>

      <h2>1. Quem pode participar</h2>
      <ul>
        <li>Pessoas maiores de 18 anos, com conta ativa na FORGE e uma chave PIX em seu próprio nome.</li>
        <li>A participação é gratuita e não cria vínculo de emprego, sociedade ou representação com a FORGE.</li>
      </ul>

      <h2>2. Como as indicações são contadas</h2>
      <ul>
        <li>Você recebe um link no formato <code>forgebuild.com.br/r/seu-topico</code>.</li>
        <li>
          Uma conta conta como sua quando é <strong>criada pelo seu link</strong>, em até 30 dias depois do clique. Vale o último link
          clicado antes de criar a conta.
        </li>
        <li>Contas que já existiam não podem ser transferidas para um link. Indicar a si mesmo não gera comissão.</li>
      </ul>

      <h2>3. Comissões</h2>
      <ul>
        <li>
          A comissão é calculada sobre o <strong>lucro</strong> de cada mensalidade efetivamente recebida dos planos Explorer, Builder, Forge, Prospecção Básico e Prospecção Avançado,
          enquanto a assinatura do indicado estiver ativa.
        </li>
        <li>
          Lucro da mensalidade = valor líquido recebido (já descontadas as taxas do meio de pagamento) − custo de operação do plano
          (inteligência artificial e geração de imagens usadas por assinante) − parte dos custos fixos mensais da plataforma (banco de
          dados, servidores, mapas e ferramentas), dividida igualmente entre os clientes que pagaram um plano nos 31 dias anteriores ao
          pagamento.
        </li>
        <li>
          Os custos usados ficam registrados junto de cada comissão. Se o lucro de uma mensalidade for zero ou negativo, a comissão dela
          é zero. Mudanças nos custos valem só para pagamentos futuros.
        </li>
        <li>
          Porcentagem: <strong>30%</strong>; <strong>40%</strong> a partir de 3 assinaturas ativas no seu link;{" "}
          <strong>50%</strong> a partir de 10 assinaturas ativas. Conta o número de assinaturas ativas no momento de cada pagamento.
        </li>
        <li>A porcentagem fica registrada em cada pagamento. Subir ou descer de degrau não altera comissões já registradas.</li>
        <li>Valores em centavos, arredondados para baixo.</li>
        <li>Pacotes de hospedagem de sites e outros serviços avulsos não geram comissão: só as mensalidades dos planos Explorer, Builder, Forge, Prospecção Básico e Prospecção Avançado.</li>
      </ul>

      <h2>4. Carência, reembolsos e contestações</h2>
      <ul>
        <li>Cada comissão só fica disponível 7 dias depois do pagamento, prazo da garantia de reembolso.</li>
        <li>
          Se o cliente for reembolsado ou contestar a cobrança, a comissão é estornada. Se ela já tiver sido paga, o valor é descontado
          dos próximos repasses.
        </li>
      </ul>

      <h2>5. Pagamentos</h2>
      <ul>
        <li>
          Os repasses são feitos <strong>nos dias 1 e 15 de cada mês</strong>, por PIX, com tudo que ficou disponível até 00:00 do dia
          do repasse. Quando o dia não for útil, o pagamento pode ser feito até o dia útil seguinte.
        </li>
        <li>
          <strong>
            O pagamento só é confirmado se o nome completo cadastrado for exatamente igual ao do titular da conta bancária da chave
            PIX.
          </strong>{" "}
          Se o nome for diferente, o repasse fica retido até a correção dos dados.
        </li>
        <li>
          A chave PIX é informada por você. Pagamentos enviados para uma chave errada ou de terceiros informada por você não podem ser
          recuperados pela FORGE.
        </li>
        <li>O comprovante é enviado para o e-mail cadastrado, e os avisos de pagamento vão para o telefone cadastrado.</li>
        <li>Para trocar nome, chave PIX ou contatos, é preciso confirmar um código enviado ao e-mail da conta. Toda troca fica registrada.</li>
        <li>Você é responsável pelos tributos sobre os valores que recebe.</li>
      </ul>

      <h2>6. Como divulgar</h2>
      <ul>
        <li>Fale da FORGE com honestidade: o que ela é (uma plataforma de ferramentas com IA) e o que você realmente usou ou conhece.</li>
        <li>Deixe claro que o link é de afiliado (por exemplo, &quot;link de afiliado&quot; ou &quot;publi&quot;).</li>
        <li>Divulgue no perfil de rede social que você cadastrou; outros canais próprios também valem, desde que sigam estas regras.</li>
      </ul>

      <h2>7. É estritamente proibido</h2>
      <ul>
        <li>
          <strong>Uso indevido da marca e das imagens da FORGE</strong>: usar nome, logotipo, identidade visual, imagens, vídeos ou
          capturas de tela do site de forma que pareça perfil, página, anúncio ou comunicado oficial; criar perfis, páginas, grupos,
          domínios ou anúncios com o nome FORGE; se apresentar como funcionário, sócio ou representante oficial.
        </li>
        <li>
          <strong>Promessas de dinheiro</strong>: frases como &quot;dinheiro garantido&quot;, &quot;renda fácil&quot;, &quot;invista e
          saia da pobreza&quot;, &quot;fique rico&quot;, &quot;ganhe R$ X por dia&quot; ou qualquer promessa de resultado financeiro;
          prints de ganhos falsos ou manipulados; depoimentos inventados.
        </li>
        <li>Apresentar a FORGE como investimento, renda passiva garantida, pirâmide, esquema de ganhos ou curso de enriquecimento.</li>
        <li>Spam: mensagens em massa, listas compradas, envio em grupos sem permissão, comentários automáticos e robôs.</li>
        <li>Anúncios pagos em buscadores ou redes usando a marca FORGE como palavra-chave.</li>
        <li>
          Fraude: contas falsas, autoindicação, uso de cartões de terceiros, cadastros forçados, pagar ou recompensar pessoas para criar
          contas ou assinar, cliques ou cadastros artificiais.
        </li>
        <li>Conteúdo ilegal, enganoso, ofensivo, discriminatório ou que viole direitos de terceiros ou a LGPD.</li>
      </ul>

      <h2>8. Penalidades</h2>
      <p>
        Em caso de descumprimento, a FORGE pode, conforme a gravidade e sem aviso prévio nos casos graves: advertir; suspender a conta
        de afiliado e <strong>barrar os pagamentos</strong> durante a análise; <strong>cancelar a conta de afiliado e a conta na
        FORGE</strong>; anular as comissões geradas de forma irregular; reter repasses; cobrar valores pagos indevidamente; e tomar as
        medidas legais cabíveis.
      </p>

      <h2>9. Seus dados</h2>
      <p>
        Para pagar e falar com você, guardamos nome completo, telefone, e-mail, tipo e chave PIX e o link da sua rede social. Eles são
        usados só para o programa (pagamento, comprovante, avisos e verificação do perfil), ficam visíveis apenas para você e para a
        administração da FORGE e são guardados enquanto você for afiliado e, depois, pelo prazo exigido para registros de pagamento.
        Veja a <Link href={legalRoutes.privacy}>Política de privacidade</Link>. Os indicados aparecem no seu painel só como números,
        sem dados pessoais.
      </p>

      <h2>10. Mudanças e saída</h2>
      <ul>
        <li>
          A FORGE pode mudar estas regras e as porcentagens com aviso de 30 dias. Comissões já registradas mantêm a porcentagem da
          época.
        </li>
        <li>
          Você pode sair do programa quando quiser. O saldo disponível, sem pendências, é pago no repasse seguinte. Dúvidas:{" "}
          <a href={`mailto:${legal.contactEmail}`}>{legal.contactEmail}</a>.
        </li>
      </ul>
    </LegalPage>
  );
}
