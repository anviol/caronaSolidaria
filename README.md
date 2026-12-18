> **Classificação: Pública** — pode ser usado e compartilhado livremente.

# Carona Fundep

Plataforma de caronas colaborativas (greve de ônibus) para ir e voltar da Fundep.

- **Manhã (ida):** ponto de partida → paradas → Fundep. **Saída (volta):** Fundep → paradas → destino final.
- **Match automático:** distância do caroneiro até a rota (≤ 3 km), diferença de horário (dentro da flexibilidade) e vagas livres → score de compatibilidade. O motorista confirma; contatos só são liberados após a confirmação.
- **Log/auditoria:** toda ação (cadastro, login, carona, pedido, candidatura, match) é gravada. Admin exporta CSV (logs, matches, caronas, pedidos) em `/admin`.

## Stack
Next.js 15 (App Router, Server Actions) · Vercel Blob privado para persistência · autenticação própria (scrypt + cookie assinado HMAC).

## Variáveis de ambiente
| Nome | Uso |
|---|---|
| `SESSION_SECRET` | segredo do cookie de sessão (obrigatório) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob (injetado ao conectar o store); sem ele usa `.data/` local |
| `ADMIN_EMAILS` | e-mails (separados por vírgula) com acesso ao `/admin`. Se vazio, o 1º cadastro vira admin |

## Rodar local
```bash
npm i && SESSION_SECRET=dev npm run dev
```
