import Link from "next/link";
import { createDemand } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { ensurePlaces, todayBR } from "@/lib/data";
import { DirectionSelect, Flash, PlaceSelect } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireUser();
  await ensurePlaces();
  const { erro, ok } = await searchParams;
  return (<div style={{ maxWidth: 560, margin: "0 auto" }}>
    <h1>Procurar carona</h1>
    <p className="sub">Diga onde você está (manhã) ou para onde vai (saída). Encontramos as caronas que passam perto de você no horário.</p>
    <Flash erro={erro} ok={ok} />
    <form action={createDemand} className="card">
      <DirectionSelect />
      <div className="row"><div><label htmlFor="date">Data</label><input id="date" name="date" type="date" min={todayBR()} defaultValue={todayBR()} required /></div>
        <div><label htmlFor="time">Horário desejado</label><input id="time" name="time" type="time" required /></div></div>
      <label htmlFor="flex">Flexibilidade de horário</label>
      <select id="flex" name="flex" defaultValue="30"><option value="15">± 15 min</option><option value="30">± 30 min</option><option value="45">± 45 min</option><option value="60">± 1 hora</option><option value="90">± 1h30</option></select>
      <PlaceSelect name="place" label="Seu bairro/cidade (manhã: onde embarca; saída: onde desce)" back="/procurar" />
      <label htmlFor="notes">Observações (opcional)</label><textarea id="notes" name="notes" />
      <button className="btn block">Buscar caronas</button>
    </form>
    <p className="mut">Prefere olhar tudo? <Link href="/caronas">Ver todas as caronas disponíveis</Link></p></div>);
}
