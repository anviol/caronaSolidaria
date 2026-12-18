import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readToken } from "@/lib/auth";
import { LINK_COOKIE, PendingLink } from "@/lib/google";
import { Flash } from "@/components/ui";
import { linkGoogleResetPassword, linkGoogleWithPassword } from "@/app/actions";

export const dynamic = "force-dynamic";

// Chega aqui quem entrou com o Google e já tinha conta com senha (mesmo e-mail) nunca confirmada.
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const p = readToken<PendingLink>((await cookies()).get(LINK_COOKIE)?.value);
  if (!p) redirect(`/entrar?erro=${encodeURIComponent("O tempo para ligar a conta acabou. Entre com o Google de novo.")}`);
  const { erro } = await searchParams;
  return (<div style={{ maxWidth: 460, margin: "0 auto" }}>
    <h1>Ligar sua conta Google</h1>
    <p className="sub">Já existe uma conta com o e-mail <b>{p.email}</b> criada com senha. Confirme a senha uma única vez para ligar o Google a ela. Depois você poderá entrar dos dois jeitos.</p>
    <Flash erro={erro} />
    <form action={linkGoogleWithPassword} className="card">
      <input type="text" name="username" autoComplete="username" defaultValue={p.email} hidden readOnly />
      <label htmlFor="password">Senha desta conta</label><input id="password" name="password" type="password" required autoComplete="current-password" />
      <button className="btn block">Confirmar e ligar</button>
    </form>
    <form action={linkGoogleResetPassword} className="card">
      <b>Não sei a senha ou não fui eu que criei esta conta</b>
      <p className="mut" style={{ margin: "6px 0 0" }}>O Google confirmou que este e-mail é seu. Ligamos a conta ao Google, desativamos a senha antiga e desconectamos outros aparelhos. Depois confira seus dados em &quot;Conta&quot;.</p>
      <button className="btn sec block">Ligar sem a senha</button>
    </form>
    <p className="mut"><Link href="/entrar">Cancelar</Link></p></div>);
}
