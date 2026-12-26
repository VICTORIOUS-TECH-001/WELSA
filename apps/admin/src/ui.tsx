// Small UI primitives for the Admin Studio.

import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800',
  secondary: 'border border-navy-900/20 bg-white text-navy-900 hover:border-navy-900 hover:bg-navy-50',
  ghost: 'text-navy-800 hover:bg-navy-900/5',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  gold: 'bg-gold-500 text-navy-950 hover:bg-gold-400'
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  const sizing = size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm'
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${sizing} ${VARIANTS[variant]} ${className}`}
    />
  )
}

export function Panel({ title, actions, children, className = '' }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-navy-900/10 bg-white shadow-sm ${className}`}>
      {title || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-900/10 px-5 py-4">
          {title ? <h2 className="font-display text-lg font-bold text-navy-950">{title}</h2> : <span />}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function Badge({ children, tone = 'navy' }: { children: ReactNode; tone?: 'navy' | 'gold' | 'green' | 'red' }) {
  const tones = {
    navy: 'bg-navy-100 text-navy-900',
    gold: 'bg-gold-100 text-gold-700',
    green: 'bg-emerald-100 text-emerald-800',
    red: 'bg-red-100 text-red-700'
  }
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tones[tone]}`}>{children}</span>
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-navy-900/80">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-5 w-9 rounded-full bg-navy-900/20 transition peer-checked:bg-gold-500 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
      {label}
    </label>
  )
}

export const inputCls =
  'w-full rounded-lg border border-navy-900/15 bg-white px-3 py-2 text-sm text-ink placeholder:text-navy-900/35 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-300/50'

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-900/60">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-navy-900/45">{hint}</p> : null}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-navy-900/20 p-8 text-center text-sm text-navy-900/55">{children}</div>
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-navy-900/20 border-t-gold-500" />
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-navy-950/60 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
          <h3 className="font-display text-lg font-bold text-navy-950">{title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">✕</Button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

export function confirmAction(message: string): boolean {
  return window.confirm(message)
}
