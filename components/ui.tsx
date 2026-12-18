import Link from "next/link";
import { allPlaces, allRegions } from "@/lib/places";
import ThemeToggle from "./ThemeToggle";
import TabBar from "./TabBar";
import { logout } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { fmtDate, todayBR } from "@/lib/data";
import { Ride } from "@/lib/types";
import { routeLabel } from "@/lib/match";

export async function Nav() {
  const u = await currentUser();
  return (
    <header className="top"><div className="wrap">
      <Link href={u ? "/painel" : "/"} className="brand">🚗 Carona <b>Fundep</b></Link>
      <nav>
        {u ? (<>
          {/* no celular estes links vão para o menu de abas embaixo; Sair e Admin ficam em /conta */}
          <span className="desk"><Link href="/oferecer">Oferecer</Link><Link href="/procurar">Procurar</Link>
          <Link href="/caronas">Caronas</Link><Link href="/minhas">Minhas</Link>
          <Link href="/conta">Conta</Link>
          {u.admin && <Link href="/admin">Admin</Link>}
          <form action={logout}><button type="submit">Sair</button></form></span>
        </>) : (<><Link href="/entrar">Entrar</Link><Link href="/cadastro">Cadastrar</Link></>)}
        <ThemeToggle />
      </nav>
    </div>{u && <TabBar />}</header>
  );
}

export function Flash({ erro, ok }: { erro?: string; ok?: string }) {
  return <>{erro && <div className="flash err" role="alert">{erro}</div>}{ok && <div className="flash ok">{ok}</div>}</>;
}

export function PlaceOptions() {
  const places = allPlaces();
  return <>{allRegions().map((r) => <optgroup key={r} label={r}>{places.filter((p) => p.region === r).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}</optgroup>)}</>;
}
export function PlaceSelect({ name, defaultValue, label, back = "/oferecer" }: { name: string; defaultValue?: string; label: string; back?: string }) {
  return (<><label htmlFor={name}>{label}</label>
    <select id={name} name={name} required defaultValue={defaultValue || ""}>
      <option value="" disabled>Selecione o bairro ou cidade…</option>
      <PlaceOptions />
    </select>
    <p className="muted" style={{ margin: "6px 0 0", fontSize: ".85rem" }}>Não achou? <a href={`/bairro/novo?voltar=${encodeURIComponent(back)}`}>Cadastrar novo bairro</a></p></>);
}

export function DirectionSelect({ defaultValue }: { defaultValue?: string }) {
  return (<><label htmlFor="direction">Sentido</label>
    <select id="direction" name="direction" required defaultValue={defaultValue || "ida"}>
      <option value="ida">☀️ Manhã — de casa até a Fundep</option>
      <option value="volta">🌆 Saída — da Fundep até o destino</option>
    </select></>);
}

export const dirTag = (d: string) => <span className={`tag ${d}`}>{d === "ida" ? "☀️ Ida → Fundep" : "🌆 Volta ← Fundep"}</span>;
export const statusTag = (s: string) => <span className={`tag ${s}`}>{({ pending: "Aguardando", accepted: "Confirmada", rejected: "Recusada", cancelled: "Cancelada", open: "Aberta", matched: "Com carona" } as Record<string, string>)[s] || s}</span>;

export function Route({ ride }: { ride: Ride }) {
  const l = routeLabel(ride);
  return <div className="route">{l.map((p, i) => <span key={i}>{i > 0 && <i> → </i>}{p}</span>)}</div>;
}
export const when = (r: { date: string; time: string }) => `${fmtDate(r.date)} às ${r.time}`;

// ── Caronas repetidas ──
export const WEEK = [1, 2, 3, 4, 5, 6, 0]; // ordem de exibição: seg … dom
export const DOW_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DOW_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "Seg a sex", "Todos os dias", "Toda segunda", "Seg, qua e sex". */
export function daysLabel(days: number[]) {
  const d = WEEK.filter((x) => days.includes(x));
  const key = d.join("");
  if (d.length === 7) return "Todos os dias";
  if (key === "12345") return "Seg a sex";
  if (key === "123456") return "Seg a sáb";
  if (d.length === 1) return `${d[0] === 0 || d[0] === 6 ? "Todo" : "Toda"} ${DOW_LONG[d[0]]}`;
  const names = d.map((x) => DOW_SHORT[x]);
  return cap(`${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`);
}
/** Quando a carona acontece: data única ou "Seg a sex às 07:30 · a partir de 20/12/2026". */
export function whenRide(r: Ride) {
  if (!r.days?.length) return when(r);
  return `${daysLabel(r.days)} às ${r.time}${r.date > todayBR() ? ` · a partir de ${fmtDate(r.date)}` : ""}`;
}
export const repeatTag = (r: Ride) => (r.days?.length ? <span className="tag rep">🔁 Repete</span> : null);

export function ConsentCheckbox() {
  return (<label style={{ display: "flex", gap: 8, fontWeight: 500 }}><input type="checkbox" name="consent" style={{ width: "auto", minHeight: 0 }} />
    <span>Concordo que meus dados (nome, e-mail, telefone, bairros e caronas) sejam guardados e usados só para organizar as caronas, conforme a <a href="/privacidade" target="_blank">Política de Privacidade</a>. Meu telefone só aparece para quem tiver carona confirmada comigo.</span></label>);
}
