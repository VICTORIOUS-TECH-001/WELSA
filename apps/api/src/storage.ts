// Media storage on Cloudflare R2. Uploaded files get a unique key, and the
// public URL is /media/<key>, served by the Worker.

const SAFE_KEY = /^[a-z0-9][a-z0-9-._]*$/i

export function sanitize(name: string): string {
  const base = name.toLowerCase().replace(/\.[a-z0-9]+$/, '')
  const ext = (name.match(/\.[a-z0-9]+$/)?.[0] ?? '').slice(0, 8)
  const slug = base.replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file'
  return `${slug}${ext}`
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function newMediaKey(originalName: string): string {
  return `${Date.now().toString(36)}-${randomHex(4)}-${sanitize(originalName)}`
}

export async function putMedia(bucket: R2Bucket, bytes: ArrayBuffer, originalName: string, mime: string) {
  const filename = newMediaKey(originalName)
  await bucket.put(filename, bytes, { httpMetadata: { contentType: mime } })
  return { filename, url: `/media/${filename}` }
}

export async function deleteMedia(bucket: R2Bucket, filename: string): Promise<void> {
  // Only bare keys are allowed, so nothing outside the bucket root is touched.
  if (!SAFE_KEY.test(filename)) return
  await bucket.delete(filename)
}
