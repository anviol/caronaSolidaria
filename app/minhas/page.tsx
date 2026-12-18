import { cancelDemand, cancelRide, decideApplication } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { ensurePlaces, fmtDate, getApps, getDemands, getRides, getUsers, userMap } from "@/lib/data";
import { appDate, isRecurring, rankRides, seatsLeft, weekday } from "@/lib/match";
import { dirTag, DOW_SHORT, Flash, repeatTag, Route, statusTag, when, whenRide } from "@/components/ui";
import Link from "next/link";

const wa = (p: string) => `https://wa.me/55${p.replace(/\D/g, "").replace(/^55/, "")}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const u = await requireUser(); const sp = await searchParams;
  await ensurePlaces();
  const [rides, apps, users, demands] = await Promise.all([getRides(), getApps(), getUsers(), getDemands()]);
  const um = userMap(users);
  const myRides = rides.filter((r) => r.driverId === u.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const myDemands = demands.filter((d) => d.riderId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rideMap = new Map(rides.map((r) => [r.id, r]));
  return (<div><h1>Minhas caronas</h1><Flash erro={sp.erro} ok={sp.ok} />
    <h2>Eu ofereço</h2>
    {myRides.length === 0 && <div className="card mut">Você ainda não ofereceu caronas. <Link href="/oferecer">Oferecer agora</Link></div>}
    {myRides.map((r) => {
      const ra = apps.filter((a) => a.rideId === r.id && a.status !== "cancelled").sort((a, b) => appDate(a, r).localeCompare(appDate(b, r)));
      const waiting = demands.filter((d) => d.status === "open" && d.riderId !== u.id && rankRides([r], apps, d, "") .length > 0);
      return (<div className="card" key={r.id}><div className="split"><div>{dirTag(r.direction)} {repeatTag(r)} {statusTag(r.status)}</div><b>{whenRide(r)}</b></div>
        <Route ride={r} /><div className="mut">{isRecurring(r) ? `${r.seats} vaga(s) por dia` : `${seatsLeft(r, apps)} de ${r.seats} vaga(s) livres`}</div>
        {r.status === "open" && waiting.length > 0 && <div className="mut">🔎 {waiting.length} pessoa(s) procurando carona compatível com esta rota/horário.</div>}
        {ra.map((a) => { const p = um.get(a.riderId); return (<div key={a.id} className="item">
          <div className="split"><b>{p?.name}</b>{statusTag(a.status)}</div>{isRecurring(r) && <div><b>📅 {DOW_SHORT[weekday(appDate(a, r))]}, {fmtDate(appDate(a, r))}</b> <span className="mut">· {seatsLeft(r, apps, appDate(a, r))} vaga(s) livre(s) neste dia</span></div>}
          <div className="mut">Embarque/desembarque: {a.place} · {a.score}% compatível</div>
          {a.message && <div className="mut">“{a.message}”</div>}
          {a.status === "accepted" && p && <div>📱 <a href={wa(p.phone)}>{p.phone}</a></div>}
          <div className="actions">
            {a.status === "pending" && <><form action={decideApplication}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="decision" value="accept" /><button className="btn ok sm">Aceitar</button></form>
              <form action={decideApplication}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="decision" value="reject" /><button className="btn bad sm">Recusar</button></form></>}
            {a.status === "accepted" && <form action={decideApplication}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="decision" value="cancel" /><button className="btn bad sm">Cancelar</button></form>}
          </div></div>); })}
        {r.status === "open" && <form action={cancelRide}><input type="hidden" name="id" value={r.id} /><button className="btn sec sm" style={{ marginTop: 10 }}>Cancelar carona</button></form>}
      </div>);
    })}
    <h2>Eu procuro</h2>
    {myDemands.length === 0 && <div className="card mut">Nenhum pedido ainda. <Link href="/procurar">Procurar carona</Link></div>}
    {myDemands.map((d) => { const da = apps.filter((a) => a.demandId === d.id && a.status !== "cancelled"); return (
      <div className="card" key={d.id}><div className="split"><div>{dirTag(d.direction)} {statusTag(d.status)}</div><b>{when(d)}</b></div>
        <div className="mut">{d.place} (±{d.flex} min)</div>
        {da.map((a) => { const r = rideMap.get(a.rideId); const drv = um.get(a.driverId); return (<div key={a.id} className="mut" style={{ marginTop: 8 }}>
          {statusTag(a.status)} {r && <Route ride={r} />} {drv?.name} {a.status === "accepted" && drv && <>· 📱 <a href={wa(drv.phone)}>{drv.phone}</a></>}
          {["pending", "accepted"].includes(a.status) && <form action={decideApplication} style={{ display: "inline" }}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="decision" value="cancel" /> <button className="btn bad sm">Cancelar</button></form>}</div>); })}
        <div className="actions">{["open", "matched"].includes(d.status) && <Link className="btn sm" href={`/procurar/${d.id}`}>Ver caronas compatíveis</Link>}
          {["open", "matched"].includes(d.status) && <form action={cancelDemand}><input type="hidden" name="id" value={d.id} /><button className="btn sec sm">Cancelar pedido</button></form>}</div>
      </div>); })}
  </div>);
}
