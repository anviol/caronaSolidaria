import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Flash } from "@/components/ui";
import { completeProfile } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/entrar");
  if (u.phone) redirect("/painel");
  const { erro } = await searchParams;
  return (<div style={{ maxWidth: 460, margin: "0 auto" }}>
    <h1>Quase lá, {u.name.split(" ")[0]}!</h1><p className="sub">Precisamos do seu WhatsApp para combinar a carona com quem for confirmado com você.</p>
    <Flash erro={erro} />
    <form action={completeProfile} className="card">
      <label htmlFor="phone">WhatsApp / telefone (com DDD)</label><input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="(31) 99999-9999" />
      <label style={{ display: "flex", gap: 8, fontWeight: 500 }}><input type="checkbox" name="consent" style={{ width: "auto", minHeight: 0 }} />
        <span>Concordo que meus dados e registros de uso do programa de caronas sejam armazenados e possam ser compartilhados com a Fundep para fins de organização e análise do programa. Meu telefone só é exibido a quem tiver carona confirmada comigo.</span></label>
      <button className="btn block">Continuar</button>
    </form></div>);
}
