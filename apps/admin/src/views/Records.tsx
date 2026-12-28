// Managers for news posts, events and people. Each record is saved through
// its own endpoint and lives in the draft until the next Publish.

import { useState } from 'react'
import type { FieldDef } from '@walsa/shared'
import { crud } from '../api'
import { useAdmin } from '../context'
import { Badge, Button, Empty, Toggle, confirmAction } from '../ui'
import { FieldInput, blankItem } from '../fields'
import { Icon } from '../icon'

type Obj = Record<string, any>
type Kind = 'posts' | 'events' | 'people'

const GROUPS = [
  { value: 'exec', label: 'International Executive Committee' },
  { value: 'director', label: 'Country Director' },
  { value: 'deputy', label: 'Deputy Country Director' },
  { value: 'taskforce', label: 'Presidential Taskforce' }
]

const POST_FIELDS: FieldDef[] = [
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'date', label: 'Date (YYYY-MM-DD)', type: 'text', placeholder: '2026-12-31' },
  { key: 'category', label: 'Category', type: 'text', placeholder: 'Announcement' },
  { key: 'slug', label: 'Link name (slug)', type: 'text', hint: 'Optional. Created from the title if left blank.' },
  { key: 'excerpt', label: 'Summary', type: 'textarea', rows: 2 },
  { key: 'body', label: 'Full story', type: 'textarea', rows: 6 },
  { key: 'image', label: 'Photo', type: 'image' }
]

const EVENT_FIELDS: FieldDef[] = [
  { key: 'title', label: 'Event title', type: 'text' },
  { key: 'date', label: 'Start date (YYYY-MM-DD)', type: 'text', placeholder: '2026-12-31' },
  { key: 'endDate', label: 'End date (optional)', type: 'text' },
  { key: 'location', label: 'Location', type: 'text' },
  { key: 'description', label: 'Description', type: 'textarea', rows: 4 },
  { key: 'url', label: 'Link (optional)', type: 'text', placeholder: 'https://…' },
  { key: 'image', label: 'Flyer / photo', type: 'image' }
]

const PERSON_FIELDS: FieldDef[] = [
  { key: 'name', label: 'Full name', type: 'text' },
  { key: 'title', label: 'Title / office', type: 'text' },
  { key: 'group', label: 'Group', type: 'page', options: GROUPS },
  { key: 'country', label: 'Country (for directors)', type: 'text' },
  { key: 'flagUrl', label: 'Country flag', type: 'image', hint: 'Shown beside the portrait on the country profile.' },
  { key: 'photo', label: 'Portrait', type: 'image', hint: 'Individual portrait, shown on the person\'s card.' },
  { key: 'bio', label: 'Short bio (optional)', type: 'textarea', rows: 3 },
  { key: 'email', label: 'Email (optional)', type: 'text' },
  { key: 'order', label: 'Display order', type: 'number' }
]

const META: Record<Kind, { title: string; singular: string; blurb: string; fields: FieldDef[]; blank: () => Obj }> = {
  posts: {
    title: 'News and updates',
    singular: 'news post',
    blurb: 'Stories, announcements and press statements. Published posts appear on the News page and the homepage.',
    fields: POST_FIELDS,
    blank: () => ({ ...blankItem(POST_FIELDS), category: 'News', date: new Date().toISOString().slice(0, 10), published: true })
  },
  events: {
    title: 'Events and programmes',
    singular: 'event',
    blurb: 'Upcoming and completed events. They appear under “Our Events” on the Events and Programmes page.',
    fields: EVENT_FIELDS,
    blank: () => blankItem(EVENT_FIELDS)
  },
  people: {
    title: 'People',
    singular: 'person',
    blurb: 'Executive Committee (chairperson, deputy and secretary are featured), Country Directors, Deputy Country Directors and the Presidential Taskforce.',
    fields: PERSON_FIELDS,
    blank: () => ({ ...blankItem(PERSON_FIELDS), group: 'exec', order: 99, featured: false })
  }
}

export function RecordsView({ kind }: { kind: Kind }) {
  const { draft, refreshDraft, notify } = useAdmin()
  const [filter, setFilter] = useState<string>('all')
  const [creating, setCreating] = useState(false)
  const meta = META[kind]
  if (!draft) return null
  const items: Obj[] = (draft[kind] as Obj[]) ?? []
  const visible = kind === 'people' && filter !== 'all' ? items.filter((p) => p.group === filter) : items

  async function run(action: () => Promise<unknown>, ok: string) {
    try {
      await action()
      await refreshDraft()
      notify(ok)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Something went wrong.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-sm text-navy-900/65">{meta.blurb}</p>
        <Button variant="primary" onClick={() => setCreating((v) => !v)}>
          {creating ? 'Cancel' : `+ Add ${meta.singular}`}
        </Button>
      </div>

      {kind === 'people' ? (
        <div className="flex flex-wrap gap-2">
          {[{ value: 'all', label: 'Everyone' }, ...GROUPS].map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => setFilter(g.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === g.value ? 'bg-navy-900 text-white' : 'bg-white text-navy-900/70 ring-1 ring-navy-900/15 hover:ring-navy-900'}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      ) : null}

      {creating ? (
        <RecordForm
          key="new"
          kind={kind}
          initial={meta.blank()}
          heading={`New ${meta.singular}`}
          onCancel={() => setCreating(false)}
          onSave={async (values) => {
            await run(() => crud.create(kind as any, values as any), `${meta.singular[0].toUpperCase()}${meta.singular.slice(1)} added to the draft. Publish to make it live.`)
            setCreating(false)
          }}
        />
      ) : null}

      {visible.length === 0 && !creating ? (
        <Empty>No {meta.title.toLowerCase()} yet. {kind === 'events' ? 'Events are still to be inserted. Add them here when they are ready.' : ''}</Empty>
      ) : null}

      <div className="space-y-4">
        {visible.map((item) => (
          <RecordCard
            key={item.id}
            kind={kind}
            item={item}
            onSave={(values) => run(() => crud.update(kind as any, item.id, values as any), 'Saved to the draft. Publish to make it live.')}
            onDelete={() => {
              if (confirmAction(`Delete this ${meta.singular}? This cannot be undone.`)) {
                void run(() => crud.remove(kind as any, item.id), `${meta.singular[0].toUpperCase()}${meta.singular.slice(1)} deleted.`)
              }
            }}
          />
        ))}
      </div>
    </div>
  )
}

function RecordCard({ kind, item, onSave, onDelete }: { kind: Kind; item: Obj; onSave: (v: Obj) => Promise<void>; onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const meta = META[kind]
  const title = item.title || item.name || 'Untitled'
  return (
    <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-sm">
      <div className="flex items-center gap-4 p-4">
        {item.image || item.photo ? (
          <img src={item.image || item.photo} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-navy-100 text-navy-400">
            <Icon name="image" size={18} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-navy-950">{title}</p>
          <p className="mt-0.5 truncate text-xs text-navy-900/55">
            {kind === 'people'
              ? `${item.title || 'Untitled'} · ${GROUPS.find((g) => g.value === item.group)?.label ?? item.group}${item.country ? ` · ${item.country}` : ''}`
              : `${item.date || 'No date'}${item.category ? ` · ${item.category}` : ''}${item.location ? ` · ${item.location}` : ''}`}
          </p>
        </div>
        {kind === 'posts' ? <Badge tone={item.published ? 'green' : 'gold'}>{item.published ? 'Published' : 'Hidden'}</Badge> : null}
        {kind === 'people' && item.featured ? <Badge tone="gold">Featured</Badge> : null}
        <Button size="sm" onClick={() => setOpen((v) => !v)}>{open ? 'Close' : 'Edit'}</Button>
        <Button size="sm" variant="danger" onClick={onDelete}>Delete</Button>
      </div>
      {open ? (
        <div className="border-t border-navy-900/10 bg-navy-50/30 p-5">
          <RecordForm kind={kind} initial={{ ...meta.blank(), ...item }} heading="" onSave={async (v) => { await onSave(v); setOpen(false) }} onCancel={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  )
}

function RecordForm({
  kind,
  initial,
  heading,
  onSave,
  onCancel
}: {
  kind: Kind
  initial: Obj
  heading: string
  onSave: (values: Obj) => Promise<void>
  onCancel: () => void
}) {
  const meta = META[kind]
  const [values, setValues] = useState<Obj>(initial)
  const [busy, setBusy] = useState(false)
  const set = (key: string) => (v: any) => setValues((prev) => ({ ...prev, [key]: v }))

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        try {
          await onSave(values)
        } finally {
          setBusy(false)
        }
      }}
    >
      {heading ? <h3 className="font-display text-lg font-bold text-navy-950">{heading}</h3> : null}
      <div className="grid gap-5 md:grid-cols-2">
        {meta.fields.map((f) => (
          <div key={f.key} className={f.type === 'textarea' || f.type === 'image' ? 'md:col-span-2' : ''}>
            <FieldInput def={f} value={values[f.key]} onChange={set(f.key)} />
          </div>
        ))}
        {kind === 'posts' ? (
          <div className="md:col-span-2">
            <Toggle checked={!!values.published} onChange={set('published')} label="Show this post on the website" />
          </div>
        ) : null}
        {kind === 'people' ? (
          <div className="md:col-span-2">
            <Toggle checked={!!values.featured} onChange={set('featured')} label="Feature this person (shown first in the Executive Committee)" />
          </div>
        ) : null}
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </div>
    </form>
  )
}
