import Link from "next/link";
import { register } from "@/app/actions";
import { ConsentCheckbox, Flash } from "@/components/ui";
import SocialLogin from "@/components/SocialLogin";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (<div style={{ maxWidth: 460, margin: "0 auto" }}>
    <h1>Criar conta</h1><p className="sub">Todos podem oferecer e pedir carona.</p>
    <Flash erro={erro} />
    <SocialLogin signup />
    <form action={register} className="card">
      <label htmlFor="name">Nome completo</label><input id="name" name="name" required autoComplete="name" />
      <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="phone">WhatsApp / telefone (com DDD)</label><input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="(31) 99999-9999" />
      <label htmlFor="password">Senha (mín. 6 caracteres)</label><input id="password" name="password" type="password" minLength={6} required autoComplete="new-password" />
      <ConsentCheckbox />
      <button className="btn block">Cadastrar e entrar</button>
    </form>
    <p className="mut">Já tem conta? <Link href="/entrar">Entrar</Link> · <Link href="/privacidade">Política de Privacidade</Link></p></div>);
}
