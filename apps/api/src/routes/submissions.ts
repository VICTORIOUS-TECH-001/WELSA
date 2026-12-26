// Form submissions — the public site posts membership / contact / subscribe
// enquiries here; admins read and manage them in the Studio.

import { Router } from 'express'
import crypto from 'node:crypto'
import { z } from 'zod'
import type { FormType, Submission } from '@walsa/shared'
import { Repo, type KVStore } from '../db.js'
import { requireAdmin } from '../auth.js'

export interface SubmissionCtx {
  store: KVStore
  dataDir: string
}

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

export function submissionsRouter(ctx: SubmissionCtx): Router {
  const r = Router()
  const repo = new Repo<Submission>(ctx.store, 'submission:')

  // ── Public submission ─────────────────────────────────────────────────────
  r.post('/forms/:type/submit', async (req, res) => {
    const type = req.params.type as FormType
    const def = FORMS[type]
    if (!def) {
      res.status(400).json({ error: 'Unknown form type.' })
      return
    }
    const body = (req.body ?? {}) as Record<string, unknown>
    const data: Record<string, string> = {}
    for (const [key, kind] of Object.entries(def.fields)) {
      const raw = body[key]
      if (raw === undefined || raw === null) continue
      let value = String(raw).trim()
      if (kind === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        res.status(400).json({ error: `Please enter a valid email address in "${key}".` })
        return
      }
      if (kind === 'phone' && value && value.length > 30) value = value.slice(0, 30)
      data[key] = value.slice(0, 4000)
    }
    for (const key of def.required) {
      if (!data[key]) {
        res.status(400).json({ error: `Missing required field: ${key}.` })
        return
      }
    }
    const submission: Submission = {
      id: crypto.randomUUID(),
      type,
      data,
      read: false,
      createdAt: new Date().toISOString()
    }
    await repo.put(submission)
    res.status(201).json({ ok: true, id: submission.id, message: 'Thank you — your submission has been received.' })
  })

  // ── Admin listing ─────────────────────────────────────────────────────────
  r.get(
    '/submissions',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const all = await repo.all()
      const type = req.query.type as string | undefined
      const list = (type ? all.filter((s) => s.type === type) : all).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
      res.json(list)
    }
  )

  r.get(
    '/submissions/unread-count',
    requireAdmin(ctx.dataDir),
    async (_req, res) => {
      const all = await repo.all()
      res.json({ count: all.filter((s) => !s.read).length })
    }
  )

  r.patch(
    '/submissions/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const item = await repo.get(String(req.params.id))
      if (!item) {
        res.status(404).json({ error: 'Submission not found.' })
        return
      }
      const read = req.body?.read !== undefined ? Boolean(req.body.read) : true
      const updated: Submission = { ...item, read }
      await repo.put(updated)
      res.json(updated)
    }
  )

  r.delete(
    '/submissions/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const item = await repo.get(String(req.params.id))
      if (!item) {
        res.status(404).json({ error: 'Submission not found.' })
        return
      }
      await repo.del(item.id)
      res.json({ ok: true })
    }
  )

  // ── Form definitions (used by the website to render forms) ────────────────
  r.get('/forms', async (_req, res) => {
    res.json(
      (Object.keys(FORMS) as FormType[]).map((type) => ({
        type,
        fields: FORMS[type].fields,
        required: FORMS[type].required
      }))
    )
  })

  return r
}
