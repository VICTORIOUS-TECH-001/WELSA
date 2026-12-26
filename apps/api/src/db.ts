// Key–value document store with three interchangeable drivers:
//   1. Supabase Postgres (production — DATABASE_URL)
//   2. SQLite via better-sqlite3 (development default)
//   3. JSON file (fallback if SQLite is unavailable)
// Everything (content, users, media records, submissions) is stored as JSON
// documents under stable keys, so the same schema works on every driver.

import fs from 'node:fs'
import path from 'node:path'

export interface KVStore {
  driver: 'postgres' | 'sqlite' | 'json'
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  del(key: string): Promise<void>
  list(prefix: string): Promise<{ key: string; value: string }[]>
  close(): Promise<void>
}

function escapeLike(prefix: string): string {
  return prefix.replace(/[\\%_]/g, (c) => '\\' + c)
}

// ── Postgres (Supabase) ─────────────────────────────────────────────────────

class PgStore implements KVStore {
  driver = 'postgres' as const
  private sql: ReturnType<typeof import('postgres')['default']>

  constructor(url: string) {
    const postgres = (globalThis as any).__postgres
    if (!postgres) throw new Error('postgres driver not initialised')
    this.sql = postgres(url, { max: 5, prepare: false })
  }

  async init() {
    await this.sql`
      CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
  }

  async get(key: string) {
    const rows = await this.sql`SELECT value FROM kv WHERE key = ${key} LIMIT 1`
    return rows.length ? (rows[0].value as string) : null
  }

  async set(key: string, value: string) {
    await this.sql`
      INSERT INTO kv (key, value) VALUES (${key}, ${value})
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`
  }

  async del(key: string) {
    await this.sql`DELETE FROM kv WHERE key = ${key}`
  }

  async list(prefix: string) {
    const pattern = escapeLike(prefix) + '%'
    const rows = await this.sql`SELECT key, value FROM kv WHERE key LIKE ${pattern} ESCAPE '\\' ORDER BY key`
    return rows as unknown as { key: string; value: string }[]
  }

  async close() {
    await this.sql.end()
  }
}

// ── SQLite ──────────────────────────────────────────────────────────────────

class SqliteStore implements KVStore {
  driver = 'sqlite' as const
  private db: import('better-sqlite3').Database

  constructor(file: string) {
    const Database = (globalThis as any).__better_sqlite3
    if (!Database) throw new Error('better-sqlite3 driver not initialised')
    this.db = new Database(file)
    this.db.pragma('journal_mode = WAL')
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`
    )
  }

  async get(key: string): Promise<string | null> {
    const row = this.db.prepare('SELECT value FROM kv WHERE key = ?').get(key) as
      | { value: string }
      | undefined
    return row ? row.value : null
  }

  async set(key: string, value: string): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO kv (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`
      )
      .run(key, value)
  }

  async del(key: string): Promise<void> {
    this.db.prepare('DELETE FROM kv WHERE key = ?').run(key)
  }

  async list(prefix: string): Promise<{ key: string; value: string }[]> {
    const pattern = escapeLike(prefix) + '%'
    return this.db
      .prepare("SELECT key, value FROM kv WHERE key LIKE ? ESCAPE '\\' ORDER BY key")
      .all(pattern) as { key: string; value: string }[]
  }

  async close() {
    this.db.close()
  }
}

// ── JSON file fallback ──────────────────────────────────────────────────────

class JsonStore implements KVStore {
  driver = 'json' as const
  private data = new Map<string, string>()
  private file: string
  private timer: NodeJS.Timeout | null = null

  constructor(file: string) {
    this.file = file
    try {
      if (fs.existsSync(file)) {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>
        for (const [k, v] of Object.entries(parsed)) this.data.set(k, v)
      }
    } catch {
      // start fresh on corrupt file
    }
  }

  async get(key: string) {
    return this.data.get(key) ?? null
  }

  async set(key: string, value: string) {
    this.data.set(key, value)
    this.scheduleFlush()
  }

  async del(key: string) {
    this.data.delete(key)
    this.scheduleFlush()
  }

  async list(prefix: string) {
    const out: { key: string; value: string }[] = []
    for (const [key, value] of this.data) {
      if (key.startsWith(prefix)) out.push({ key, value })
    }
    out.sort((a, b) => a.key.localeCompare(b.key))
    return out
  }

  private scheduleFlush() {
    if (this.timer) return
    this.timer = setTimeout(() => {
      this.timer = null
      this.flush()
    }, 250)
  }

  flush() {
    const tmp = this.file + '.tmp'
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(this.data)))
    fs.renameSync(tmp, this.file)
  }

  async close() {
    if (this.timer) clearTimeout(this.timer)
    this.flush()
  }
}

// ── Factory ─────────────────────────────────────────────────────────────────

export async function createStore(dataDir: string): Promise<KVStore> {
  const url = process.env.DATABASE_URL
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const mod: any = await import('postgres')
    ;(globalThis as any).__postgres = mod.default
    const store = new PgStore(url)
    await store.init()
    return store
  }
  try {
    const mod: any = await import('better-sqlite3')
    ;(globalThis as any).__better_sqlite3 = mod.default
    fs.mkdirSync(dataDir, { recursive: true })
    return new SqliteStore(path.join(dataDir, 'walsa.db'))
  } catch (err) {
    console.warn('[db] SQLite unavailable, falling back to JSON store:', (err as Error).message)
    return new JsonStore(path.join(dataDir, 'kv.json'))
  }
}

// ── Typed helpers over the store ────────────────────────────────────────────

export class Repo<T extends { id: string }> {
  constructor(
    private store: KVStore,
    private prefix: string
  ) {}

  private key(id: string) {
    return this.prefix + id
  }

  async all(): Promise<T[]> {
    const rows = await this.store.list(this.prefix)
    return rows.map((r) => JSON.parse(r.value) as T)
  }

  async get(id: string): Promise<T | null> {
    const raw = await this.store.get(this.key(id))
    return raw ? (JSON.parse(raw) as T) : null
  }

  async put(obj: T): Promise<void> {
    await this.store.set(this.key(obj.id), JSON.stringify(obj))
  }

  async del(id: string): Promise<void> {
    await this.store.del(this.key(id))
  }
}
