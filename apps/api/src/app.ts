// Express application wiring.

import express, { type Express, type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import type { KVStore } from './db.js'
import { ContentRepo } from './content.js'
import { createStorage, type MediaStorage } from './storage.js'
import { contentRouter } from './routes/content.js'
import { mediaRouter } from './routes/media.js'
import { submissionsRouter } from './routes/submissions.js'
import { usersRouter } from './routes/users.js'
import { authRouter } from './routes/auth.js'
import { membersRouter } from './routes/members.js'

export interface AppOptions {
  store: KVStore
  content: ContentRepo
  storage: MediaStorage
  dataDir: string
  /** Directory containing the built site (dist/site), served if present. */
  siteDir?: string
  /** Directory containing bundled seed images. */
  seedDir?: string
}

export function createApp(opts: AppOptions): Express {
  const app = express()
  const { store, content, storage, dataDir, siteDir, seedDir } = opts

  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(cors({ origin: true }))
  app.use(express.json({ limit: '5mb' }))
  app.use(express.urlencoded({ extended: false, limit: '1mb' }))

  // ── API ───────────────────────────────────────────────────────────────────
  const api = express.Router()
  api.get('/health', (_req, res) => {
    res.json({ ok: true, driver: store.driver, storage: storage.driver, time: new Date().toISOString() })
  })
  api.use(authRouter({ store, dataDir }))
  api.use(contentRouter({ store, content, dataDir }))
  api.use(mediaRouter({ store, storage, dataDir }))
  api.use(submissionsRouter({ store, dataDir }))
  api.use(usersRouter({ store, dataDir }))
  api.use(membersRouter({ store, dataDir }))
  app.use('/api', api)

  // 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' })
  })

  // ── Uploaded media (local driver) ─────────────────────────────────────────
  if (storage.driver === 'local' && storage.localDir) {
    app.use('/media', express.static(storage.localDir, { maxAge: '7d', fallthrough: true }))
  }

  // ── Bundled seed images ───────────────────────────────────────────────────
  if (seedDir && fs.existsSync(seedDir)) {
    app.use('/media/seed', express.static(seedDir, { maxAge: '30d', fallthrough: true }))
  }

  // ── Built website (single-origin production deploy) ───────────────────────
  if (siteDir && fs.existsSync(siteDir)) {
    app.use(express.static(siteDir, { index: false, maxAge: '1h' }))
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/media')) {
        next()
        return
      }
      const isAdmin = req.path === '/admin' || req.path.startsWith('/admin/')
      const file = path.join(siteDir, isAdmin ? 'admin/index.html' : 'index.html')
      if (fs.existsSync(file)) {
        res.setHeader('Cache-Control', 'no-cache')
        res.sendFile(file)
        return
      }
      next()
    })
  }

  // ── Error handler ─────────────────────────────────────────────────────────
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const message = err?.message ?? 'Something went wrong.'
    if (err?.name === 'MulterError') {
      const tooBig = err.code === 'LIMIT_FILE_SIZE'
      res.status(400).json({ error: tooBig ? 'That file is too large (maximum 15 MB).' : message })
      return
    }
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'That request is too large.' })
      return
    }
    console.error('[api] error:', message)
    res.status(err?.status ?? 500).json({ error: message })
  })

  return app
}
