import { cache } from "react";
import { all } from "./store";
import { Application, Demand, LogEntry, Ride, User } from "./types";

export const todayBR = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
export const fmtDate = (d: string) => { const [y, m, day] = d.split("-"); return `${day}/${m}/${y}`; };

export const getUsers = cache(() => all<User>("users"));
export const getRides = cache(() => all<Ride>("rides"));
export const getDemands = cache(() => all<Demand>("demands"));
export const getApps = cache(() => all<Application>("apps"));
export const getLogs = cache(async () => (await all<LogEntry>("logs")).sort((a, b) => b.ts.localeCompare(a.ts)));
export const userMap = (users: User[]) => new Map(users.map((u) => [u.id, u]));
