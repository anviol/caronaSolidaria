import { createRide } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { ensurePlaces, todayBR } from "@/lib/data";
import { DirectionSelect, DOW_SHORT, Flash, PlaceOptions, PlaceSelect, WEEK } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireUser();
  await ensurePlaces();
  const { erro, ok } = await searchParams;
  return (<div style={{ maxWidth: 560, margin: "0 auto" }}>
    <h1>Oferecer carona</h1>
    <p className="sub">Manhã: parte de um ponto e vai até a Fundep. Saída: sai da Fundep e vai até o destino final. Marque as paradas por onde você passa.</p>
    <Flash erro={erro} ok={ok} />
    <form action={createRide} className="card">
      <DirectionSelect />
      <fieldset className="freq">
        <legend>Quando?</legend>
        <div className="seg">
          <label><input type="radio" name="freq" value="unico" defaultChecked /><span>Só um dia</span></label>
          <label><input type="radio" name="freq" value="uteis" /><span>Seg a sex</span></label>
          <label><input type="radio" name="freq" value="dias" /><span>Escolher dias</span></label>
        </div>
        <div className="days" role="group" aria-label="Dias da semana">
          {WEEK.map((d) => <label key={d}><input type="checkbox" name="days" value={d} /><span>{DOW_SHORT[d]}</span></label>)}
        </div>
        <p className="mut rep-hint">A carona se repete toda semana nesses dias, até você cancelar. As vagas valem para cada dia.</p>
        <div className="row"><div><label htmlFor="date"><span className="d-one">Data</span><span className="d-rep">A partir de</span></label><input id="date" name="date" type="date" min={todayBR()} defaultValue={todayBR()} required /></div>
          <div><label htmlFor="time">Horário de saída</label><input id="time" name="time" type="time" required /></div></div>
      </fieldset>
      <PlaceSelect name="place" label="Ponto de partida (manhã) ou destino final (saída)" back="/oferecer" />
      <label>Paradas no caminho (opcional, na ordem em que você passa)</label>
      <div className="row">{[1, 2, 3, 4].map((n) => <select key={n} name="stops" defaultValue="" aria-label={`Parada ${n}`}><option value="">Parada {n} — nenhuma</option><PlaceOptions /></select>)}</div>
      <div className="row"><div><label htmlFor="seats">Vagas</label><input id="seats" name="seats" type="number" min={1} max={8} defaultValue={3} required /></div>
        <div><label htmlFor="car">Carro (opcional)</label><input id="car" name="car" placeholder="Ex.: Onix prata" /></div></div>
      <label htmlFor="notes">Observações (opcional)</label><textarea id="notes" name="notes" placeholder="Ponto de encontro, pontualidade, etc." />
      <button className="btn block">Publicar carona</button>
    </form></div>);
}
