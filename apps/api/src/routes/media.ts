// Media routes — image upload, listing and deletion. Uploads go to local
// disk in development or Cloudflare R2 in production (see storage.ts).

import { Router } from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import type { MediaItem } from '@walsa/shared'
import { Repo, type KVStore } from '../db.js'
import type { MediaStorage } from '../storage.js'
import { requireAdmin } from '../auth.js'

export interface MediaCtx {
  store: KVStore
  storage: MediaStorage
  dataDir: string
}

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml'])

export function mediaRouter(ctx: MediaCtx): Router {
  const r = Router()
  const repo = new Repo<MediaItem>(ctx.store, 'media:')

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED.has(file.mimetype)) cb(null, true)
      else cb(new Error('Only image files (JPEG, PNG, WebP, GIF, AVIF, SVG) are allowed.'))
    }
  })

  r.get(
    '/media',
    requireAdmin(ctx.dataDir),
    async (_req, res) => {
      const items = await repo.all()
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      res.json(items)
    }
  )

  r.post(
    '/media',
    requireAdmin(ctx.dataDir),
    upload.single('file'),
    async (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded. Attach the image as form field "file".' })
        return
      }
      const { filename, url } = await ctx.storage.put(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      )
      const item: MediaItem = {
        id: crypto.randomUUID(),
        filename,
        url,
        mime: req.file.mimetype,
        size: req.file.size,
        alt: String(req.body?.alt ?? ''),
        createdAt: new Date().toISOString()
      }
      await repo.put(item)
      res.status(201).json(item)
    }
  )

  r.put(
    '/media/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const item = await repo.get(String(req.params.id))
      if (!item) {
        res.status(404).json({ error: 'Media item not found.' })
        return
      }
      const alt = typeof req.body?.alt === 'string' ? req.body.alt : item.alt
      const updated: MediaItem = { ...item, alt }
      await repo.put(updated)
      res.json(updated)
    }
  )

  r.delete(
    '/media/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const item = await repo.get(String(req.params.id))
      if (!item) {
        res.status(404).json({ error: 'Media item not found.' })
        return
      }
      await repo.del(item.id)
      // Remove the underlying file too (local disk or R2).
      try {
        await ctx.storage.del(item.filename)
      } catch (err) {
        console.warn('[media] file deletion failed:', (err as Error).message)
      }
      res.json({ ok: true })
    }
  )

  return r
}
