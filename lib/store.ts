// Camada de persistência.
// - Produção: Postgres (Neon) quando há DATABASE_URL. Tabela única `docs`, um JSON por entidade.
// - Sem DATABASE_URL e com BLOB_READ_WRITE_TOKEN: Vercel Blob privado (modo antigo).
// - Sem nenhum dos dois: arquivos locais em .data/ (desenvolvimento).
import { neon } from "@neondatabase/serverless";
import { put, get, list, del } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";

const DB_URL = process.env.DATABASE_URL || "";
const usePg = !!DB_URL;
const useBlob = !usePg && !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL = path.join(process.cwd(), ".data");

// ── Postgres (Neon, via HTTP: sem conexão aberta, bom para funções serverless) ──
const sql = usePg ? neon(DB_URL) : null;
let ready: Promise<unknown> | null = null;
/** Cria a tabela na primeira vez (uma vez por instância da função). */
async function db() {
  if (!sql) throw new Error("DATABASE_URL não configurada");
  ready ||= sql`
    CREATE TABLE IF NOT EXISTS docs (
      coll text NOT NULL,
      id text NOT NULL,
      data jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (coll, id)
    )`.catch((e) => { ready = null; throw e; });
  await ready;
  return sql;
}

async function streamToString(s: ReadableStream): Promise<string> {
  return await new Response(s).text();
}

export async function save<T extends { id: string }>(coll: string, obj: T): Promise<T> {
  const body = JSON.stringify(obj);
  if (usePg) {
    const q = await db();
    await q`INSERT INTO docs (coll, id, data) VALUES (${coll}, ${obj.id}, ${body}::jsonb)
            ON CONFLICT (coll, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
  } else if (useBlob) {
    await put(`${coll}/${obj.id}.json`, body, {
      access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false,
    });
  } else {
    await fs.mkdir(path.join(LOCAL, coll), { recursive: true });
    await fs.writeFile(path.join(LOCAL, coll, `${obj.id}.json`), body);
  }
  return obj;
}

/** Grava só se ainda não existir (usado na migração). Retorna true se gravou. */
export async function insertIfAbsent<T extends { id: string }>(coll: string, obj: T): Promise<boolean> {
  if (!usePg) throw new Error("A migração precisa da DATABASE_URL configurada.");
  const q = await db();
  const r = (await q`INSERT INTO docs (coll, id, data) VALUES (${coll}, ${obj.id}, ${JSON.stringify(obj)}::jsonb)
                     ON CONFLICT (coll, id) DO NOTHING RETURNING id`) as unknown[];
  return r.length > 0;
}

export async function load<T>(coll: string, id: string): Promise<T | null> {
  if (!/^[\w-]+$/.test(id)) return null;
  if (usePg) {
    // erro do banco sobe: banco fora do ar não pode virar "não encontrado"
    const q = await db();
    const r = (await q`SELECT data FROM docs WHERE coll = ${coll} AND id = ${id}`) as { data: T }[];
    return r[0]?.data ?? null;
  }
  try {
    if (useBlob) {
      const r = await get(`${coll}/${id}.json`, { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) return null;
      return JSON.parse(await streamToString(r.stream)) as T;
    }
    return JSON.parse(await fs.readFile(path.join(LOCAL, coll, `${id}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}

export async function all<T>(coll: string): Promise<T[]> {
  if (usePg) {
    const q = await db();
    const r = (await q`SELECT data FROM docs WHERE coll = ${coll}`) as { data: T }[];
    return r.map((x) => x.data);
  }
  if (useBlob) return allFromBlob<T>(coll);
  try {
    const files = await fs.readdir(path.join(LOCAL, coll));
    return await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(LOCAL, coll, f), "utf8")) as T));
  } catch {
    return [];
  }
}

/** Lê uma coleção inteira do Vercel Blob (modo antigo e migração). Cada arquivo lido custa uma operação no Blob. */
export async function allFromBlob<T>(coll: string): Promise<T[]> {
  const paths: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix: `${coll}/`, cursor, limit: 1000 });
    for (const b of r.blobs) paths.push(b.pathname);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const out: T[] = [];
  for (let i = 0; i < paths.length; i += 20) {
    const chunk = await Promise.all(
      paths.slice(i, i + 20).map(async (p) => {
        try {
          const r = await get(p, { access: "private", useCache: false });
          if (!r || r.statusCode !== 200) return null;
          return JSON.parse(await streamToString(r.stream)) as T;
        } catch {
          return null;
        }
      })
    );
    for (const c of chunk) if (c) out.push(c);
  }
  return out;
}

export async function remove(coll: string, id: string) {
  if (usePg) {
    const q = await db();
    await q`DELETE FROM docs WHERE coll = ${coll} AND id = ${id}`;
  } else if (useBlob) await del(`${coll}/${id}.json`);
  else await fs.rm(path.join(LOCAL, coll, `${id}.json`), { force: true });
}

export const storageMode = (): "postgres" | "blob" | "local" => (usePg ? "postgres" : useBlob ? "blob" : "local");

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
