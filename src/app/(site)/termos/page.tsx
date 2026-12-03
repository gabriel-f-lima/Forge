import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/content/LegalPage";
import { legal, legalRoutes } from "@/config/legal";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "Regras de uso da plataforma FORGE: conta, conteúdo, inteligência artificial, responsabilidades e encerramento.",
  alternates: { canonical: legalRoutes.terms },
};

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" current={legalRoutes.terms}>
      <h2>1. Aceitação</h2>
      <p>
        Estes termos regem o uso da FORGE (forgebuild.com.br), operada por <strong>{legal.company}</strong>
        {legal.document && `, inscrita no CNPJ sob o nº ${legal.document}`}. Ao criar uma conta ou usar a plataforma, você concorda com estes termos, com a{" "}
        <Link href={legalRoutes.privacy}>Política de privacidade</Link> e, se contratar um plano, com os{" "}
        <Link href={legalRoutes.purchases}>Termos de compra e reembolso</Link>.
      </p>

      <h2>2. O que é a FORGE</h2>
      <p>
        A FORGE reúne conteúdo, ferramentas e recursos com inteligência artificial para ajudar você a construir produtos,
        serviços e projetos digitais. Algumas áreas estão em construção ou em versão beta e podem mudar, ganhar ou perder
        funcionalidades ao longo do tempo.
      </p>

      <h2>3. Sua conta</h2>
      <ul>
        <li>O acesso é feito por código enviado ao seu e-mail ou pela sua conta Google. Não há senha.</li>
        <li>A conta é pessoal e intransferível. Você é responsável pelo acesso ao e-mail e à conta Google usados no login.</li>
        <li>Mantenha seus dados corretos e avise-nos se suspeitar de uso indevido da sua conta.</li>
        <li>É preciso ter 18 anos ou mais, ou autorização dos pais ou responsáveis.</li>
      </ul>

      <h2>4. Uso permitido</h2>
      <p>Você concorda em não:</p>
      <ul>
        <li>usar a plataforma para atividades ilegais, fraudulentas ou que violem direitos de terceiros;</li>
        <li>tentar acessar contas, dados ou áreas sem autorização, ou contornar limites de uso e de plano;</li>
        <li>atacar, sobrecarregar ou interferir no funcionamento da plataforma, inclusive com robôs ou coleta automatizada;</li>
        <li>copiar, revender ou redistribuir o conteúdo da Biblioteca como se fosse seu ou como produto concorrente;</li>
        <li>usar os recursos de IA para gerar spam, malware, conteúdo enganoso ou que viole a lei.</li>
      </ul>

      <h2>5. Conteúdo da FORGE e seu conteúdo</h2>
      <ul>
        <li>
          A plataforma, a marca, o design e o conteúdo da Biblioteca pertencem à FORGE. Você pode usar o que aprender e os
          trechos de código dos guias nos seus próprios projetos, pessoais ou comerciais.
        </li>
        <li>
          O que você cria ou envia continua sendo seu. Você nos autoriza a processar esse conteúdo apenas para prestar o
          serviço.
        </li>
      </ul>

      <h2>6. Inteligência artificial</h2>
      <p>
        Os recursos de IA geram respostas automaticamente e podem conter erros, imprecisões ou resultados inadequados.
        Revise tudo antes de usar, publicar ou tomar decisões com base nesses resultados — especialmente em temas jurídicos,
        financeiros, de saúde ou de segurança. Você é responsável pelo uso que faz do conteúdo gerado.
      </p>

      <h2>7. Prospecção</h2>
      <p>
        Os dados de estabelecimentos da prospecção são fornecidos pela TomTom (©TomTom, ©OpenStreetMap) e podem estar
        incompletos ou desatualizados. Ao usar a prospecção, você também concorda com os{" "}
        <a href="https://www.tomtom.com/en-gb/legal/third-party-product-terms/" target="_blank" rel="noopener noreferrer">
          termos de produtos de terceiros da TomTom
        </a>
        .
      </p>
      <ul>
        <li>
          Os resultados são exibidos no momento da busca. Buscas iguais (mesmo tipo e mesma área) podem ser
          reaproveitadas por até 30 dias, sem registrar quem pesquisou.
        </li>
        <li>É proibido usar a prospecção para montar, vender ou redistribuir bases de dados.</li>
        <li>
          Você é responsável por como aborda as empresas encontradas: respeite a LGPD, não envie mensagens em massa não
          solicitadas e atenda a quem pedir para não ser mais contatado.
        </li>
      </ul>

      <h2>8. Sites</h2>
      <p>
        Com o editor você cria, edita e publica sites em <code>forgebuild.com.br/sites/endereço</code>. Sites publicados são
        públicos.
      </p>
      <ul>
        <li>
          Você é responsável pelo conteúdo dos sites que cria e publica: textos, imagens e dados de contato. Use apenas
          imagens, marcas e textos que você tem direito de usar.
        </li>
        <li>
          Ao começar um site a partir da prospecção, só o nome do estabelecimento é usado. Telefone, endereço, horários e
          preços devem ser confirmados por você com o responsável antes de publicar; a publicação só é liberada depois dessa
          confirmação.
        </li>
        <li>
          Textos e imagens gerados por IA podem conter erros: revise antes de publicar. É proibido publicar depoimentos,
          avaliações, preços ou dados inventados.
        </li>
        <li>
          É proibido publicar conteúdo ilegal, enganoso, que imite outra empresa ou pessoa, que colete senhas ou dados de
          pagamento ou que viole direitos de terceiros. A FORGE pode tirar do ar, sem aviso prévio, qualquer site que viole
          estes termos ou receba denúncia procedente.
        </li>
        <li>
          Colaboradores convidados podem editar o site; só o dono publica, apaga e convida. Os limites de sites e imagens
          dependem do plano, e a quantidade de sites no ar depende do plano e do pacote de hospedagem (veja os{" "}
          <Link href={legalRoutes.purchases}>Termos de compra</Link>, inclusive a regra de uso justo).
        </li>
      </ul>

      <h2>9. Cobranças com o seu Asaas</h2>
      <p>
        Nos planos pagos, a área Cobranças conecta a <strong>sua própria conta Asaas</strong>, por meio de uma chave de API
        que você gera, para criar cobranças e assinaturas para os seus clientes e acompanhar as vendas.
      </p>
      <ul>
        <li>
          A FORGE não é instituição de pagamento e não recebe, não guarda nem repassa dinheiro: o cliente paga direto ao Asaas
          e o valor cai na sua conta. Taxas, prazos, estornos, contestações e a aprovação da conta seguem o seu contrato com o
          Asaas.
        </li>
        <li>
          Gere a chave <strong>sem a permissão de saque</strong>. A FORGE usa a chave só para criar e consultar clientes,
          cobranças, assinaturas e o webhook de avisos; ela fica guardada cifrada. Você pode desconectar a qualquer momento e
          apagar a chave no Asaas.
        </li>
        <li>
          Você é responsável pelo que cobra, pelo relacionamento com os seus clientes (inclusive notas fiscais) e por ter o
          direito de usar os dados deles na cobrança. Em relação a esses dados, você é o controlador e a FORGE atua como
          operadora, só para prestar este serviço.
        </li>
        <li>
          Os números de vendas dependem da API e dos avisos do Asaas e podem atrasar. Em caso de diferença, vale o que está no
          Asaas.
        </li>
      </ul>

      <h2>10. Planos e pagamentos</h2>
      <p>
        Recursos pagos, preços, renovação, cancelamento e reembolso seguem os{" "}
        <Link href={legalRoutes.purchases}>Termos de compra e reembolso</Link>.
      </p>
      <p>
        Quem divulga a FORGE em troca de comissão participa do programa de afiliados, com regras próprias de pagamento,
        divulgação e penalidades, nos <Link href={legalRoutes.affiliates}>Termos do programa de afiliados</Link>.
      </p>

      <h2>11. Disponibilidade</h2>
      <p>
        Trabalhamos para manter a FORGE estável e segura, mas ela pode passar por manutenções, falhas ou interrupções.
        Avisaremos com antecedência sobre manutenções programadas sempre que possível.
      </p>

      <h2>12. Responsabilidade</h2>
      <p>
        Na extensão permitida pela lei, a FORGE não responde por danos indiretos decorrentes do uso que você faz dos
        conteúdos e dos resultados gerados, nem por serviços de terceiros que você decidir usar. Nada nestes termos limita
        os direitos garantidos pelo Código de Defesa do Consumidor.
      </p>

      <h2>13. Suspensão e encerramento</h2>
      <ul>
        <li>
          Podemos suspender ou encerrar contas que violem estes termos, com aviso prévio sempre que a situação permitir.
        </li>
        <li>
          Você pode excluir sua conta a qualquer momento na página <Link href="/configuracoes/privacidade">Configurações → Privacidade</Link>. A conta fica
          desativada por 15 dias e depois é apagada; entrar novamente nesse período cancela a exclusão. Se houver assinatura
          ativa, é preciso cancelá-la antes.
        </li>
      </ul>

      <h2>14. Mudanças nos termos</h2>
      <p>
        Podemos atualizar estes termos. Mudanças relevantes serão avisadas por e-mail ou na plataforma antes de entrarem em
        vigor. Se você não concordar, pode cancelar e excluir sua conta.
      </p>

      <h2>15. Lei aplicável e contato</h2>
      <p>
        Estes termos seguem a legislação brasileira. Fica eleito o foro do domicílio do consumidor. Dúvidas:{" "}
        <a href={`mailto:${legal.contactEmail}`}>{legal.contactEmail}</a>.
      </p>
    </LegalPage>
  );
}
