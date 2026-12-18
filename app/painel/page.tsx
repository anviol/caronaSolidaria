import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getApps, getRides, getUsers, todayBR, userMap } from "@/lib/data";
import { appDate, nextDate, seatsLeft } from "@/lib/match";
import { dirTag, Route, when } from "@/components/ui";

export default async function Page() {
  const u = await requireUser();
  const [rides, apps, users] = await Promise.all([getRides(), getApps(), getUsers()]);
  const um = userMap(users), rm = new Map(rides.map((r) => [r.id, r]));
  const today = todayBR();
  const open = rides.filter((r) => { const n = r.status === "open" && nextDate(r, today); return !!n && seatsLeft(r, apps, n) > 0; }).length;
  const mineConfirmed = apps.filter((a) => { const r = rm.get(a.rideId); return a.status === "accepted" && (a.riderId === u.id || a.driverId === u.id) && !!r && appDate(a, r) >= today; })
    .sort((a, b) => (appDate(a, rm.get(a.rideId)!) + rm.get(a.rideId)!.time).localeCompare(appDate(b, rm.get(b.rideId)!) + rm.get(b.rideId)!.time));
  const pendingForMe = apps.filter((a) => a.status === "pending" && a.driverId === u.id).length;
  return (<div><h1>Olá, {u.name.split(" ")[0]} 👋</h1><p className="sub">O que você precisa hoje?</p>
    <div className="grid"><Link className="btn" href="/oferecer">🚗 Oferecer carona</Link><Link className="btn" href="/procurar">🙋 Preciso de carona</Link></div>
    {pendingForMe > 0 && <div className="card"><b>🔔 {pendingForMe} pedido(s) aguardando sua resposta.</b> <Link href="/minhas">Responder</Link></div>}
    <h2>Suas caronas confirmadas</h2>
    {mineConfirmed.length === 0 && <div className="card mut">Nenhuma carona confirmada ainda.</div>}
    {mineConfirmed.map((a) => { const r = rm.get(a.rideId)!; const other = um.get(a.riderId === u.id ? a.driverId : a.riderId);
      return (<div className="card" key={a.id}><div className="split">{dirTag(r.direction)}<b>{when({ date: appDate(a, r), time: r.time })}</b></div><Route ride={r} />
        <div className="mut">{a.riderId === u.id ? "Motorista" : "Caroneiro"}: {other?.name} · 📱 {other?.phone}</div></div>); })}
    <div className="card"><span className="stat">{open}</span> <span className="mut">caronas com vaga disponíveis · <Link href="/caronas">ver todas</Link></span></div>
  </div>);
}
