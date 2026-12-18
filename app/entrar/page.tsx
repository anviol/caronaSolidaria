import Link from "next/link";
import { login } from "@/app/actions";
import { Flash } from "@/components/ui";
import SocialLogin from "@/components/SocialLogin";
import { googleEnabled } from "@/lib/google";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { erro, ok } = await searchParams;
  return (<div style={{ maxWidth: 460, margin: "0 auto" }}>
    <h1>Entrar</h1><Flash erro={erro} ok={ok} />
    <SocialLogin />
    <form action={login} className="card">
      <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Senha</label><input id="password" name="password" type="password" required autoComplete="current-password" />
      <button className="btn block">Entrar</button>
    </form>
    {googleEnabled() && <p className="mut">Esqueceu a senha? Se o seu e-mail é uma conta Google, entre com o Google e crie uma nova senha em &quot;Conta&quot;.</p>}
    <p className="mut">Primeira vez? <Link href="/cadastro">Criar conta</Link> · <Link href="/privacidade">Política de Privacidade</Link></p></div>);
}
