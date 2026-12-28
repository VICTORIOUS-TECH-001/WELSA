// Worker entry point. The API runs on /api and /media. Everything else is the
// built website and Admin Studio, served from static assets with single-page
// app fallbacks.

import { SEED_MEDIA } from '@walsa/shared'
import type { MediaItem } from '@walsa/shared'
import { createApp, servicesFor } from './app.js'
import { hashPassword, userRepo } from './auth.js'
import type { Env } from './env.js'
import { Repo } from './db.js'

export { ContentHub } from './hub.js'

const app = createApp()

let booted: Promise<void> | null = null

/** One-time setup per isolate: content, administrator account, seed images. */
async function bootstrap(env: Env): Promise<void> {
  const { store, content } = servicesFor(env)
  await content.ensureSeeded()

  const users = userRepo(store)
  if ((await users.all()).length === 0) {
    await users.put({
      id: 'user-admin',
      email: (env.ADMIN_EMAIL ?? 'admin@walsa.org').toLowerCase(),
      name: 'WALSA Administrator',
      role: 'admin',
      passwordHash: await hashPassword(env.ADMIN_PASSWORD ?? 'ChangeMe!2024'),
      createdAt: new Date().toISOString()
    })
    console.log('[boot] Created administrator account')
  }

  const media = new Repo<MediaItem>(store, 'media:')
  if ((await media.all()).length === 0) {
    for (const entry of SEED_MEDIA) {
      await media.put({
        id: `media-seed-${entry.filename}`,
        filename: `seed/${entry.filename}`,
        url: `/media/seed/${entry.filename}`,
        mime: entry.filename.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
        size: 0,
        alt: entry.alt,
        createdAt: new Date().toISOString()
      })
    }
  }
}

/** Serves the built website and admin, with SPA fallbacks. */
async function serveSite(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not found', { status: 404 })
  const res = await env.ASSETS.fetch(request)
  if (res.status !== 404) return res

  const url = new URL(request.url)
  const isAdmin = url.pathname === '/admin' || url.pathname.startsWith('/admin/')
  url.pathname = isAdmin ? '/admin/index.html' : '/index.html'
  const fallback = await env.ASSETS.fetch(new Request(url, request))
  const headers = new Headers(fallback.headers)
  headers.set('Cache-Control', 'no-cache')
  return new Response(fallback.body, { status: fallback.status, headers })
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (!booted) {
      booted = bootstrap(env).catch((err) => {
        booted = null
        throw err
      })
    }
    await booted

    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/') || url.pathname === '/api' || url.pathname.startsWith('/media/')) {
      const res = await app.fetch(request, env, ctx)
      if (res.status !== 404 || url.pathname.startsWith('/api/') || url.pathname === '/api') return res
      // /media/* not found in the bucket, so try the bundled seed images.
      return serveSite(request, env)
    }
    return serveSite(request, env)
  }
} satisfies ExportedHandler<Env>
