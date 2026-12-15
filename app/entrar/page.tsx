import Link from "next/link";
import { login } from "@/app/actions";
import { Flash } from "@/components/ui";
import MicrosoftButton from "@/components/MicrosoftButton";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (<div style={{ maxWidth: 460, margin: "0 auto" }}>
    <h1>Entrar</h1><Flash erro={erro} />
    <MicrosoftButton />
    <form action={login} className="card">
      <label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Senha</label><input id="password" name="password" type="password" required autoComplete="current-password" />
      <button className="btn block">Entrar</button>
    </form>
    <p className="mut">Primeira vez? <Link href="/cadastro">Criar conta</Link></p></div>);
}
