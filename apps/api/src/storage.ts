// Media storage adapter — local disk in development, Cloudflare R2 in
// production. Which driver is active is decided purely by environment
// variables, so no code changes are needed when moving to Cloudflare.

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export interface MediaStorage {
  driver: 'local' | 'r2'
  put(buffer: Buffer, originalName: string, mime: string): Promise<{ filename: string; url: string }>
  del(filename: string): Promise<void>
  /** Local absolute directory (only for the local driver). */
  localDir?: string
}

function sanitize(name: string): string {
  const base = name.toLowerCase().replace(/\.[a-z0-9]+$/, '')
  const ext = (name.match(/\.[a-z0-9]+$/)?.[0] ?? '').slice(0, 8)
  const slug = base.replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file'
  return `${slug}${ext}`
}

// ── Local disk ──────────────────────────────────────────────────────────────

class LocalStorage implements MediaStorage {
  driver = 'local' as const
  localDir: string

  constructor(dir: string) {
    this.localDir = dir
    fs.mkdirSync(dir, { recursive: true })
  }

  async put(buffer: Buffer, originalName: string, _mime: string) {
    const filename = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}-${sanitize(originalName)}`
    fs.writeFileSync(path.join(this.localDir, filename), buffer)
    return { filename, url: `/media/${filename}` }
  }

  async del(filename: string) {
    // Prevent path traversal — only bare filenames are allowed.
    if (!/^[a-z0-9][a-z0-9-._]*$/i.test(filename)) return
    const file = path.join(this.localDir, filename)
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch {
      /* ignore */
    }
  }
}

// ── Cloudflare R2 (S3-compatible API) ───────────────────────────────────────

class R2Storage implements MediaStorage {
  driver = 'r2' as const
  private client: S3Client
  private bucket: string
  private publicBase: string

  constructor(env: NodeJS.ProcessEnv) {
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflaredstorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID as string,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY as string
      }
    })
    this.bucket = env.R2_BUCKET as string
    this.publicBase = (env.R2_PUBLIC_BASE_URL as string).replace(/\/$/, '')
  }

  async put(buffer: Buffer, originalName: string, mime: string) {
    const filename = `walsa/${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}-${sanitize(originalName)}`
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: filename, Body: buffer, ContentType: mime })
    )
    return { filename, url: `${this.publicBase}/${filename}` }
  }

  async del(filename: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: filename }))
  }
}

export function createStorage(env: NodeJS.ProcessEnv, dataDir: string): MediaStorage {
  if (
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_BUCKET &&
    env.R2_PUBLIC_BASE_URL
  ) {
    console.log('[storage] Using Cloudflare R2 bucket:', env.R2_BUCKET)
    return new R2Storage(env)
  }
  console.log('[storage] Using local disk storage (set R2_* env vars for Cloudflare R2)')
  return new LocalStorage(path.join(dataDir, 'media'))
}
