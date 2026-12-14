import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

export default async function Home() {
  if (await currentUser()) redirect("/painel");
  return (<section className="hero">
    <h1>Greve de ônibus? Vá de carona para a Fundep.</h1>
    <p className="sub">Ofereça uma vaga no seu carro ou encontre uma carona. Manhã: de casa até a Fundep. Saída: da Fundep até o seu destino, com paradas no caminho. O sistema faz o match automaticamente.</p>
    <div className="actions"><Link className="btn" href="/cadastro">Criar conta</Link><Link className="btn sec" href="/entrar">Já tenho conta</Link></div>
    <div className="grid" style={{ marginTop: 24 }}>
      <div className="card"><b>1. Cadastre-se</b><p className="mut">Com e-mail e senha. Leva 1 minuto.</p></div>
      <div className="card"><b>2. Ofereça ou procure</b><p className="mut">Informe data, horário, ponto de partida/destino e paradas.</p></div>
      <div className="card"><b>3. Match</b><p className="mut">Mostramos as melhores caronas pela rota e horário. O motorista confirma e vocês trocam contato.</p></div>
    </div></section>);
}
