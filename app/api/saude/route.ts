// Verificação simples: diz qual armazenamento está em uso e se ele responde. Não expõe dados.
import { all, storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const t = Date.now();
  try {
    await all("places");
    return Response.json({ ok: true, modo: storageMode(), ms: Date.now() - t }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("saude: falha no armazenamento", err);
    return Response.json({ ok: false, modo: storageMode() }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
