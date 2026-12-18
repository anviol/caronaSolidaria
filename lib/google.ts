import { appUrl } from "./microsoft";

export { appUrl };
// URLs podem ser trocadas só para testes locais com um servidor simulado.
export const GOOGLE_AUTH_URL = process.env.GOOGLE_AUTH_URL || "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token";
export const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const googleRedirectUri = (req: Request) => `${appUrl(req)}/api/auth/google/callback`;

/** Estado do fluxo OAuth (state, nonce, verifier, modo). */
export const GOOGLE_COOKIE = "cf_google_oauth";
export const GOOGLE_COOKIE_PATH = "/api/auth/google";
/** Vínculo pendente: conta Google que precisa confirmar a senha de uma conta já existente. */
export const LINK_COOKIE = "cf_google_link";
export const LINK_COOKIE_PATH = "/vincular";
export type PendingLink = { uid: string; sub: string; email: string; name: string };
