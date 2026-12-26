// Combines the built public website and admin studio into a single static
// output (dist/site) suitable for Cloudflare Pages / Workers static assets.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist/site/admin', { recursive: true })

cpSync('apps/web/dist', 'dist/site', { recursive: true })
cpSync('apps/admin/dist', 'dist/site/admin', { recursive: true })

// SPA fallbacks — order matters: admin first, then the public site.
writeFileSync(
  'dist/site/_redirects',
  ['/admin   /admin/index.html   200', '/admin/*   /admin/index.html   200', '/*   /index.html   200', ''].join('\n')
)

console.log('✓ Combined site built → dist/site (web at /, admin at /admin)')
