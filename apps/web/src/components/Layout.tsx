// Site chrome, top bar, sticky navigation with dropdowns, mobile drawer and
// footer. Everything here is driven by the editable site settings.

import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import type { NavItem, SiteSettings } from '@walsa/shared'
import { pathForPage } from '@walsa/shared'
import { Icon } from './Icon'
import { useMember } from '../member'
import { ThemeToggle } from '../theme'

const SOCIAL_ICONS: Record<string, Parameters<typeof Icon>[0]['name']> = {
  instagram: 'instagram',
  tiktok: 'tiktok',
  x: 'x',
  linkedin: 'linkedin'
}

interface LayoutProps {
  settings: SiteSettings
}

export function Layout({ settings }: LayoutProps) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [openGroup, setOpenGroup] = useState<string | null>(null)

  useEffect(() => {
    setMobileOpen(false)
    setOpenGroup(null)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const year = new Date().getFullYear()
  const copyright = settings.copyright.replace('{year}', String(year))

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar settings={settings} />

      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled ? 'bg-white/95 shadow-card backdrop-blur' : 'bg-white'
        }`}
      >
        <div className="container-x flex h-20 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3" aria-label={settings.siteName}>
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="" className="h-11 w-11 shrink-0 object-contain" />
            ) : (
              <span className="grid h-11 w-11 place-items-center rounded-full bg-navy-900 text-white">
                <Icon name="scale" size={22} />
              </span>
            )}
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold text-navy-950 sm:text-xl">
                WALSA <span className="text-navy-600">Female Forum</span>
              </span>
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-900/50 sm:block">
                West Africa Law Students' Association
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {settings.nav.map((item) => (
              <NavEntry
                key={item.label + item.page}
                item={item}
                active={location.pathname === pathForPage(item.page)}
              />
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <AccountLinks />
          </div>

          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl border border-navy-900/10 text-navy-900 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>

      <MobileDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        nav={settings.nav}
        openGroup={openGroup}
        setOpenGroup={setOpenGroup}
      />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-navy-100 bg-white text-navy-900/70">
        <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="" className="h-10 w-10 object-contain" />
              ) : (
                <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-100 text-navy-600">
                  <Icon name="scale" size={20} />
                </span>
              )}
              <span className="font-display text-lg font-bold text-navy-950">{settings.siteShort}</span>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-navy-900/60">{settings.footerAbout}</p>
            <div className="mt-6 flex gap-2">
              {Object.entries(settings.socials)
                .filter(([, url]) => url)
                .map(([key, url]) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={key}
                    className="grid h-10 w-10 place-items-center rounded-full bg-navy-100 text-navy-950 transition hover:bg-navy-800 hover:text-navy-950"
                  >
                    <Icon name={SOCIAL_ICONS[key] ?? 'globe'} size={18} />
                  </a>
                ))}
            </div>
          </div>

          <nav aria-label="Footer">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-navy-600">Explore</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {settings.nav.map((item) => (
                <li key={item.label + item.page}>
                  <Link
                    to={pathForPage(item.page)}
                    className="text-navy-900/70 transition hover:text-navy-600"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-navy-600">Contact</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {settings.contactEmails.map((c) => (
                <li key={c.email}>
                  <a
                    href={`mailto:${c.email}`}
                    className="break-all text-navy-900/70 transition hover:text-navy-600"
                  >
                    <span className="block text-xs uppercase tracking-wide text-navy-900/60">{c.label}</span>
                    {c.email}
                  </a>
                </li>
              ))}
              {settings.topBarPhone ? <li className="text-navy-900/70">{settings.topBarPhone}</li> : null}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-navy-600">Our Commitment</h3>
            <p className="mt-5 text-sm leading-relaxed text-navy-900/60">{settings.commitment}</p>
            <p className="mt-5 font-display text-base italic text-navy-600">{settings.tagline}</p>
          </div>
        </div>

        <div className="border-t border-navy-100">
          <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-navy-900/60 sm:flex-row">
            <p>{copyright}</p>
            <p className="flex items-center gap-2">
              <Icon name="scale" size={14} className="text-navy-600" />
              Together, We Lead. Together, We Advocate. Together, We Excel.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function TopBar({ settings }: { settings: SiteSettings }) {
  return (
    <div className="border-b border-navy-100 bg-white text-navy-900/70">
      <div className="container-x flex h-9 items-center justify-between gap-4 text-xs">
        <div className="flex min-w-0 items-center gap-4">
          {settings.topBarEmail ? (
            <a
              href={`mailto:${settings.topBarEmail}`}
              className="flex items-center gap-1.5 truncate transition hover:text-navy-600"
            >
              <Icon name="mail" size={13} />
              <span className="truncate">{settings.topBarEmail}</span>
            </a>
          ) : null}
          {settings.topBarPhone ? (
            <span className="hidden items-center gap-1.5 sm:flex">
              <Icon name="phone" size={13} />
              {settings.topBarPhone}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-navy-900/60 md:inline">{settings.siteShort}</span>
          <ThemeToggle />
          {Object.entries(settings.socials)
            .filter(([, url]) => url)
            .map(([key, url]) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noreferrer"
                aria-label={key}
                className="text-navy-900/60 transition hover:text-navy-600"
              >
                <Icon name={SOCIAL_ICONS[key] ?? 'globe'} size={14} />
              </a>
            ))}
        </div>
      </div>
    </div>
  )
}

function NavEntry({ item, active }: { item: NavItem; active: boolean }) {
  const hasChildren = item.children.length > 0
  const to = pathForPage(item.page)

  if (!hasChildren) {
    return (
      <NavLink
        to={to}
        className={() =>
          `relative rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            active ? 'text-navy-950' : 'text-navy-900/70 hover:text-navy-950'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {item.label}
            <span
              className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold-500 transition-transform duration-300 ${
                isActive ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </>
        )}
      </NavLink>
    )
  }

  return (
    <div className="group relative">
      <NavLink
        to={to}
        className={() =>
          `flex items-center gap-1 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            active ? 'text-navy-950' : 'text-navy-900/70 group-hover:text-navy-950'
          }`
        }
      >
        {item.label}
        <Icon name="chevron-down" size={14} className="transition-transform duration-200 group-hover:rotate-180" />
      </NavLink>
      <div className="invisible absolute left-0 top-full z-50 w-64 translate-y-2 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white p-2 shadow-soft">
          {item.children.map((child) => (
            <Link
              key={child.label + child.page}
              to={pathForPage(child.page)}
              className="block rounded-xl px-4 py-2.5 text-sm font-medium text-navy-900/75 transition hover:bg-navy-50 hover:text-navy-950"
            >
              {child.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

interface DrawerProps {
  open: boolean
  onClose: () => void
  nav: NavItem[]
  openGroup: string | null
  setOpenGroup: (key: string | null) => void
}

function MobileDrawer({ open, onClose, nav, openGroup, setOpenGroup }: DrawerProps) {
  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-navy-950/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-white shadow-soft transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
          <span className="font-display text-lg font-bold text-navy-950">Menu</span>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-xl border border-navy-900/10"
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile">
          {nav.map((item) => {
            const key = item.label + item.page
            const hasChildren = item.children.length > 0
            const isOpen = openGroup === key
            return (
              <div key={key} className="border-b border-navy-900/5 last:border-0">
                <div className="flex items-center justify-between">
                  <Link to={pathForPage(item.page)} className="flex-1 py-3.5 text-sm font-semibold text-navy-900">
                    {item.label}
                  </Link>
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={() => setOpenGroup(isOpen ? null : key)}
                      className="grid h-9 w-9 place-items-center rounded-lg text-navy-900/60"
                      aria-label={`Toggle ${item.label} submenu`}
                    >
                      <Icon name="chevron-down" size={16} className={isOpen ? 'rotate-180 transition' : 'transition'} />
                    </button>
                  ) : null}
                </div>
                {hasChildren && isOpen ? (
                  <div className="mb-2 ml-3 space-y-1 border-l-2 border-navy-200 pl-3">
                    {item.children.map((child) => (
                      <Link
                        key={child.label + child.page}
                        to={pathForPage(child.page)}
                        className="block py-2 text-sm text-navy-900/70"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </nav>
        <div className="space-y-3 border-t border-navy-100 p-4">
          <AccountLinks mobile />
        </div>
      </aside>
    </div>
  )
}

function AccountLinks({ mobile = false }: { mobile?: boolean }) {
  const { member, ready } = useMember()
  if (!ready) return null
  const link = 'rounded-md px-3.5 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50'
  if (member) {
    return (
      <Link to="/account" className={mobile ? 'btn-outline-navy w-full' : link}>
        My account
      </Link>
    )
  }
  return (
    <>
      <Link to="/account/login" className={mobile ? 'btn-outline-navy w-full' : link}>
        Log in
      </Link>
      <Link to="/account/signup" className={mobile ? 'btn-navy w-full' : 'btn-navy px-5 py-2.5 text-sm'}>
        Sign up
      </Link>
    </>
  )
}
