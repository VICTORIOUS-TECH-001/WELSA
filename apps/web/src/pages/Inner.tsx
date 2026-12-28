// Inner pages of the website. Every word comes from the editable content.

import { Link } from 'react-router-dom'
import { PhotoGallery } from '../components/Gallery'
import type {
  AboutContent,
  AmbassadorsContent,
  AwardsContent,
  CountryDirectorsContent,
  EventsContent,
  ExecContent,
  ContactContent,
  MembershipContent,
  NewsPageContent,
  TaskforceContent,
  WhatWeDoContent
} from '@walsa/shared'
import { pathForPage } from '@walsa/shared'
import { Icon, type IconName } from '../components/Icon'
import {
  Card,
  CtaBand,
  Empty,
  IconBadge,
  PageHero,
  PendingNote,
  Paragraphs,
  Photo,
  PersonCard,
  SectionHeading
} from '../components/Blocks'
import { Reveal } from '../components/Reveal'
import { WalsaForm } from '../components/Forms'
import { formatDate, useSite, usePage } from '../site'

// ── About Us ────────────────────────────────────────────────────────────────

export function AboutPage() {
  const c = usePage<AboutContent>('about')
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />

      <section className="bg-ivory py-20">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <Reveal>
            <SectionHeading title={c.whoWeAre.heading} />
            <div className="mt-6">
              <Paragraphs items={c.whoWeAre.paragraphs} />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <SectionHeading title={c.background.heading} />
            <div className="mt-6">
              <Paragraphs items={c.background.paragraphs} />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-20 text-navy-950">
        <div className="container-x grid gap-6 md:grid-cols-2">
          <Reveal>
            <Card className="h-full bg-white text-navy-950 ring-navy-100">
              <IconBadge name="sparkle" />
              <h3 className="mt-6 font-display text-2xl font-bold text-navy-600">{c.visionMission.visionHeading}</h3>
              <p className="mt-4 text-lg leading-relaxed text-navy-900/70">{c.visionMission.visionText}</p>
            </Card>
          </Reveal>
          <Reveal delay={120}>
            <Card className="h-full bg-white text-navy-950 ring-navy-100">
              <IconBadge name="globe" />
              <h3 className="mt-6 font-display text-2xl font-bold text-navy-600">{c.visionMission.missionHeading}</h3>
              <p className="mt-4 text-lg leading-relaxed text-navy-900/70">{c.visionMission.missionText}</p>
            </Card>
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Objectives" title={c.objectives.heading} />
          <ol className="mt-12 grid gap-5 md:grid-cols-2">
            {c.objectives.items.map((item, i) => (
              <Reveal as="li" key={i} delay={(i % 2) * 90} className="flex gap-5 rounded-2xl border border-navy-900/10 bg-ivory p-6">
                <span className="font-display text-3xl font-bold text-navy-600">{i + 1}.</span>
                <span className="pt-1 leading-relaxed text-navy-900/80">{item}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-ivory py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Values" title={c.values.heading} intro={c.values.intro} />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {c.values.items.map((v, i) => (
              <Reveal key={v.title} delay={(i % 4) * 80}>
                <Card className="h-full">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-navy-50 font-display font-bold text-navy-600">
                    {v.title.charAt(0)}
                  </span>
                  <h3 className="mt-5 font-display text-xl font-bold text-navy-950">{v.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-navy-900/70">{v.text}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

// ── What We Do ──────────────────────────────────────────────────────────────

const AREA_ICONS: IconName[] = ['megaphone', 'book', 'users', 'award', 'calendar', 'handshake']

export function WhatWeDoPage() {
  const c = usePage<WhatWeDoContent>('what-we-do')
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <SectionHeading title={c.intro.heading} />
          </Reveal>
          <Reveal delay={120}>
            <Paragraphs items={c.intro.paragraphs} />
          </Reveal>
        </div>
      </section>
      <section className="bg-white pb-24">
        <div className="container-x space-y-20">
          {c.areas.map((area, i) => {
            const reverse = i % 2 === 1
            return (
              <div key={area.title} className={`grid items-center gap-12 lg:grid-cols-2 ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
                <Reveal>
                  <Photo src={area.image} alt={area.title} className="h-[340px] w-full rounded-3xl shadow-soft" />
                </Reveal>
                <Reveal delay={120}>
                  <span className="font-display text-6xl font-bold text-navy-600/60">{String(i + 1).padStart(2, '0')}</span>
                  <h2 className="h-display mt-2 text-3xl sm:text-4xl">{area.title}</h2>
                  <p className="mt-5 text-lg leading-relaxed text-navy-900/75">{area.text}</p>
                  <Icon name={AREA_ICONS[i % AREA_ICONS.length]} size={28} className="mt-6 text-navy-600" />
                </Reveal>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}

// ── Events and Programmes ───────────────────────────────────────────────────

export function EventsPage() {
  const doc = useSite()
  const c = usePage<EventsContent>('events')
  const events = doc.events
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <PhotoGallery photos={c.gallery?.photos} />

      <section className="bg-ivory py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Calendar" title={c.ourEvents.heading} intro={c.ourEvents.intro} />
          <div className="mt-12">
            {events.length === 0 ? (
              <Empty>{c.ourEvents.emptyNote}</Empty>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {events.map((e, i) => (
                  <Reveal key={e.id} delay={(i % 2) * 90}>
                    <article className="card card-hover flex h-full flex-col overflow-hidden md:flex-row">
                      <Photo src={e.image} alt={e.title} className="h-48 w-full md:h-auto md:w-52" />
                      <div className="flex flex-1 flex-col p-6">
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-600">
                          <Icon name="calendar" size={14} />
                          {formatDate(e.date)}
                          {e.endDate ? `, ${formatDate(e.endDate)}` : ''}
                        </p>
                        <h3 className="mt-2 font-display text-xl font-bold text-navy-950">{e.title}</h3>
                        {e.location ? (
                          <p className="mt-2 flex items-center gap-2 text-sm text-navy-900/60">
                            <Icon name="map-pin" size={14} /> {e.location}
                          </p>
                        ) : null}
                        <p className="mt-3 text-sm leading-relaxed text-navy-900/70">{e.description}</p>
                        {e.url ? (
                          <a href={e.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-navy-800 hover:text-navy-600">
                            Learn more <Icon name="external" size={14} />
                          </a>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <SectionHeading title={c.activities.heading} />
            <div className="mt-6">
              <Paragraphs items={c.activities.paragraphs} />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Photo src={c.activities.image} alt="" className="h-[360px] w-full rounded-3xl shadow-soft" />
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-20 text-navy-950">
        <div className="container-x">
          <SectionHeading eyebrow="Programmes" title={c.programmes.heading} intro={c.programmes.intro} />
          <ol className="mt-12 grid gap-6 md:grid-cols-2">
            {c.programmes.items.map((p, i) => (
              <Reveal as="li" key={p.title} delay={(i % 2) * 90}>
                <div className="flex h-full gap-5 rounded-2xl border border-navy-100 bg-navy-50 p-7">
                  <span className="font-display text-4xl font-bold text-navy-600">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-xl font-bold">{p.title}</h3>
                    <p className="mt-3 leading-relaxed text-navy-900/70">{p.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}

// ── International Executive Committee ───────────────────────────────────────

export function ExecutivePage() {
  const doc = useSite()
  const c = usePage<ExecContent>('executive-committee')
  const people = doc.people.filter((p) => p.group === 'exec').sort((a, b) => a.order - b.order)
  const top = people.filter((p) => p.featured)
  const others = people.filter((p) => !p.featured)
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <Paragraphs items={c.intro.paragraphs} />
          </Reveal>
          <Reveal delay={120}>
            <Card>
              <h3 className="font-display text-xl font-bold text-navy-950">{c.offices.heading}</h3>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {c.offices.items.map((o) => (
                  <li key={o} className="flex items-start gap-2 text-sm text-navy-900/80">
                    <Icon name="chevron-right" size={14} className="mt-1 shrink-0 text-navy-600" />
                    {o}
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-x">
          <h2 className="sr-only">Leadership</h2>
          {top.length > 0 ? (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {top.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <PersonCard person={p} />
                </Reveal>
              ))}
            </div>
          ) : null}
          {others.length > 0 ? (
            <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {others.map((p, i) => (
                <Reveal key={p.id} delay={(i % 4) * 70}>
                  <PersonCard person={p} />
                </Reveal>
              ))}
            </div>
          ) : (
            <PendingNote>Names and portraits of the Executive Committee members are to be inserted.</PendingNote>
          )}
          {c.note.paragraphs.length ? (
            <div className="mt-14 max-w-3xl">
              <Paragraphs items={c.note.paragraphs} />
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}

// ── Country Directors ───────────────────────────────────────────────────────

export function CountryDirectorsPage() {
  const doc = useSite()
  const c = usePage<CountryDirectorsContent>('country-directors')
  const directors = doc.people.filter((p) => p.group === 'director').sort((a, b) => a.order - b.order)
  const deputies = doc.people.filter((p) => p.group === 'deputy').sort((a, b) => a.order - b.order)
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <section className="bg-ivory py-20">
        <div className="container-x max-w-4xl">
          <SectionHeading title={c.intro.heading} />
          <div className="mt-6">
            <Paragraphs items={c.intro.paragraphs} />
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Country leadership" title="Country Directors" />
          <div className="mt-6 max-w-3xl">
            <Paragraphs items={c.directorsNote.paragraphs} />
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {directors.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 70}>
                <PersonCard person={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20 text-navy-950">
        <div className="container-x">
          <SectionHeading eyebrow="Country leadership" title="Deputy Country Directors" />
          <div className="mt-6 max-w-3xl text-navy-900/70">
            <Paragraphs items={c.deputiesNote.paragraphs} />
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {deputies.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 70}>
                <PersonCard person={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

// ── Campus Ambassadors ──────────────────────────────────────────────────────

export function AmbassadorsPage() {
  const c = usePage<AmbassadorsContent>('campus-ambassadors')
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <PhotoGallery photos={c.gallery?.photos} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal>
            <Paragraphs items={c.intro.paragraphs} />
          </Reveal>
          <Reveal delay={120}>
            <Card>
              <h3 className="font-display text-2xl font-bold text-navy-950">{c.responsibilities.heading}</h3>
              <ul className="mt-6 space-y-4">
                {c.responsibilities.items.map((item) => (
                  <li key={item} className="flex gap-3 text-navy-900/80">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-600">
                      <Icon name="check" size={14} />
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="container-x max-w-4xl">
          <Paragraphs items={c.closing.paragraphs} />
        </div>
      </section>
      <CtaBand
        heading="Become a Campus Ambassador"
        text="Bring the Forum to your law faculty and help female law students take their place in leadership."
        buttonLabel="Get involved"
        to={pathForPage('membership')}
      />
    </>
  )
}

// ── Presidential Taskforce ──────────────────────────────────────────────────

export function TaskforcePage() {
  const doc = useSite()
  const c = usePage<TaskforceContent>('presidential-taskforce')
  const members = doc.people.filter((p) => p.group === 'taskforce').sort((a, b) => a.order - b.order)
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal>
            <Paragraphs items={c.intro.paragraphs} />
          </Reveal>
          <Reveal delay={120}>
            <Card>
              <h3 className="font-display text-xl font-bold text-navy-950">{c.structure.heading}</h3>
              <p className="mt-3 text-sm text-navy-900/70">{c.structure.intro}</p>
              <ul className="mt-5 space-y-3">
                {c.structure.items.map((o) => (
                  <li key={o} className="flex items-center gap-3 text-navy-900/85">
                    <Icon name="shield" size={18} className="text-navy-600" />
                    {o}
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="container-x">
          {members.length ? (
            <div className="grid gap-8 md:grid-cols-3">
              {members.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <PersonCard person={p} />
                </Reveal>
              ))}
            </div>
          ) : (
            <PendingNote>Names and photographs of the Taskforce members are to be inserted.</PendingNote>
          )}
          <div className="mt-14 max-w-3xl">
            <Paragraphs items={c.closing.paragraphs} />
          </div>
        </div>
      </section>
    </>
  )
}

// ── Awards ──────────────────────────────────────────────────────────────────

export function AwardsPage() {
  const c = usePage<AwardsContent>('awards')
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <PhotoGallery photos={c.gallery?.photos} />
      <section className="bg-ivory py-20">
        <div className="container-x max-w-4xl">
          <Paragraphs items={c.intro.paragraphs} />
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Recognition" title={c.categories.heading} />
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {c.categories.items.map((item, i) => (
              <Reveal key={item} delay={(i % 3) * 80}>
                <Card className="h-full">
                  <IconBadge name="award" />
                  <h3 className="mt-6 font-display text-xl font-bold text-navy-950">{item}</h3>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-white py-20 text-navy-950">
        <div className="container-x">
          <SectionHeading title={c.awardees.heading} />
          <div className="mt-10 max-w-3xl">
            <PendingNote>{c.awardees.note}</PendingNote>
          </div>
        </div>
      </section>
    </>
  )
}

// ── Membership ──────────────────────────────────────────────────────────────

export function MembershipPage() {
  const c = usePage<MembershipContent>('membership')
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <PhotoGallery photos={c.gallery?.photos} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <Reveal>
            <Paragraphs items={c.intro.paragraphs} />
            <h3 className="mt-10 font-display text-2xl font-bold text-navy-950">{c.involved.heading}</h3>
            <ul className="mt-6 space-y-3">
              {c.involved.items.map((item) => (
                <li key={item} className="flex gap-3 rounded-xl bg-white p-4 shadow-card">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                    <Icon name="check" size={14} />
                  </span>
                  <span className="text-sm leading-relaxed text-navy-900/85">{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="h-display text-3xl sm:text-4xl">{c.form.heading}</h2>
            <p className="mt-4 text-navy-900/70">{c.form.note}</p>
            <div className="mt-8">
              <WalsaForm type="membership" submitLabel={c.form.submitLabel} />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}

// ── News ────────────────────────────────────────────────────────────────────

export function NewsPage() {
  const doc = useSite()
  const c = usePage<NewsPageContent>('news')
  const posts = doc.posts.filter((p) => p.published)
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <PhotoGallery photos={c.gallery?.photos} />
      <section className="bg-ivory py-20">
        <div className="container-x">
          <div className="max-w-3xl">
            <Paragraphs items={c.intro.paragraphs} />
          </div>
          <div className="mt-12">
            {posts.length === 0 ? (
              <PendingNote>News and updates are to be inserted.</PendingNote>
            ) : (
              <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((p, i) => (
                  <Reveal key={p.id} delay={(i % 3) * 80}>
                    <article className="card card-hover flex h-full flex-col overflow-hidden">
                      <Photo src={p.image} alt={p.title} className="h-52 w-full" />
                      <div className="flex flex-1 flex-col p-6">
                        <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">
                          {p.category} · {formatDate(p.date)}
                        </p>
                        <h3 className="mt-2 font-display text-xl font-bold text-navy-950">{p.title}</h3>
                        <p className="mt-3 text-sm leading-relaxed text-navy-900/70">{p.excerpt}</p>
                        {p.body ? (
                          <details className="mt-4 text-sm text-navy-900/80">
                            <summary className="cursor-pointer font-semibold text-navy-800">Read more</summary>
                            <p className="mt-3 whitespace-pre-line leading-relaxed">{p.body}</p>
                          </details>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

// ── Contact ─────────────────────────────────────────────────────────────────

function handleOf(url: string, fallback: string): string {
  const tail = url.replace(/^https?:\/\/[^/]+\/?/, '').replace(/\/$/, '')
  return tail ? (tail.startsWith('@') ? tail : `@${tail}`) : fallback
}

export function ContactPage() {
  const doc = useSite()
  const s = doc.settings
  const c = usePage<ContactContent>('contact')
  const socials = [
    { key: 'instagram', label: 'Instagram', handle: handleOf(s.socials.instagram, '@walsa_female_forum_intl'), url: s.socials.instagram, icon: 'instagram' as const },
    { key: 'tiktok', label: 'TikTok', handle: handleOf(s.socials.tiktok, '@WalsaFemaleForumi'), url: s.socials.tiktok, icon: 'tiktok' as const },
    { key: 'x', label: 'X (Twitter)', handle: handleOf(s.socials.x, '@WALSAFFintl'), url: s.socials.x, icon: 'x' as const },
    { key: 'linkedin', label: 'LinkedIn', handle: handleOf(s.socials.linkedin, "WALSA female forum int'l"), url: s.socials.linkedin, icon: 'linkedin' as const }
  ]
  return (
    <>
      <PageHero title={c.hero.title} subtitle={c.hero.subtitle} image={c.hero.image} />
      <section className="bg-ivory py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <SectionHeading title={c.intro.heading} />
            <div className="mt-6">
              <Paragraphs items={c.intro.paragraphs} />
            </div>

            <div className="mt-10 space-y-4">
              {s.contactEmails.map((e) => (
                <a key={e.email} href={`mailto:${e.email}`} className="card card-hover flex items-center gap-4 p-5">
                  <IconBadge name="mail" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-navy-600">{e.label}</span>
                    <span className="block break-all font-semibold text-navy-950">{e.email}</span>
                  </span>
                </a>
              ))}
              {s.telephoneNote ? (
                <div className="card flex items-center gap-4 p-5">
                  <IconBadge name="phone" />
                  <span className="text-navy-900/70">{s.telephoneNote}</span>
                </div>
              ) : null}
              {s.websiteNote ? (
                <div className="card flex items-center gap-4 p-5">
                  <IconBadge name="globe" />
                  <span className="text-navy-900/70">{s.websiteNote}</span>
                </div>
              ) : null}
            </div>

            <h3 className="mt-12 font-display text-2xl font-bold text-navy-950">{c.connect.heading}</h3>
            <p className="mt-3 text-navy-900/70">{c.connect.note}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {socials.map((so) => (
                <a
                  key={so.key}
                  href={so.url || undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-navy-900/10 bg-white px-4 py-3 text-sm transition hover:border-navy-200"
                >
                  <Icon name={so.icon} size={18} className="text-navy-800" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-navy-900/50">{so.label}</span>
                    <span className="block truncate font-semibold text-navy-950">{so.handle}</span>
                  </span>
                </a>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="card p-8">
              <h3 className="font-display text-2xl font-bold text-navy-950">Send us a message</h3>
              <div className="mt-6">
                <WalsaForm type="contact" submitLabel="Send message" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}

export function NotFoundPage() {
  return (
    <section className="grid min-h-[60vh] place-items-center bg-ivory px-4 py-24 text-center">
      <div>
        <p className="font-display text-7xl font-bold text-navy-600">404</p>
        <h1 className="mt-4 font-display text-3xl font-bold text-navy-950">This page could not be found</h1>
        <Link to="/" className="btn-navy mt-8">
          Back to the homepage
        </Link>
      </div>
    </section>
  )
}

