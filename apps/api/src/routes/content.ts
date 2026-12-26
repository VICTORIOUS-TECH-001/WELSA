// Content routes, the draft/published document, publishing, static export,
// posts / events / people CRUD, and the Server-Sent Events stream.

import { Router } from 'express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { DraftDoc, EventItem, Person, Post } from '@walsa/shared'
import type { ContentRepo } from '../content.js'
import type { KVStore } from '../db.js'
import { addClient, broadcast, removeClient } from '../sse.js'
import { extractToken, isStaff, requireAdmin, verifyToken } from '../auth.js'

export interface Ctx {
  store: KVStore
  content: ContentRepo
  dataDir: string
}

function asyncHandler(fn: (...args: any[]) => Promise<any>) {
  return (req: any, res: any, next: any) => fn(req, res, next).catch(next)
}

export function contentRouter(ctx: Ctx): Router {
  const r = Router()
  const { store, content, dataDir } = ctx

  // ── Read content ──────────────────────────────────────────────────────────
  // Public visitors get the published bundle; admins can request the draft
  // (used by the live preview panel).
  r.get(
    '/content',
    asyncHandler(async (req, res) => {
      const stage = req.query.stage === 'draft' ? 'draft' : 'published'
      if (stage === 'draft') {
        // Draft content is only visible to signed-in admins (the Admin Studio
        // live preview passes the admin token).
        const token = extractToken(req)
        const payload = token ? verifyToken(token, dataDir) : null
        if (!payload || !isStaff(payload.role)) {
          res.status(401).json({ error: 'Authentication required to view draft content.' })
          return
        }
        const doc = await content.getDraft()
        res.json(doc)
        return
      }
      const doc = await content.getPublished()
      if (!doc) {
        res.status(404).json({ error: 'No published content yet.' })
        return
      }
      res.json(doc)
    })
  )

  // ── Save draft (admin) ────────────────────────────────────────────────────
  r.put(
    '/content/draft',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const body = req.body as Partial<DraftDoc>
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid content payload.' })
        return
      }
      const current = await content.getDraft()
      const merged: DraftDoc = {
        ...current,
        ...body,
        settings: { ...current.settings, ...(body.settings ?? {}) },
        updatedAt: new Date().toISOString()
      }
      const saved = await content.saveDraft(merged)
      broadcast('content:draft', { updatedAt: saved.updatedAt })
      res.json({ ok: true, updatedAt: saved.updatedAt })
    })
  )

  // ── Publish (admin) ───────────────────────────────────────────────────────
  r.post(
    '/content/publish',
    requireAdmin(dataDir),
    asyncHandler(async (_req, res) => {
      const doc = await content.publish()
      // Static JSON export, a snapshot of the live content that can be served
      // from Cloudflare Pages/R2 without hitting the API.
      try {
        fs.mkdirSync(path.join(dataDir, 'export'), { recursive: true })
        fs.writeFileSync(
          path.join(dataDir, 'export', 'published.json'),
          JSON.stringify(doc, null, 2)
        )
      } catch (err) {
        console.warn('[publish] static export failed:', (err as Error).message)
      }
      broadcast('content:published', { version: doc.version, publishedAt: doc.publishedAt })
      res.json({ ok: true, version: doc.version, publishedAt: doc.publishedAt })
    })
  )

  // ── Static JSON export (public) ──────────────────────────────────────────
  r.get(
    '/content/export',
    asyncHandler(async (_req, res) => {
      const doc = await content.getPublished()
      if (!doc) {
        res.status(404).json({ error: 'No published content yet.' })
        return
      }
      res.setHeader('Cache-Control', 'no-store')
      res.json(doc)
    })
  )

  // ── Posts CRUD (edits the draft; Publish makes it live) ───────────────────
  r.get(
    '/posts',
    asyncHandler(async (_req, res) => {
      const draft = await content.getDraft()
      res.json(draft.posts)
    })
  )

  r.post(
    '/posts',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const item = normalizePost(req.body)
      draft.posts.unshift(item)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.status(201).json(item)
    })
  )

  r.put(
    '/posts/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const idx = draft.posts.findIndex((p) => p.id === req.params.id)
      if (idx === -1) {
        res.status(404).json({ error: 'Post not found.' })
        return
      }
      draft.posts[idx] = { ...draft.posts[idx], ...normalizePost(req.body), id: req.params.id }
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json(draft.posts[idx])
    })
  )

  r.delete(
    '/posts/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      draft.posts = draft.posts.filter((p) => p.id !== req.params.id)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json({ ok: true })
    })
  )

  // ── Events CRUD ──────────────────────────────────────────────────────────
  r.get(
    '/events',
    asyncHandler(async (_req, res) => {
      const draft = await content.getDraft()
      res.json(draft.events)
    })
  )

  r.post(
    '/events',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const item = normalizeEvent(req.body)
      draft.events.push(item)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.status(201).json(item)
    })
  )

  r.put(
    '/events/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const idx = draft.events.findIndex((e) => e.id === req.params.id)
      if (idx === -1) {
        res.status(404).json({ error: 'Event not found.' })
        return
      }
      draft.events[idx] = { ...draft.events[idx], ...normalizeEvent(req.body), id: req.params.id }
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json(draft.events[idx])
    })
  )

  r.delete(
    '/events/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      draft.events = draft.events.filter((e) => e.id !== req.params.id)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json({ ok: true })
    })
  )

  // ── People CRUD ──────────────────────────────────────────────────────────
  r.get(
    '/people',
    asyncHandler(async (_req, res) => {
      const draft = await content.getDraft()
      res.json(draft.people)
    })
  )

  r.post(
    '/people',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const item = normalizePerson(req.body)
      draft.people.push(item)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.status(201).json(item)
    })
  )

  r.put(
    '/people/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      const idx = draft.people.findIndex((p) => p.id === req.params.id)
      if (idx === -1) {
        res.status(404).json({ error: 'Person not found.' })
        return
      }
      draft.people[idx] = { ...draft.people[idx], ...normalizePerson(req.body), id: req.params.id }
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json(draft.people[idx])
    })
  )

  r.delete(
    '/people/:id',
    requireAdmin(dataDir),
    asyncHandler(async (req, res) => {
      const draft = await content.getDraft()
      draft.people = draft.people.filter((p) => p.id !== req.params.id)
      await content.saveDraft(draft)
      broadcast('content:draft', { updatedAt: draft.updatedAt })
      res.json({ ok: true })
    })
  )

  // ── Server-Sent Events stream ─────────────────────────────────────────────
  r.get('/events-stream', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    })
    res.write('retry: 3000\n\n')
    res.write(`event: hello\ndata: {"ok":true}\n\n`)
    addClient(res)
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n')
      } catch {
        /* ignore */
      }
    }, 25000)
    req.on('close', () => {
      clearInterval(heartbeat)
      removeClient(res)
    })
  })

  return r
}

// ── Normalizers (defensive defaults so the admin can send partial payloads) ─

function normalizePost(body: any): Post {
  return {
    id: body?.id ?? crypto.randomUUID(),
    title: String(body?.title ?? 'Untitled post').slice(0, 300),
    slug: String(body?.slug ?? slugify(body?.title ?? '')).slice(0, 200),
    date: String(body?.date ?? new Date().toISOString().slice(0, 10)),
    category: String(body?.category ?? 'Announcement').slice(0, 80),
    excerpt: String(body?.excerpt ?? '').slice(0, 500),
    body: String(body?.body ?? ''),
    image: String(body?.image ?? ''),
    published: body?.published !== false
  }
}

function normalizeEvent(body: any): EventItem {
  return {
    id: body?.id ?? crypto.randomUUID(),
    title: String(body?.title ?? 'Untitled event').slice(0, 300),
    date: String(body?.date ?? ''),
    endDate: String(body?.endDate ?? ''),
    location: String(body?.location ?? ''),
    description: String(body?.description ?? ''),
    image: String(body?.image ?? ''),
    url: String(body?.url ?? '')
  }
}

const PERSON_GROUPS: Person['group'][] = ['exec', 'director', 'deputy', 'taskforce']

function normalizePerson(body: any): Person {
  return {
    id: body?.id ?? crypto.randomUUID(),
    name: String(body?.name ?? 'Unnamed').slice(0, 200),
    title: String(body?.title ?? '').slice(0, 200),
    group: PERSON_GROUPS.includes(body?.group) ? body.group : 'exec',
    country: String(body?.country ?? ''),
    flagUrl: String(body?.flagUrl ?? ''),
    photo: String(body?.photo ?? ''),
    bio: String(body?.bio ?? ''),
    email: String(body?.email ?? ''),
    featured: Boolean(body?.featured),
    order: Number.isFinite(Number(body?.order)) ? Number(body.order) : 999
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `post-${Date.now().toString(36)}`
}
