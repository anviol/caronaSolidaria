import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { migrarBlob } from "@/app/actions";
import { storageMode } from "@/lib/store";
import { Flash } from "@/components/ui";
import { getApps, getDemands, getLogs, getRides, getUsers, userMap } from "@/lib/data";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireAdmin();
  const { erro, ok } = await searchParams;
  const canMigrate = storageMode() === "postgres" && !!process.env.BLOB_READ_WRITE_TOKEN;
  const [users, rides, demands, apps, logs] = await Promise.all([getUsers(), getRides(), getDemands(), getApps(), getLogs()]);
  const um = userMap(users);
  const matches = apps.filter((a) => a.status === "accepted");
  const tally = (xs: string[]) => Object.entries(xs.reduce<Record<string, number>>((m, x) => ((m[x] = (m[x] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const stats = [["Usuários", users.length], ["Caronas oferecidas", rides.length], ["Pedidos de carona", demands.length], ["Candidaturas", apps.length], ["Matches confirmados", matches.length],
    ["Demanda sem match", demands.filter((d) => d.status === "open").length]];
  return (<div><h1>Painel administrativo</h1><p className="sub">Dados do programa de caronas.</p>
    <Flash erro={erro} ok={ok} />
    {canMigrate && <form action={migrarBlob} className="card"><b>Dados antigos (Vercel Blob)</b><p className="mut">Copia para o banco novo o que estava no armazenamento antigo. Só funciona depois que a Vercel liberar o Blob de novo. Pode clicar mais de uma vez: não duplica.</p><button className="btn sm" type="submit">Trazer dados antigos</button></form>}
    <div className="actions"><Link className="btn sm" href="/admin/export?tipo=logs">⬇ Log completo (CSV)</Link><Link className="btn sm" href="/admin/export?tipo=matches">⬇ Matches (CSV)</Link>
      <Link className="btn sm" href="/admin/export?tipo=caronas">⬇ Caronas (CSV)</Link><Link className="btn sm" href="/admin/export?tipo=pedidos">⬇ Pedidos (CSV)</Link></div>
    <div className="grid" style={{ marginTop: 12 }}>{stats.map(([k, v]) => <div className="card" key={k as string}><div className="stat">{v}</div><div className="mut">{k}</div></div>)}</div>
    <div className="grid"><div className="card"><b>Bairros com mais oferta</b>{tally(rides.map((r) => r.place)).map(([k, v]) => <div key={k}>{k}: {v}</div>)}</div>
      <div className="card"><b>Bairros com mais demanda</b>{tally(demands.map((d) => d.place)).map(([k, v]) => <div key={k}>{k}: {v}</div>)}</div></div>
    <h2>Últimos registros (log)</h2><div className="card scroll"><table><thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Detalhes</th></tr></thead><tbody>
      {logs.slice(0, 150).map((l) => <tr key={l.id}><td>{new Date(l.ts).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</td><td>{um.get(l.actorId)?.name || l.actorName}</td><td>{l.action}</td><td>{l.details}</td></tr>)}
    </tbody></table></div></div>);
}
