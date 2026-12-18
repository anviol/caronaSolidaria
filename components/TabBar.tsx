"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Menu de abas fixo embaixo, só no celular (o CSS esconde no computador). Ícones em traço único, 24px.
const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  offer: <><path d="M5 17h14M6 17l1.5-5h9L18 17" /><circle cx="8" cy="17.5" r="1.5" /><circle cx="16" cy="17.5" r="1.5" /><path d="M12 3v6M9 6h6" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
};
const TABS: [string, string, keyof typeof I][] = [
  ["/painel", "Início", "home"], ["/oferecer", "Oferecer", "offer"], ["/procurar", "Procurar", "search"], ["/minhas", "Minhas", "list"], ["/conta", "Conta", "user"],
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Menu principal">
      {TABS.map(([href, label, icon]) => {
        const on = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[icon]}</svg>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
