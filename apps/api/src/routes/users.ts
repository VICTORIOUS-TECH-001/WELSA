// Admin user management — create, edit and remove studio accounts.

import { Router } from 'express'
import crypto from 'node:crypto'
import { userRepo, safeUser, hashPassword, type AuthUser } from '../auth.js'
import type { KVStore } from '../db.js'
import { requireAdmin } from '../auth.js'

export interface UsersCtx {
  store: KVStore
  dataDir: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function usersRouter(ctx: UsersCtx): Router {
  const r = Router()
  const repo = userRepo(ctx.store)

  r.get(
    '/users',
    requireAdmin(ctx.dataDir),
    async (_req, res) => {
      const users = (await repo.all()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      res.json(users.map(safeUser))
    }
  )

  r.post(
    '/users',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const email = String(req.body?.email ?? '').trim().toLowerCase()
      const name = String(req.body?.name ?? '').trim()
      const password = String(req.body?.password ?? '')
      const role = req.body?.role === 'editor' ? 'editor' : 'admin'
      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' })
        return
      }
      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter the person\'s name.' })
        return
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' })
        return
      }
      const existing = (await repo.all()).find((u) => u.email.toLowerCase() === email)
      if (existing) {
        res.status(409).json({ error: 'An account with that email already exists.' })
        return
      }
      const user: AuthUser = {
        id: crypto.randomUUID(),
        email,
        name,
        role,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      }
      await repo.put(user)
      res.status(201).json(safeUser(user))
    }
  )

  r.put(
    '/users/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const user = await repo.get(String(req.params.id))
      if (!user) {
        res.status(404).json({ error: 'User not found.' })
        return
      }
      const email = String(req.body?.email ?? user.email).trim().toLowerCase()
      const name = String(req.body?.name ?? user.name).trim()
      const role = req.body?.role === 'editor' ? 'editor' : req.body?.role === 'admin' ? 'admin' : user.role
      const password = req.body?.password ? String(req.body.password) : ''
      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' })
        return
      }
      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter the person\'s name.' })
        return
      }
      if (password && password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' })
        return
      }
      const duplicate = (await repo.all()).find((u) => u.id !== user.id && u.email.toLowerCase() === email)
      if (duplicate) {
        res.status(409).json({ error: 'Another account already uses that email.' })
        return
      }
      const updated = {
        ...user,
        email,
        name,
        role,
        passwordHash: password ? hashPassword(password) : user.passwordHash
      }
      await repo.put(updated)
      res.json(safeUser(updated))
    }
  )

  r.delete(
    '/users/:id',
    requireAdmin(ctx.dataDir),
    async (req, res) => {
      const user = await repo.get(String(req.params.id))
      if (!user) {
        res.status(404).json({ error: 'User not found.' })
        return
      }
      if (req.auth?.sub === user.id) {
        res.status(400).json({ error: 'You cannot delete the account you are signed in with.' })
        return
      }
      const admins = (await repo.all()).filter((u) => u.role === 'admin')
      if (user.role === 'admin' && admins.length <= 1) {
        res.status(400).json({ error: 'At least one administrator account must remain.' })
        return
      }
      await repo.del(user.id)
      res.json({ ok: true })
    }
  )

  return r
}
