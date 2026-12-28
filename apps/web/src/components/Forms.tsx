// Public forms, membership registration, contact, newsletter subscribe.
// All submissions post to /api/forms/:type/submit and appear in the admin.

import { useEffect, useState, type FormEvent } from 'react'
import { useMember } from '../member'
import type { FormType } from '@walsa/shared'
import { submitForm } from '../api'
import { Icon } from './Icon'

interface FieldSpec {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel'
  required?: boolean
  full?: boolean
  textarea?: boolean
  options?: string[]
  placeholder?: string
}

const SPECS: Record<FormType, { fields: FieldSpec[]; success: string }> = {
  membership: {
    success: 'Thanks for registering. We will be in touch soon.',
    fields: [
      { name: 'fullName', label: 'Full name', required: true, placeholder: 'Your full name' },
      { name: 'email', label: 'Email address', type: 'email', required: true, placeholder: 'you@example.com' },
      { name: 'phone', label: 'Phone (optional)', type: 'tel' },
      { name: 'institution', label: 'Law faculty / institution' },
      { name: 'country', label: 'Country', options: ['Ghana', 'Nigeria', 'Sierra Leone', 'The Gambia', 'Other West African country'] },
      { name: 'programme', label: 'Area of interest', options: ['Regional Female Law Students’ Conference', 'Women in Law Leadership Programme', 'Legal Research and Advocacy Workshop', 'Mentorship and Career Development Programme', 'Gender Equality and Access to Justice Campaign', 'Volunteering'] },
      { name: 'message', label: 'Tell us about yourself (optional)', textarea: true, full: true }
    ]
  },
  contact: {
    success: 'Thanks, your message has reached the Forum.',
    fields: [
      { name: 'name', label: 'Your name', required: true },
      { name: 'email', label: 'Email address', type: 'email', required: true },
      { name: 'subject', label: 'Subject', full: true },
      { name: 'message', label: 'Message', required: true, textarea: true, full: true }
    ]
  },
  subscribe: {
    success: 'You are subscribed. Thank you for staying connected.',
    fields: [
      { name: 'name', label: 'Name (optional)' },
      { name: 'email', label: 'Email address', type: 'email', required: true }
    ]
  }
}

export function WalsaForm({
  type,
  submitLabel,
  className = ''
}: {
  type: FormType
  submitLabel: string
  className?: string
}) {
  const spec = SPECS[type]
  const [values, setValues] = useState<Record<string, string>>({})
  const { member } = useMember()

  // Signed-in members do not need to type their details again.
  useEffect(() => {
    if (!member) return
    const prefill: Record<string, string> = {}
    if (type === 'membership') {
      prefill.fullName = member.name
      prefill.institution = member.institution
      prefill.country = member.country
    }
    if (type === 'contact') prefill.name = member.name
    prefill.email = member.email
    setValues((current) => ({ ...prefill, ...current }))
  }, [member, type])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const set = (name: string, value: string) => setValues((v) => ({ ...v, [name]: value }))

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    for (const f of spec.fields) {
      if (f.required && !values[f.name]?.trim()) {
        setError(`Please fill in “${f.label}”.`)
        return
      }
    }
    setBusy(true)
    try {
      const res = await submitForm(type, values)
      setDone(res.message || spec.success)
      setValues({})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className={`card p-8 text-center ${className}`}>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-navy-50 text-navy-600">
          <Icon name="check" size={26} />
        </span>
        <p className="mt-5 font-display text-2xl font-bold text-navy-950">Thank you</p>
        <p className="mt-2 text-navy-900/70">{done}</p>
        <button type="button" className="btn-outline-navy mt-6" onClick={() => setDone(null)}>
          Submit another response
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`card p-6 sm:p-8 ${className}`}>
      <div className="grid gap-5 sm:grid-cols-2">
        {spec.fields.map((f) => (
          <div key={f.name} className={f.full || f.textarea ? 'sm:col-span-2' : ''}>
            <label htmlFor={`${type}-${f.name}`} className="label">
              {f.label}
              {f.required ? <span className="text-navy-600"> *</span> : null}
            </label>
            {f.options ? (
              <select
                id={`${type}-${f.name}`}
                className="input"
                value={values[f.name] ?? ''}
                onChange={(e) => set(f.name, e.target.value)}
              >
                <option value="">Select…</option>
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : f.textarea ? (
              <textarea
                id={`${type}-${f.name}`}
                rows={4}
                className="input"
                placeholder={f.placeholder}
                value={values[f.name] ?? ''}
                onChange={(e) => set(f.name, e.target.value)}
              />
            ) : (
              <input
                id={`${type}-${f.name}`}
                type={f.type ?? 'text'}
                className="input"
                placeholder={f.placeholder}
                value={values[f.name] ?? ''}
                onChange={(e) => set(f.name, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      {error ? (
        <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-xs text-navy-900/50">* Required</p>
        <button type="submit" className="btn-navy" disabled={busy}>
          {busy ? 'Sending…' : submitLabel}
          {!busy ? <Icon name="send" size={16} /> : null}
        </button>
      </div>
    </form>
  )
}

export function SubscribeForm() {
  return <WalsaForm type="subscribe" submitLabel="Subscribe" className="max-w-xl" />
}
