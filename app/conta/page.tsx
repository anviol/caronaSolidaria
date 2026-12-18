import Link from "next/link";
import { hasPassword, requireUser } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { Flash } from "@/components/ui";
import GoogleButton from "@/components/GoogleButton";
import { logout, setPassword, unlinkGoogle, updateProfile } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const u = await requireUser();
  const { erro, ok } = await searchParams;
  const pw = hasPassword(u);
  const canUnlink = pw || !!u.msSub;
  return (<div style={{ maxWidth: 520, margin: "0 auto" }}>
    <h1>Minha conta</h1><p className="sub">{u.email}</p>
    <Flash erro={erro} ok={ok} />

    <h2>Formas de entrar</h2>
    <div className="card"><ul className="methods">
      <li><span>✉️ E-mail e senha</span><b className="mut">{pw ? "Ativa" : "Sem senha"}</b></li>
      {(googleEnabled() || u.googleSub) && <li><span>Google</span>
        {u.googleSub
          ? (canUnlink
            ? <form action={unlinkGoogle}><button className="btn sec sm">Desligar</button></form>
            : <b className="mut">Ligada</b>)
          : <GoogleButton label="Ligar conta Google" href="/api/auth/google?modo=vincular" />}
      </li>}
      {u.msSub && <li><span>Microsoft</span><b className="mut">Ligada</b></li>}
    </ul>
    {u.googleSub && !canUnlink && <p className="mut" style={{ margin: "8px 0 0" }}>Para poder desligar o Google, crie uma senha abaixo.</p>}
    </div>

    <h2>{pw ? "Trocar senha" : "Criar senha"}</h2>
    <form action={setPassword} className="card">
      {!pw && <p className="mut" style={{ marginTop: 0 }}>Com uma senha você também pode entrar só com e-mail e senha.</p>}
      <input type="text" name="username" autoComplete="username" defaultValue={u.email} hidden readOnly />
      {pw && <><label htmlFor="current">Senha atual</label><input id="current" name="current" type="password" required autoComplete="current-password" /></>}
      <label htmlFor="password">Nova senha (mín. 6 caracteres)</label><input id="password" name="password" type="password" minLength={6} required autoComplete="new-password" />
      <label htmlFor="password2">Repita a nova senha</label><input id="password2" name="password2" type="password" minLength={6} required autoComplete="new-password" />
      <button className="btn block">{pw ? "Trocar senha" : "Criar senha"}</button>
    </form>

    <h2>Seus dados</h2>
    <form action={updateProfile} className="card">
      <label htmlFor="name">Nome completo</label><input id="name" name="name" required defaultValue={u.name} autoComplete="name" />
      <label htmlFor="phone">WhatsApp / telefone (com DDD)</label><input id="phone" name="phone" type="tel" required defaultValue={u.phone} autoComplete="tel" />
      <button className="btn block">Salvar</button>
    </form>
    <div className="actions">
      {u.admin && <Link className="btn sec" href="/admin">Painel do admin</Link>}
      <form action={logout}><button className="btn sec">Sair da conta</button></form>
    </div>
    <p className="mut">Para apagar sua conta e seus dados, veja a <Link href="/privacidade">Política de Privacidade</Link>.</p>
  </div>);
}
