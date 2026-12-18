import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Nav } from "@/components/ui";

export const metadata: Metadata = { title: "Carona Fundep", description: "Caronas solidárias para ir e voltar da Fundep durante a greve de ônibus." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="pt-BR" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}` }} /></head><body><Nav /><main className="wrap">{children}</main>
    <footer className="wrap mut">Carona Fundep · iniciativa colaborativa durante a greve de ônibus. Seus dados são usados só para organizar as caronas. <a href="/privacidade">Política de Privacidade</a></footer>
  </body></html>);
}
