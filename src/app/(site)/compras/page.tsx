import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/content/LegalPage";
import { legal, legalRoutes } from "@/config/legal";
import { routes } from "@/config/site";

export const metadata: Metadata = {
  title: "Compras e reembolso",
  description: "Como funcionam os planos da FORGE: cobrança, renovação, cancelamento, direito de arrependimento e reembolso.",
  alternates: { canonical: legalRoutes.purchases },
};

export default function PurchasesPage() {
  return (
    <LegalPage title="Termos de compra e reembolso" current={legalRoutes.purchases}>
      <h2>1. Planos</h2>
      <p>
        Os planos, os pacotes de hospedagem de sites, seus recursos, limites de uso e preços estão na página{" "}
        <Link href={routes.plans}>Planos</Link>. O preço cobrado é sempre o exibido no momento da contratação. A hospedagem é
        contratada à parte dos planos Explorer, Builder e Forge.
      </p>
      <p>
        <strong>Planos só de prospecção:</strong> o Prospecção Básico e o Prospecção Avançado dão acesso apenas à Prospecção (com
        os links de WhatsApp de cada empresa). Eles não incluem os recursos com IA (sites, fotos, Agente e Laboratórios), nem o
        Funil e as Cobranças. Para usar esses recursos, troque para o Explorer, o Builder ou o Forge.
      </p>
      <p>
        <strong>Desconto no primeiro pagamento:</strong> quando a página de Planos anunciar um valor de entrada (por exemplo,
        Forge por R$ 299,90 no 1º pagamento), o desconto vale só para a primeira cobrança. A partir da segunda, a assinatura
        é cobrada pelo valor mensal cheio informado junto da oferta (no Forge, R$ 399,90/mês).
      </p>

      <h2>2. Pagamento e renovação</h2>
      <ul>
        <li>
          As assinaturas são mensais e pagas com cartão de crédito ou Pix, processadas pelo Asaas. Você paga na página segura
          do Asaas: a FORGE não recebe nem guarda os dados do seu cartão.
        </li>
        <li>
          <strong>Cartão de crédito:</strong> a renovação é automática. A cobrança se repete a cada mês, na mesma data da
          contratação, até você cancelar.
        </li>
        <li>
          <strong>Pix:</strong> todo mês o Asaas envia uma nova cobrança Pix para o seu e-mail. A assinatura só continua se
          ela for paga.
        </li>
        <li>
          Cada pagamento confirmado libera o acesso por 1 mês. O acesso vale até o fim exato do período pago: se a próxima
          cobrança não for paga até lá, os recursos do plano param de funcionar na hora e voltam assim que o pagamento for
          confirmado. Se um pagamento no cartão falhar, o Asaas faz novas tentativas e avisa você.
        </li>
        <li>
          Os sites publicados continuam no ar por mais 7 dias depois do fim do período pago. Passado esse prazo sem
          pagamento, saem do ar (continuam salvos na sua conta).
        </li>
      </ul>

      <h2>3. Direito de arrependimento: 7 dias</h2>
      <p>
        Você pode desistir da contratação em até <strong>7 dias corridos</strong> a partir do primeiro pagamento, sem precisar
        justificar, e recebe <strong>100% do valor de volta</strong> (art. 49 do Código de Defesa do Consumidor).
      </p>
      <ul>
        <li>
          Para pedir, use o botão em <strong>Configurações → Plano</strong>, que aparece enquanto o prazo estiver aberto. Se
          preferir, escreva para <a href={`mailto:${legal.contactEmail}`}>{legal.contactEmail}</a> com o e-mail da sua conta,
          dentro do prazo.
        </li>
        <li>
          No cartão, o estorno volta no mesmo cartão; o prazo para aparecer na fatura depende da operadora e pode levar até
          duas faturas. No Pix, o valor volta para a conta que pagou.
        </li>
        <li>
          Pelo painel, o arrependimento pode ser usado uma vez a cada 12 meses. Fora disso, fale com o suporte: o direito
          continua garantido.
        </li>
        <li>Ao desistir, o plano é encerrado e sua conta volta ao acesso gratuito.</li>
      </ul>

      <h2>4. Cancelamento após 7 dias</h2>
      <ul>
        <li>Você pode cancelar a qualquer momento, sem multa nem fidelidade, em Configurações → Plano → Cancelar renovação.</li>
        <li>
          O cancelamento interrompe as próximas cobranças. Você continua com acesso ao plano até o fim do período já pago.
        </li>
        <li>Não há reembolso proporcional dos dias restantes do período em curso, salvo nos casos do item 5.</li>
      </ul>

      <h2>5. Quando também reembolsamos</h2>
      <ul>
        <li>cobranças em duplicidade ou em valor diferente do contratado;</li>
        <li>cobranças feitas após o cancelamento;</li>
        <li>
          indisponibilidade da plataforma por responsabilidade nossa que impeça o uso do plano por período relevante — nesse
          caso, reembolsamos proporcionalmente o tempo afetado.
        </li>
      </ul>

      <h2>6. Mudança de preço</h2>
      <p>
        Se o preço de um plano mudar, avisaremos com pelo menos 30 dias de antecedência. O novo valor vale a partir da
        renovação seguinte ao aviso, e você pode cancelar antes dela sem custo.
      </p>

      <h2>7. Limites de uso</h2>
      <p>
        Recursos com inteligência artificial e a prospecção têm limites mensais por plano, informados na página de planos.
        Na prospecção, cada busca usa uma ou mais requisições, conforme a densidade da área, e você é avisado antes de
        gastar mais que o normal. Limites não
        usados não se acumulam para o mês seguinte. O uso abusivo ou automatizado para contornar limites pode levar à
        suspensão do recurso, conforme os <Link href={legalRoutes.terms}>Termos de uso</Link>.
      </p>

      <h2>8. Hospedagem de sites e uso justo</h2>
      <ul>
        <li>
          Cada site no ar fica em <code>forgebuild.com.br/sites/endereço</code>. Os planos Explorer e Builder não incluem sites no ar; o
          plano Forge inclui 2. Para ter mais sites no ar, contrate um pacote de hospedagem (1, 3 ou 10 sites).
        </li>
        <li>
          Se a hospedagem for cancelada ou deixar de ser paga, os sites que passarem do limite saem do ar (os mais novos
          primeiro). Os sites continuam salvos na sua conta e voltam ao ar quando houver vaga.
        </li>
        <li>
          Não há limite fixo de visitas. A hospedagem é para sites de negócios com tráfego normal (uso justo): se um site tiver
          tráfego muito acima do comum, ou for alvo de abuso ou de robôs, podemos limitar o acesso para proteger a plataforma e
          entraremos em contato para combinar a melhor opção.
        </li>
        <li>Também é possível baixar o site e hospedar por conta própria; nesse caso, a hospedagem e o suporte ficam com você.</li>
      </ul>

      <h2>9. Exclusão da conta</h2>
      <p>
        Para excluir a conta, é preciso cancelar antes a assinatura ativa — assim nenhuma cobrança continua depois da
        exclusão.
      </p>

      <h2>10. Contato</h2>
      <p>
        Dúvidas sobre cobranças, cancelamento ou reembolso: <a href={`mailto:${legal.contactEmail}`}>{legal.contactEmail}</a>.
      </p>
    </LegalPage>
  );
}
