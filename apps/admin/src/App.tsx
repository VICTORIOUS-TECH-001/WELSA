// Admin Studio shell, sign-in gate, navigation, autosave, Publish, and the
// side-by-side live preview of the real website.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DraftDoc, MediaItem, User } from '@walsa/shared'
import { PAGES, PAGE_DEF_MAP, pathForPage } from '@walsa/shared'
import {
  getDraft,
  getToken,
  listMedia,
  me,
  publishSite,
  saveDraft,
  setToken,
  API_BASE
} from './api'
import { AdminContext, type AdminCtx, type NotifyKind, type SaveState } from './context'
import { Button, Spinner } from './ui'
import { Icon } from './icon'
import { LoginView } from './views/Login'
import { PageEditor } from './views/PageEditor'
import { SettingsEditor } from './views/SettingsEditor'
import { RecordsView } from './views/Records'
import { MediaView } from './views/Media'
import { InboxView } from './views/Inbox'
import { UsersView } from './views/Users'

const PREVIEW_BASE: string = (import.meta.env.VITE_PREVIEW_URL as string | undefined) ?? ''

function useHash(): [string, (h: string) => void] {
  const read = () => (window.location.hash || '#/settings').replace(/^#/, '')
  const [hash, setHash] = useState(read)
  useEffect(() => {
    const onChange = () => setHash(read())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return [hash, (h) => (window.location.hash = h)]
}

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(!!getToken())

  useEffect(() => {
    if (!getToken()) return
    me()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-950 text-white">
        <Spinner />
      </div>
    )
  }
  if (!user) return <LoginView onSignedIn={setUser} />
  return <Studio user={user} onLogout={() => { setToken(null); setUser(null) }} />
}

function Studio({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [draft, setDraft] = useState<DraftDoc | null>(null)
  const [media, setMedia] = useState<MediaItem[]>([])
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [publishing, setPublishing] = useState(false)
  const [publishedVersion, setPublishedVersion] = useState<number | null>(null)
  const [previewPath, setPreviewPath] = useState('/')
  const [previewKey, setPreviewKey] = useState(0)
  const [showPreview, setShowPreview] = useState(true)
  const [toast, setToast] = useState<{ message: string; kind: NotifyKind; id: number } | null>(null)
  const [hash, navigate] = useHash()

  const draftRef = useRef<DraftDoc | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const dirty = useRef(false)
  const saving = useRef<Promise<void> | null>(null)

  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  const notify = useCallback((message: string, kind: NotifyKind = 'success') => {
    setToast({ message, kind, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(t)
  }, [toast])

  const reloadPreview = useCallback(() => setPreviewKey((k) => k + 1), [])

  const refreshDraft = useCallback(async () => {
    const d = await getDraft()
    setDraft(d)
    draftRef.current = d
    reloadPreview()
  }, [reloadPreview])

  const refreshMedia = useCallback(async () => {
    setMedia(await listMedia())
  }, [])

  // Initial load
  useEffect(() => {
    void (async () => {
      try {
        const [d, m] = await Promise.all([getDraft(), listMedia()])
        setDraft(d)
        draftRef.current = d
        setMedia(m)
        const pub = await fetch(`${API_BASE}/api/content`).then((r) => r.json()).catch(() => null)
        if (pub && typeof pub.version === 'number') setPublishedVersion(pub.version)
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not load content.', 'error')
      }
    })()
  }, [notify])

  // Keep the preview on the page being edited.
  useEffect(() => {
    const m = /^\/page\/(.+)$/.exec(hash)
    if (m) {
      const def = PAGE_DEF_MAP[m[1]]
      if (def) setPreviewPath(pathForPage(def.id))
    }
  }, [hash])

  const flush = useCallback(async () => {
    if (!dirty.current || !draftRef.current) return
    if (saving.current) await saving.current
    if (!dirty.current || !draftRef.current) return
    const snapshot = draftRef.current
    dirty.current = false
    setSaveState('saving')
    const run = (async () => {
      try {
        await saveDraft({ settings: snapshot.settings, pages: snapshot.pages })
        setSaveState(dirty.current ? 'dirty' : 'saved')
        reloadPreview()
      } catch (err) {
        dirty.current = true
        setSaveState('error')
        notify(err instanceof Error ? err.message : 'Could not save your changes.', 'error')
      }
    })()
    saving.current = run
    await run
    saving.current = null
  }, [notify, reloadPreview])

  const scheduleSave = useCallback(() => {
    dirty.current = true
    setSaveState('dirty')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), 700)
  }, [flush])

  const updateContent = useCallback(
    (fn: (d: DraftDoc) => DraftDoc) => {
      setDraft((prev) => {
        if (!prev) return prev
        const next = fn(prev)
        draftRef.current = next
        return next
      })
      scheduleSave()
    },
    [scheduleSave]
  )

  const publish = useCallback(async () => {
    setPublishing(true)
    try {
      window.clearTimeout(timer.current)
      await flush()
      const res = await publishSite()
      setPublishedVersion(res.version)
      reloadPreview()
      notify(`Published. Version ${res.version} is now live for every visitor.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publishing failed.', 'error')
    } finally {
      setPublishing(false)
    }
  }, [flush, notify, reloadPreview])

  // Save pending edits when leaving the page.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  const ctx: AdminCtx = useMemo(
    () => ({
      user,
      draft,
      media,
      saveState,
      publishing,
      publishedVersion,
      previewPath,
      previewKey,
      setPreviewPath,
      updateContent,
      refreshDraft,
      refreshMedia,
      reloadPreview,
      publish,
      notify,
      logout: onLogout
    }),
    [user, draft, media, saveState, publishing, publishedVersion, previewPath, previewKey, updateContent, refreshDraft, refreshMedia, reloadPreview, publish, notify, onLogout]
  )

  const view = hash.split('/').filter(Boolean)
  const previewSrc = `${PREVIEW_BASE}${previewPath}?preview=1&token=${encodeURIComponent(getToken() ?? '')}`

  let body: ReactNode = null
  if (!draft) {
    body = (
      <div className="grid h-full place-items-center">
        <Spinner />
      </div>
    )
  } else if (view[0] === 'page' && view[1] && PAGE_DEF_MAP[view[1]]) {
    body = <PageEditor pageId={view[1]} />
  } else if (view[0] === 'posts' || view[0] === 'events' || view[0] === 'people') {
    body = <RecordsView kind={view[0]} />
  } else if (view[0] === 'media') {
    body = <MediaView />
  } else if (view[0] === 'inbox') {
    body = <InboxView />
  } else if (view[0] === 'users') {
    body = <UsersView />
  } else {
    body = <SettingsEditor />
  }

  return (
    <AdminContext.Provider value={ctx}>
      <div className="flex h-screen overflow-hidden bg-navy-50/40 text-ink">
        <Sidebar current={hash} onNavigate={navigate} user={user} onLogout={onLogout} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            title={titleFor(view)}
            saveState={saveState}
            publishing={publishing}
            publishedVersion={publishedVersion}
            onPublish={() => void publish()}
            showPreview={showPreview}
            onTogglePreview={() => setShowPreview((v) => !v)}
          />
          <div className="flex min-h-0 flex-1">
            <main className="min-w-0 flex-1 overflow-y-auto">
              <div className="mx-auto max-w-4xl px-6 py-8">{body}</div>
            </main>
            {showPreview ? (
              <aside className="hidden min-w-0 w-[46%] max-w-[760px] flex-col border-l border-navy-900/10 bg-white xl:flex">
                <div className="flex items-center justify-between gap-3 border-b border-navy-900/10 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-900/60">
                    <Icon name="eye" size={14} /> Live preview
                    <span className="ml-1 rounded-md bg-navy-100 px-2 py-0.5 font-mono normal-case text-navy-900/70">{previewPath}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={reloadPreview} aria-label="Refresh preview">
                      <Icon name="refresh" size={14} /> Refresh
                    </Button>
                    <a href={`${PREVIEW_BASE}${previewPath}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-navy-800 hover:bg-navy-900/5">
                      <Icon name="external" size={14} /> Open
                    </a>
                  </div>
                </div>
                <iframe key={`${previewPath}-${previewKey}`} title="Live website preview" src={previewSrc} className="h-full w-full flex-1 bg-ivory" />
              </aside>
            ) : null}
          </div>
        </div>
      </div>
      {toast ? (
        <div role="status" className={`fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-2xl ${toast.kind === 'error' ? 'bg-red-600' : toast.kind === 'info' ? 'bg-navy-800' : 'bg-emerald-600'}`}>
          {toast.message}
        </div>
      ) : null}
    </AdminContext.Provider>
  )
}

function titleFor(view: string[]): string {
  if (view[0] === 'page' && PAGE_DEF_MAP[view[1]]) return PAGE_DEF_MAP[view[1]].title
  const map: Record<string, string> = {
    settings: 'Site settings',
    posts: 'News and updates',
    events: 'Events',
    people: 'People',
    media: 'Media library',
    inbox: 'Form submissions',
    users: 'Admin users'
  }
  return map[view[0]] ?? 'Site settings'
}

function Sidebar({ current, onNavigate, user, onLogout }: { current: string; onNavigate: (h: string) => void; user: User; onLogout: () => void }) {
  const item = (hash: string, label: string, icon: string) => {
    const active = current === hash || current.startsWith(hash + '/')
    return (
      <button
        key={hash}
        type="button"
        onClick={() => onNavigate(hash)}
        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${active ? 'bg-white/10 text-white' : 'text-navy-200 hover:bg-white/5 hover:text-white'}`}
      >
        <Icon name={icon} size={16} />
        <span className="truncate">{label}</span>
      </button>
    )
  }
  return (
    <nav className="flex w-64 shrink-0 flex-col bg-navy-950 text-navy-100">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-500 text-navy-950">
          <Icon name="scale" size={18} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-base font-bold text-white">Admin Studio</p>
          <p className="text-[11px] uppercase tracking-wider text-navy-300">WALSA Female Forum</p>
        </div>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-navy-400">Website</p>
          {item('#/settings', 'Site settings & menu', 'settings')}
          {item('#/posts', 'News and updates', 'news')}
          {item('#/events', 'Events & programmes', 'calendar')}
          {item('#/media', 'Media library', 'image')}
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-navy-400">Pages</p>
          {PAGES.map((p) => item(`#/page/${p.id}`, p.shortTitle, pageIcon(p.id)))}
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-navy-400">People</p>
          {item('#/people', 'Executive, directors & taskforce', 'team')}
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-navy-400">Admin</p>
          {item('#/inbox', 'Form submissions', 'inbox')}
          {item('#/users', 'Users & password', 'users')}
        </div>
      </div>
      <div className="border-t border-white/10 p-4">
        <p className="truncate text-xs text-navy-300">{user.name}</p>
        <p className="truncate text-[11px] text-navy-400">{user.email}</p>
        <button type="button" onClick={onLogout} className="mt-3 flex items-center gap-2 text-xs font-semibold text-navy-200 hover:text-gold-300">
          <Icon name="logout" size={14} /> Sign out
        </button>
      </div>
    </nav>
  )
}

function pageIcon(id: string): string {
  const map: Record<string, string> = {
    home: 'home',
    about: 'file',
    'what-we-do': 'file',
    news: 'news',
    events: 'calendar',
    'executive-committee': 'team',
    'country-directors': 'team',
    'campus-ambassadors': 'team',
    'presidential-taskforce': 'shield',
    awards: 'file',
    membership: 'users',
    contact: 'file'
  }
  return map[id] ?? 'file'
}

function Topbar({
  title,
  saveState,
  publishing,
  publishedVersion,
  onPublish,
  showPreview,
  onTogglePreview
}: {
  title: string
  saveState: SaveState
  publishing: boolean
  publishedVersion: number | null
  onPublish: () => void
  showPreview: boolean
  onTogglePreview: () => void
}) {
  const label =
    saveState === 'saving' ? 'Saving draft…' : saveState === 'dirty' ? 'Unsaved changes' : saveState === 'error' ? 'Save failed. We will try again on your next edit' : 'All changes saved as draft'
  const tone = saveState === 'error' ? 'text-red-600' : saveState === 'dirty' ? 'text-gold-700' : 'text-navy-900/55'
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-navy-900/10 bg-white px-6">
      <div className="min-w-0">
        <h1 className="truncate font-display text-xl font-bold text-navy-950">{title}</h1>
        <p className={`text-xs font-medium ${tone}`}>
          {label}
          {publishedVersion ? <span className="text-navy-900/40"> · live version {publishedVersion}</span> : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="ghost" onClick={onTogglePreview} className="hidden xl:inline-flex">
          <Icon name="eye" size={15} /> {showPreview ? 'Hide preview' : 'Show preview'}
        </Button>
        <Button variant="gold" onClick={onPublish} disabled={publishing} className="h-10 px-5">
          {publishing ? <Spinner /> : <Icon name="publish" size={16} />}
          {publishing ? 'Publishing…' : 'Publish'}
        </Button>
      </div>
    </header>
  )
}
