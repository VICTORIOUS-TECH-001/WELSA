// Auth routes — login, current-user lookup and password change.

import { Router } from 'express'
import { userRepo, safeUser, signToken, checkPassword, hashPassword, requireAuth } from '../auth.js'
import type { KVStore } from '../db.js'

export interface AuthCtx {
  store: KVStore
  dataDir: string
}

export function authRouter(ctx: AuthCtx): Router {
  const r = Router()
  const repo = userRepo(ctx.store)

  r.post('/auth/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase()
    const password = String(req.body?.password ?? '')
    if (!email || !password) {
      res.status(400).json({ error: 'Please enter your email and password.' })
      return
    }
    const user = (await repo.all()).find((u) => u.email.toLowerCase() === email)
    if (!user || !checkPassword(password, user.passwordHash)) {
      // Same message for both cases — do not reveal which part was wrong.
      res.status(401).json({ error: 'Incorrect email or password.' })
      return
    }
    const token = signToken(user, ctx.dataDir)
    res.json({ token, user: safeUser(user) })
  })

  r.get(
    '/auth/me',
    requireAuth(ctx.dataDir),
    async (req, res) => {
      const user = await repo.get(req.auth!.sub)
      if (!user) {
        res.status(401).json({ error: 'Account not found.' })
        return
      }
      res.json(safeUser(user))
    }
  )

  r.post(
    '/auth/change-password',
    requireAuth(ctx.dataDir),
    async (req, res) => {
      const user = await repo.get(req.auth!.sub)
      if (!user) {
        res.status(401).json({ error: 'Account not found.' })
        return
      }
      const current = String(req.body?.currentPassword ?? '')
      const next = String(req.body?.newPassword ?? '')
      if (!checkPassword(current, user.passwordHash)) {
        res.status(400).json({ error: 'Your current password is incorrect.' })
        return
      }
      if (next.length < 8) {
        res.status(400).json({ error: 'New password must be at least 8 characters.' })
        return
      }
      user.passwordHash = hashPassword(next)
      await repo.put(user)
      res.json({ ok: true, message: 'Password updated.' })
    }
  )

  return r
}
