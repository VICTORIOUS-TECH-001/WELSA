// Admin accounts, plus the signed-in user's own password change.

import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@walsa/shared'
import { changePassword, createUser, deleteUser, listMembers, listUsers, removeMember, updateUser, type MemberSummary } from '../api'
import { useAdmin } from '../context'
import { Badge, Button, Field, inputCls, Panel, confirmAction } from '../ui'

export function UsersView() {
  const { user, notify } = useAdmin()
  const [users, setUsers] = useState<User[]>([])
  const [members, setMembers] = useState<MemberSummary[]>([])

  const load = async () => setUsers(await listUsers())
  const loadMembers = async () => setMembers(await listMembers())
  useEffect(() => {
    load().catch((err) => notify(err instanceof Error ? err.message : 'Could not load users.', 'error'))
    loadMembers().catch((err) => notify(err instanceof Error ? err.message : 'Could not load members.', 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <Panel title={`Website members (${members.length})`}>
        {members.length === 0 ? (
          <p className="text-sm text-navy-900/55">No one has signed up on the website yet.</p>
        ) : (
          <ul className="divide-y divide-navy-900/10">
            {members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy-950">{m.name}</p>
                  <p className="truncate text-xs text-navy-900/55">
                    {m.email}
                    {m.institution ? ` · ${m.institution}` : ''}
                    {m.country ? ` · ${m.country}` : ''}
                  </p>
                </div>
                <span className="text-xs text-navy-900/50">Joined {new Date(m.createdAt).toLocaleDateString('en-GB')}</span>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    if (!confirmAction(`Remove the account for ${m.email}?`)) return
                    try {
                      await removeMember(m.id)
                      await loadMembers()
                      notify('Member account removed.')
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Could not remove the account.', 'error')
                    }
                  }}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Team accounts">
        <ul className="divide-y divide-navy-900/10">
          {users.map((u) => (
            <UserRow key={u.id} u={u} isSelf={u.id === user.id} onChanged={load} />
          ))}
        </ul>
      </Panel>

      <NewUser onCreated={load} />
      <ChangePassword />
    </div>
  )
}

function UserRow({ u, isSelf, onChanged }: { u: User; isSelf: boolean; onChanged: () => Promise<void> }) {
  const { notify } = useAdmin()
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-navy-950">
          {u.name} {isSelf ? <span className="text-xs font-normal text-navy-900/50">(you)</span> : null}
        </p>
        <p className="truncate text-xs text-navy-900/55">{u.email}</p>
      </div>
      <select
        className={`${inputCls} w-auto`}
        value={u.role}
        onChange={async (e) => {
          try {
            await updateUser(u.id, { role: e.target.value as 'admin' | 'editor' })
            await onChanged()
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Could not change the role.', 'error')
          }
        }}
      >
        <option value="admin">Administrator</option>
        <option value="editor">Editor</option>
      </select>
      <Badge>{u.role}</Badge>
      <Button
        size="sm"
        onClick={async () => {
          const pw = window.prompt(`New temporary password for ${u.email} (at least 8 characters):`)
          if (!pw) return
          try {
            await updateUser(u.id, { password: pw })
            notify('Password reset.')
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Could not reset the password.', 'error')
          }
        }}
      >
        Reset password
      </Button>
      {!isSelf ? (
        <Button
          size="sm"
          variant="danger"
          onClick={async () => {
            if (!confirmAction(`Remove ${u.email}?`)) return
            try {
              await deleteUser(u.id)
              await onChanged()
              notify('Account removed.')
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Could not remove the account.', 'error')
            }
          }}
        >
          Remove
        </Button>
      ) : null}
    </li>
  )
}

function NewUser({ onCreated }: { onCreated: () => Promise<void> }) {
  const { notify } = useAdmin()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'editor' as 'admin' | 'editor' })
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await createUser(form)
      setForm({ name: '', email: '', password: '', role: 'editor' })
      await onCreated()
      notify('Account created.')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create the account.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Add a team member">
      <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
        <Field label="Full name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Email"><input required type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Temporary password" hint="At least 8 characters.">
          <input required minLength={8} type="text" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Role">
          <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'editor' })}>
            <option value="editor">Editor: can edit content</option>
            <option value="admin">Administrator: can also manage users</option>
          </select>
        </Field>
        <div className="md:col-span-2 flex justify-end">
          <Button variant="primary" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
        </div>
      </form>
    </Panel>
  )
}

function ChangePassword() {
  const { notify } = useAdmin()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Panel title="Change my password">
      <form
        className="grid gap-4 md:grid-cols-3 md:items-end"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            await changePassword(current, next)
            setCurrent('')
            setNext('')
            notify('Your password has been changed.')
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Could not change the password.', 'error')
          } finally {
            setBusy(false)
          }
        }}
      >
        <Field label="Current password"><input required type="password" className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label="New password" hint="At least 8 characters."><input required minLength={8} type="password" className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <Button variant="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</Button>
      </form>
    </Panel>
  )
}
