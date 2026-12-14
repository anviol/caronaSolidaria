import { requireUser } from "@/lib/auth";
import { getApps, getRides, getUsers, todayBR, userMap } from "@/lib/data";
import { seatsLeft } from "@/lib/match";
import { dirTag, Route, when } from "@/components/ui";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ dir?: string }> }) {
  await requireUser();
  const { dir } = await searchParams;
  const [rides, apps, users] = await Promise.all([getRides(), getApps(), getUsers()]);
  const um = userMap(users);
  const list = rides.filter((r) => r.status === "open" && r.date >= todayBR() && (!dir || r.direction === dir) && seatsLeft(r, apps) > 0)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (<div><h1>Caronas disponíveis</h1>
    <div className="actions"><Link className="btn sec sm" href="/caronas">Todas</Link><Link className="btn sec sm" href="/caronas?dir=ida">☀️ Manhã</Link><Link className="btn sec sm" href="/caronas?dir=volta">🌆 Saída</Link>
      <Link className="btn sm" href="/procurar">Buscar a ideal para mim</Link></div>
    {list.length === 0 && <div className="card mut">Nenhuma carona publicada ainda. Seja o primeiro a <Link href="/oferecer">oferecer</Link>.</div>}
    {list.map((r) => (<div className="card" key={r.id}><div className="split">{dirTag(r.direction)}<b>{when(r)}</b></div><Route ride={r} />
      <div className="mut">{um.get(r.driverId)?.name.split(" ")[0]} · {seatsLeft(r, apps)} de {r.seats} vaga(s){r.car ? ` · ${r.car}` : ""}</div>{r.notes && <div className="mut">“{r.notes}”</div>}</div>))}
  </div>);
}
