import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { b64url } from "@/lib/microsoft";
import { GOOGLE_AUTH_URL, GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, appUrl, googleEnabled, googleRedirectUri } from "@/lib/google";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET /api/auth/google            → entrar ou cadastrar
// GET /api/auth/google?modo=vincular → ligar o Google à conta já logada (página /conta)
export async function GET(req: Request) {
  const base = appUrl(req);
  if (!googleEnabled()) return NextResponse.redirect(`${base}/entrar?erro=${encodeURIComponent("Login com Google ainda não está configurado.")}`);
  const mode = new URL(req.url).searchParams.get("modo") === "vincular" ? "link" : "login";
  if (mode === "link" && !(await currentUser())) return NextResponse.redirect(`${base}/entrar`);

  const state = b64url(randomBytes(24)), nonce = b64url(randomBytes(24)), verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, response_type: "code", redirect_uri: googleRedirectUri(req),
    scope: "openid email profile", state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set(GOOGLE_COOKIE, JSON.stringify({ state, nonce, verifier, mode }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: GOOGLE_COOKIE_PATH, maxAge: 600,
  });
  return res;
}
