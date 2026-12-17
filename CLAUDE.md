# CLAUDE.md — Carona Fundep

App de caronas para ir e voltar da Fundep (Belo Horizonte) durante a greve de ônibus. A interface é toda em **português (pt-BR)**.
Produção: https://caronas-fundep.vercel.app

## Stack
- Next.js 15.5 (App Router, Server Actions, React 19). **TypeScript 5.x**: o Next 15 não suporta TS 7.
- Persistência: **Vercel Blob privado** (`lib/store.ts`), com um JSON por entidade em `<coleção>/<id>.json`.
  - Coleções: `users`, `rides`, `demands`, `apps`, `logs`, `places`.
  - Sem `BLOB_READ_WRITE_TOKEN`, grava em `.data/` local.
  - Limitações: não há transações (corrida em ler-modificar-gravar) e fica lento com milhares de registros.
- CSS próprio em `app/globals.css`, mobile-first.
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
- `lib/auth.ts`: senha com scrypt, cookie `cf_session` assinado com HMAC (`SESSION_SECRET`).
  - `requireUser()` manda para `/entrar` ou, se o usuário não tiver telefone, para `/completar`.
  - `requireAdmin()`.
- `lib/microsoft.ts` + `app/api/auth/microsoft/*`: login Microsoft (Entra ID, OIDC code flow + PKCE).
  - A identidade é `msSub = tid:oid`.
  - Vincula por e-mail **só** se `MS_TENANT` for um tenant específico (proteção nOAuth).
- `lib/log.ts`: `log(ator, ação, entidade, id, detalhes)`. **Toda ação relevante deve gerar log** (é para estudo posterior com a Fundep).
  - Ações já usadas: `usuario.cadastro`, `usuario.cadastro.microsoft`, `login.sucesso`, `login.falha`, `login.microsoft`, `logout`, `perfil.telefone`, `carona.criada`, `pedido.criado`, `candidatura.criada`, `match.confirmado`, `candidatura.recusada`, `candidatura.cancelada`, `carona.cancelada`, `pedido.cancelado`, `bairro.criado`.
- `app/actions.ts`: todas as server actions. Erros usam `fail(path, msg)`, que redireciona com `?erro=` (ou `&erro=`).
- Páginas:
  - `/` (landing), `/entrar`, `/cadastro`, `/completar`, `/painel`
  - `/oferecer`, `/procurar`, `/procurar/[id]` (ranking de match), `/caronas`, `/minhas`
  - `/bairro/novo` (cadastro de bairro pelo usuário: nome + bairro vizinho, cujas coordenadas são herdadas)
  - `/admin` e `/admin/export?tipo=logs|matches|caronas|pedidos` (CSV)

## Regras de negócio
- O telefone/WhatsApp do outro lado só aparece **depois que o motorista aceita** a candidatura.
- O cadastro exige consentimento para compartilhar os dados com a Fundep.
- Admin: e-mails em `ADMIN_EMAILS`. Se a variável estiver vazia, o **primeiro usuário cadastrado** vira admin.
- Cada usuário pode cadastrar no máximo 15 bairros. Nome duplicado (sem diferenciar acento) é recusado.

## Variáveis de ambiente (Vercel)
- Obrigatórias: `SESSION_SECRET` e `BLOB_READ_WRITE_TOKEN` (injetado pelo store Blob).
- `APP_URL=https://caronas-fundep.vercel.app`
- Opcionais: `ADMIN_EMAILS`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT`.
  - O botão Microsoft só aparece quando há `MS_CLIENT_ID` e `MS_CLIENT_SECRET`.
  - Redirect URI no Entra: `https://caronas-fundep.vercel.app/api/auth/microsoft/callback`.
- Nunca coloque segredos no código nem no chat.

## Vercel
- Time `team_wH5T9swWZZAyRQTf7wBH4Ink`, projeto `prj_wceIP3nUq6Qa5i7PfWm5YEWUplZ1` (caronas-fundep), Node 22.x.
- Blob store `store_5OXOHXrweznSvDUa` (privado, gru1).
- A proteção Vercel Authentication está **desligada**, porque o site é público.
- Até aqui o deploy foi feito pela API/MCP (`create_deployment` com arquivos inline), não pelo Git.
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
- Login Microsoft testado só com um servidor simulado. Falta registrar o app no Entra e testar de verdade.
