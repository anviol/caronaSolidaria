"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, currentUser, endSession, hashPassword, requireUser, startSession } from "@/lib/auth";
import { load, newId, save } from "@/lib/store";
import { Application, Demand, Direction, Ride, User } from "@/lib/types";
import { CustomPlace, ensurePlaces, getApps, getDemands, getRides, getUsers, todayBR } from "@/lib/data";
import { evaluate, seatsLeft } from "@/lib/match";
import { PLACES, COMMUNITY_REGION, placeByName } from "@/lib/places";
import { log } from "@/lib/log";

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
  if (users.some((u) => u.email === email)) fail("/cadastro", "Este e-mail já está cadastrado. Entre com sua senha.");
  const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  const admin = admins.length ? admins.includes(email) : users.length === 0;
  const u: User = { id: newId(), name, email, phone, pass: hashPassword(pw), admin, createdAt: new Date().toISOString() };
  await save("users", u);
  await log(u, "usuario.cadastro", "user", u.id, admin ? "admin" : "");
  await startSession(u.id);
  redirect("/painel");
}

export async function login(f: FormData) {
  const email = s(f, "email").toLowerCase(), pw = s(f, "password");
  const u = (await getUsers()).find((x) => x.email === email);
  if (!u || !checkPassword(pw, u.pass)) {
    await log(null, "login.falha", "user", email.slice(0, 80));
    fail("/entrar", "E-mail ou senha incorretos.");
  } else {
    await startSession(u.id);
    await log(u, "login.sucesso", "user", u.id);
    redirect("/painel");
  }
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
  const r: Ride = {
    id: newId(), driverId: u.id, direction, date, time, place, stops: [...new Set(stops)].slice(0, 6), seats,
    car: s(f, "car").slice(0, 60), notes: s(f, "notes").slice(0, 300), status: "open", createdAt: new Date().toISOString(),
  };
  await save("rides", r);
  await log(u, "carona.criada", "ride", r.id, `${direction} ${date} ${time} ${place} paradas=${r.stops.join("|")} vagas=${seats}`);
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
  if (apps.some((a) => a.rideId === rideId && a.riderId === u.id && ["pending", "accepted"].includes(a.status))) return fail(back, "Você já se candidatou a esta carona.");
  const ev = evaluate(ride, demand);
  if (!ev || seatsLeft(ride, apps) < 1) return fail(back, "Esta carona não está mais disponível.");
  const now = new Date().toISOString();
  const a: Application = {
    id: newId(), rideId, demandId, riderId: u.id, driverId: ride.driverId, place: demand.place, message: s(f, "message").slice(0, 200),
    score: ev.score, status: "pending", createdAt: now, updatedAt: now,
  };
  await save("apps", a);
  await log(u, "candidatura.criada", "application", a.id, `ride=${rideId} demand=${demandId} score=${ev.score} dist=${ev.dist.toFixed(1)}km`);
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
      if (seatsLeft(ride, await getApps()) < 1) return fail("/minhas", "Não há mais vagas nesta carona.");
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
