// Content repository — draft/published document handling and publishing.

import type { KVStore } from './db.js'
import { buildSeedDraft } from '@walsa/shared'
import type { DraftDoc, PublishedDoc } from '@walsa/shared'

const DRAFT_KEY = 'draft_content'
const PUBLISHED_KEY = 'published_content'
const VERSION_KEY = 'published_version'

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
  }
}
