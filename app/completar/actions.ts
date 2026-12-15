"use server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { save } from "@/lib/store";
import { log } from "@/lib/log";

export async function completeProfile(f: FormData) {
  const u = await currentUser();
  if (!u) redirect("/entrar");
  const phone = String(f.get("phone") ?? "").replace(/[^\d+() -]/g, "").trim();
  if (phone.replace(/\D/g, "").length < 10) redirect(`/completar?erro=${encodeURIComponent("Informe um WhatsApp/telefone com DDD.")}`);
  if (!f.get("consent")) redirect(`/completar?erro=${encodeURIComponent("É necessário aceitar o uso dos dados para o programa de caronas.")}`);
  u.phone = phone; u.consentAt = new Date().toISOString();
  await save("users", u);
  await log(u, "perfil.telefone", "user", u.id, "consentimento");
  redirect("/painel");
}
