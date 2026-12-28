// HTTP API on Hono. Runs on Cloudflare Workers. Routes keep the same paths
// and response shapes the website and Admin Studio already use.

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { DraftDoc, EventItem, FormType, MediaItem, Person, Post, Submission } from '@walsa/shared'
import { ContentRepo } from './content.js'
import { D1Store, Repo, type KVStore } from './db.js'
import type { Env } from './env.js'
import { deleteMedia, putMedia } from './storage.js'
import {
  checkPassword,
  extractToken,
  hashPassword,
  isStaff,
  requireAdmin,
  requireAuth,
  safeUser,
  signToken,
  userRepo,
  verifyToken,
  type AuthUser,
  type TokenPayload
} from './auth.js'
import { registerMemberRoutes } from './routes/members.js'

export type AppEnv = { Bindings: Env; Variables: { auth: TokenPayload } }

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml'])
const MAX_UPLOAD = 15 * 1024 * 1024
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// One store and content repo per Worker isolate, shared by all requests.
const services = new WeakMap<D1Database, { store: KVStore; content: ContentRepo }>()
export function servicesFor(env: Env) {
  let s = services.get(env.DB)
  if (!s) {
    const store = new D1Store(env.DB)
    s = { store, content: new ContentRepo(store) }
    services.set(env.DB, s)
  }
  return s
}

async function jsonBody(req: { json: () => Promise<unknown> }): Promise<any> {
  try {
    return (await req.json()) ?? {}
  } catch {
    return {}
  }
}

/** Sends a live update to every open Admin Studio tab and website visitor. */
export async function broadcast(env: Env, event: string, data: unknown): Promise<void> {
  try {
    const stub = env.HUB.get(env.HUB.idFromName('global'))
    await stub.fetch('https://hub/broadcast', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event, data })
    })
  } catch (err) {
    console.warn('[hub] broadcast failed:', (err as Error).message)
  }
}

export function createApp() {
  const app = new Hono<AppEnv>()

  app.use('/api/*', cors({ origin: (origin) => origin || '*' }))

  app.onError((err, c) => {
    const message = err instanceof Error ? err.message : 'Something went wrong.'
    console.error('[api] error:', message)
    return c.json({ error: message }, 500)
  })

  app.notFound((c) => {
    if (c.req.path.startsWith('/api')) return c.json({ error: 'Not found.' }, 404)
    return c.text('Not found', 404)
  })

  // ── Health ────────────────────────────────────────────────────────────────
  app.get('/api/health', (c) =>
    c.json({ ok: true, driver: 'd1', storage: 'r2', time: new Date().toISOString() })
  )

  // ── Auth (admin and editor accounts) ──────────────────────────────────────
  app.post('/api/auth/login', async (c) => {
    const body = await jsonBody(c.req)
    const email = String(body.email ?? '').trim().toLowerCase()
    const password = String(body.password ?? '')
    if (!email || !password) return c.json({ error: 'Please enter your email and password.' }, 400)
    const { store } = servicesFor(c.env)
    const user = (await userRepo(store).all()).find((u) => u.email.toLowerCase() === email)
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      // Same message for both cases, do not reveal which part was wrong.
      return c.json({ error: 'Incorrect email or password.' }, 401)
    }
    const token = await signToken(user, c.env)
    return c.json({ token, user: safeUser(user) })
  })

  app.get('/api/auth/me', requireAuth, async (c) => {
    const { store } = servicesFor(c.env)
    const user = await userRepo(store).get(c.get('auth').sub)
    if (!user) return c.json({ error: 'Account not found.' }, 401)
    return c.json(safeUser(user))
  })

  app.post('/api/auth/change-password', requireAuth, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = userRepo(store)
    const user = await repo.get(c.get('auth').sub)
    if (!user) return c.json({ error: 'Account not found.' }, 401)
    const body = await jsonBody(c.req)
    const current = String(body.currentPassword ?? '')
    const next = String(body.newPassword ?? '')
    if (!(await checkPassword(current, user.passwordHash))) {
      return c.json({ error: 'Your current password is incorrect.' }, 400)
    }
    if (next.length < 8) return c.json({ error: 'New password must be at least 8 characters.' }, 400)
    user.passwordHash = await hashPassword(next)
    await repo.put(user)
    return c.json({ ok: true, message: 'Password updated.' })
  })

  // ── Content: read ─────────────────────────────────────────────────────────
  app.get('/api/content', async (c) => {
    const { content } = servicesFor(c.env)
    if (c.req.query('stage') === 'draft') {
      // Draft content is only visible to signed-in admins and editors.
      const token = extractToken(c)
      const payload = token ? await verifyToken(token, c.env) : null
      if (!payload || !isStaff(payload.role)) {
        return c.json({ error: 'Authentication required to view draft content.' }, 401)
      }
      return c.json(await content.getDraft())
    }
    const doc = await content.getPublished()
    if (!doc) return c.json({ error: 'No published content yet.' }, 404)
    return c.json(doc)
  })

  app.get('/api/content/export', async (c) => {
    const { content } = servicesFor(c.env)
    const doc = await content.getPublished()
    if (!doc) return c.json({ error: 'No published content yet.' }, 404)
    c.header('Cache-Control', 'no-store')
    return c.json(doc)
  })

  // ── Content: save and publish ─────────────────────────────────────────────
  app.put('/api/content/draft', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const body = (await jsonBody(c.req)) as Partial<DraftDoc>
    if (!body || typeof body !== 'object') return c.json({ error: 'Invalid content payload.' }, 400)
    const current = await content.getDraft()
    const merged: DraftDoc = {
      ...current,
      ...body,
      settings: { ...current.settings, ...(body.settings ?? {}) },
      updatedAt: new Date().toISOString()
    }
    const saved = await content.saveDraft(merged)
    await broadcast(c.env, 'content:draft', { updatedAt: saved.updatedAt })
    return c.json({ ok: true, updatedAt: saved.updatedAt })
  })

  app.post('/api/content/publish', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const doc = await content.publish()
    await broadcast(c.env, 'content:published', { version: doc.version, publishedAt: doc.publishedAt })
    return c.json({ ok: true, version: doc.version, publishedAt: doc.publishedAt })
  })

  // ── Posts (edits the draft; Publish makes it live) ────────────────────────
  app.get('/api/posts', async (c) => c.json((await servicesFor(c.env).content.getDraft()).posts))

  app.post('/api/posts', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const item = normalizePost(await jsonBody(c.req))
    draft.posts.unshift(item)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(item, 201)
  })

  app.put('/api/posts/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    const idx = draft.posts.findIndex((p) => p.id === id)
    if (idx === -1) return c.json({ error: 'Post not found.' }, 404)
    draft.posts[idx] = { ...draft.posts[idx], ...normalizePost(await jsonBody(c.req)), id }
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(draft.posts[idx])
  })

  app.delete('/api/posts/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    draft.posts = draft.posts.filter((p) => p.id !== id)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json({ ok: true })
  })

  // ── Events (edits the draft) ──────────────────────────────────────────────
  app.get('/api/events', async (c) => c.json((await servicesFor(c.env).content.getDraft()).events))

  app.post('/api/events', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const item = normalizeEvent(await jsonBody(c.req))
    draft.events.push(item)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(item, 201)
  })

  app.put('/api/events/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    const idx = draft.events.findIndex((e) => e.id === id)
    if (idx === -1) return c.json({ error: 'Event not found.' }, 404)
    draft.events[idx] = { ...draft.events[idx], ...normalizeEvent(await jsonBody(c.req)), id }
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(draft.events[idx])
  })

  app.delete('/api/events/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    draft.events = draft.events.filter((e) => e.id !== id)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json({ ok: true })
  })

  // ── People (edits the draft) ──────────────────────────────────────────────
  app.get('/api/people', async (c) => c.json((await servicesFor(c.env).content.getDraft()).people))

  app.post('/api/people', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const item = normalizePerson(await jsonBody(c.req))
    draft.people.push(item)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(item, 201)
  })

  app.put('/api/people/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    const idx = draft.people.findIndex((p) => p.id === id)
    if (idx === -1) return c.json({ error: 'Person not found.' }, 404)
    draft.people[idx] = { ...draft.people[idx], ...normalizePerson(await jsonBody(c.req)), id }
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json(draft.people[idx])
  })

  app.delete('/api/people/:id', requireAdmin, async (c) => {
    const { content } = servicesFor(c.env)
    const draft = await content.getDraft()
    const id = c.req.param('id')
    draft.people = draft.people.filter((p) => p.id !== id)
    await content.saveDraft(draft)
    await broadcast(c.env, 'content:draft', { updatedAt: draft.updatedAt })
    return c.json({ ok: true })
  })

  // ── Live updates (Server-Sent Events via the Durable Object) ──────────────
  app.get('/api/events-stream', async (c) => {
    const stub = c.env.HUB.get(c.env.HUB.idFromName('global'))
    return stub.fetch('https://hub/stream', { signal: c.req.raw.signal })
  })

  // ── Media ─────────────────────────────────────────────────────────────────
  app.get('/api/media', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const items = await new Repo<MediaItem>(store, 'media:').all()
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return c.json(items)
  })

  app.post('/api/media', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const form = await c.req.parseBody()
    const file = form['file']
    if (!(file instanceof File)) {
      return c.json({ error: 'No file uploaded. Attach the image as form field "file".' }, 400)
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return c.json({ error: 'Only image files (JPEG, PNG, WebP, GIF, AVIF, SVG) are allowed.' }, 400)
    }
    if (file.size > MAX_UPLOAD) return c.json({ error: 'That file is too large (maximum 15 MB).' }, 400)
    const bytes = await file.arrayBuffer()
    const { filename, url } = await putMedia(c.env.MEDIA, bytes, file.name, file.type)
    const item: MediaItem = {
      id: crypto.randomUUID(),
      filename,
      url,
      mime: file.type,
      size: file.size,
      alt: String(form['alt'] ?? ''),
      createdAt: new Date().toISOString()
    }
    await new Repo<MediaItem>(store, 'media:').put(item)
    return c.json(item, 201)
  })

  app.put('/api/media/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = new Repo<MediaItem>(store, 'media:')
    const item = await repo.get(c.req.param('id'))
    if (!item) return c.json({ error: 'Media item not found.' }, 404)
    const body = await jsonBody(c.req)
    const alt = typeof body.alt === 'string' ? body.alt : item.alt
    const updated: MediaItem = { ...item, alt }
    await repo.put(updated)
    return c.json(updated)
  })

  app.delete('/api/media/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = new Repo<MediaItem>(store, 'media:')
    const item = await repo.get(c.req.param('id'))
    if (!item) return c.json({ error: 'Media item not found.' }, 404)
    await repo.del(item.id)
    try {
      await deleteMedia(c.env.MEDIA, item.filename)
    } catch (err) {
      console.warn('[media] file deletion failed:', (err as Error).message)
    }
    return c.json({ ok: true })
  })

  // Public media files. Anything not in the bucket (such as bundled seed
  // images) falls through to the static assets in worker.ts.
  app.get('/media/*', async (c) => {
    const key = decodeURIComponent(c.req.path.replace(/^\/media\//, ''))
    if (!key || key.startsWith('seed/') || key.includes('..')) return c.notFound()
    const obj = await c.env.MEDIA.get(key)
    if (!obj) return c.notFound()
    const headers = new Headers()
    headers.set('Content-Type', obj.httpMetadata?.contentType ?? 'application/octet-stream')
    headers.set('Cache-Control', 'public, max-age=604800')
    return new Response(obj.body, { headers })
  })

  // ── Form submissions ──────────────────────────────────────────────────────
  app.post('/api/forms/:type/submit', async (c) => {
    const { store } = servicesFor(c.env)
    const type = c.req.param('type') as FormType
    const def = FORMS[type]
    if (!def) return c.json({ error: 'Unknown form type.' }, 400)
    const body = (await jsonBody(c.req)) as Record<string, unknown>
    const data: Record<string, string> = {}
    for (const [key, kind] of Object.entries(def.fields)) {
      const raw = body[key]
      if (raw === undefined || raw === null) continue
      let value = String(raw).trim()
      if (kind === 'email' && value && !EMAIL_RE.test(value)) {
        return c.json({ error: `Please enter a valid email address in "${key}".` }, 400)
      }
      if (kind === 'phone' && value && value.length > 30) value = value.slice(0, 30)
      data[key] = value.slice(0, 4000)
    }
    for (const key of def.required) {
      if (!data[key]) return c.json({ error: `Missing required field: ${key}.` }, 400)
    }
    const submission: Submission = {
      id: crypto.randomUUID(),
      type,
      data,
      read: false,
      createdAt: new Date().toISOString()
    }
    await new Repo<Submission>(store, 'submission:').put(submission)
    return c.json({ ok: true, id: submission.id, message: 'Thanks, we have your message.' }, 201)
  })

  app.get('/api/submissions', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const all = await new Repo<Submission>(store, 'submission:').all()
    const type = c.req.query('type')
    const list = (type ? all.filter((s) => s.type === type) : all).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
    return c.json(list)
  })

  app.get('/api/submissions/unread-count', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const all = await new Repo<Submission>(store, 'submission:').all()
    return c.json({ count: all.filter((s) => !s.read).length })
  })

  app.patch('/api/submissions/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = new Repo<Submission>(store, 'submission:')
    const item = await repo.get(c.req.param('id'))
    if (!item) return c.json({ error: 'Submission not found.' }, 404)
    const body = await jsonBody(c.req)
    const read = body.read !== undefined ? Boolean(body.read) : true
    const updated: Submission = { ...item, read }
    await repo.put(updated)
    return c.json(updated)
  })

  app.delete('/api/submissions/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = new Repo<Submission>(store, 'submission:')
    const item = await repo.get(c.req.param('id'))
    if (!item) return c.json({ error: 'Submission not found.' }, 404)
    await repo.del(item.id)
    return c.json({ ok: true })
  })

  app.get('/api/forms', (c) =>
    c.json(
      (Object.keys(FORMS) as FormType[]).map((type) => ({
        type,
        fields: FORMS[type].fields,
        required: FORMS[type].required
      }))
    )
  )

  // ── Admin accounts ────────────────────────────────────────────────────────
  app.get('/api/users', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const users = (await userRepo(store).all()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return c.json(users.map(safeUser))
  })

  app.post('/api/users', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = userRepo(store)
    const body = await jsonBody(c.req)
    const email = String(body.email ?? '').trim().toLowerCase()
    const name = String(body.name ?? '').trim()
    const password = String(body.password ?? '')
    const role = body.role === 'editor' ? 'editor' : 'admin'
    if (!EMAIL_RE.test(email)) return c.json({ error: 'Please enter a valid email address.' }, 400)
    if (name.length < 2) return c.json({ error: "Please enter the person's name." }, 400)
    if (password.length < 8) return c.json({ error: 'Password must be at least 8 characters.' }, 400)
    const existing = (await repo.all()).find((u) => u.email.toLowerCase() === email)
    if (existing) return c.json({ error: 'An account with that email already exists.' }, 409)
    const user: AuthUser = {
      id: crypto.randomUUID(),
      email,
      name,
      role,
      passwordHash: await hashPassword(password),
      createdAt: new Date().toISOString()
    }
    await repo.put(user)
    return c.json(safeUser(user), 201)
  })

  app.put('/api/users/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = userRepo(store)
    const user = await repo.get(c.req.param('id'))
    if (!user) return c.json({ error: 'User not found.' }, 404)
    const body = await jsonBody(c.req)
    const email = String(body.email ?? user.email).trim().toLowerCase()
    const name = String(body.name ?? user.name).trim()
    const role = body.role === 'editor' ? 'editor' : body.role === 'admin' ? 'admin' : user.role
    const password = body.password ? String(body.password) : ''
    if (!EMAIL_RE.test(email)) return c.json({ error: 'Please enter a valid email address.' }, 400)
    if (name.length < 2) return c.json({ error: "Please enter the person's name." }, 400)
    if (password && password.length < 8) return c.json({ error: 'Password must be at least 8 characters.' }, 400)
    const duplicate = (await repo.all()).find((u) => u.id !== user.id && u.email.toLowerCase() === email)
    if (duplicate) return c.json({ error: 'Another account already uses that email.' }, 409)
    const updated: AuthUser = {
      ...user,
      email,
      name,
      role,
      passwordHash: password ? await hashPassword(password) : user.passwordHash
    }
    await repo.put(updated)
    return c.json(safeUser(updated))
  })

  app.delete('/api/users/:id', requireAdmin, async (c) => {
    const { store } = servicesFor(c.env)
    const repo = userRepo(store)
    const user = await repo.get(c.req.param('id'))
    if (!user) return c.json({ error: 'User not found.' }, 404)
    if (c.get('auth').sub === user.id) {
      return c.json({ error: 'You cannot delete the account you are signed in with.' }, 400)
    }
    const admins = (await repo.all()).filter((u) => u.role === 'admin')
    if (user.role === 'admin' && admins.length <= 1) {
      return c.json({ error: 'At least one administrator account must remain.' }, 400)
    }
    await repo.del(user.id)
    return c.json({ ok: true })
  })

  // ── Public member accounts ────────────────────────────────────────────────
  registerMemberRoutes(app, servicesFor)

  return app
}

// ── Form definitions ──────────────────────────────────────────────────────────

const FORMS: Record<FormType, { fields: Record<string, 'string' | 'email' | 'phone'>; required: string[] }> = {
  membership: {
    fields: {
      fullName: 'string',
      email: 'email',
      phone: 'phone',
      institution: 'string',
      country: 'string',
      programme: 'string',
      message: 'string'
    },
    required: ['fullName', 'email']
  },
  contact: {
    fields: { name: 'string', email: 'email', subject: 'string', message: 'string' },
    required: ['name', 'email', 'message']
  },
  subscribe: {
    fields: { name: 'string', email: 'email' },
    required: ['email']
  }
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
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `post-${Date.now().toString(36)}`
  )
}

