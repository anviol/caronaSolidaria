import { currentUser } from "@/lib/auth";
import { getApps, getDemands, getLogs, getRides, getUsers, userMap } from "@/lib/data";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
const csv = (head: string[], rows: unknown[][]) => "﻿" + [head, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");

export async function GET(req: Request) {
  const u = await currentUser();
  if (!u?.admin) return new Response("Acesso negado", { status: 403 });
  const tipo = new URL(req.url).searchParams.get("tipo") || "logs";
  const [users, rides, demands, apps, logs] = await Promise.all([getUsers(), getRides(), getDemands(), getApps(), getLogs()]);
  const um = userMap(users), rm = new Map(rides.map((r) => [r.id, r])), dm = new Map(demands.map((d) => [d.id, d]));
  let body = "";
  if (tipo === "logs") body = csv(["data_hora", "usuario_id", "usuario", "acao", "entidade", "entidade_id", "detalhes", "ip"], logs.map((l) => [l.ts, l.actorId, l.actorName, l.action, l.entity, l.entityId, l.details, l.ip]));
  else if (tipo === "caronas") body = csv(["id", "motorista", "sentido", "data_ou_inicio", "dias_semana", "hora", "ponto", "paradas", "vagas", "status", "criada_em"], rides.map((r) => [r.id, um.get(r.driverId)?.name, r.direction, r.date, (r.days || []).map((d) => ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d]).join(","), r.time, r.place, r.stops.join(" | "), r.seats, r.status, r.createdAt]));
  else if (tipo === "pedidos") body = csv(["id", "caroneiro", "sentido", "data", "hora", "flex_min", "local", "status", "criado_em"], demands.map((d) => [d.id, um.get(d.riderId)?.name, d.direction, d.date, d.time, d.flex, d.place, d.status, d.createdAt]));
  else if (tipo === "matches") body = csv(["id", "motorista", "caroneiro", "sentido", "data", "hora_carona", "rota", "local_caroneiro", "compatibilidade", "status", "atualizado_em"],
    apps.map((a) => { const r = rm.get(a.rideId); return [a.id, um.get(a.driverId)?.name, um.get(a.riderId)?.name, r?.direction, a.date || r?.date, r?.time, r ? [r.place, ...r.stops].join(" | ") : "", a.place, a.score, a.status, a.updatedAt]; }));
  else return new Response("tipo inválido", { status: 400 });
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="carona-fundep-${tipo}.csv"`, "Cache-Control": "no-store" } });
}
