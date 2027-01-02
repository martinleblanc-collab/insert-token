// The only file that knows where data lives.
// Documents: Postgres when DATABASE_URL is set, otherwise the private Vercel Blob store, otherwise ./.data on your computer.
// Game files and images always live in Blob (or ./.data).
// Every write is a compare-and-swap, so simultaneous writes never overwrite each other.
import "server-only";
import { get, put, del, list, BlobPreconditionFailedError } from "@vercel/blob";
import { attachDatabasePool, getCache, waitUntil } from "@vercel/functions";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

export class UserError extends Error {}

// "require" already means "verify-full" in this driver. Saying so keeps a warning out of the logs.
const databaseUrl = () => (process.env.DATABASE_URL || process.env.POSTGRES_URL)?.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/, "$1verify-full");
const useBlob = () => {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (process.env.VERCEL) throw new Error("No Blob store is connected to this project.");
  return false;
};

const root = path.join(process.cwd(), ".data");
const local = (p: string) => {
  const full = path.join(/* turbopackIgnore: true */ root, p);
  if (!full.startsWith(root + path.sep)) throw new Error("Bad path");
  return full;
};

/** Postgres refuses empty bytes and broken emoji halves inside JSON, so they're dropped. */
const toJson = (value: unknown) => JSON.stringify(value, (_, v) => (typeof v === "string" ? v.replaceAll("\0", "").toWellFormed() : v));

type Versioned = { value: unknown; tag: string | null };
type Backend = {
  read(key: string): Promise<Versioned>;
  /** Writes only if the document still has this tag (null: doesn't exist yet). False means someone else was first. */
  write(key: string, value: unknown, tag: string | null, ttlDays?: number): Promise<boolean>;
  remove(key: string): Promise<void>;
};

/* ---------- Postgres ---------- */

let pool: Pool | undefined;
let ready: Promise<void> | undefined;

async function db() {
  if (!pool) {
    pool = new Pool({ connectionString: databaseUrl(), max: 5, idleTimeoutMillis: 5000 });
    pool.on("error", (e) => console.error("postgres", e));
    if (process.env.VERCEL) attachDatabasePool(pool);
  }
  ready ??= prepare(pool).catch((e) => { ready = undefined; throw e; });
  await ready;
  return pool;
}

/** Raise this when updateOnce gets a new step. */
const STEPS = 3;

/** Creates the table, and the first time copies everything over from the storage used before. Once that's done it's a single quick question. */
async function prepare(p: Pool) {
  const start = Date.now(), c = await p.connect();
  console.log(`database: connected in ${Date.now() - start} ms, ${/\.([a-z]+-[a-z]+-\d)\./.exec(databaseUrl() ?? "")?.[1] ?? "local"}`);
  try {
    const steps = await c.query("select value->>'steps' as n from docs where key = 'meta/ready'").catch((e) => { if (e.code === "42P01") return null; throw e; });
    if (Number(steps?.rows[0]?.n) >= STEPS) return;
    const done = await c.query("select 1 from information_schema.tables where table_name = 'docs' and table_schema = current_schema()");
    if (done.rowCount && (await c.query("select 1 from docs where key = 'meta/moved'")).rowCount) {
      await updateOnce(c);
      await c.query("insert into docs (key, value) values ('meta/ready', $1::jsonb) on conflict (key) do update set value = excluded.value", [toJson({ steps: STEPS })]);
      return;
    }
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(7264501)");
    await c.query("create table if not exists docs (key text primary key, value jsonb not null, version bigint not null default 1, expires timestamptz, updated timestamptz not null default now())");
    await c.query("create index if not exists docs_expires on docs (expires) where expires is not null");
    if (!(await c.query("select 1 from docs where key = 'meta/moved'")).rowCount) {
      const add = (key: string, value: unknown) => c.query("insert into docs (key, value) values ($1, $2::jsonb) on conflict do nothing", [key, toJson(value)]);
      let moved = 0;
      for (const key of await oldKeys()) {
        const { value } = await files.read(key);
        if (value === null) continue;
        if (COLLECTIONS.includes(key)) for (const item of value as { slug: string }[]) await add(`${key}/${item.slug}`, item);
        else await add(key, value);
        moved++;
      }
      await add("meta/moved", { at: Date.now(), documents: moved });
      console.log(`Moved ${moved} documents to Postgres`);
    }
    await c.query("commit");
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
/** Spam limits and used sign-in codes that have run out. Reading skips them, so this only saves space. */
export const cleanUp = async () => (databaseUrl() ? (await (await db()).query("delete from docs where expires < now()")).rowCount ?? 0 : 0);

/** One-time updates of saved data. The note in meta/ makes sure that each runs only once. */
async function updateOnce(c: PoolClient) {
  // Martin's game runs on its own site. It was uploaded by mistake.
  await c.query(`with first as (insert into docs (key, value) values ('meta/second-landing-link', $1::jsonb) on conflict do nothing returning key)
    update docs set value = value || $2::jsonb, version = version + 1, updated = now() where key = 'games/the-second-landing' and exists (select 1 from first)`,
    [toJson({ at: Date.now() }), toJson({ kind: "link", url: "https://thesecondlanding.com/", updated: Date.now() })]);
  // Who saved each game, so they can hear about new versions. Before, only the member's own list existed.
  await c.query(`with first as (insert into docs (key, value) values ('meta/savers', $1::jsonb) on conflict do nothing returning key)
    insert into docs (key, value) select 'savers/' || s.slug, jsonb_agg(u.value->>'handle') from docs u cross join lateral jsonb_array_elements_text(case when jsonb_typeof(u.value->'saved') = 'array' then u.value->'saved' else '[]'::jsonb end) as s(slug)
    where u.key like 'users/%' and exists (select 1 from first) group by s.slug on conflict do nothing`, [toJson({ at: Date.now() })]);
  // Stars became "Love it" (4 and 5) and "Needs work". The stars themselves stay in the reviews. Ratings that wait for a moderator don't count.
  await c.query(`with first as (insert into docs (key, value) values ('meta/love', $1::jsonb) on conflict do nothing returning key)
    update docs g set version = g.version + 1, value = g.value || jsonb_build_object('loveCount', (
      select count(*) from docs r cross join lateral jsonb_array_elements(r.value) x where r.key = 'reviews/' || substr(g.key, 7) and (x->>'rating')::int >= 4
        and not exists (select 1 from docs h cross join lateral jsonb_array_elements(h.value) y where h.key = 'held' and y->>'slug' = substr(g.key, 7) and y->>'handle' = x->>'handle' and coalesce(y->>'ok', 'false') <> 'true')))
    where g.key like 'games/%' and exists (select 1 from first)`, [toJson({ at: Date.now() })]);
}
/** Everything except spam limits and used sign-in codes, which expire within days anyway. */
async function oldKeys() {
  const keep = (k: string) => !/^(limits|used)\//.test(k);
  if (!useBlob()) {
    const names = await fs.readdir(local("db"), { recursive: true }).catch(() => [] as string[]);
    return names.filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5)).filter(keep);
  }
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "db/", cursor });
    keys.push(...page.blobs.map((b) => b.pathname.slice(3, -5)));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return keys.filter(keep);
}

const postgres: Backend = {
  async read(key) {
    const { rows } = await (await db()).query("select value, version from docs where key = $1 and (expires is null or expires > now())", [key]);
    return rows[0] ? { value: rows[0].value, tag: String(rows[0].version) } : { value: null, tag: null };
  },
  async write(key, value, tag, ttlDays) {
    const args = [key, toJson(value), ttlDays ?? null];
    const expires = "case when $3::int is null then null else now() + make_interval(days => $3::int) end";
    const { rowCount } = tag
      ? await (await db()).query(`update docs set value = $2::jsonb, version = version + 1, updated = now(), expires = ${expires} where key = $1 and version = $4`, [...args, tag])
      // An expired row counts as missing, so it may be replaced.
      : await (await db()).query(`insert into docs (key, value, expires) values ($1, $2::jsonb, ${expires})
          on conflict (key) do update set value = excluded.value, version = docs.version + 1, updated = now(), expires = excluded.expires where docs.expires < now()`, args);
    return !!rowCount;
  },
  async remove(key) {
    await (await db()).query("delete from docs where key = $1", [key]);
  },
};

/* ---------- Blob and local files ---------- */

let queue: Promise<unknown> = Promise.resolve();
const files: Backend = {
  async read(key) {
    if (useBlob()) {
      const res = await get(`db/${key}.json`, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200) return { value: null, tag: null };
      return { value: await new Response(res.stream).json(), tag: res.blob.etag.replace(/^W\//, "") };
    }
    try {
      const text = await fs.readFile(local(`db/${key}.json`), "utf8");
      return { value: JSON.parse(text), tag: text };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return { value: null, tag: null };
      throw e;
    }
  },
  async write(key, value, tag, ttlDays) {
    if (useBlob()) {
      try {
        await put(`db/${key}.json`, JSON.stringify(value), {
          access: "private", contentType: "application/json", addRandomSuffix: false,
          ...(ttlDays ? { ttlDays } : {}), ...(tag ? { ifMatch: tag } : { allowOverwrite: false }),
        });
        return true;
      } catch (e) {
        if (e instanceof BlobPreconditionFailedError || (e instanceof Error && /already exists|precondition|conflict/i.test(e.message))) return false;
        throw e;
      }
    }
    const run = queue.then(async () => {
      if ((await files.read(key)).tag !== tag) return false;
      const file = local(`db/${key}.json`);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file + ".tmp", JSON.stringify(value));
      await fs.rename(file + ".tmp", file);
      return true;
    });
    queue = run.catch(() => {});
    return run;
  },
  async remove(key) {
    if (useBlob()) await del(`db/${key}.json`);
    else await fs.rm(local(`db/${key}.json`), { force: true });
  },
};

/* ---------- Documents ---------- */

const backend = () => (databaseUrl() ? postgres : files);

export const getDoc = <T>(key: string) => through<T>(key, async () => (await backend().read(key)).value as T | null);
export const deleteDoc = async (key: string) => { await backend().remove(key); await changed(key, null); };
/** Every document whose key starts like this. For admin pages, not for pages everyone opens. */
export async function listDocs<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  if (databaseUrl()) return (await (await db()).query("select key, value from docs where starts_with(key, $1) and (expires is null or expires > now())", [prefix])).rows as { key: string; value: T }[];
  const keys = (await oldKeys()).filter((k) => k.startsWith(prefix));
  return (await Promise.all(keys.map(async (key) => ({ key, value: (await getDoc<T>(key)) as T })))).filter((d) => d.value !== null);
}

/** Reads, changes and writes until nobody else got in between. Writes nothing when fn returns null. */
async function swap(key: string, fn: (current: unknown) => unknown, ttlDays?: number): Promise<unknown> {
  for (let attempt = 0; attempt < 14; attempt++) {
    const { value, tag } = await backend().read(key);
    const next = await fn(value);
    if (next === null) return next;
    if (await backend().write(key, next, tag, ttlDays)) { await changed(key, next); return next; }
    await new Promise((r) => setTimeout(r, 15 * (attempt + 1) + Math.random() * 100));
  }
  throw new UserError("The site is busy right now. Try again in a moment.");
}

/** fn receives the latest value and returns the new one. It may run several times. Throw to abort. */
export const updateDoc = <T>(key: string, fn: (current: T | null) => T | Promise<T>, opts: { ttlDays?: number } = {}) =>
  swap(key, (cur) => fn(cur as T | null), opts.ttlDays) as Promise<T>;

/* ---------- Collections: lists whose items have a slug ----------
   Postgres keeps one row per item, so changing one game never waits for another. Blob keeps one document per list. */

const COLLECTIONS = ["games", "skills"];

export async function listItems<T extends { slug: string }>(name: string): Promise<T[]> {
  if (!databaseUrl()) return (await getDoc<T[]>(name)) ?? [];
  return (await through<T[]>(name, async () => (await (await db()).query("select value from docs where key like $1 order by key", [`${name}/%`])).rows.map((r) => r.value as T))) ?? [];
}
/** Return null from fn to remove the item. */
export async function updateItem<T extends { slug: string }>(name: string, slug: string, fn: (current: T | null) => T | null | Promise<T | null>) {
  if (databaseUrl()) {
    const key = `${name}/${slug}`;
    let gone = false;
    await swap(key, async (cur) => { const next = await fn(cur as T | null); gone = !next; return next; });
    if (gone) await deleteDoc(key);
    return;
  }
  await updateDoc<T[]>(name, async (all) => {
    const items = all ?? [];
    const at = items.findIndex((i) => i.slug === slug);
    const next = await fn(items[at] ?? null);
    if (at < 0) return next ? [...items, next] : items;
    return next ? items.with(at, next) : items.toSpliced(at, 1);
  });
}

/* ---------- What pages read ----------
   The database goes to sleep when nobody is here and needs about a second to wake up, and every question to it takes time. So pages read
   these from Vercel's cache. Every write puts the new value there as well, so a change shows right away. A copy older than a minute is
   still shown, and checked against the database in the background. Forms, AI agents and scheduled jobs always read the database itself. */

const CACHED = ["games", "skills", "plays", "heat", "players", "picks", "posts", "users", "notes", "inbox", "reviews", "comments", "held", "reports", "played"];
const FRESH = 60_000, KEEP = 86400;
type Copy = { v: unknown; at: number };
const cached = (key: string) => !!process.env.DATABASE_URL && CACHED.includes(key.split("/")[0]);
// The full key, not the short fingerprint that is the default: two documents must never share a place.
const store = () => getCache({ namespace: "docs", keyHashFunction: (key) => key });
const remember = (key: string, v: unknown) => store().set(key, { v: v ?? null, at: Date.now() } satisfies Copy, { ttl: KEEP }).catch((e) => console.error("cache", key, e));

/** True when someone opens a page, not when they send something. */
async function looking() {
  try {
    const h = await headers();
    return !h.has("next-action") && !h.has("content-type") && !h.has("authorization") && (h.has("sec-fetch-site") || !!h.get("accept")?.includes("text/html"));
  } catch (e) {
    unstable_rethrow(e);
    return false;
  }
}
async function through<T>(key: string, read: () => Promise<T | null>): Promise<T | null> {
  if (!cached(key) || !(await looking())) return read();
  const copy = (await store().get(key).catch(() => null)) as Copy | null;
  if (copy && Date.now() - copy.at < FRESH) return copy.v as T | null;
  const load = async () => { const v = await read(); await remember(key, v); return v; };
  if (!copy) return load();
  waitUntil(load().catch((e) => console.error("cache", key, e)));
  return copy.v as T | null;
}
/** After a write. Games and skills are kept as whole lists, so those are read again. */
async function changed(key: string, value: unknown) {
  if (!cached(key)) return;
  const name = key.split("/")[0];
  if (COLLECTIONS.includes(name)) await store().delete(name).catch((e) => console.error("cache", key, e));
  else await remember(key, value);
}

/* ---------- Files ---------- */

export async function putFile(name: string, data: Uint8Array, contentType: string) {
  if (useBlob()) {
    await put(`files/${name}`, Buffer.from(data), { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  const file = local(`files/${name}`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
}

export async function getFile(name: string): Promise<ReadableStream<Uint8Array> | Uint8Array | null> {
  if (useBlob()) {
    const res = await get(`files/${name}`, { access: "private" });
    return res?.statusCode === 200 ? res.stream : null;
  }
  try {
    return await fs.readFile(local(`files/${name}`));
  } catch {
    return null;
  }
}

const PART = 4e6;
/** Part of a big file, such as a video, so that it can start playing before it's all there. `range` is what the browser asked for. */
export async function getPart(name: string, range: string | null) {
  const ask = /^bytes=(\d*)-(\d*)$/.exec(range ?? ""), from = Number(ask?.[1] || 0);
  const tail = ask && !ask[1] && ask[2], most = ask && !tail ? Math.min(ask[2] ? Number(ask[2]) : Infinity, from + PART - 1) : 0;
  if (ask && !tail && most < from) return { body: null, size: 0 };
  if (useBlob()) {
    const res = await get(`files/${name}`, { access: "private", ...(ask && { headers: { range: tail ? `bytes=-${ask[2]}` : `bytes=${from}-${most}` } }) }).catch((e) => { if (/ 416 /.test(String(e.message))) return "past" as const; throw e; });
    if (res === "past") return { body: null, size: 0 };
    if (res?.statusCode !== 200) return null;
    const got = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(res.headers.get("content-range") ?? "");
    return { body: res.stream, size: Number(got?.[3] ?? res.blob.size), type: res.blob.contentType, ...(got && { from: Number(got[1]), to: Number(got[2]) }) };
  }
  const all = await fs.readFile(local(`files/${name}`)).catch(() => null);
  if (!all) return null;
  const type = all[0] === 0x1a ? "video/webm" : "video/mp4";
  if (!ask) return { body: new Uint8Array(all), size: all.length, type };
  const start = tail ? Math.max(0, all.length - Number(ask[2])) : from, end = tail ? all.length - 1 : Math.min(most, all.length - 1);
  return start > end ? { body: null, size: all.length } : { body: new Uint8Array(all.subarray(start, end + 1)), size: all.length, type, from: start, to: end };
}

/** Names inside a folder, relative to it. */
export async function listFiles(folder: string): Promise<string[]> {
  if (!useBlob()) {
    const found = await fs.readdir(local(`files/${folder}`), { recursive: true, withFileTypes: true }).catch(() => []);
    return found.filter((f) => f.isFile()).map((f) => path.relative(local(`files/${folder}`), path.join(f.parentPath, f.name)));
  }
  const names: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `files/${folder}/`, cursor });
    names.push(...page.blobs.map((b) => b.pathname.slice(`files/${folder}/`.length)));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return names;
}

export async function deleteFiles(prefix: string) {
  if (!useBlob()) return void (await fs.rm(local(`files/${prefix}`), { recursive: true, force: true }));
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `files/${prefix}/`, cursor });
    if (page.blobs.length) await del(page.blobs.map((b) => b.url));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}
