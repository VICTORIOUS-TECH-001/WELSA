// Member accounts. Sign-in happens with Firebase (email and password, or
// Google). The server checks each Firebase ID token, links it to a member
// record, and issues its own session token for the website.

import { Router } from 'express'
import crypto from 'node:crypto'
import { initializeApp, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { Repo, type KVStore } from '../db.js'
import { requireAdmin, requireMember, signPayload } from '../auth.js'

export interface MemberAccount {
  id: string
  email: string
  name: string
  institution: string
  country: string
  firebaseUid: string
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

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'walsf-4aff0'

function firebaseAuth() {
  if (getApps().length === 0) initializeApp({ projectId: FIREBASE_PROJECT_ID })
  return getAuth()
}

function publicMember(m: MemberAccount): PublicMember {
  return { id: m.id, email: m.email, name: m.name, institution: m.institution, country: m.country, createdAt: m.createdAt }
}

function clean(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

function bearer(req: { header(name: string): string | undefined }): string | null {
  const h = req.header('authorization') ?? ''
  return h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : null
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

  // Exchange a Firebase ID token for a WALSA member session.
  r.post('/members/firebase', async (req, res) => {
    const idToken = bearer(req)
    if (!idToken) return res.status(401).json({ error: 'Please log in again.' })

    let decoded
    try {
      decoded = await firebaseAuth().verifyIdToken(idToken)
    } catch {
      return res.status(401).json({ error: 'Your sign-in could not be confirmed. Please log in again.' })
    }

    const email = clean(decoded.email, 200).toLowerCase()
    if (!email) return res.status(400).json({ error: 'Your account needs an email address.' })

    const all = await repo.all()
    let member = all.find((m) => m.firebaseUid === decoded.uid) ?? all.find((m) => m.email === email)
    const now = new Date().toISOString()
    const suggestedName = clean(req.body?.name) || clean(decoded.name) || email.split('@')[0]

    if (!member) {
      member = {
        id: crypto.randomUUID(),
        email,
        name: suggestedName,
        institution: clean(req.body?.institution),
        country: clean(req.body?.country),
        firebaseUid: decoded.uid,
        createdAt: now,
        updatedAt: now
      }
    } else {
      member = { ...member, email, firebaseUid: decoded.uid, updatedAt: now }
    }
    await repo.put(member)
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
