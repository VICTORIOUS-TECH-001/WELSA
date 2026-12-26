// Form submissions from the public site (membership, contact, newsletter).

import { useEffect, useState } from 'react'
import type { Submission } from '@walsa/shared'
import { deleteSubmission, listSubmissions, setSubmissionRead } from '../api'
import { useAdmin } from '../context'
import { Badge, Button, Empty, Panel, confirmAction } from '../ui'

const LABELS: Record<string, string> = {
  membership: 'Membership registration',
  contact: 'Contact message',
  subscribe: 'Newsletter subscription'
}

export function InboxView() {
  const { notify } = useAdmin()
  const [items, setItems] = useState<Submission[] | null>(null)
  const [filter, setFilter] = useState<'all' | 'unread' | 'membership' | 'contact' | 'subscribe'>('all')

  const load = async () => setItems(await listSubmissions())

  useEffect(() => {
    load().catch((err) => notify(err instanceof Error ? err.message : 'Could not load submissions.', 'error'))
  }, [notify])

  if (!items) return <Empty>Loading submissions…</Empty>
  const visible = items.filter((s) => (filter === 'all' ? true : filter === 'unread' ? !s.read : s.type === filter))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(['all', 'unread', 'membership', 'contact', 'subscribe'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === f ? 'bg-navy-900 text-white' : 'bg-white text-navy-900/70 ring-1 ring-navy-900/15 hover:ring-navy-900'}`}
          >
            {f === 'all' ? 'All' : f === 'unread' ? `Unread (${items.filter((s) => !s.read).length})` : LABELS[f]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? <Empty>No submissions here yet.</Empty> : null}

      {visible.map((s) => (
        <Panel
          key={s.id}
          title={LABELS[s.type] ?? s.type}
          actions={
            <>
              {!s.read ? <Badge tone="gold">New</Badge> : null}
              <span className="text-xs text-navy-900/50">{new Date(s.createdAt).toLocaleString('en-GB')}</span>
              <Button
                size="sm"
                onClick={async () => {
                  await setSubmissionRead(s.id, !s.read)
                  await load()
                }}
              >
                {s.read ? 'Mark unread' : 'Mark read'}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  if (!confirmAction('Delete this submission?')) return
                  await deleteSubmission(s.id)
                  await load()
                  notify('Submission deleted.')
                }}
              >
                Delete
              </Button>
            </>
          }
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            {Object.entries(s.data).map(([k, v]) => (
              <div key={k} className={String(v).length > 80 ? 'sm:col-span-2' : ''}>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-navy-900/50">{k}</dt>
                <dd className="whitespace-pre-line text-sm text-navy-900/85">{String(v) || 'Not given'}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      ))}
    </div>
  )
}
