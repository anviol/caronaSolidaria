import { cache } from "react";
import { all } from "./store";
import { ensureMigrated } from "./migrate";
import { setCustomPlaces, COMMUNITY_REGION } from "./places";
import { Application, Demand, LogEntry, Ride, User } from "./types";

export const todayBR = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
export const fmtDate = (d: string) => { const [y, m, day] = d.split("-"); return `${day}/${m}/${y}`; };

// Toda leitura espera a migração automática dos dados antigos (só faz algo na primeira vez).
const read = async <T,>(coll: string) => { await ensureMigrated(); return all<T>(coll); };
export const getUsers = cache(() => read<User>("users"));
export const getRides = cache(() => read<Ride>("rides"));
export const getDemands = cache(() => read<Demand>("demands"));
export const getApps = cache(() => read<Application>("apps"));
export const getLogs = cache(async () => (await read<LogEntry>("logs")).sort((a, b) => b.ts.localeCompare(a.ts)));
export const userMap = (users: User[]) => new Map(users.map((u) => [u.id, u]));

export type CustomPlace = { id: string; name: string; lat: number; lng: number; region: string; near: string; by: string; createdAt: string };
/** Carrega os bairros cadastrados pelos usuários (chamar no início de páginas/ações que usam bairros). */
export const ensurePlaces = cache(async () => {
  const list = await read<CustomPlace>("places");
  setCustomPlaces(list.map((c) => ({ name: c.name, lat: c.lat, lng: c.lng, region: COMMUNITY_REGION })));
  return list;
});
