"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { adminEmails, checkPassword, currentUser, endSession, hashPassword, hasPassword, readToken, requireAdmin, requireUser, startSession } from "@/lib/auth";
import { LINK_COOKIE, LINK_COOKIE_PATH, PendingLink } from "@/lib/google";
import { load, newId, save } from "@/lib/store";
import { Application, Demand, Direction, Ride, User } from "@/lib/types";
import { CustomPlace, ensurePlaces, getApps, getDemands, getRides, getUsers, todayBR } from "@/lib/data";
import { appDate, evaluate, seatsLeft } from "@/lib/match";
import { PLACES, COMMUNITY_REGION, placeByName } from "@/lib/places";
import { log } from "@/lib/log";
import { migrateFromBlob } from "@/lib/migrate";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const fail = (path: string, msg: string): never => redirect(`${path}${path.includes("?") ? "&" : "?"}erro=${encodeURIComponent(msg)}`);

export async function register(f: FormData) {
  const name = s(f, "name"), email = s(f, "email").toLowerCase(), phone = s(f, "phone").replace(/[^\d+() -]/g, ""), pw = s(f, "password");
  if (name.length < 3) fail("/cadastro", "Informe seu nome completo.");
  if (!/^\S+@\S+\.\S+$/.test(email)) fail("/cadastro", "E-mail inválido.");
  if (phone.replace(/\D/g, "").length < 10) fail("/cadastro", "Informe um WhatsApp/telefone com DDD.");
  if (pw.length < 6) fail("/cadastro", "A senha deve ter pelo menos 6 caracteres.");
  if (!f.get("consent")) fail("/cadastro", "É necessário aceitar o uso dos dados para o programa de caronas.");
  const users = await getUsers();
  const existing = users.find((u) => u.email === email);
  if (existing) {
    if (hasPassword(existing)) fail("/cadastro", "Este e-mail já está cadastrado. Entre com sua senha.");
    // conta criada pelo Google/Microsoft: não dá para pôr senha sem provar que é o dono do e-mail
    fail("/cadastro", `Este e-mail já tem conta criada com ${existing.googleSub ? "o Google" : "a Microsoft"}. Entre por lá e, se quiser, crie uma senha em "Minha conta".`);
  }
  const admins = adminEmails();
  const admin = admins.length ? admins.includes(email) : users.length === 0;
  const now = new Date().toISOString();
  const u: User = { id: newId(), name, email, phone, pass: hashPassword(pw), admin, createdAt: now, consentAt: now };
  await save("users", u);
  await log(u, "usuario.cadastro", "user", u.id, admin ? "admin" : "");
  await startSession(u);
  redirect("/painel");
}

export async function login(f: FormData) {
  const email = s(f, "email").toLowerCase(), pw = s(f, "password");
  const u = (await getUsers()).find((x) => x.email === email);
  if (u && !hasPassword(u)) {
    await log(u, "login.falha", "user", u.id, "conta sem senha");
    fail("/entrar", `Esta conta foi criada com ${u.googleSub ? "o Google" : "a Microsoft"} e ainda não tem senha. Use o botão ${u.googleSub ? "do Google" : "da Microsoft"} acima. Depois, se quiser, crie uma senha em "Minha conta".`);
  }
  if (!u || !checkPassword(pw, u.pass)) {
    await log(null, "login.falha", "user", email.slice(0, 80));
    fail("/entrar", "E-mail ou senha incorretos.");
  } else {
    await startSession(u);
    await log(u, "login.sucesso", "user", u.id);
    redirect(u.phone ? "/painel" : "/completar");
  }
}

// ── Vínculo pendente: entrou com o Google e já existia conta com senha para o mesmo e-mail ──
async function pendingLink() {
  const p = readToken<PendingLink>((await cookies()).get(LINK_COOKIE)?.value);
  if (!p) fail("/entrar", "O tempo para ligar a conta acabou. Entre com o Google de novo.");
  const u = await load<User>("users", p!.uid);
  if (!u || u.email !== p!.email) fail("/entrar", "Conta não encontrada. Entre com o Google de novo.");
  if ((await getUsers()).some((x) => x.googleSub === p!.sub && x.id !== u!.id)) fail("/entrar", "Esta conta Google já está ligada a outro cadastro.");
  return { p: p!, u: u! };
}
const clearLink = async () => (await cookies()).delete({ name: LINK_COOKIE, path: LINK_COOKIE_PATH });

/** Confirma com a senha atual e liga o Google à conta. */
export async function linkGoogleWithPassword(f: FormData) {
  const { p, u } = await pendingLink();
  if (!checkPassword(s(f, "password"), u.pass)) {
    await log(null, "login.falha", "user", u.id, "vincular google: senha incorreta");
    fail("/vincular", "Senha incorreta. Tente de novo ou use a opção \"Não sei a senha\".");
  }
  u.googleSub = p.sub; u.emailVerifiedAt ||= new Date().toISOString();
  await save("users", u);
  await clearLink();
  await log(u, "login.google.vinculo", "user", u.id, "confirmado com senha");
  await startSession(u);
  redirect(u.phone ? "/painel" : "/completar");
}

/**
 * O dono do e-mail (comprovado pelo Google) não sabe a senha: liga o Google, desativa a senha antiga
 * e derruba as outras sessões. Protege contra quem cadastrou o e-mail de outra pessoa.
 */
export async function linkGoogleResetPassword() {
  const { p, u } = await pendingLink();
  u.googleSub = p.sub; u.emailVerifiedAt ||= new Date().toISOString();
  u.pass = ""; u.sv = (u.sv || 0) + 1;
  await save("users", u);
  await clearLink();
  await log(u, "login.google.vinculo", "user", u.id, "senha antiga desativada");
  await startSession(u);
  redirect(`/conta?ok=${encodeURIComponent("Conta ligada ao Google. A senha antiga foi desativada; confira seus dados e, se quiser, crie uma nova senha.")}`);
}

// ── Minha conta ──
export async function updateProfile(f: FormData) {
  const u = await requireUser();
  const name = s(f, "name").replace(/\s+/g, " "), phone = s(f, "phone").replace(/[^\d+() -]/g, "");
  if (name.length < 3 || name.length > 80) fail("/conta", "Informe seu nome completo.");
  if (phone.replace(/\D/g, "").length < 10) fail("/conta", "Informe um WhatsApp/telefone com DDD.");
  const changed = [name !== u.name && "nome", phone !== u.phone && "telefone"].filter(Boolean).join(",");
  u.name = name; u.phone = phone;
  await save("users", u);
  if (changed) await log(u, "perfil.atualizado", "user", u.id, changed);
  redirect(`/conta?ok=${encodeURIComponent("Dados atualizados.")}`);
}

export async function setPassword(f: FormData) {
  const u = await requireUser();
  const had = hasPassword(u), cur = s(f, "current"), pw = s(f, "password"), pw2 = s(f, "password2");
  if (had && !checkPassword(cur, u.pass)) {
    await log(u, "login.falha", "user", u.id, "troca de senha: senha atual incorreta");
    fail("/conta", "Senha atual incorreta.");
  }
  if (pw.length < 6) fail("/conta", "A nova senha deve ter pelo menos 6 caracteres.");
  if (pw !== pw2) fail("/conta", "As duas senhas não são iguais.");
  u.pass = hashPassword(pw); u.sv = (u.sv || 0) + 1; // derruba sessões em outros aparelhos
  await save("users", u);
  await startSession(u);
  await log(u, had ? "senha.alterada" : "senha.criada", "user", u.id);
  redirect(`/conta?ok=${encodeURIComponent(had ? "Senha alterada. Outros aparelhos foram desconectados." : "Senha criada. Agora você também pode entrar com e-mail e senha.")}`);
}

export async function unlinkGoogle() {
  const u = await requireUser();
  if (!u.googleSub) redirect("/conta");
  if (!hasPassword(u) && !u.msSub) fail("/conta", "Crie uma senha antes de desligar o Google, senão você não consegue mais entrar.");
  delete u.googleSub;
  await save("users", u);
  await log(u, "conta.google.desvinculada", "user", u.id);
  redirect(`/conta?ok=${encodeURIComponent("Conta Google desligada.")}`);
}

export async function logout() {
  const u = await currentUser();
  if (u) await log(u, "logout", "user", u.id);
  await endSession();
  redirect("/entrar");
}

export async function createRide(f: FormData) {
  const u = await requireUser();
  await ensurePlaces();
  const direction = s(f, "direction") as Direction, date = s(f, "date"), time = s(f, "time"), place = s(f, "place");
  const stops = f.getAll("stops").map(String).filter((x) => x && x !== place && placeByName(x));
  const seats = Math.max(1, Math.min(8, Number(s(f, "seats")) || 1));
  if (!["ida", "volta"].includes(direction)) fail("/oferecer", "Escolha o sentido.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayBR()) fail("/oferecer", "Escolha uma data válida (hoje ou futura).");
  if (!/^\d{2}:\d{2}$/.test(time)) fail("/oferecer", "Informe o horário.");
  if (!placeByName(place)) fail("/oferecer", "Escolha o bairro/cidade da lista.");
  // frequência: um dia só, segunda a sexta ou dias escolhidos
  const freq = s(f, "freq");
  const days = freq === "uteis" ? [1, 2, 3, 4, 5]
    : freq === "dias" ? [...new Set(f.getAll("days").map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort() : [];
  if (freq === "dias" && days.length === 0) fail("/oferecer", "Marque pelo menos um dia da semana.");
  const r: Ride = {
    id: newId(), driverId: u.id, direction, date, time, place, stops: [...new Set(stops)].slice(0, 6), seats,
    ...(days.length ? { days } : {}),
    car: s(f, "car").slice(0, 60), notes: s(f, "notes").slice(0, 300), status: "open", createdAt: new Date().toISOString(),
  };
  await save("rides", r);
  await log(u, "carona.criada", "ride", r.id, `${direction} ${date} ${time} ${place} paradas=${r.stops.join("|")} vagas=${seats}${days.length ? ` dias=${days.join(",")}` : ""}`);
  revalidatePath("/", "layout");
  redirect("/minhas?ok=Carona publicada!");
}

export async function createDemand(f: FormData) {
  const u = await requireUser();
  await ensurePlaces();
  const direction = s(f, "direction") as Direction, date = s(f, "date"), time = s(f, "time"), place = s(f, "place");
  const flex = [15, 30, 45, 60, 90].includes(Number(s(f, "flex"))) ? Number(s(f, "flex")) : 30;
  if (!["ida", "volta"].includes(direction)) fail("/procurar", "Escolha o sentido.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayBR()) fail("/procurar", "Escolha uma data válida (hoje ou futura).");
  if (!/^\d{2}:\d{2}$/.test(time)) fail("/procurar", "Informe o horário.");
  if (!placeByName(place)) fail("/procurar", "Escolha o bairro/cidade da lista.");
  const d: Demand = { id: newId(), riderId: u.id, direction, date, time, flex, place, notes: s(f, "notes").slice(0, 300), status: "open", createdAt: new Date().toISOString() };
  await save("demands", d);
  await log(u, "pedido.criado", "demand", d.id, `${direction} ${date} ${time} ${place} flex=${flex}`);
  redirect(`/procurar/${d.id}`);
}

export async function applyToRide(f: FormData) {
  const u = await requireUser();
  await ensurePlaces();
  const rideId = s(f, "rideId"), demandId = s(f, "demandId");
  const [ride, demand] = await Promise.all([load<Ride>("rides", rideId), load<Demand>("demands", demandId)]);
  const back = `/procurar/${demandId}`;
  if (!ride || !demand || demand.riderId !== u.id) return fail("/procurar", "Pedido não encontrado.");
  if (ride.driverId === u.id) return fail(back, "Você não pode pedir carona na sua própria oferta.");
  const apps = await getApps();
  if (apps.some((a) => a.rideId === rideId && a.riderId === u.id && appDate(a, ride) === demand.date && ["pending", "accepted"].includes(a.status))) return fail(back, "Você já pediu esta carona para este dia.");
  const ev = evaluate(ride, demand);
  if (!ev || seatsLeft(ride, apps, demand.date) < 1) return fail(back, "Esta carona não está mais disponível neste dia.");
  const now = new Date().toISOString();
  const a: Application = {
    id: newId(), rideId, demandId, riderId: u.id, driverId: ride.driverId, place: demand.place, message: s(f, "message").slice(0, 200), date: demand.date,
    score: ev.score, status: "pending", createdAt: now, updatedAt: now,
  };
  await save("apps", a);
  await log(u, "candidatura.criada", "application", a.id, `ride=${rideId} demand=${demandId} dia=${demand.date} score=${ev.score} dist=${ev.dist.toFixed(1)}km`);
  redirect(`${back}?ok=Pedido enviado ao motorista! Acompanhe em "Minhas caronas".`);
}

export async function decideApplication(f: FormData) {
  const u = await requireUser();
  const id = s(f, "id"), decision = s(f, "decision");
  const a = await load<Application>("apps", id);
  if (!a) return fail("/minhas", "Candidatura não encontrada.");
  const ride = await load<Ride>("rides", a.rideId);
  if (!ride) return fail("/minhas", "Carona não encontrada.");
  const now = new Date().toISOString();
  if (decision === "cancel") {
    if (a.riderId !== u.id && ride.driverId !== u.id) return fail("/minhas", "Sem permissão.");
    const was = a.status;
    a.status = "cancelled"; a.updatedAt = now;
    await save("apps", a);
    if (was === "accepted") { const d = await load<Demand>("demands", a.demandId); if (d && d.status === "matched") { d.status = "open"; await save("demands", d); } }
    await log(u, "candidatura.cancelada", "application", a.id, `antes=${was}`);
  } else {
    if (ride.driverId !== u.id) return fail("/minhas", "Apenas o motorista pode decidir.");
    if (a.status !== "pending") return fail("/minhas", "Esta candidatura já foi decidida.");
    if (decision === "accept") {
      if (seatsLeft(ride, await getApps(), appDate(a, ride)) < 1) return fail("/minhas", "Não há mais vagas nesta carona neste dia.");
      a.status = "accepted";
      const d = await load<Demand>("demands", a.demandId);
      if (d) { d.status = "matched"; await save("demands", d); }
    } else a.status = "rejected";
    a.updatedAt = now;
    await save("apps", a);
    await log(u, a.status === "accepted" ? "match.confirmado" : "candidatura.recusada", "application", a.id, `ride=${a.rideId} rider=${a.riderId}`);
  }
  revalidatePath("/minhas");
  redirect("/minhas?ok=Atualizado.");
}

export async function cancelRide(f: FormData) {
  const u = await requireUser();
  const ride = await load<Ride>("rides", s(f, "id"));
  if (!ride || ride.driverId !== u.id) return fail("/minhas", "Sem permissão.");
  ride.status = "cancelled";
  await save("rides", ride);
  const now = new Date().toISOString();
  for (const a of (await getApps()).filter((x) => x.rideId === ride.id && ["pending", "accepted"].includes(x.status))) {
    a.status = "cancelled"; a.updatedAt = now; await save("apps", a);
    const d = await load<Demand>("demands", a.demandId);
    if (d && d.status === "matched") { d.status = "open"; await save("demands", d); }
  }
  await log(u, "carona.cancelada", "ride", ride.id);
  redirect("/minhas?ok=Carona cancelada.");
}

export async function cancelDemand(f: FormData) {
  const u = await requireUser();
  const d = await load<Demand>("demands", s(f, "id"));
  if (!d || d.riderId !== u.id) return fail("/minhas", "Sem permissão.");
  d.status = "cancelled"; await save("demands", d);
  const now = new Date().toISOString();
  for (const a of (await getApps()).filter((x) => x.demandId === d.id && ["pending", "accepted"].includes(x.status))) { a.status = "cancelled"; a.updatedAt = now; await save("apps", a); }
  await log(u, "pedido.cancelado", "demand", d.id);
  redirect("/minhas?ok=Pedido cancelado.");
}

export async function createPlace(f: FormData) {
  const u = await requireUser();
  const list = await ensurePlaces();
  const name = s(f, "name").replace(/\s+/g, " "), near = s(f, "near"), back = ["/oferecer", "/procurar"].includes(s(f, "voltar")) ? s(f, "voltar") : "/oferecer";
  const here = `/bairro/novo?voltar=${encodeURIComponent(back)}`;
  if (name.length < 3 || name.length > 60 || !/^[\p{L}\p{N} ().'’\-\/]+$/u.test(name)) fail(here, "Informe o nome do bairro (3 a 60 letras; use parênteses para a cidade, ex.: Bairro X (Contagem)).");
  const ref = placeByName(near);
  if (!ref) fail(here, "Escolha o bairro mais próximo da lista.");
  const existing = placeByName(name);
  if (existing) fail(here, `"${existing.name}" já existe na lista. Selecione-o no campo de bairro.`);
  if (list.filter((c) => c.by === u.id).length >= 15) fail(here, "Limite de bairros cadastrados por usuário atingido.");
  const c: CustomPlace = { id: newId(), name, lat: ref!.lat, lng: ref!.lng, region: COMMUNITY_REGION, near: ref!.name, by: u.id, createdAt: new Date().toISOString() };
  await save("places", c);
  await log(u, "bairro.criado", "place", c.id, `${name} (próximo de ${c.near})`);
  revalidatePath("/", "layout");
  redirect(`${back}?ok=${encodeURIComponent(`Bairro "${name}" cadastrado! Já pode selecioná-lo na lista.`)}`);
}

// ── Migração única dos dados antigos (Vercel Blob → Postgres). Só admin. Pode repetir sem duplicar. ──
export async function migrarBlob() {
  const u = await requireAdmin();
  let msg = "";
  try {
    const r = await migrateFromBlob();
    msg = Object.entries(r).map(([k, v]) => `${k}: ${v.gravados} de ${v.lidos}`).join(" · ");
    await log(u, "migracao.blob", "system", "blob", msg);
  } catch (err) {
    console.error("falha na migração", err);
    fail("/admin", `A migração falhou: ${err instanceof Error ? err.message : String(err)}`.slice(0, 300));
  }
  revalidatePath("/", "layout");
  redirect(`/admin?ok=${encodeURIComponent(`Migração concluída. ${msg}`)}`);
}
