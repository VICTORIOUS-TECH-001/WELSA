// Combines the built public website and admin studio into a single static
// output (dist/site). The Worker serves it as static assets, with SPA fallbacks.
import { cpSync, mkdirSync, rmSync } from 'node:fs'

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist/site/admin', { recursive: true })

cpSync('apps/web/dist', 'dist/site', { recursive: true })
cpSync('apps/admin/dist', 'dist/site/admin', { recursive: true })
// Bundled placeholder images, served from /media/seed/ by the Worker.
cpSync('apps/api/static/seed', 'dist/site/media/seed', { recursive: true })

console.log('✓ Combined site built → dist/site (web at /, admin at /admin)')
