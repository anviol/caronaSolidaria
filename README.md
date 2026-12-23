> **Classificação: Pública** — pode ser usado e compartilhado livremente.

# Carona Fundep

Plataforma de caronas colaborativas (greve de ônibus) para ir e voltar da Fundep.

- **Manhã (ida):** ponto de partida → paradas → Fundep. **Saída (volta):** Fundep → paradas → destino final.
- **Match automático:** distância do caroneiro até a rota (≤ 3 km), diferença de horário (dentro da flexibilidade) e vagas livres → score de compatibilidade. O motorista confirma; contatos só são liberados após a confirmação.
- **Log/auditoria:** toda ação (cadastro, login, carona, pedido, candidatura, match) é gravada. Admin exporta CSV (logs, matches, caronas, pedidos) em `/admin`.

## Stack
Next.js 15 (App Router, Server Actions) · Postgres (Neon) para persistência · autenticação própria (scrypt + cookie assinado HMAC).

## Variáveis de ambiente
| Nome | Uso |
|---|---|
| `SESSION_SECRET` | segredo do cookie de sessão (obrigatório) |
| `DATABASE_URL` | Postgres do Neon (injetada pela integração Neon da Vercel); sem ela usa o Blob ou `.data/` local |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob antigo, só para a migração dos dados antigos em `/admin` |
| `ADMIN_EMAILS` | e-mails (separados por vírgula) com acesso ao `/admin`. Se vazio, o 1º cadastro vira admin |

## Rodar local
```bash
npm i && SESSION_SECRET=dev npm run dev
```
