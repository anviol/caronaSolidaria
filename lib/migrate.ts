// Migração única: copia os dados antigos do Vercel Blob para o Postgres.
// Pode rodar mais de uma vez: só grava o que ainda não existe no banco.
// Quem se cadastrou de novo com o mesmo e-mail depois da troca mantém a conta nova,
// e as caronas, pedidos e candidaturas antigas passam para essa conta.
import { all, allFromBlob, insertIfAbsent, load, save, storageMode } from "./store";
import { Application, Demand, LogEntry, Ride, User } from "./types";
import type { CustomPlace } from "./data";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export type MigrationResult = Record<string, { lidos: number; gravados: number }>;

export async function migrateFromBlob(): Promise<MigrationResult> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Falta a BLOB_READ_WRITE_TOKEN para ler os dados antigos.");
  const res: MigrationResult = {};

  // 1) Usuários: une por e-mail com quem já se cadastrou no banco novo
  const oldUsers = await allFromBlob<User>("users");
  const current = await all<User>("users");
  const byId = new Set(current.map((u) => u.id));
  const byEmail = new Map(current.map((u) => [u.email.toLowerCase(), u.id]));
  const idMap = new Map<string, string>();
  let users = 0, merged = 0;
  for (const u of oldUsers) {
    if (byId.has(u.id)) continue;
    const other = byEmail.get(u.email.toLowerCase());
    if (other) { idMap.set(u.id, other); merged++; continue; }
    if (await insertIfAbsent("users", u)) { users++; byEmail.set(u.email.toLowerCase(), u.id); }
  }
  res.users = { lidos: oldUsers.length, gravados: users };
  res.contasUnidas = { lidos: merged, gravados: merged };
  const m = (id: string) => idMap.get(id) || id;

  // 2) Demais coleções, trocando o id das contas unidas
  const copy = async <T extends { id: string }>(coll: string, fix: (x: T) => T, skip?: (x: T) => boolean) => {
    const items = await allFromBlob<T>(coll);
    let n = 0;
    for (const it of items) {
      if (skip?.(it)) continue;
      if (await insertIfAbsent(coll, fix(it))) n++;
    }
    res[coll] = { lidos: items.length, gravados: n };
  };

  const placeNames = new Set((await all<CustomPlace>("places")).map((p) => norm(p.name)));
  await copy<CustomPlace>("places", (p) => ({ ...p, by: m(p.by) }), (p) => placeNames.has(norm(p.name)));
  await copy<Ride>("rides", (r) => ({ ...r, driverId: m(r.driverId) }));
  await copy<Demand>("demands", (d) => ({ ...d, riderId: m(d.riderId) }));
  await copy<Application>("apps", (a) => ({ ...a, riderId: m(a.riderId), driverId: m(a.driverId) }));
  await copy<LogEntry>("logs", (l) => ({ ...l, actorId: l.actorId ? m(l.actorId) : l.actorId }));
  return res;
}

// ── Migração automática: na primeira leitura do banco novo, traz os dados do Blob uma única vez. ──
// Marca o fim em meta/migracao-blob. Se falhar, tenta de novo na próxima requisição.
let boot: Promise<void> | null = null;
export function ensureMigrated(): Promise<void> {
  if (storageMode() !== "postgres" || !process.env.BLOB_READ_WRITE_TOKEN) return Promise.resolve();
  boot ||= (async () => {
    if (await load("meta", "migracao-blob")) return;
    const r = await migrateFromBlob();
    await save("meta", { id: "migracao-blob", at: new Date().toISOString(), resultado: r });
    console.log("migração automática do Blob concluída", JSON.stringify(r));
  })().catch((err) => {
    boot = null;
    console.error("migração automática do Blob falhou", err);
  });
  return boot;
}
