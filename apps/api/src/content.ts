// Content repository, draft/published document handling and publishing.

import type { KVStore } from './db.js'
import { buildSeedDraft } from '@walsa/shared'
import type { DraftDoc, PublishedDoc } from '@walsa/shared'

const DRAFT_KEY = 'draft_content'
const PUBLISHED_KEY = 'published_content'
const VERSION_KEY = 'published_version'
const MIGRATION_KEY = 'content_migration'
// Bump when the seed gains pages or the menu changes. Each bump runs once
// on existing installs: missing pages are added and the menu is replaced.
const MIGRATION_VERSION = 3

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** Copies keys that exist in source but not in target. Existing values are kept. */
function fillMissing(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (!(key in target)) target[key] = value
    else if (isPlainObject(target[key]) && isPlainObject(value)) fillMissing(target[key] as Record<string, unknown>, value)
  }
}

export class ContentRepo {
  constructor(private store: KVStore) {}

  private parse<T>(raw: string | null): T | null {
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  async getDraft(): Promise<DraftDoc> {
    const existing = this.parse<DraftDoc>(await this.store.get(DRAFT_KEY))
    if (existing) return existing
    const seed = buildSeedDraft()
    await this.store.set(DRAFT_KEY, JSON.stringify(seed))
    return seed
  }

  async getPublished(): Promise<PublishedDoc | null> {
    return this.parse<PublishedDoc>(await this.store.get(PUBLISHED_KEY))
  }

  async getVersion(): Promise<number> {
    const raw = await this.store.get(VERSION_KEY)
    const n = raw ? parseInt(raw, 10) : 0
    return Number.isFinite(n) ? n : 0
  }

  async saveDraft(content: DraftDoc): Promise<DraftDoc> {
    const doc: DraftDoc = { ...content, updatedAt: new Date().toISOString() }
    await this.store.set(DRAFT_KEY, JSON.stringify(doc))
    return doc
  }

  async publish(): Promise<PublishedDoc> {
    const draft = await this.getDraft()
    const version = (await this.getVersion()) + 1
    const doc: PublishedDoc = { ...draft, version, publishedAt: new Date().toISOString() }
    await this.store.set(PUBLISHED_KEY, JSON.stringify(doc))
    await this.store.set(VERSION_KEY, String(version))
    return doc
  }

  async ensureSeeded(): Promise<void> {
    if (!(await this.store.get(DRAFT_KEY))) {
      await this.store.set(DRAFT_KEY, JSON.stringify(buildSeedDraft()))
      console.log('[content] Seeded draft content')
    }
    if (!(await this.store.get(PUBLISHED_KEY))) {
      await this.publish()
      console.log('[content] Published initial content (v1)')
    }
    await this.migrate()
  }

  /** Brings stored content up to date with the seed. Existing edits are kept. */
  async migrate(): Promise<void> {
    const done = parseInt((await this.store.get(MIGRATION_KEY)) ?? '0', 10) || 0
    if (done >= MIGRATION_VERSION) return
    const draft = await this.getDraft()
    const seed = buildSeedDraft()
    for (const [id, value] of Object.entries(seed.pages)) {
      if (!(id in draft.pages)) draft.pages[id] = value
    }
    if (done < 2) draft.settings = { ...draft.settings, nav: seed.settings.nav }
    if (done < 3) {
      // Add any new fields (such as photo galleries) without touching existing text.
      fillMissing(draft.pages, seed.pages)
      for (const person of draft.people ?? []) {
        const fresh = seed.people.find((p) => p.id === person.id)
        if (fresh && fresh.flagUrl && !person.flagUrl) person.flagUrl = fresh.flagUrl
      }
    }
    await this.saveDraft(draft)
    if (await this.getPublished()) await this.publish()
    await this.store.set(MIGRATION_KEY, String(MIGRATION_VERSION))
    console.log(`[content] Migrated content to version ${MIGRATION_VERSION}`)
  }
}
