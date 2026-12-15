import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { startSession } from "@/lib/auth";
import { newId, save } from "@/lib/store";
import { getUsers } from "@/lib/data";
import { log } from "@/lib/log";
import { User } from "@/lib/types";
import { MS_AUTHORITY, OAUTH_COOKIE, appUrl, decodeJwtPayload, msEnabled, msRedirectUri, msSingleTenant, msTenant } from "@/lib/microsoft";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const base = appUrl(req);
  const back = (msg: string) => {
    const r = NextResponse.redirect(`${base}/entrar?erro=${encodeURIComponent(msg)}`);
    r.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/microsoft" });
    return r;
  };
  if (!msEnabled()) return back("Login com Microsoft ainda não está configurado.");
  const q = new URL(req.url).searchParams;
  if (q.get("error")) return back(`Microsoft: ${q.get("error_description")?.slice(0, 160) || q.get("error")}`);
  const code = q.get("code"), state = q.get("state");
  let saved: { state: string; nonce: string; verifier: string } | null = null;
  try { saved = JSON.parse((await cookies()).get(OAUTH_COOKIE)?.value || ""); } catch {}
  if (!code || !state || !saved || saved.state !== state) return back("Sessão de login expirada. Tente novamente.");

  const tok = await fetch(`${MS_AUTHORITY}/${msTenant()}/oauth2/v2.0/token`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.MS_CLIENT_ID!, client_secret: process.env.MS_CLIENT_SECRET!, grant_type: "authorization_code",
      code, redirect_uri: msRedirectUri(req), code_verifier: saved.verifier, scope: "openid profile email",
    }),
  }).then((r) => r.json()).catch(() => null);
  const c = tok?.id_token ? decodeJwtPayload(tok.id_token) : null;
  // token recebido direto do endpoint da Microsoft via TLS: validamos audiência, nonce, validade e tenant
  if (!c || c.aud !== process.env.MS_CLIENT_ID || c.nonce !== saved.nonce || (c.exp && c.exp * 1000 < Date.now())) return back("Não foi possível validar o login da Microsoft.");
  const single = msSingleTenant();
  if (single && /^[0-9a-f-]{36}$/i.test(msTenant()) && c.tid !== msTenant()) return back("Esta conta não pertence à organização permitida.");

  const sub = `${c.tid || "t"}:${c.oid || c.sub}`;
  const email = String(c.email || c.preferred_username || "").toLowerCase().trim();
  const name = String(c.name || email.split("@")[0] || "Usuário Microsoft").slice(0, 80);
  if (!c.sub || !/^\S+@\S+\.\S+$/.test(email)) return back("A conta Microsoft não informou um e-mail válido.");

  const users = await getUsers();
  let user = users.find((u) => u.msSub === sub);
  let action = "login.microsoft";
  if (!user) {
    const byEmail = users.find((u) => u.email === email);
    if (byEmail) {
      // só vincula por e-mail quando o app aceita uma única organização (e-mail confiável)
      if (!single) return back("Já existe uma conta com este e-mail. Entre com e-mail e senha.");
      byEmail.msSub = sub; await save("users", byEmail); user = byEmail; action = "login.microsoft.vinculo";
    } else {
      const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
      const admin = admins.length ? single && admins.includes(email) : users.length === 0;
      user = { id: newId(), name, email, phone: "", pass: "", admin, createdAt: new Date().toISOString(), msSub: sub } as User;
      await save("users", user);
      action = "usuario.cadastro.microsoft";
    }
  }
  await log(user, action, "user", user.id, admin_note(user));
  await startSession(user.id);
  const res = NextResponse.redirect(`${base}${user.phone ? "/painel" : "/completar"}`);
  res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/microsoft" });
  return res;
}
const admin_note = (u: User) => (u.admin ? "admin" : "");
