// Application shell, loads the published content, wires routes and the
// site chrome, and scrolls to the top on every page change.

import { useEffect, type ComponentType } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { PAGES } from '@walsa/shared'
import { Layout } from './components/Layout'
import { useContent } from './content'
import { SiteContext } from './site'
import { HomePage } from './pages/Home'
import {
  AboutPage,
  AmbassadorsPage,
  AwardsPage,
  ContactPage,
  CountryDirectorsPage,
  EventsPage,
  ExecutivePage,
  MembershipPage,
  NewsPage,
  NotFoundPage,
  TaskforcePage,
  WhatWeDoPage
} from './pages/Inner'
import { Icon } from './components/Icon'
import { MemberProvider } from './member'
import { AccountPage, LoginPage, SignupPage } from './pages/Account'
import { TextPage } from './pages/TextPage'
import { SubscribeForm } from './components/Forms'

const COMPONENTS: Record<string, ComponentType> = {
  home: HomePage,
  about: AboutPage,
  'what-we-do': WhatWeDoPage,
  news: NewsPage,
  events: EventsPage,
  'executive-committee': ExecutivePage,
  'country-directors': CountryDirectorsPage,
  'campus-ambassadors': AmbassadorsPage,
  'presidential-taskforce': TaskforcePage,
  awards: AwardsPage,
  membership: MembershipPage,
  contact: ContactPage,
  resources: () => <TextPage id="resources" />,
  'research-unit': () => <TextPage id="research-unit" />,
  'communications-unit': () => <TextPage id="communications-unit" />,
  subscribe: () => <TextPage id="subscribe">
    <SubscribeForm />
  </TextPage>
}

export function App() {
  const state = useContent()
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])

  // Reveal-on-scroll observers need a re-scan after route changes.
  useEffect(() => {
    const id = window.setTimeout(() => {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top < window.innerHeight) el.classList.add('is-visible')
      })
    }, 50)
    return () => window.clearTimeout(id)
  }, [location.pathname, state.content])

  if (!state.content) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory px-6 text-center">
        {state.loading ? (
          <div>
            <span className="mx-auto block h-12 w-12 animate-pulse rounded-full bg-navy-900" />
            <p className="mt-6 font-display text-xl font-bold text-navy-950">WALSA Female Forum</p>
            <p className="mt-2 text-sm text-navy-900/60">Loading…</p>
          </div>
        ) : (
          <div>
            <Icon name="shield" size={36} className="mx-auto text-navy-600" />
            <p className="mt-4 font-display text-xl font-bold text-navy-950">The website is unavailable right now.</p>
            <p className="mt-2 text-sm text-navy-900/60">{state.error}</p>
            <button type="button" className="btn-navy mt-6" onClick={() => void state.reload()}>
              Try again
            </button>
          </div>
        )}
      </div>
    )
  }

  const doc = state.content
  return (
    <SiteContext.Provider value={doc}>
      {state.preview ? (
        <div className="sticky top-0 z-[60] bg-navy-900 px-4 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-white">
          Draft preview: unpublished changes
        </div>
      ) : null}
      <MemberProvider>
      <Routes>
        <Route element={<Layout settings={doc.settings} />}>
          {PAGES.map((p) => {
            const Component = COMPONENTS[p.id]
            return <Route key={p.id} path={p.path} element={<Component />} />
          })}
          <Route path="/account/login" element={<LoginPage />} />
          <Route path="/account/signup" element={<SignupPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </MemberProvider>
    </SiteContext.Provider>
  )
}
