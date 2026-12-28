// Member accounts. Sign-in happens with Firebase (email and password, or
// Google). The Worker verifies each Firebase ID token against Google's public
// keys, links it to a member record, and issues its own session token.

import * as jose from 'jose'
import type { Hono } from 'hono'
import type { MiddlewareHandler } from 'hono'
import type { Env } from '../env.js'
import { Repo, type KVStore } from '../db.js'
import { requireAdmin, requireMember, signPayload, type TokenPayload } from '../auth.js'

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

const FIREBASE_KEYS = jose.createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
)

/** Checks a Firebase ID token. Returns the Firebase user id and email. */
export async function verifyFirebaseIdToken(token: string, projectId: string) {
  const { payload } = await jose.jwtVerify(token, FIREBASE_KEYS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    algorithms: ['RS256']
  })
  if (!payload.sub) throw new Error('Token has no subject')
  return {
    uid: String(payload.sub),
    email: String(payload.email ?? ''),
    name: String(payload.name ?? '')
  }
}

function publicMember(m: MemberAccount): PublicMember {
  return { id: m.id, email: m.email, name: m.name, institution: m.institution, country: m.country, createdAt: m.createdAt }
}

function clean(value: unknown, max = 200): string {
  return String(value ?? '').trim().slice(0, max)
}

function bearer(header: string | undefined): string | null {
  const h = header ?? ''
  return h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : null
}

type AppEnv = { Bindings: Env; Variables: { auth: TokenPayload } }

export function registerMemberRoutes(
  app: Hono<AppEnv>,
  services: (env: Env) => { store: KVStore }
) {
  const repoFor = (env: Env) => new Repo<MemberAccount>(services(env).store, 'member:')

  // Exchange a Firebase ID token for a WALSA member session.
  app.post('/api/members/firebase', async (c) => {
    const idToken = bearer(c.req.header('authorization'))
    if (!idToken) return c.json({ error: 'Please log in again.' }, 401)

    let decoded
    try {
      decoded = await verifyFirebaseIdToken(idToken, c.env.FIREBASE_PROJECT_ID || 'walsf-4aff0')
    } catch {
      return c.json({ error: 'Your sign-in could not be confirmed. Please log in again.' }, 401)
    }

    const email = clean(decoded.email, 200).toLowerCase()
    if (!email) return c.json({ error: 'Your account needs an email address.' }, 400)

    const body = await c.req.json().catch(() => ({}) as Record<string, unknown>)
    const repo = repoFor(c.env)
    const all = await repo.all()
    let member = all.find((m) => m.firebaseUid === decoded.uid) ?? all.find((m) => m.email === email)
    const now = new Date().toISOString()

    if (!member) {
      member = {
        id: crypto.randomUUID(),
        email,
        name: clean(body.name) || clean(decoded.name) || email.split('@')[0],
        institution: clean(body.institution),
        country: clean(body.country),
        firebaseUid: decoded.uid,
        createdAt: now,
        updatedAt: now
      }
    } else {
      member = { ...member, email, firebaseUid: decoded.uid, updatedAt: now }
    }
    await repo.put(member)
    const token = await signPayload({ sub: member.id, email: member.email, role: 'member', name: member.name }, c.env)
    return c.json({ token, member: publicMember(member) })
  })

  app.get('/api/members/me', requireMember as MiddlewareHandler<AppEnv>, async (c) => {
    const member = await repoFor(c.env).get(c.get('auth').sub)
    if (!member) return c.json({ error: 'Your account could not be found. Please log in again.' }, 401)
    return c.json(publicMember(member))
  })

  app.put('/api/members/me', requireMember as MiddlewareHandler<AppEnv>, async (c) => {
    const repo = repoFor(c.env)
    const member = await repo.get(c.get('auth').sub)
    if (!member) return c.json({ error: 'Your account could not be found. Please log in again.' }, 401)
    const body = await c.req.json().catch(() => ({}) as Record<string, unknown>)
    const name = clean(body.name)
    if (!name) return c.json({ error: 'Please tell us your name.' }, 400)
    const updated: MemberAccount = {
      ...member,
      name,
      institution: clean(body.institution),
      country: clean(body.country),
      updatedAt: new Date().toISOString()
    }
    await repo.put(updated)
    return c.json(publicMember(updated))
  })

  // Admin: see and remove member accounts.
  app.get('/api/members', requireAdmin, async (c) => {
    const all = (await repoFor(c.env).all())
      .map(publicMember)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return c.json(all)
  })

  app.delete('/api/members/:id', requireAdmin, async (c) => {
    await repoFor(c.env).del(c.req.param('id'))
    return c.json({ ok: true })
  })
}
