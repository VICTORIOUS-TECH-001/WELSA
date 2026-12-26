// Server bootstrap — loads configuration, prepares the database, seeds the
// initial admin account and content, then starts listening.

import 'dotenv/config'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createStore } from './db.js'
import { ContentRepo } from './content.js'
import { createStorage } from './storage.js'
import { createApp } from './app.js'
import { hashPassword, userRepo } from './auth.js'
import { SEED_MEDIA } from '@walsa/shared'
import type { MediaItem } from '@walsa/shared'

async function main() {
  const port = Number(process.env.PORT ?? 3000)
  const host = process.env.HOST ?? '0.0.0.0'
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(process.cwd(), 'data')
  fs.mkdirSync(dataDir, { recursive: true })

  console.log(`[boot] data directory: ${dataDir}`)
  const store = await createStore(dataDir)
  console.log(`[boot] database driver: ${store.driver}`)

  const content = new ContentRepo(store)
  await content.ensureSeeded()

  // ── Seed the administrator account ────────────────────────────────────────
  const users = userRepo(store)
  const existing = await users.all()
  if (existing.length === 0) {
    await users.put({
      id: 'user-admin',
      email: (process.env.ADMIN_EMAIL ?? 'admin@walsa.org').toLowerCase(),
      name: 'WALSA Administrator',
      role: 'admin',
      passwordHash: hashPassword(process.env.ADMIN_PASSWORD ?? 'ChangeMe!2024'),
      createdAt: new Date().toISOString()
    })
    console.log('[boot] Created administrator account:')
    console.log(`      email:    ${process.env.ADMIN_EMAIL ?? 'admin@walsa.org'}`)
    console.log(`      password: ${process.env.ADMIN_PASSWORD ?? 'ChangeMe!2024'}`)
    console.log('      ⚠ Change this password in the Admin Studio after signing in.')
  } else {
    console.log(`[boot] ${existing.length} account(s) present`)
  }

  // ── Seed the media library with the bundled placeholder images ────────────
  const { Repo } = await import('./db.js')
  const media = new Repo<MediaItem>(store, 'media:')
  if ((await media.all()).length === 0) {
    for (const entry of SEED_MEDIA) {
      const file = path.join(process.cwd(), 'static', 'seed', entry.filename)
      let size = 0
      try {
        size = fs.statSync(file).size
      } catch {
        /* ignore */
      }
      await media.put({
        id: `media-seed-${entry.filename}`,
        filename: `seed/${entry.filename}`,
        url: `/media/seed/${entry.filename}`,
        mime: 'image/jpeg',
        size,
        alt: entry.alt,
        createdAt: new Date().toISOString()
      })
    }
    console.log(`[boot] Seeded ${SEED_MEDIA.length} placeholder images`)
  }

  const storage = createStorage(process.env, dataDir)
  // Resolve bundled asset directories relative to this file (apps/api/src),
  // not the process working directory, so the server behaves the same no
  // matter where it is started from.
  const moduleDir = path.dirname(fileURLToPath(import.meta.url))
  const siteDir = process.env.SITE_DIR
    ? path.resolve(process.env.SITE_DIR)
    : path.resolve(moduleDir, '..', '..', '..', 'dist', 'site')
  const seedDir = path.resolve(moduleDir, '..', 'static', 'seed')

  const app = createApp({ store, content, storage, dataDir, siteDir, seedDir })

  const server = app.listen(port, host, () => {
    console.log(`[boot] WALSA Female Forum API listening on http://${host}:${port}`)
    console.log(`[boot] Storage: ${storage.driver} · Database: ${store.driver}`)
    if (siteDir && fs.existsSync(siteDir)) console.log(`[boot] Serving built site from ${siteDir}`)
  })

  const shutdown = async (signal: string) => {
    console.log(`\n[boot] ${signal} received — shutting down`)
    server.close(async () => {
      await store.close()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 8000).unref()
  }
  process.on('SIGINT', () => void shutdown('SIGINT'))
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

main().catch((err) => {
  console.error('[boot] Fatal error:', err)
  process.exit(1)
})
