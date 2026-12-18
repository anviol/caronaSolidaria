import { notFound } from "next/navigation";
import Link from "next/link";
import { applyToRide, cancelDemand } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { ensurePlaces, getApps, getRides, getUsers, userMap } from "@/lib/data";
import { load } from "@/lib/store";
import { rankRides, seatsLeft } from "@/lib/match";
import { Demand } from "@/lib/types";
import { dirTag, Flash, repeatTag, Route, statusTag, when } from "@/components/ui";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const u = await requireUser();
  const { id } = await params; const sp = await searchParams;
  await ensurePlaces();
  const d = await load<Demand>("demands", id);
  if (!d || d.riderId !== u.id) notFound();
  const [rides, apps, users] = await Promise.all([getRides(), getApps(), getUsers()]);
  const um = userMap(users);
  const ranked = rankRides(rides, apps, d, u.id);
  const mine = apps.filter((a) => a.demandId === d.id && a.status !== "cancelled");
  return (<div>
    <h1>Caronas compatíveis</h1>
    <p className="sub">{dirTag(d.direction)} {when(d)} (±{d.flex} min) · {d.place} {statusTag(d.status)}</p>
    <Flash erro={sp.erro} ok={sp.ok} />
    {ranked.length === 0 && <div className="card"><b>Ainda não há caronas compatíveis.</b>
      <p className="mut">Seu pedido ficou registrado. Quando um motorista publicar uma carona nessa rota e horário, ela aparecerá aqui. Volte mais tarde ou aumente a flexibilidade de horário.</p>
      <div className="actions"><Link className="btn sec sm" href="/procurar">Nova busca</Link></div></div>}
    {ranked.map(({ ride, ev }, i) => {
      const drv = um.get(ride.driverId); const ap = mine.find((a) => a.rideId === ride.id);
      return (<div className="card" key={ride.id}>
        <div className="split"><div>{i === 0 && <span className="tag accepted">⭐ Melhor match</span>} {dirTag(ride.direction)} {repeatTag(ride)}</div><b>{ev.score}% compatível</b></div>
        <Route ride={ride} />
        <div className="mut">{when({ date: d.date, time: ride.time })} · {drv?.name.split(" ")[0]} · {seatsLeft(ride, apps, d.date)} vaga(s){ride.car ? ` · ${ride.car}` : ""}</div>
        <div className="mut">{ev.exact ? "Passa pelo seu ponto" : `Passa a ~${ev.dist.toFixed(1)} km do seu ponto`} · diferença de {ev.dt} min</div>
        {ride.notes && <div className="mut">“{ride.notes}”</div>}
        {ap ? <div className="actions">{statusTag(ap.status)}{ap.status === "accepted" && drv && <span>📱 {drv.name}: <a href={`https://wa.me/55${drv.phone.replace(/\D/g, "").replace(/^55/, "")}`}>{drv.phone}</a></span>}</div> :
          <form action={applyToRide}><input type="hidden" name="rideId" value={ride.id} /><input type="hidden" name="demandId" value={d.id} />
            <input name="message" placeholder="Mensagem ao motorista (opcional)" maxLength={200} style={{ marginTop: 10 }} />
            <button className="btn block">Pedir carona</button></form>}
      </div>);
    })}
    {d.status !== "cancelled" && <form action={cancelDemand}><input type="hidden" name="id" value={d.id} /><button className="btn bad sm">Cancelar este pedido</button></form>}
  </div>);
}
