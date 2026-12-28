// Bindings and secrets the Worker receives from wrangler (see wrangler.jsonc).

export interface Env {
  /** D1 database holding the key-value document store. */
  DB: D1Database
  /** R2 bucket holding uploaded media. */
  MEDIA: R2Bucket
  /** Durable Object that fans out live content updates. */
  HUB: DurableObjectNamespace
  /** Static website and admin built into dist/site. */
  ASSETS: Fetcher
  /** Secret used to sign session tokens (set with `wrangler secret put JWT_SECRET`). */
  JWT_SECRET?: string
  /** Optional overrides for the first administrator account. */
  ADMIN_EMAIL?: string
  ADMIN_PASSWORD?: string
  /** Firebase project used for member sign-in. */
  FIREBASE_PROJECT_ID?: string
}
