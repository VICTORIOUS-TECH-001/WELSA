// Key-value document store on Cloudflare D1. Everything (content, users,
// media records, submissions, members) is stored as JSON documents under
// stable key prefixes.

export interface KVStore {
  driver: 'd1'
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  del(key: string): Promise<void>
  list(prefix: string): Promise<{ key: string; value: string }[]>
}

export class D1Store implements KVStore {
  driver = 'd1' as const
  private ready: Promise<void> | null = null

  constructor(private db: D1Database) {}

  private init(): Promise<void> {
    if (!this.ready) {
      this.ready = this.db
        .prepare(
          `CREATE TABLE IF NOT EXISTS kv (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
          )`
        )
        .run()
        .then(() => undefined)
    }
    return this.ready
  }

  async get(key: string): Promise<string | null> {
    await this.init()
    const row = await this.db.prepare('SELECT value FROM kv WHERE key = ?').bind(key).first<{ value: string }>()
    return row ? row.value : null
  }

  async set(key: string, value: string): Promise<void> {
    await this.init()
    await this.db
      .prepare(
        `INSERT INTO kv (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`
      )
      .bind(key, value)
      .run()
  }

  async del(key: string): Promise<void> {
    await this.init()
    await this.db.prepare('DELETE FROM kv WHERE key = ?').bind(key).run()
  }

  async list(prefix: string): Promise<{ key: string; value: string }[]> {
    await this.init()
    const res = await this.db
      .prepare('SELECT key, value FROM kv WHERE substr(key, 1, ?) = ? ORDER BY key')
      .bind(prefix.length, prefix)
      .all<{ key: string; value: string }>()
    return res.results ?? []
  }
}

/** Typed helper over the store for one kind of document. */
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
