// Public member accounts: sign up, log in, profile and password. Members are
// stored separately from admin users and can never reach admin routes.

import { Router } from 'express'
import crypto from 'node:crypto'
import { Repo, type KVStore } from '../db.js'
import { checkPassword, hashPassword, requireAdmin, requireMember, signPayload } from '../auth.js'

export interface MemberAccount {
  id: string
  email: string
  name: string
  institution: string
  country: string
  passwordHash: string
  createdAt: string
  updatedAt: string
}

export interface PublicMember {
  id: string
  email: string
  name: string
  institution: string
  country: string
  createdAt: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function publicMember(m: MemberAccount): PublicMember {
  return { id: m.id, email: m.email, name: m.name, institution: m.institution, country: m.country, createdAt: m.createdAt }
}

function clean(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

export interface MembersCtx {
  store: KVStore
  dataDir: string
}

export function membersRouter(ctx: MembersCtx): Router {
  const r = Router()
  const repo = new Repo<MemberAccount>(ctx.store, 'member:')

  const issue = (m: MemberAccount) =>
    signPayload({ sub: m.id, email: m.email, role: 'member', name: m.name }, ctx.dataDir)

  r.post('/members/signup', async (req, res) => {
    const name = clean(req.body?.name)
    const email = clean(req.body?.email, 200).toLowerCase()
    const password = String(req.body?.password ?? '')
    const institution = clean(req.body?.institution)
    const country = clean(req.body?.country)

    if (!name) return res.status(400).json({ error: 'Please tell us your name.' })
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'That email address does not look right.' })
    if (password.length < 8) return res.status(400).json({ error: 'Your password needs at least 8 characters.' })

    const existing = (await repo.all()).find((m) => m.email === email)
    if (existing) return res.status(409).json({ error: 'An account with this email already exists. Try logging in.' })

    const now = new Date().toISOString()
    const member: MemberAccount = {
      id: crypto.randomUUID(),
      email,
      name,
      institution,
      country,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now
    }
    await repo.put(member)
    res.status(201).json({ token: issue(member), member: publicMember(member) })
  })

  r.post('/members/login', async (req, res) => {
    const email = clean(req.body?.email, 200).toLowerCase()
    const password = String(req.body?.password ?? '')
    if (!email || !password) return res.status(400).json({ error: 'Please enter your email and password.' })

    const member = (await repo.all()).find((m) => m.email === email)
    if (!member || !checkPassword(password, member.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
    res.json({ token: issue(member), member: publicMember(member) })
  })

  r.get('/members/me', requireMember(ctx.dataDir), async (req, res) => {
    const member = await repo.get(req.auth!.sub)
    if (!member) return res.status(401).json({ error: 'Your account could not be found. Please log in again.' })
    res.json(publicMember(member))
  })

  r.put('/members/me', requireMember(ctx.dataDir), async (req, res) => {
    const member = await repo.get(req.auth!.sub)
    if (!member) return res.status(401).json({ error: 'Your account could not be found. Please log in again.' })
    const name = clean(req.body?.name)
    if (!name) return res.status(400).json({ error: 'Please tell us your name.' })
    const updated: MemberAccount = {
      ...member,
      name,
      institution: clean(req.body?.institution),
      country: clean(req.body?.country),
      updatedAt: new Date().toISOString()
    }
    await repo.put(updated)
    res.json(publicMember(updated))
  })

  r.post('/members/change-password', requireMember(ctx.dataDir), async (req, res) => {
    const member = await repo.get(req.auth!.sub)
    if (!member) return res.status(401).json({ error: 'Your account could not be found. Please log in again.' })
    const current = String(req.body?.currentPassword ?? '')
    const next = String(req.body?.newPassword ?? '')
    if (!checkPassword(current, member.passwordHash)) return res.status(400).json({ error: 'Your current password is not correct.' })
    if (next.length < 8) return res.status(400).json({ error: 'Your new password needs at least 8 characters.' })
    await repo.put({ ...member, passwordHash: hashPassword(next), updatedAt: new Date().toISOString() })
    res.json({ ok: true })
  })

  // Admin: see and remove member accounts.
  r.get('/members', requireAdmin(ctx.dataDir), async (_req, res) => {
    const all = (await repo.all()).map(publicMember).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    res.json(all)
  })

  r.delete('/members/:id', requireAdmin(ctx.dataDir), async (req, res) => {
    await repo.del(String(req.params.id))
    res.json({ ok: true })
  })

  return r
}
