import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cache } from "react";
import { load } from "./store";
import { ensureMigrated } from "./migrate";
import { User } from "./types";

const SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-secret-change-me");
const COOKIE = "cf_session";
const MAX_AGE = 60 * 60 * 24 * 14;

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
/** Conta criada só pelo Google/Microsoft não tem senha local (pass vazio). */
export const hasPassword = (u: Pick<User, "pass">) => !!u.pass && u.pass.includes(":");
export function checkPassword(pw: string, stored: string) {
  if (!hasPassword({ pass: stored })) return false;
  const [salt, h] = stored.split(":");
  const a = Buffer.from(h, "hex"), b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("hex");
const sameSig = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Token curto assinado (HMAC) para guardar estado em cookie sem banco. */
export function signToken(data: object, ttlSec: number) {
  if (!SECRET) throw new Error("SESSION_SECRET não configurado");
  const v = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlSec * 1000 })).toString("base64url");
  return `${v}.${sign(v)}`;
}
export function readToken<T>(raw: string | undefined): T | null {
  if (!raw || !SECRET) return null;
  const [v, sig] = raw.split(".");
  if (!v || !sig || !sameSig(sig, sign(v))) return null;
  try {
    const d = JSON.parse(Buffer.from(v, "base64url").toString("utf8"));
    return d.exp > Date.now() ? (d as T) : null;
  } catch { return null; }
}

/**
 * Cookie: id.exp.sv.assinatura. `sv` (versão da sessão) sobe quando a senha muda ou a conta é retomada,
 * o que derruba as sessões abertas em outros aparelhos.
 */
export async function startSession(user: Pick<User, "id" | "sv">) {
  if (!SECRET) throw new Error("SESSION_SECRET não configurado");
  const exp = Date.now() + MAX_AGE * 1000;
  const v = `${user.id}.${exp}.${user.sv || 0}`;
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE,
  });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

export const currentUser = cache(async (): Promise<User | null> => {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw || !SECRET) return null;
  const parts = raw.split(".");
  // formato antigo (id.exp.assinatura) vale como versão 0
  const [id, exp, sv, sig] = parts.length === 3 ? [parts[0], parts[1], "", parts[2]] : parts;
  if (!id || !exp || !sig || parts.length > 4) return null;
  if (!sameSig(sig, sign(sv === "" ? `${id}.${exp}` : `${id}.${exp}.${sv}`))) return null;
  if (Number(exp) < Date.now()) return null;
  await ensureMigrated();
  const u = await load<User>("users", id);
  if (!u || (u.sv || 0) !== Number(sv || 0)) return null;
  return u;
});

export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/entrar");
  if (!u.phone) redirect("/completar"); // contato é necessário para combinar a carona
  return u;
}
export async function requireAdmin() {
  const u = await requireUser();
  if (!u.admin) redirect("/painel");
  return u;
}

export const adminEmails = () => (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
