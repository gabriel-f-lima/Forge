import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/content/LegalPage";
import { legal, legalRoutes } from "@/config/legal";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a FORGE coleta, usa, protege e exclui seus dados pessoais, conforme a LGPD.",
  alternates: { canonical: legalRoutes.privacy },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade" current={legalRoutes.privacy}>
      <h2>1. Quem somos</h2>
      <p>
        A FORGE (forgebuild.com.br) é operada por <strong>{legal.company}</strong>
        {legal.document && `, inscrita no CNPJ sob o nº ${legal.document}`}
        {legal.address && `, com sede em ${legal.address}`}. Para os fins da Lei Geral de Proteção de Dados (Lei nº 13.709/2018, &ldquo;LGPD&rdquo;),
        somos a controladora dos dados pessoais tratados na plataforma.
      </p>
      <p>
        {legal.dpo ? `Encarregado pelo tratamento de dados: ${legal.dpo} — ` : "Canal de atendimento sobre privacidade e dados pessoais: "}
        <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>.
      </p>

      <h2>2. Quais dados coletamos</h2>
      <p>Coletamos apenas o necessário para a plataforma funcionar:</p>
      <ul>
        <li>
          <strong>Conta:</strong> seu e-mail. Se você entrar com o Google, também recebemos o nome e o identificador da sua
          conta Google. Não usamos senhas.
        </li>
        <li>
          <strong>Assinatura:</strong> plano, situação do pagamento, data de renovação e os identificadores do cliente e da
          assinatura no nosso processador de pagamentos.
        </li>
        <li>
          <strong>Dados de pagamento:</strong> os dados do cartão são informados diretamente ao processador de pagamentos
          (Asaas). A FORGE não recebe nem armazena o número do cartão. CPF ou CNPJ, celular e endereço do titular, pedidos
          na contratação, vão direto para o Asaas (que exige esses dados para emitir a cobrança) e não ficam guardados na
          FORGE.
        </li>
        <li>
          <strong>Dados técnicos:</strong> endereço IP, data e hora de acesso, navegador e registros de segurança, gerados
          pelos provedores de hospedagem e autenticação.
        </li>
        <li>
          <strong>Prospecção:</strong> o local e o tipo de estabelecimento que você pesquisa. Os estabelecimentos encontrados
          vêm da TomTom e podem ser reaproveitados por até 30 dias em buscas iguais, sem registrar quem pesquisou. Sobre
          você, registramos apenas quantas buscas fez no mês, para controlar a cota do plano. Se você salvar uma busca,
          guardamos só o pedido (nome que demos a ela, tipo de estabelecimento, o texto do local e os pontos escolhidos no
          mapa), nunca os estabelecimentos encontrados; você apaga quando quiser e tudo sai junto com a conta.
        </li>
        <li>
          <strong>Sites:</strong> o conteúdo dos sites que você cria (textos, dados do estabelecimento que você informar e
          imagens enviadas ou geradas) fica salvo na sua conta. Sites publicados e as imagens usadas neles são públicos. As
          fotos enviadas são reduzidas no seu navegador e perdem os metadados (como a localização) antes do envio.
        </li>
        <li>
          <strong>Agente FORGE:</strong> as mensagens que você envia e as respostas, salvas na sua conta para você continuar
          a conversa, e a quantidade de mensagens do dia (para o limite do plano). Não cole senhas, chaves ou dados de cartão.
        </li>
        <li>
          <strong>Laboratórios:</strong> as instruções e mensagens que você testa, as respostas da IA, o resultado da correção,
          os experimentos concluídos e a quantidade de chamadas do dia (para o limite do plano). Não cole dados pessoais de
          clientes, senhas ou chaves.
        </li>
        <li>
          <strong>Cobranças (só se você conectar o seu Asaas):</strong> a chave de API (guardada cifrada; só os 4 últimos
          caracteres aparecem para você reconhecer), o nome da conta Asaas e o token do webhook (cifrado). Das cobranças que
          você cria: nome e WhatsApp do cliente, descrição, valor, vencimento, forma de pagamento, situação, link de pagamento
          e o site vinculado. O CPF ou CNPJ e o e-mail do cliente vão direto para o Asaas e não ficam guardados aqui. Pelos
          avisos do Asaas, guardamos também valor, datas, situação e descrição das outras vendas da sua conta, para o
          gráfico. Se você lançar vendas feitas fora do Asaas ou o custo de uma venda, guardamos esses valores, a data, a
          descrição e o nome do cliente que você informar. No modo “só acompanhar”, nenhuma chave é guardada. Se você ligar os
          avisos no celular, guardamos o endereço e as chaves públicas que o seu navegador cria para receber os avisos (você
          desliga quando quiser). O resumo do mês feito pela IA recebe só números (totais, quantidades e médias), nunca nomes,
          telefones ou descrições. Sobre os dados dos seus clientes, você é o controlador e a FORGE atua como operadora.
        </li>
        <li>
          <strong>Funil de clientes:</strong> o que você digita sobre cada cliente (nome da empresa, pessoa de contato,
          WhatsApp, ramo, bairro ou cidade, valor previsto), as tarefas, as notas e o histórico do cartão (mudanças de etapa,
          site publicado, cobranças pagas). Nada vem da Prospecção. O lembrete para a agenda é um arquivo gerado no seu
          aparelho. Sobre os dados dos seus clientes, você é o controlador e a FORGE atua como operadora; apagar o cartão
          apaga as tarefas, as notas e o histórico dele.
        </li>
        <li>
          <strong>Configurações:</strong> o nome de exibição que você escolher (nunca usamos o e-mail no lugar do nome), as
          escolhas de avisos no celular e as 20 últimas entradas na conta, com o navegador e só o começo do endereço IP (por
          exemplo, 189.45.x.x), para você reconhecer onde sua conta foi aberta.
        </li>
        <li>
          <strong>Vitrine (opcional, desligada no começo):</strong> o endereço, a apresentação, a cidade e o WhatsApp que você
          escolher mostrar. Ligada, a página é pública e mostra o seu nome de exibição e os sites no ar que você marcar; nunca
          o e-mail. Desligar tira a página do ar na hora.
        </li>
        <li>
          <strong>Suporte:</strong> o assunto e a mensagem que você envia e a resposta da equipe. Se você deixar marcado,
          também a tela em que estava (só o caminho, como /funil) e um resumo do navegador e do tamanho da tela.
        </li>
        <li>
          <strong>Arrependimento:</strong> quando você desiste em até 7 dias, registramos o pedido, os pagamentos estornados e
          a data.
        </li>
        <li>
          <strong>Colaboração:</strong> se você convidar alguém para editar um site, guardamos o e-mail convidado. Quem tem
          acesso ao site vê os e-mails do dono e dos colaboradores.
        </li>
        <li>
          <strong>Origem da conta:</strong> se a conta foi criada pelo link de um afiliado, registramos qual afiliado indicou;
          caso contrário, a conta fica marcada como origem direta. O afiliado vê apenas números (cadastros, planos e
          assinaturas ativas ou canceladas), nunca o seu nome, e-mail ou outros dados.
        </li>
        <li>
          <strong>Programa de afiliados (só para quem se cadastra nele):</strong> nome completo do titular, telefone, e-mail,
          tipo e chave PIX, rede social e link do perfil, aceite dos termos, comissões, repasses e o registro das alterações
          desses dados. Usamos para pagar, enviar comprovantes e avisos e verificar a divulgação.
        </li>
        <li>
          <strong>No seu aparelho:</strong> favoritos, checklists, progresso nos guias e a última busca da prospecção (até
          você fazer outra, por no máximo 30 dias, e apagada ao sair da conta) ficam salvos apenas no armazenamento local do
          seu navegador e não são enviados para nós.
        </li>
      </ul>

      <h2>3. Para que usamos e com qual base legal</h2>
      <ul>
        <li>
          <strong>Criar e manter sua conta, autenticar seu acesso e prestar o serviço contratado</strong> — execução de
          contrato (art. 7º, V, da LGPD).
        </li>
        <li>
          <strong>Processar pagamentos e manter registros fiscais e contábeis</strong> — execução de contrato e cumprimento de
          obrigação legal (art. 7º, II e V).
        </li>
        <li>
          <strong>Pagar comissões do programa de afiliados e registrar a origem das contas</strong> — execução de contrato com
          o afiliado e cumprimento de obrigação legal (registros de pagamento).
        </li>
        <li>
          <strong>Enviar códigos de acesso e mensagens sobre sua conta e assinatura</strong> — execução de contrato.
        </li>
        <li>
          <strong>Prevenir fraudes, abusos e ataques e proteger a plataforma</strong> — legítimo interesse (art. 7º, IX) e
          garantia da prevenção à fraude e da segurança do titular (art. 11, II, g, quando aplicável).
        </li>
      </ul>
      <p>
        Não vendemos seus dados, não os usamos para publicidade e não usamos ferramentas de rastreamento de terceiros.{" "}
        <strong>Dentro da plataforma não há rastreador de anúncio</strong>: nenhum pixel ou script de redes sociais, Google Ads,
        TikTok ou similares.
      </p>

      <h2>4. Com quem compartilhamos</h2>
      <p>Seus dados são tratados por fornecedores que atuam em nosso nome (operadores), apenas para as finalidades acima:</p>
      <ul>
        <li><strong>Supabase</strong> — autenticação e banco de dados.</li>
        <li><strong>Cloudflare</strong> — hospedagem, entrega do site e proteção contra ataques.</li>
        <li><strong>Resend</strong> — envio dos e-mails com códigos de acesso.</li>
        <li>
          <strong>Asaas</strong> — processamento de pagamentos e assinaturas. Se você conectar a sua conta em Cobranças, a
          FORGE usa a sua chave para criar clientes, cobranças, assinaturas e um webhook na sua conta Asaas, e informa o e-mail
          da sua conta FORGE como contato desse webhook. O dinheiro vai do cliente direto para a sua conta Asaas.
        </li>
        <li>
          <strong>ViaCEP</strong> — consulta de endereço pelo CEP no pagamento com cartão. Recebe só o CEP, sem dados da sua
          conta.
        </li>
        <li><strong>Google</strong> — somente se você escolher entrar com sua conta Google.</li>
        <li>
          <strong>Cloudflare Turnstile</strong> — verificação contra robôs na tela de entrar. A Cloudflare analisa sinais do
          navegador e o endereço IP para confirmar que é uma pessoa; não recebe o seu e-mail.
        </li>
        <li>
          <strong>TomTom</strong> — busca de estabelecimentos na prospecção. Recebe só o local e o tipo pesquisados, sem dados
          da sua conta.
        </li>
        <li>
          <strong>Anthropic</strong> — textos gerados com IA nos sites e respostas do Agente FORGE. Nos sites, recebe só o nome e
          o tipo do estabelecimento e as notas de estilo que você escrever. No Agente, recebe as mensagens da conversa, o
          primeiro nome do seu perfil (se houver), o plano, os nomes e tipos dos seus sites e, quando o Agente precisa para
          responder, os textos de um site seu; nunca o seu e-mail nem os contatos do estabelecimento. Nos Laboratórios, recebe
          só as instruções e mensagens que você escrever para testar (e as mensagens de exemplo dos experimentos).
        </li>
        <li>
          <strong>OpenAI</strong> — imagens geradas com IA nos sites. Recebe só a descrição da imagem, sem dados da sua conta.
        </li>
      </ul>
      <p>
        Também podemos compartilhar dados quando exigido por lei, por ordem judicial ou para defender nossos direitos em
        processo judicial, administrativo ou arbitral.
      </p>

      <h2>5. Transferência internacional</h2>
      <p>
        Alguns desses fornecedores podem armazenar ou processar dados fora do Brasil. Nesses casos, a transferência ocorre
        para a execução do contrato com você e com fornecedores que adotam garantias de proteção compatíveis com a LGPD
        (art. 33).
      </p>

      <h2>6. Por quanto tempo guardamos</h2>
      <ul>
        <li><strong>Dados da conta:</strong> enquanto a conta existir.</li>
        <li><strong>Sites e imagens:</strong> até você apagar o site, a imagem ou a conta.</li>
        <li>
          <strong>Conversas com o Agente FORGE:</strong> até você apagar a conversa ou a conta; conversas sem uso há 180 dias
          são apagadas automaticamente. Cada conta guarda até 100 conversas (as mais antigas saem primeiro).
        </li>
        <li>
          <strong>Testes dos Laboratórios:</strong> apagados automaticamente 60 dias depois; o registro dos experimentos
          concluídos fica até você apagar a conta.
        </li>
        <li>
          <strong>Cobranças:</strong> até você desconectar o Asaas (o que apaga a chave e o histórico guardado na FORGE) ou
          apagar a conta. As cobranças continuam na sua conta Asaas.
        </li>
        <li>
          <strong>Entradas na conta:</strong> só as 20 últimas; as mais antigas saem sozinhas. <strong>Pedidos de suporte:</strong>{" "}
          até você apagar a conta.
        </li>
        <li>
          <strong>Exclusão da conta:</strong> ao pedir a exclusão, a conta é desativada imediatamente e apagada de forma
          definitiva após 15 dias. Se você entrar novamente nesse período, a exclusão é cancelada.
        </li>
        <li>
          <strong>Registros de pagamento:</strong> pelo prazo exigido pela legislação fiscal e contábil, mesmo após a
          exclusão da conta. Isso inclui comissões e repasses do programa de afiliados, com o nome e a chave PIX usados em cada
          repasse.
        </li>
        <li>
          <strong>Registros de acesso:</strong> pelo prazo de 6 meses previsto no Marco Civil da Internet (Lei nº
          12.965/2014, art. 15) ou pelo período de retenção dos provedores, o que for maior quando exigido.
        </li>
      </ul>

      <h2>7. Cookies e armazenamento local</h2>
      <p>
        Usamos apenas cookies essenciais: os que mantêm você conectado, os que protegem o login e, quando você chega pelo
        link de um afiliado, um cookie de até 30 dias que guarda só o tópico do link, para registrar a indicação ao criar a
        conta. Eles são inacessíveis a
        scripts da página e não servem para rastreamento ou publicidade. O armazenamento local do navegador guarda
        favoritos, checklists e progresso; você pode apagá-lo a qualquer momento nas configurações do navegador.
      </p>

      <h2>8. Como protegemos</h2>
      <p>
        O acesso é feito sem senha (código de uso único ou conta Google), a comunicação é sempre criptografada (HTTPS), os
        tokens de sessão não ficam acessíveis ao JavaScript da página e o banco de dados aplica regras de acesso por usuário:
        cada pessoa só consegue ler os próprios dados. Nenhum sistema é totalmente imune a incidentes; se algum ocorrer e
        puder causar risco relevante, comunicaremos você e a Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>9. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode, a qualquer momento:</p>
      <ul>
        <li>
          confirmar se tratamos seus dados e acessá-los: em <Link href="/configuracoes/privacidade">Configurações → Privacidade</Link>,
          “Baixar meus dados” gera na hora um arquivo com tudo o que guardamos sobre você (sem chaves e segredos);
        </li>
        <li>corrigir dados incompletos, inexatos ou desatualizados;</li>
        <li>pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários ou tratados em desconformidade;</li>
        <li>pedir a portabilidade dos seus dados;</li>
        <li>saber com quem compartilhamos seus dados;</li>
        <li>excluir sua conta, diretamente na página <Link href="/configuracoes/privacidade">Configurações → Privacidade</Link>.</li>
      </ul>
      <p>
        Para os demais pedidos, escreva para <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>. Respondemos em
        até 15 dias. Você também pode apresentar reclamação à ANPD.
      </p>

      <h2>10. Menores de idade</h2>
      <p>
        A FORGE é destinada a maiores de 18 anos. Menores só podem usar a plataforma com autorização e acompanhamento dos
        pais ou responsáveis legais.
      </p>

      <h2>11. Mudanças nesta política</h2>
      <p>
        Podemos atualizar esta política. Mudanças relevantes serão avisadas por e-mail ou na plataforma antes de entrarem
        em vigor. A data no topo indica a última atualização.
      </p>
    </LegalPage>
  );
}
