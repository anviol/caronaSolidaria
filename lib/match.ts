import { Application, Demand, Ride } from "./types";
import { FUNDEP, placeByName } from "./places";

const R = 6371;
function xy(lat: number, lng: number, lat0: number) {
  const k = Math.PI / 180;
  return { x: R * lng * k * Math.cos(lat0 * k), y: R * lat * k };
}
function segDist(p: { lat: number; lng: number }, a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const P = xy(p.lat, p.lng, p.lat), A = xy(a.lat, a.lng, p.lat), B = xy(b.lat, b.lng, p.lat);
  const dx = B.x - A.x, dy = B.y - A.y, len2 = dx * dx + dy * dy;
  let t = len2 ? ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy));
}
export const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

export function routePoints(r: Ride) {
  const mid = r.stops.map(placeByName).filter(Boolean) as { lat: number; lng: number }[];
  const main = placeByName(r.place);
  return r.direction === "ida" ? [main, ...mid, FUNDEP].filter(Boolean) as any[] : [FUNDEP, ...mid, main].filter(Boolean) as any[];
}
export function routeLabel(r: Ride) {
  return r.direction === "ida" ? [r.place, ...r.stops, "Fundep"] : ["Fundep", ...r.stops, r.place];
}
export const MAX_KM = 3;

// ── Datas e caronas repetidas ──
/** Dia da semana de "AAAA-MM-DD" (0=dom … 6=sáb), sem depender do fuso do servidor. */
export const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const isRecurring = (r: Pick<Ride, "days">) => !!r.days?.length;
/** A carona acontece neste dia? */
export const runsOn = (r: Ride, date: string) => isRecurring(r) ? date >= r.date && r.days!.includes(weekday(date)) : r.date === date;
/** Próximo dia em que a carona acontece, a partir de `from` (inclusive), ou null se já passou. */
export function nextDate(r: Ride, from: string) {
  if (!isRecurring(r)) return r.date >= from ? r.date : null;
  const start = r.date > from ? r.date : from;
  for (let i = 0; i < 7; i++) { const d = addDays(start, i); if (r.days!.includes(weekday(d))) return d; }
  return null;
}
/** Dia de uma candidatura (as antigas não guardavam a data: era a da carona). */
export const appDate = (a: Application, r: Ride) => a.date || r.date;

/** Retorna distância (km) do ponto do caroneiro até a rota e a diferença de horário. */
export function evaluate(ride: Ride, d: { direction: string; date: string; time: string; flex: number; place: string }) {
  if (ride.status !== "open" || ride.direction !== d.direction || !runsOn(ride, d.date)) return null;
  const p = placeByName(d.place);
  if (!p) return null;
  const pts = routePoints(ride);
  let dist = Infinity;
  for (let i = 0; i < pts.length - 1; i++) dist = Math.min(dist, segDist(p, pts[i], pts[i + 1]));
  const dt = Math.abs(toMin(ride.time) - toMin(d.time));
  if (dist > MAX_KM || dt > d.flex) return null;
  const score = Math.max(1, Math.round(100 - dist * 12 - dt * 0.7));
  return { dist, dt, score, exact: dist < 0.6 };
}

/** Vagas livres num dia. As vagas valem por dia: carona repetida tem `seats` vagas em cada dia. */
export function seatsLeft(ride: Ride, apps: Application[], date = ride.date) {
  return ride.seats - apps.filter((a) => a.rideId === ride.id && a.status === "accepted" && appDate(a, ride) === date).length;
}

export function rankRides(rides: Ride[], apps: Application[], d: Demand, riderId: string) {
  return rides
    .filter((r) => r.driverId !== riderId && seatsLeft(r, apps, d.date) > 0)
    .map((r) => ({ ride: r, ev: evaluate(r, d) }))
    .filter((x): x is { ride: Ride; ev: NonNullable<ReturnType<typeof evaluate>> } => !!x.ev)
    .sort((a, b) => b.ev.score - a.ev.score);
}
