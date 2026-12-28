// Authentication. Signed session tokens (HS256 via jose), bcrypt passwords,
// and role checks for admins, editors and public members.

import * as jose from 'jose'
import bcrypt from 'bcryptjs'
import type { Context, MiddlewareHandler } from 'hono'
import type { User } from '@walsa/shared'
import { Repo, type KVStore } from './db.js'
import type { Env } from './env.js'

export interface AuthUser extends User {
  passwordHash: string
}

export interface TokenPayload {
  sub: string
  email: string
  role: string
  name: string
}

export const userRepo = (store: KVStore) => new Repo<AuthUser>(store, 'user:')

function signingKey(env: Env): Uint8Array {
  const secret = env.JWT_SECRET ?? ''
  if (secret.length < 16) {
    throw new Error('Server configuration error: JWT_SECRET is missing. Set it with `wrangler secret put JWT_SECRET`.')
  }
  return new TextEncoder().encode(secret)
}

export function signPayload(payload: TokenPayload, env: Env): Promise<string> {
  return new jose.SignJWT({ email: payload.email, role: payload.role, name: payload.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(signingKey(env))
}

export function signToken(user: AuthUser, env: Env): Promise<string> {
  return signPayload({ sub: user.id, email: user.email, role: user.role, name: user.name }, env)
}

export async function verifyToken(token: string, env: Env): Promise<TokenPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, signingKey(env), { algorithms: ['HS256'] })
    if (!payload.sub) return null
    return {
      sub: String(payload.sub),
      email: String(payload.email ?? ''),
      role: String(payload.role ?? ''),
      name: String(payload.name ?? '')
    }
  } catch {
    return null
  }
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10)
}

export async function checkPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash)
  } catch {
    return false
  }
}

export function safeUser(u: AuthUser): User {
  const { passwordHash: _ph, ...rest } = u
  return rest
}

export function isStaff(role: string | undefined): boolean {
  return role === 'admin' || role === 'editor'
}

/** Reads a token from the Authorization header, the preview header, or ?token=. */
export function extractToken(c: Context): string | null {
  const header = c.req.header('authorization')
  if (header?.toLowerCase().startsWith('bearer ')) return header.slice(7).trim()
  const alt = c.req.header('x-preview-token')
  if (alt) return alt.trim()
  // Preview iframes cannot set headers, so allow a one-off query token too.
  const q = c.req.query('token')
  if (q) return q.trim()
  return null
}

type AppEnv = { Bindings: Env; Variables: { auth: TokenPayload } }

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = extractToken(c)
  const payload = token ? await verifyToken(token, c.env) : null
  if (!payload) return c.json({ error: 'Authentication required. Please sign in again.' }, 401)
  c.set('auth', payload)
  await next()
}

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = extractToken(c)
  const payload = token ? await verifyToken(token, c.env) : null
  if (!payload) return c.json({ error: 'Authentication required. Please sign in again.' }, 401)
  if (payload.role !== 'admin') return c.json({ error: 'Only administrators can do this.' }, 403)
  c.set('auth', payload)
  await next()
}

export const requireMember: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = extractToken(c)
  const payload = token ? await verifyToken(token, c.env) : null
  if (!payload) return c.json({ error: 'Authentication required. Please sign in again.' }, 401)
  if (payload.role !== 'member') return c.json({ error: 'Please log in to your WALSA account.' }, 403)
  c.set('auth', payload)
  await next()
}
