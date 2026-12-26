import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { HomeContent, WhatWeDoContent } from '@walsa/shared'
import { pathForPage } from '@walsa/shared'
import { Icon } from '../components/Icon'
import { Photo, Paragraphs, CtaBand, SectionHeading } from '../components/Blocks'
import { Reveal } from '../components/Reveal'
import { formatDate, useSite, usePage } from '../site'
import { SubscribeForm } from '../components/Forms'

const WORK_ICONS = ['megaphone', 'book', 'users', 'award', 'calendar', 'handshake'] as const

export function HomePage() {
  const doc = useSite()
  const home = usePage<HomeContent>('home')
  const { hero, welcome, stats, aboutPreview, workPreview, newsPreview, cta } = home
  const workAreas = usePage<WhatWeDoContent>('what-we-do').areas ?? []
  const posts = doc.posts.filter((p) => p.published).slice(0, newsPreview.count || 3)
  const chair = doc.people.find((p) => p.group === 'exec' && p.featured) ?? doc.people[0]

  return (
    <>
      <Hero hero={hero} />

      {/* Key numbers band */}
      <section className="border-b border-navy-900/10 bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-10 md:grid-cols-4">
          {stats.items.map((s, i) => (
            <Reveal key={i} delay={i * 80} className="text-center">
              <p className="font-display text-4xl font-bold text-navy-900 sm:text-5xl">{s.value}</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-navy-900/55">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Welcome address */}
      <section className="bg-ivory py-20 md:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal className="relative mx-auto w-full max-w-md">
            <div className="absolute -left-4 -top-4 h-full w-full rounded-3xl bg-navy-50" />
            <Photo src={welcome.photo || chair?.photo || ''} alt={welcome.name} className="relative h-[460px] w-full rounded-3xl shadow-soft" />
            <div className="absolute -bottom-6 right-4 rounded-2xl bg-navy-900 px-5 py-4 text-white shadow-soft">
              <p className="font-display text-lg font-bold">{welcome.name}</p>
              <p className="text-xs uppercase tracking-wider text-navy-600">{welcome.role}</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <span className="eyebrow">{welcome.badge}</span>
            <h2 className="h-display mt-4 text-3xl sm:text-4xl lg:text-5xl">{welcome.heading}</h2>
            <div className="mt-6">
              <Paragraphs items={welcome.paragraphs} />
            </div>
            <div className="mt-8 border-l-4 border-navy-200 pl-5">
              <p className="font-display text-lg font-bold text-navy-950">{welcome.name}</p>
              <p className="text-sm text-navy-900/70">{welcome.role}</p>
              <p className="text-sm text-navy-900/70">{welcome.org}</p>
              {welcome.credentials ? <p className="text-sm text-navy-900/50">{welcome.credentials}</p> : null}
            </div>
          </Reveal>
        </div>
      </section>

      {/* News */}
      <section className="bg-white py-20 md:py-24">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow={newsPreview.badge} title={newsPreview.heading} intro={newsPreview.intro} />
            <Link to={pathForPage('news')} className="btn-outline-navy self-start md:self-auto">
              {newsPreview.linkLabel} <Icon name="arrow-right" size={16} />
            </Link>
          </div>
          {posts.length === 0 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-navy-900/20 p-10 text-center text-navy-900/60">
              News and updates will appear here. (To be inserted)
            </p>
          ) : (
            <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}>
                  <article className="card card-hover flex h-full flex-col overflow-hidden">
                    <Photo src={p.image} alt={p.title} className="h-52 w-full" />
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">
                        {p.category} · {formatDate(p.date)}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-bold text-navy-950">{p.title}</h3>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-navy-900/70">{p.excerpt}</p>
                      <Link to={pathForPage('news')} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-navy-800 hover:text-navy-600">
                        Read more <Icon name="arrow-right" size={14} />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Our work */}
      <section className="bg-white py-20 text-navy-950 md:py-28">
        <div className="container-x">
          <SectionHeading eyebrow={workPreview.badge} title={workPreview.heading} intro={workPreview.intro} />
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {workAreas.map((item, i) => (
              <Reveal key={item.title} delay={i * 80}>
                <div className="group h-full rounded-2xl border border-navy-100 bg-navy-50 p-7 transition hover:border-navy-200 hover:bg-navy-50">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-4xl font-bold text-navy-900/60">{String(i + 1).padStart(2, '0')}</span>
                    <Icon name={WORK_ICONS[i % WORK_ICONS.length]} size={26} className="text-navy-600" />
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold">{item.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-navy-900/70">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-12">
            <Link to={pathForPage('what-we-do')} className="btn-gold">
              {workPreview.linkLabel} <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* About preview */}
      <section className="bg-ivory py-20 md:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Photo src={aboutPreview.image} alt="" className="h-[420px] w-full rounded-3xl shadow-soft" />
          </Reveal>
          <Reveal delay={120}>
            <span className="eyebrow">{aboutPreview.badge}</span>
            <h2 className="h-display mt-4 text-3xl sm:text-4xl lg:text-5xl">{aboutPreview.heading}</h2>
            <p className="mt-6 text-lg leading-relaxed text-navy-900/75">{aboutPreview.text}</p>
            <Link to={pathForPage('about')} className="btn-navy mt-8">
              {aboutPreview.linkLabel} <Icon name="arrow-right" size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Take action */}
      <CtaBand
        heading={cta.heading}
        text={cta.text}
        buttonLabel={cta.buttonLabel}
        to={pathForPage('membership')}
        image={cta.image}
      />

      {/* Newsletter */}
      <section className="bg-white py-20">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <SectionHeading
              eyebrow="Stay connected"
              title="Get updates from the Forum"
              intro="Subscribe to receive announcements, opportunities and campaign updates."
            />
          </Reveal>
          <Reveal delay={120}>
            <SubscribeForm />
          </Reveal>
        </div>
      </section>
    </>
  )
}

function Hero({ hero }: { hero: HomeContent['hero'] }) {
  const images = hero.images.filter(Boolean)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (images.length < 2) return
    const t = window.setInterval(() => setIndex((i) => (i + 1) % images.length), 6000)
    return () => window.clearInterval(t)
  }, [images.length])

  return (
    <section className="border-b border-navy-100 bg-white">
      <div className="container-x grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <Reveal>
          <p className="eyebrow">{hero.titleTop}</p>
          <h1 className="h-display mt-5 text-5xl sm:text-6xl lg:text-7xl">{hero.title}</h1>
          <span className="gold-rule mt-8" />
          <p className="mt-7 max-w-xl text-lg leading-8 text-navy-900/75">{hero.subtitle}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={pathForPage(hero.primaryPage)} className="btn-navy">
              {hero.primaryLabel}
            </Link>
            <Link to={pathForPage(hero.secondaryPage)} className="btn-outline-navy">
              {hero.secondaryLabel}
            </Link>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-navy-50 ring-1 ring-gold-200 ring-offset-[10px] ring-offset-white">
            {images.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt=""
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  i === index ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
          </div>
          {images.length > 1 ? (
            <div className="mt-4 flex justify-center gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-navy-900' : 'w-2 bg-navy-200'}`}
                />
              ))}
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  )
}
