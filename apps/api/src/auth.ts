// Authentication. JWT tokens, bcrypt password hashing, seeded admin accounts.

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import type { NextFunction, Request, Response } from 'express'
import { Repo, type KVStore } from './db.js'
import type { User } from '@walsa/shared'

export interface AuthUser extends User {
  passwordHash: string
}

export const userRepo = (store: KVStore) => new Repo<AuthUser>(store, 'user:')

let JWT_SECRET: string | null = null

export function getSecret(dataDir: string): string {
  if (JWT_SECRET) return JWT_SECRET
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length > 10) {
    JWT_SECRET = process.env.JWT_SECRET
    return JWT_SECRET
  }
  const file = path.join(dataDir, '.jwt-secret')
  try {
    if (fs.existsSync(file)) {
      JWT_SECRET = fs.readFileSync(file, 'utf8').trim()
      if (JWT_SECRET) return JWT_SECRET
    }
  } catch {
    /* ignore */
  }
  JWT_SECRET = crypto.randomBytes(48).toString('hex')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.writeFileSync(file, JWT_SECRET, { mode: 0o600 })
  return JWT_SECRET
}

export function signToken(user: AuthUser, dataDir: string): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role, name: user.name }, getSecret(dataDir), {
    expiresIn: '30d'
  })
}

export interface TokenPayload {
  sub: string
  email: string
  role: string
  name: string
}

/** Sign a token for any account kind (admin/editor users or public members). */
export function signPayload(payload: TokenPayload, dataDir: string): string {
  return jwt.sign(payload, getSecret(dataDir), { expiresIn: '30d' })
}

export function verifyToken(token: string, dataDir: string): { sub: string; email: string; role: string; name: string } | null {
  try {
    const payload = jwt.verify(token, getSecret(dataDir)) as any
    if (!payload?.sub) return null
    return payload
  } catch {
    return null
  }
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10)
}

export function checkPassword(plain: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(plain, hash)
  } catch {
    return false
  }
}

// ── Express middlewares ─────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: { sub: string; email: string; role: string; name: string }
    }
  }
}

export function extractToken(req: Request): string | null {
  const header = req.header('authorization')
  if (header?.toLowerCase().startsWith('bearer ')) return header.slice(7).trim()
  const alt = req.header('x-preview-token')
  if (alt) return alt.trim()
  // Preview iframes cannot set headers, so allow a one-off query token too.
  const q = req.query?.token
  if (typeof q === 'string' && q) return q.trim()
  return null
}

export function requireAuth(dataDir: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = extractToken(req)
    const payload = token ? verifyToken(token, dataDir) : null
    if (!payload) {
      res.status(401).json({ error: 'Authentication required. Please sign in again.' })
      return
    }
    req.auth = payload
    next()
  }
}

export function requireAdmin(dataDir: string) {
  const auth = requireAuth(dataDir)
  return (req: Request, res: Response, next: NextFunction) => {
    auth(req, res, () => {
      if (req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only administrators can do this.' })
        return
      }
      next()
    })
  }
}

/** Allows only signed-in public members (role "member"). */
export function requireMember(dataDir: string) {
  const auth = requireAuth(dataDir)
  return (req: Request, res: Response, next: NextFunction) => {
    auth(req, res, () => {
      if (req.auth?.role !== 'member') {
        res.status(403).json({ error: 'Please log in to your WALSA account.' })
        return
      }
      next()
    })
  }
}

/** Allows admins and editors only (draft content, Admin Studio). */
export function isStaff(role: string | undefined): boolean {
  return role === 'admin' || role === 'editor'
}

export function safeUser(u: AuthUser): User {
  const { passwordHash: _ph, ...rest } = u
  return rest
}
