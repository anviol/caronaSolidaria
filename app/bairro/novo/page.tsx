import { createPlace } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { ensurePlaces } from "@/lib/data";
import { Flash, PlaceOptions } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; voltar?: string }> }) {
  await requireUser();
  await ensurePlaces();
  const { erro, voltar } = await searchParams;
  const back = voltar === "/procurar" ? "/procurar" : "/oferecer";
  return (<div style={{ maxWidth: 560, margin: "0 auto" }}>
    <h1>Cadastrar novo bairro</h1>
    <p className="sub">Não encontrou seu bairro na lista? Cadastre aqui. Ele fica disponível para todos. Como não temos o mapa exato, usamos a localização do bairro vizinho mais próximo para calcular os matches.</p>
    <Flash erro={erro} />
    <form action={createPlace} className="card">
      <input type="hidden" name="voltar" value={back} />
      <label htmlFor="name">Nome do bairro</label>
      <input id="name" name="name" required minLength={3} maxLength={60} placeholder="Ex.: Bairro Novo (Contagem)" />
      <label htmlFor="near">Bairro mais próximo que já está na lista</label>
      <select id="near" name="near" required defaultValue=""><option value="" disabled>Selecione…</option><PlaceOptions /></select>
      <button className="btn block">Cadastrar bairro</button>
      <a className="btn sec block" href={back} style={{ marginTop: 8 }}>Voltar</a>
    </form></div>);
}
