> **Classificação: Pública** — pode ser usado e compartilhado livremente.

# CLAUDE.md — Carona Fundep

App de caronas para ir e voltar da Fundep (Belo Horizonte) durante a greve de ônibus. A interface é toda em **português (pt-BR)**.
Produção: https://caronas-fundep.vercel.app

## Stack
- Next.js 15.5 (App Router, Server Actions, React 19). **TypeScript 5.x**: o Next 15 não suporta TS 7.
- Persistência: **Postgres (Neon)** via `@neondatabase/serverless` (HTTP), em `lib/store.ts`.
  - Tabela única `docs (coll, id, data jsonb, updated_at)`, criada sozinha no primeiro acesso. Um JSON por entidade.
  - Coleções: `users`, `rides`, `demands`, `apps`, `logs`, `places`.
  - Sem `DATABASE_URL`, usa o Vercel Blob (`BLOB_READ_WRITE_TOKEN`, modo antigo); sem os dois, grava em `.data/` local.
  - Por que saiu do Blob: o plano Hobby dá 10 mil operações por mês e cada página lia todos os arquivos um a um; o store foi suspenso em 18/12/2026.
  - Migração dos dados antigos: automática na primeira leitura do banco (`ensureMigrated` em `lib/migrate.ts`, chamada pelos getters de `lib/data.ts` e por `currentUser`), marcada em `meta/migracao-blob`. O botão "Trazer dados antigos" em `/admin` repete a cópia se precisar. Só grava o que falta; une contas pelo e-mail.
  - Limitação: não há transações (corrida em ler-modificar-gravar).
- CSS próprio em `app/globals.css`, mobile-first.
  - No celular (≤ 600px) o menu vira abas fixas embaixo (`components/TabBar.tsx`); Sair e Admin ficam em `/conta`. Alvos de toque ≥ 44px.
  - Tema claro/escuro via `data-theme` no `<html>`, `prefers-color-scheme` e localStorage `theme` (`components/ThemeToggle.tsx`).
  - Um script inline no `layout.tsx` evita o flash de tema.
- Alias `@/` → raiz do projeto. Está configurado no `tsconfig.json` (`baseUrl`) **e** no `next.config.mjs` (webpack alias), e os dois são necessários.

## Estrutura
- `lib/types.ts`: User, Ride (oferta), Demand (pedido), Application (candidatura), LogEntry.
- `lib/places.ts`: cerca de 223 bairros e cidades com coordenadas **aproximadas**, agrupados por regional.
  - `FUNDEP` também é aproximada.
  - `placeByName` normaliza acentos e maiúsculas.
  - Os bairros cadastrados pelos usuários entram via `setCustomPlaces` (região "Cadastrados pelos usuários").
- `lib/data.ts`: getters com `cache()`.
  - **`ensurePlaces()` precisa ser chamado no início de toda página ou action que usa bairros**, senão os bairros customizados não são reconhecidos.
- `lib/match.ts`: a rota é a polilinha (ida: origem→paradas→Fundep; volta: Fundep→paradas→destino).
  - Match se a distância do caroneiro até a rota for ≤ 3 km (`MAX_KM`) e a diferença de horário ≤ a flexibilidade.
  - Score = 100 − dist·12 − dt·0,7. Exige vagas livres.
  - **Carona repetida**: `Ride.days` (0=dom … 6=sáb) a partir de `Ride.date`, até ser cancelada. Sem `days` = só em `date`.
    Helpers: `runsOn`, `nextDate`, `weekday`, `isRecurring`. Textos: `daysLabel`/`whenRide` em `components/ui.tsx`.
  - **Vagas valem por dia**: `Application.date` guarda o dia da carona; `seatsLeft(ride, apps, dia)`. Candidaturas antigas sem `date` usam `appDate()` (= data da carona).
  - Pedido (Demand) continua sendo de um dia só.
- `lib/auth.ts`: senha com scrypt, cookie `cf_session` = `id.exp.sv.assinatura` (HMAC com `SESSION_SECRET`).
  - `sv` (versão da sessão, em `User.sv`) sobe ao trocar a senha ou ao retomar a conta pelo Google: derruba as outras sessões. Cookie antigo `id.exp.assinatura` vale como `sv` 0.
  - `hasPassword(u)`: conta criada só pelo Google/Microsoft tem `pass` vazio.
  - `signToken`/`readToken`: token curto assinado para estado em cookie (vínculo pendente).
  - `requireUser()` manda para `/entrar` ou, se o usuário não tiver telefone, para `/completar`.
  - `requireAdmin()`; `adminEmails()` lê `ADMIN_EMAILS`.
- `lib/google.ts` + `app/api/auth/google/*`: login Google (OIDC code flow + PKCE, `prompt=select_account`).
  - A identidade é `googleSub = sub`. Exige `email_verified`; valida `iss`, `aud`, `nonce` e `exp`.
  - `?modo=vincular` liga o Google à conta logada (página `/conta`).
  - `GOOGLE_AUTH_URL`/`GOOGLE_TOKEN_URL` só existem para testar com servidor simulado.
- `lib/microsoft.ts` + `app/api/auth/microsoft/*`: login Microsoft (Entra ID, OIDC code flow + PKCE).
  - A identidade é `msSub = tid:oid`.
  - Vincula por e-mail **só** se `MS_TENANT` for um tenant específico (proteção nOAuth).
- Fluxos de conta (uma conta por e-mail, que pode ter senha, Google ou os dois):
  - Google novo → cria conta sem senha → `/completar` (telefone + consentimento).
  - Google com e-mail de conta **com senha e e-mail nunca verificado** → `/vincular`: confirma a senha (liga e mantém a senha) ou "não sei a senha" (liga, apaga a senha e sobe `sv`). Protege contra quem pré-cadastrou o e-mail de outra pessoa.
  - Google com e-mail já verificado ou conta sem senha → liga direto. E-mail já ligado a outro `googleSub` → recusa.
  - Senha numa conta sem senha, ou cadastro com e-mail que só tem Google → mensagem para usar o Google e criar senha em `/conta`.
  - `/conta`: editar nome/telefone, criar/trocar senha, ligar/desligar Google (só desliga se houver outra forma de entrar).
  - Esqueceu a senha: entrar com o Google (mesmo e-mail) e criar outra em `/conta`. Não há recuperação por e-mail.
- `lib/log.ts`: `log(ator, ação, entidade, id, detalhes)`. **Toda ação relevante deve gerar log** (é para estudo posterior com a Fundep).
  - Ações já usadas: `usuario.cadastro`, `usuario.cadastro.microsoft`, `login.sucesso`, `login.falha`, `login.microsoft`, `login.google`, `login.google.vinculo`, `usuario.cadastro.google`, `conta.google.vinculada`, `conta.google.desvinculada`, `senha.criada`, `senha.alterada`, `perfil.atualizado`, `logout`, `perfil.telefone`, `carona.criada`, `pedido.criado`, `candidatura.criada`, `match.confirmado`, `candidatura.recusada`, `candidatura.cancelada`, `carona.cancelada`, `pedido.cancelado`, `bairro.criado`.
- `app/actions.ts`: todas as server actions. Erros usam `fail(path, msg)`, que redireciona com `?erro=` (ou `&erro=`).
- Páginas:
  - `/` (landing), `/entrar`, `/cadastro`, `/completar`, `/painel`
  - `/oferecer`, `/procurar`, `/procurar/[id]` (ranking de match), `/caronas`, `/minhas`
  - `/conta` (formas de entrar, senha, dados), `/vincular` (vínculo pendente do Google), `/privacidade` (LGPD, pública)
  - `/bairro/novo` (cadastro de bairro pelo usuário: nome + bairro vizinho, cujas coordenadas são herdadas)
  - `/admin` e `/admin/export?tipo=logs|matches|caronas|pedidos` (CSV)

## Regras de negócio
- O telefone/WhatsApp do outro lado só aparece **depois que o motorista aceita** a candidatura.
- Projeto pessoal, **sem vínculo oficial com a Fundep**. O cadastro exige consentimento para usar os dados só para organizar as caronas (`ConsentCheckbox` em `components/ui.tsx`). Os dados não são compartilhados com a Fundep.
- Admin: e-mails em `ADMIN_EMAILS`. Se a variável estiver vazia, o **primeiro usuário cadastrado** vira admin.
- Cada usuário pode cadastrar no máximo 15 bairros. Nome duplicado (sem diferenciar acento) é recusado.

## Variáveis de ambiente (Vercel)
- Obrigatórias: `SESSION_SECRET` e `DATABASE_URL` (injetada pela integração Neon da Vercel).
- `BLOB_READ_WRITE_TOKEN` (store Blob antigo): só é necessária para a migração dos dados antigos; pode sair depois.
- `APP_URL=https://caronas-fundep.vercel.app`
- Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (projeto "Carona Solidaria" no Google Cloud, cliente "Carona Web", público externo).
  - Retornos cadastrados: `https://caronas-fundep.vercel.app/api/auth/google/callback` e `http://localhost:3000/api/auth/google/callback`.
  - Local: `.env.local` (no `.gitignore`) com as duas chaves e **sem** `APP_URL`.
- Opcionais: `ADMIN_EMAILS`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT`.
  - Os botões Google e Microsoft só aparecem quando há as respectivas chaves (`components/SocialLogin.tsx`).
  - Redirect URI no Entra: `https://caronas-fundep.vercel.app/api/auth/microsoft/callback`.
- Nunca coloque segredos no código nem no chat.

## Vercel
- Time `team_wH5T9swWZZAyRQTf7wBH4Ink`, projeto `prj_wceIP3nUq6Qa5i7PfWm5YEWUplZ1` (caronas-fundep), Node 22.x.
- Blob store `store_5OXOHXrweznSvDUa` (privado, gru1).
- A proteção Vercel Authentication está **desligada**, porque o site é público.
- Todo push na `main` publica sozinho na Vercel.
- Antes, o deploy era feito pela API/MCP (`create_deployment` com arquivos inline), não pelo Git.
  - Cada deploy precisa listar **todos** os arquivos. Os que não mudaram podem ir por `sha` (veja `list_deployment_files`).
  - Recomendado: conectar este repositório em Vercel → Settings → Git e deixar o push fazer o deploy.
- Atenção: alguns arquivos no ar foram enviados com bytes ligeiramente diferentes dos locais (espaços ou quebras de linha). O conteúdo deste repositório é a fonte de verdade; o próximo deploy a partir dele resolve.

## Rodar e testar local
```bash
npm i
SESSION_SECRET=dev npm run dev        # usa .data/ (apague para zerar)
npx tsc --noEmit && npm run build
```
Para testar o fluxo: cadastro → oferecer → procurar → pedir → aceitar em /minhas. Confira os logs em /admin.

## Pendências conhecidas
- As coordenadas dos bairros e da Fundep são aproximadas e precisam de revisão.
- Não há rate limit no login nem recuperação de senha.
- O design system da empresa não foi aplicado: as cores e a fonte são provisórias.
- Login Microsoft não está configurado (nenhum app registrado no Entra); o código continua lá.
- Login Google testado localmente só com um servidor simulado; falta testar com a conta Google real.
- Exclusão de conta é manual, a pedido por e-mail (ver `/privacidade`).
