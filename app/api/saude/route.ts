// Verificação simples: diz qual armazenamento está em uso e se ele responde. Não expõe dados.
import { all, load, storageMode } from "@/lib/store";
import { ensureMigrated } from "@/lib/migrate";

export const dynamic = "force-dynamic";

export async function GET() {
  const t = Date.now();
  try {
    await ensureMigrated();
    await all("places");
    const migrado = storageMode() === "postgres" ? !!(await load("meta", "migracao-blob")) : null;
    return Response.json({ ok: true, modo: storageMode(), migrado, ms: Date.now() - t }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("saude: falha no armazenamento", err);
    return Response.json({ ok: false, modo: storageMode() }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
