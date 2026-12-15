import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { MS_AUTHORITY, OAUTH_COOKIE, appUrl, b64url, msEnabled, msRedirectUri, msTenant } from "@/lib/microsoft";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!msEnabled()) return NextResponse.redirect(`${appUrl(req)}/entrar?erro=${encodeURIComponent("Login com Microsoft ainda não está configurado.")}`);
  const state = b64url(randomBytes(24)), nonce = b64url(randomBytes(24)), verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const url = new URL(`${MS_AUTHORITY}/${msTenant()}/oauth2/v2.0/authorize`);
  url.search = new URLSearchParams({
    client_id: process.env.MS_CLIENT_ID!, response_type: "code", redirect_uri: msRedirectUri(req), response_mode: "query",
    scope: "openid profile email", state, nonce, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, nonce, verifier }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth/microsoft", maxAge: 600,
  });
  return res;
}
