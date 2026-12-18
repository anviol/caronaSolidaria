import type { Metadata } from "next";

export const metadata: Metadata = { title: "Política de Privacidade · Carona Fundep" };

const CONTATO = "andrev.adm@gmail.com";
const ATUALIZADA = "17/12/2026";

export default function Page() {
  return (<article style={{ maxWidth: 720, margin: "0 auto" }}>
    <h1>Política de Privacidade</h1>
    <p className="sub">Última atualização: {ATUALIZADA}</p>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Quem é o responsável</h2>
      <p>O Carona Fundep (caronas-fundep.vercel.app) é um <b>projeto pessoal e voluntário de André Vinícius de Oliveira</b>, criado para ajudar quem precisa ir e voltar da Fundep durante a greve de ônibus.
        <b> Não tem vínculo oficial com a Fundep.</b> O nome só indica o destino das caronas. O responsável pelos dados (controlador, na LGPD) é André Vinícius de Oliveira.</p>
      <p>Contato para qualquer assunto de privacidade: <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Quais dados guardamos</h2>
      <ul>
        <li><b>Cadastro:</b> nome, e-mail, telefone/WhatsApp e senha (guardada só em forma criptografada, que ninguém consegue ler).</li>
        <li><b>Login com Google ou Microsoft:</b> nome, e-mail e um código que identifica a sua conta. Não recebemos sua senha do Google ou da Microsoft nem acessamos seus contatos, arquivos ou e-mails.</li>
        <li><b>Uso do app:</b> bairros que você cadastra, caronas oferecidas, pedidos de carona, candidaturas e confirmações.</li>
        <li><b>Registros de acesso:</b> data e hora, ação feita (por exemplo, entrar, oferecer carona) e endereço IP.</li>
      </ul>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Para que usamos</h2>
      <ul>
        <li>Combinar caronas: mostrar ofertas e pedidos e encontrar rotas compatíveis.</li>
        <li>Seu telefone só aparece para a outra pessoa <b>depois que o motorista confirma</b> a carona.</li>
        <li>Manter o app seguro (por exemplo, identificar tentativas de acesso indevido).</li>
        <li>Gerar estatísticas gerais do projeto, <b>sem identificar ninguém</b>.</li>
      </ul>
      <p>Base legal (LGPD): o seu consentimento, dado no cadastro (art. 7º, I), e, para os registros de acesso e segurança, o legítimo interesse (art. 7º, IX).
        Não vendemos dados e não usamos para publicidade.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Com quem os dados são compartilhados</h2>
      <ul>
        <li><b>Vercel:</b> hospedagem do site e armazenamento dos dados (armazenamento privado na região de São Paulo; o processamento pode passar por servidores fora do Brasil).</li>
        <li><b>Google e Microsoft:</b> só para fazer o login, quando você escolhe essa opção.</li>
        <li><b>Outros usuários:</b> veem seu nome e bairros nas caronas; o telefone, só com carona confirmada.</li>
      </ul>
      <p>Não compartilhamos com mais ninguém, inclusive com a Fundep, salvo obrigação legal ou ordem judicial.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Cookies</h2>
      <p>Usamos só cookies necessários: um para manter você conectado e outros temporários durante o login com Google ou Microsoft.
        A preferência de tema (claro/escuro) fica no seu navegador. Não há cookies de propaganda nem de rastreamento.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Por quanto tempo guardamos</h2>
      <p>Os dados ficam guardados <b>enquanto a sua conta existir</b>. Quando você pedir a exclusão, apagamos sua conta, suas caronas, pedidos e registros de acesso em até 15 dias.
        Só mantemos o que a lei obrigar.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Seus direitos (LGPD, art. 18)</h2>
      <p>Você pode, a qualquer momento:</p>
      <ul>
        <li>confirmar se tratamos seus dados e pedir uma cópia deles;</li>
        <li>corrigir dados (nome e telefone você mesmo altera em &quot;Conta&quot;);</li>
        <li>pedir a anonimização, o bloqueio ou a <b>exclusão</b> dos dados;</li>
        <li>pedir a portabilidade dos dados;</li>
        <li>saber com quem os dados são compartilhados;</li>
        <li>retirar o consentimento (isso encerra sua conta, porque sem os dados não é possível combinar caronas).</li>
      </ul>
      <p><b>Como pedir:</b> mande um e-mail para <a href={`mailto:${CONTATO}?subject=Carona%20Fundep%20-%20dados%20pessoais`}>{CONTATO}</a> a partir do e-mail cadastrado, dizendo o que deseja.
        Respondemos em até 15 dias. Se não ficar satisfeito, você pode reclamar à ANPD (Autoridade Nacional de Proteção de Dados).</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Segurança</h2>
      <p>O site usa conexão criptografada (HTTPS), as senhas são guardadas com criptografia forte e os dados ficam em armazenamento privado, acessível só pelo app e pelo responsável.</p>
    </div>

    <div className="card">
      <h2 style={{ marginTop: 0 }}>Mudanças nesta política</h2>
      <p>Se esta política mudar, a data no topo será atualizada. Mudanças importantes serão avisadas no próprio app.</p>
    </div>
  </article>);
}
