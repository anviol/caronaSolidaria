import { headers } from "next/headers";
import { newId, save } from "./store";
import { LogEntry, User } from "./types";

export async function log(actor: Pick<User, "id" | "name"> | null, action: string, entity: string, entityId: string, details = "") {
  let ip = "";
  try {
    ip = ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim();
  } catch {}
  const id = `${new Date().toISOString().replace(/[:.]/g, "-")}-${newId()}`;
  const e: LogEntry = {
    id, ts: new Date().toISOString(), actorId: actor?.id || "", actorName: actor?.name || "anônimo",
    action, entity, entityId, details, ip,
  };
  try { await save("logs", e); } catch (err) { console.error("falha ao gravar log", err); }
}
