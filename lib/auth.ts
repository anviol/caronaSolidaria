import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cache } from "react";
import { load } from "./store";
import { User } from "./types";

const SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-secret-change-me");
const COOKIE = "cf_session";
const MAX_AGE = 60 * 60 * 24 * 14;

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
export function checkPassword(pw: string, stored: string) {
  if (!stored || !stored.includes(":")) return false; // conta criada via Microsoft não tem senha local
  const [salt, h] = stored.split(":");
  const a = Buffer.from(h, "hex"), b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("hex");

export async function startSession(userId: string) {
  if (!SECRET) throw new Error("SESSION_SECRET não configurado");
  const exp = Date.now() + MAX_AGE * 1000;
  const v = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE,
  });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

export const currentUser = cache(async (): Promise<User | null> => {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw || !SECRET) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  const expected = sign(`${id}.${exp}`);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  return load<User>("users", id);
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
