export const MS_AUTHORITY = process.env.MS_AUTHORITY || "https://login.microsoftonline.com";
export const msEnabled = () => !!(process.env.MS_CLIENT_ID && process.env.MS_CLIENT_SECRET);
export const msTenant = () => process.env.MS_TENANT || "common";
/** true quando o app aceita só uma organização (tenant específico): aí o e-mail do token é confiável. */
export const msSingleTenant = () => !["common", "organizations", "consumers"].includes(msTenant());
export const appUrl = (req: Request) => (process.env.APP_URL || new URL(req.url).origin).replace(/\/$/, "");
export const msRedirectUri = (req: Request) => `${appUrl(req)}/api/auth/microsoft/callback`;
export const OAUTH_COOKIE = "cf_ms_oauth";

export function b64url(buf: Buffer) { return buf.toString("base64url"); }
export function decodeJwtPayload(jwt: string): Record<string, any> | null {
  try { return JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")); } catch { return null; }
}
