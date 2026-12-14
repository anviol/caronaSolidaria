// Camada de persistência: Vercel Blob (privado) em produção; arquivos locais (.data) em desenvolvimento.
import { put, get, list, del } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";

const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL = path.join(process.cwd(), ".data");

async function streamToString(s: ReadableStream): Promise<string> {
  return await new Response(s).text();
}

export async function save<T extends { id: string }>(coll: string, obj: T): Promise<T> {
  const body = JSON.stringify(obj);
  if (useBlob) {
    await put(`${coll}/${obj.id}.json`, body, {
      access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false,
    });
  } else {
    await fs.mkdir(path.join(LOCAL, coll), { recursive: true });
    await fs.writeFile(path.join(LOCAL, coll, `${obj.id}.json`), body);
  }
  return obj;
}

export async function load<T>(coll: string, id: string): Promise<T | null> {
  if (!/^[\w-]+$/.test(id)) return null;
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
  if (!useBlob) {
    try {
      const files = await fs.readdir(path.join(LOCAL, coll));
      const items = await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(LOCAL, coll, f), "utf8")) as T));
      return items;
    } catch {
      return [];
    }
  }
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
  if (useBlob) await del(`${coll}/${id}.json`);
  else await fs.rm(path.join(LOCAL, coll, `${id}.json`), { force: true });
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
