import { requireUser } from "@/lib/auth";
import { getApps, getRides, getUsers, todayBR, userMap } from "@/lib/data";
import { isRecurring, nextDate, seatsLeft } from "@/lib/match";
import { dirTag, repeatTag, Route, whenRide } from "@/components/ui";
import { fmtDate } from "@/lib/data";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ dir?: string }> }) {
  await requireUser();
  const { dir } = await searchParams;
  const [rides, apps, users] = await Promise.all([getRides(), getApps(), getUsers()]);
  const um = userMap(users);
  const today = todayBR();
  // carona repetida aparece enquanto estiver ativa; as vagas mostradas são as do próximo dia
  const list = rides.filter((r) => r.status === "open" && (!dir || r.direction === dir)).map((r) => ({ r, next: nextDate(r, today) }))
    .filter((x): x is { r: typeof x.r; next: string } => !!x.next && (isRecurring(x.r) || seatsLeft(x.r, apps, x.next) > 0))
    .sort((a, b) => (a.next + a.r.time).localeCompare(b.next + b.r.time));
  return (<div><h1>Caronas disponíveis</h1>
    <div className="actions"><Link className="btn sec sm" href="/caronas">Todas</Link><Link className="btn sec sm" href="/caronas?dir=ida">☀️ Manhã</Link><Link className="btn sec sm" href="/caronas?dir=volta">🌆 Saída</Link>
      <Link className="btn sm" href="/procurar">Buscar a ideal para mim</Link></div>
    {list.length === 0 && <div className="card mut">Nenhuma carona publicada ainda. Seja o primeiro a <Link href="/oferecer">oferecer</Link>.</div>}
    {list.map(({ r, next }) => (<div className="card" key={r.id}><div className="split"><div>{dirTag(r.direction)} {repeatTag(r)}</div><b>{whenRide(r)}</b></div><Route ride={r} />
      <div className="mut">{um.get(r.driverId)?.name.split(" ")[0]} · {isRecurring(r) ? `${seatsLeft(r, apps, next)} de ${r.seats} vaga(s) no próximo dia (${fmtDate(next)})` : `${seatsLeft(r, apps)} de ${r.seats} vaga(s)`}{r.car ? ` · ${r.car}` : ""}</div>{r.notes && <div className="mut">“{r.notes}”</div>}</div>))}
  </div>);
}
