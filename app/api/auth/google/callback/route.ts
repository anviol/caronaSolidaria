import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { adminEmails, currentUser, hasPassword, signToken, startSession } from "@/lib/auth";
import { newId, save } from "@/lib/store";
import { getUsers } from "@/lib/data";
import { log } from "@/lib/log";
import { User } from "@/lib/types";
import { decodeJwtPayload } from "@/lib/microsoft";
import {
  GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, GOOGLE_ISSUERS, GOOGLE_TOKEN_URL, LINK_COOKIE, LINK_COOKIE_PATH, PendingLink,
  appUrl, googleEnabled, googleRedirectUri,
} from "@/lib/google";

export const dynamic = "force-dynamic";

type Saved = { state: string; nonce: string; verifier: string; mode: "login" | "link" };

export async function GET(req: Request) {
  const base = appUrl(req);
  const go = (path: string) => {
    const r = NextResponse.redirect(`${base}${path}`);
    r.cookies.delete({ name: GOOGLE_COOKIE, path: GOOGLE_COOKIE_PATH });
    return r;
  };
  let saved: Saved | null = null;
  try { saved = JSON.parse((await cookies()).get(GOOGLE_COOKIE)?.value || ""); } catch {}
  const errPage = saved?.mode === "link" ? "/conta" : "/entrar";
  const back = (msg: string) => go(`${errPage}?erro=${encodeURIComponent(msg)}`);

  if (!googleEnabled()) return back("Login com Google ainda não está configurado.");
  const q = new URL(req.url).searchParams;
  if (q.get("error")) return back(q.get("error") === "access_denied" ? "Login com Google cancelado." : "O Google recusou o login. Tente novamente.");
  const code = q.get("code"), state = q.get("state");
  if (!code || !state || !saved || saved.state !== state) return back("Sessão de login expirada. Tente novamente.");

  const tok = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, code,
      code_verifier: saved.verifier, grant_type: "authorization_code", redirect_uri: googleRedirectUri(req),
    }),
  }).then((r) => r.json()).catch(() => null);
  const c = tok?.id_token ? decodeJwtPayload(tok.id_token) : null;
  // id_token recebido direto do Google via TLS (código + PKCE + segredo): validamos emissor, audiência, nonce e validade
  if (!c || c.aud !== process.env.GOOGLE_CLIENT_ID || !GOOGLE_ISSUERS.includes(c.iss) || c.nonce !== saved.nonce
    || typeof c.exp !== "number" || c.exp * 1000 < Date.now() || !c.sub) return back("Não foi possível validar o login do Google. Tente novamente.");
  const email = String(c.email || "").toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return back("A conta Google não informou um e-mail.");
  if (c.email_verified !== true && c.email_verified !== "true") return back("O e-mail desta conta Google não está verificado. Verifique o e-mail no Google ou use e-mail e senha.");
  const sub = String(c.sub);
  const name = String(c.name || email.split("@")[0]).replace(/\s+/g, " ").trim().slice(0, 80);
  const now = new Date().toISOString();
  const users = await getUsers();
  const owner = users.find((u) => u.googleSub === sub);

  // ── Ligar o Google à conta que já está logada (/conta) ──
  if (saved.mode === "link") {
    const me = await currentUser();
    if (!me) return go("/entrar");
    if (owner && owner.id !== me.id) return back("Esta conta Google já está ligada a outro cadastro. Entre com ela ou use outra conta Google.");
    me.googleSub = sub;
    if (email === me.email) me.emailVerifiedAt ||= now;
    await save("users", me);
    await log(me, "conta.google.vinculada", "user", me.id, email === me.email ? "" : "e-mail Google diferente");
    return go(`/conta?ok=${encodeURIComponent("Conta Google ligada. Agora você pode entrar com o Google.")}`);
  }

  // ── Entrar ou cadastrar ──
  let user = owner;
  let action = "login.google";
  if (!user) {
    const byEmail = users.find((u) => u.email === email);
    if (byEmail) {
      if (byEmail.googleSub) {
        // e-mail já ligado a OUTRA conta Google (a pessoa trocou de conta Google com o mesmo e-mail)
        return back("Este e-mail já está ligado a outra conta Google. Entre com e-mail e senha ou com a conta Google original.");
      }
      if (hasPassword(byEmail) && !byEmail.emailVerifiedAt) {
        // conta com senha e e-mail nunca confirmado: pede a senha antes de ligar (evita sequestro por pré-cadastro)
        const link: PendingLink = { uid: byEmail.id, sub, email, name };
        const r = go("/vincular");
        r.cookies.set(LINK_COOKIE, signToken(link, 900), {
          httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: LINK_COOKIE_PATH, maxAge: 900,
        });
        return r;
      }
      // e-mail já confirmado antes ou conta sem senha: o Google comprova o e-mail, liga direto
      byEmail.googleSub = sub; byEmail.emailVerifiedAt ||= now;
      await save("users", byEmail);
      user = byEmail; action = "login.google.vinculo";
    } else {
      const admins = adminEmails();
      user = {
        id: newId(), name, email, phone: "", pass: "", admin: admins.length ? admins.includes(email) : users.length === 0,
        createdAt: now, googleSub: sub, emailVerifiedAt: now,
      } as User;
      await save("users", user);
      action = "usuario.cadastro.google";
    }
  }
  await log(user, action, "user", user.id, user.admin ? "admin" : "");
  await startSession(user);
  return go(user.phone ? "/painel" : "/completar");
}
