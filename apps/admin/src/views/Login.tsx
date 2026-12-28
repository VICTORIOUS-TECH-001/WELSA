import { useState, type FormEvent } from 'react'
import { login, setToken } from '../api'
import type { User } from '@walsa/shared'
import { Button, inputCls } from '../ui'
import { Icon } from '../icon'

export function LoginView({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [email, setEmail] = useState('admin@walsa.org')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await login(email.trim(), password)
      setToken(res.token)
      onSignedIn(res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-navy-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold-500 text-navy-950">
            <Icon name="scale" size={26} />
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">Admin Studio</h1>
          <p className="mt-1 text-sm text-navy-200">WALSA Female Forum website</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl bg-white p-8 shadow-2xl">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-900/60" htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-900/60" htmlFor="password">Password</label>
            <input id="password" type="password" required autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <Button type="submit" variant="gold" className="h-11 w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
          <p className="text-center text-xs text-navy-900/45">Default account: admin@walsa.org. Change the password after your first sign-in.</p>
        </form>
      </div>
    </div>
  )
}
