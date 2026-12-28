// Member accounts: log in, sign up, and the account page.

import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { pathForPage } from '@walsa/shared'
import { authMessage, useMember } from '../member'
import { memberApi, type Member } from '../api'
import { Reveal } from '../components/Reveal'

export const COUNTRY_OPTIONS = ['Ghana', 'Nigeria', 'Sierra Leone', 'The Gambia', 'Other West African country']

function AuthShell({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer: ReactNode }) {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-x max-w-md">
        <Reveal>
          <h1 className="text-3xl font-bold tracking-tight text-navy-950">{title}</h1>
          <p className="mt-3 leading-7 text-navy-900/70">{intro}</p>
          <div className="card mt-8 p-6 sm:p-8">{children}</div>
          <p className="mt-6 text-center text-sm text-navy-900/70">{footer}</p>
        </Reveal>
      </div>
    </section>
  )
}

function GoogleButton({ onClick, busy, label }: { onClick: () => void; busy: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex w-full items-center justify-center gap-3 rounded-md border border-navy-200 bg-white px-6 py-3 text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900 disabled:opacity-60"
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.5 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z" />
        <path fill="#FBBC05" d="M10.4 28.8c-.5-1.4-.8-3-.8-4.8s.3-3.3.8-4.8l-7.8-6C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.2-13.6-9.9l-7.8 6C6.5 42.6 14.6 48 24 48z" />
      </svg>
      {label}
    </button>
  )
}

function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-navy-900/40">
      <span className="h-px flex-1 bg-navy-100" />
      or
      <span className="h-px flex-1 bg-navy-100" />
    </div>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  )
}

export function LoginPage() {
  const { member, login, loginWithGoogle } = useMember()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (member) return <Navigate to="/account" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate('/account')
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    setBusy(true)
    setError(null)
    try {
      await loginWithGoogle()
      navigate('/account')
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Log in"
      intro="Welcome back. Log in to see and update your member details."
      footer={
        <>
          New to the Forum?{' '}
          <Link to="/account/signup" className="font-semibold text-navy-900 underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <GoogleButton onClick={() => void onGoogle()} busy={busy} label="Continue with Google" />
        <OrDivider />
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="login-email" className="label">Email address</label>
          <input id="login-email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="login-password" className="label">Password</label>
          <input id="login-password" type="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <FormError message={error} />
        <button type="submit" className="btn-navy w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      </div>
    </AuthShell>
  )
}

export function SignupPage() {
  const { member, signup, loginWithGoogle } = useMember()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', institution: '', country: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (member) return <Navigate to="/account" replace />

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signup(form.email.trim(), form.password, {
        name: form.name.trim(),
        institution: form.institution.trim(),
        country: form.country
      })
      navigate('/account')
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    setBusy(true)
    setError(null)
    try {
      await loginWithGoogle()
      navigate('/account')
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      intro="Sign up to keep your details with the Forum and to register for events and programmes faster."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/account/login" className="font-semibold text-navy-900 underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <GoogleButton onClick={() => void onGoogle()} busy={busy} label="Sign up with Google" />
        <OrDivider />
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="signup-name" className="label">Full name</label>
          <input id="signup-name" required autoComplete="name" className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="signup-email" className="label">Email address</label>
          <input id="signup-email" type="email" required autoComplete="email" className="input" value={form.email} onChange={(e) => set('email')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="signup-password" className="label">Password</label>
          <input id="signup-password" type="password" required minLength={8} autoComplete="new-password" className="input" value={form.password} onChange={(e) => set('password')(e.target.value)} />
          <p className="mt-1.5 text-xs text-navy-900/60">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="signup-institution" className="label">Law faculty or institution (optional)</label>
          <input id="signup-institution" className="input" value={form.institution} onChange={(e) => set('institution')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="signup-country" className="label">Country (optional)</label>
          <select id="signup-country" className="input" value={form.country} onChange={(e) => set('country')(e.target.value)}>
            <option value="">Choose a country</option>
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <FormError message={error} />
        <button type="submit" className="btn-navy w-full" disabled={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
      </div>
    </AuthShell>
  )
}

export function AccountPage() {
  const { member, ready, setMember, logout } = useMember()
  const navigate = useNavigate()
  if (!ready) {
    return <section className="bg-white py-24 text-center text-navy-900/60">Loading your account…</section>
  }
  if (!member) return <Navigate to="/account/login" replace />

  return (
    <section className="bg-white py-16 md:py-20">
      <div className="container-x grid gap-10 lg:grid-cols-[1fr_1fr]">
        <Reveal>
          <p className="eyebrow">Signed in as {member.email}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-950">Hello, {member.name.split(' ')[0]}</h1>
          <p className="mt-3 leading-7 text-navy-900/70">Keep your details up to date so the Forum can reach you about events, programmes and opportunities.</p>

          <ProfileForm
            key={member.id}
            initial={{ name: member.name, institution: member.institution, country: member.country }}
            onSaved={setMember}
          />
        </Reveal>

        <Reveal delay={120} className="space-y-8">
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-bold text-navy-950">Membership</h2>
            <p className="mt-2 text-sm leading-6 text-navy-900/70">
              Membership is open to eligible female law students. Fill in the registration form to take part in the Forum's activities.
            </p>
            <Link to={pathForPage('membership')} className="btn-outline-navy mt-5">
              Go to the registration form
            </Link>
          </div>

          <ChangePasswordForm />

          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-bold text-navy-950">Log out</h2>
            <p className="mt-2 text-sm text-navy-900/70">You will need to log in again on this device.</p>
            <button
              type="button"
              className="btn-outline-navy mt-5"
              onClick={async () => {
                await logout()
                navigate('/')
              }}
            >
              Log out
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function ProfileForm({ initial, onSaved }: { initial: { name: string; institution: string; country: string }; onSaved: (m: Member) => void }) {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      onSaved(await memberApi.update(form))
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not save your details.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card mt-8 space-y-5 p-6 sm:p-8">
      <h2 className="text-xl font-bold text-navy-950">Your details</h2>
      <div>
        <label htmlFor="acc-name" className="label">Full name</label>
        <input id="acc-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label htmlFor="acc-institution" className="label">Law faculty or institution</label>
        <input id="acc-institution" className="input" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
      </div>
      <div>
        <label htmlFor="acc-country" className="label">Country</label>
        <select id="acc-country" className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
          <option value="">Choose a country</option>
          {COUNTRY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <FormError message={error} />
      {saved ? <p className="text-sm font-medium text-navy-700">Your details have been saved.</p> : null}
      <button type="submit" className="btn-navy" disabled={busy}>
        {busy ? 'Saving…' : 'Save details'}
      </button>
    </form>
  )
}

function ChangePasswordForm() {
  const { changePassword } = useMember()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      await changePassword(current, next)
      setCurrent('')
      setNext('')
      setDone(true)
    } catch (err) {
      setError(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-5 p-6 sm:p-8">
      <h2 className="text-xl font-bold text-navy-950">Change password</h2>
      <div>
        <label htmlFor="pw-current" className="label">Current password</label>
        <input id="pw-current" type="password" required autoComplete="current-password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div>
        <label htmlFor="pw-new" className="label">New password</label>
        <input id="pw-new" type="password" required minLength={8} autoComplete="new-password" className="input" value={next} onChange={(e) => setNext(e.target.value)} />
        <p className="mt-1.5 text-xs text-navy-900/60">At least 8 characters.</p>
      </div>
      <FormError message={error} />
      {done ? <p className="text-sm font-medium text-navy-700">Your password has been changed.</p> : null}
      <button type="submit" className="btn-outline-navy" disabled={busy}>
        {busy ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}
