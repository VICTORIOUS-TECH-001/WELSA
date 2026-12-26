// Reusable presentational blocks used across the public pages.

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Person } from '@walsa/shared'
import { Icon, type IconName } from './Icon'
import { Reveal } from './Reveal'

export function Photo({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-navy-100 to-navy-200 text-navy-400 ${className}`}>
        <Icon name="user" size={36} />
      </div>
    )
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />
}

export function PageHero({
  title,
  subtitle,
  image,
  eyebrow = 'WALSA Female Forum'
}: {
  title: string
  subtitle?: string
  image?: string
  eyebrow?: string
}) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      {image ? (
        <Photo src={image} alt="" className="absolute inset-0 -z-10 h-full w-full opacity-40" />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-navy-950 via-navy-900/90 to-navy-800/70" />
      <div className="container-x py-20 md:py-28">
        <Reveal>
          <span className="eyebrow text-gold-300 before:bg-gold-300">{eyebrow}</span>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          {subtitle ? <p className="mt-6 max-w-2xl text-lg leading-relaxed text-navy-100/85">{subtitle}</p> : null}
        </Reveal>
      </div>
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = 'left'
}: {
  eyebrow?: string
  title: string
  intro?: string
  align?: 'left' | 'center'
}) {
  return (
    <Reveal className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h2 className="h-display mt-4 text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
      {intro ? <p className="mt-5 text-lg leading-relaxed text-navy-900/70">{intro}</p> : null}
    </Reveal>
  )
}

export function Paragraphs({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <div className={`prose-walsa ${className}`}>
      {items.filter(Boolean).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card card-hover p-7 ${className}`}>{children}</div>
}

export function IconBadge({ name }: { name: IconName }) {
  return (
    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy-900 text-gold-300">
      <Icon name={name} size={22} />
    </span>
  )
}

export function PersonCard({ person }: { person: Person }) {
  return (
    <Card className="flex h-full flex-col items-center p-6 text-center">
      <div className="relative">
        <Photo
          src={person.photo}
          alt={person.name}
          className="h-40 w-40 rounded-full ring-4 ring-gold-200"
        />
        {person.flagUrl ? (
          <img
            src={person.flagUrl}
            alt=""
            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full border-2 border-white object-cover"
          />
        ) : null}
      </div>
      <h3 className="mt-5 font-display text-xl font-bold text-navy-950">{person.name}</h3>
      <p className="mt-1 text-sm font-semibold text-gold-700">{person.title}</p>
      {person.country ? <p className="mt-1 text-xs uppercase tracking-wide text-navy-900/50">{person.country}</p> : null}
      {person.bio ? <p className="mt-3 text-sm leading-relaxed text-navy-900/70">{person.bio}</p> : null}
      {person.email ? (
        <a href={`mailto:${person.email}`} className="mt-4 break-all text-xs font-semibold text-navy-700 hover:text-gold-700">
          {person.email}
        </a>
      ) : null}
    </Card>
  )
}

export function PendingNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-gold-400/60 bg-gold-100/60 p-5 text-sm text-navy-900/80">
      <Icon name="clock" size={18} className="mt-0.5 shrink-0 text-gold-700" />
      <div>{children}</div>
    </div>
  )
}

export function CtaBand({
  heading,
  text,
  buttonLabel,
  to,
  image
}: {
  heading: string
  text: string
  buttonLabel: string
  to: string
  image?: string
}) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-900 text-white">
      {image ? <Photo src={image} alt="" className="absolute inset-0 -z-10 h-full w-full opacity-25" /> : null}
      <div className="container-x grid items-center gap-8 py-16 md:grid-cols-[1fr_auto]">
        <Reveal>
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{heading}</h2>
          <p className="mt-4 max-w-2xl text-navy-100/85">{text}</p>
        </Reveal>
        <Reveal delay={120}>
          <Link to={to} className="btn-gold">
            {buttonLabel} <Icon name="arrow-right" size={16} />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-navy-900/10 bg-white p-10 text-center text-navy-900/60">{children}</div>
  )
}
