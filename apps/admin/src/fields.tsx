// Schema-driven field editors. The field definitions come from
// @walsa/shared (PAGE_DEFS / SETTINGS_SECTIONS), so every word and image on
// the public site is editable here without any per-page admin code.

import { useState, type ReactNode } from 'react'
import type { FieldDef, MediaItem } from '@walsa/shared'
import { Button, Field, inputCls, Modal, Empty, confirmAction } from './ui'
import { useAdmin } from './context'
import { uploadMedia } from './api'

type Obj = Record<string, any>

export function blankItem(fields: FieldDef[]): Obj {
  const o: Obj = {}
  for (const f of fields) {
    if (f.type === 'stringlist' || f.type === 'objectlist') o[f.key] = []
    else if (f.type === 'number') o[f.key] = 0
    else o[f.key] = ''
  }
  return o
}

/** Renders a list of fields against a value object. */
export function SchemaFields({ fields, value, onChange }: { fields: FieldDef[]; value: Obj; onChange: (next: Obj) => void }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {fields.map((f) => (
        <div key={f.key} className={f.type === 'textarea' || f.type === 'md' || f.type === 'stringlist' || f.type === 'objectlist' || f.type === 'image' ? 'md:col-span-2' : ''}>
          <FieldInput def={f} value={value[f.key]} onChange={(v) => onChange({ ...value, [f.key]: v })} />
        </div>
      ))}
    </div>
  )
}

export function FieldInput({ def, value, onChange }: { def: FieldDef; value: any; onChange: (v: any) => void }) {
  const id = `f-${def.key}-${Math.random().toString(36).slice(2, 7)}`
  switch (def.type) {
    case 'text':
      return (
        <Field label={def.label} hint={def.hint}>
          <input id={id} className={inputCls} value={value ?? ''} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Field>
      )
    case 'number':
      return (
        <Field label={def.label} hint={def.hint}>
          <input id={id} type="number" min={0} className={inputCls} value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />
        </Field>
      )
    case 'textarea':
    case 'md':
      return (
        <Field label={def.label} hint={def.hint}>
          <textarea id={id} rows={def.rows ?? 3} className={inputCls} value={value ?? ''} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Field>
      )
    case 'page':
      return (
        <Field label={def.label} hint={def.hint}>
          <select id={id} className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            {(def.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      )
    case 'image':
      return <ImageField label={def.label} hint={def.hint} value={value ?? ''} onChange={onChange} />
    case 'gallery':
      return <GalleryField label={def.label} hint={def.hint} value={Array.isArray(value) ? value : []} onChange={onChange} />
    case 'stringlist':
      return <StringList label={def.label} hint={def.hint} value={Array.isArray(value) ? value : []} onChange={onChange} />
    case 'objectlist':
      return <ObjectList def={def} value={Array.isArray(value) ? value : []} onChange={onChange} />
    default:
      return null
  }
}

// ── Image field: preview, upload, choose from library, delete ──────────────

export function ImageField({
  label,
  hint,
  value,
  onChange,
  compact = false
}: {
  label: string
  hint?: string
  value: string
  onChange: (url: string) => void
  compact?: boolean
}) {
  const { notify } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState(false)
  const [version, setVersion] = useState(0)

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      const item = await uploadMedia(file, label)
      onChange(item.url)
      notify('Image uploaded and placed.')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setBusy(false)
      setVersion((v) => v + 1)
    }
  }

  const src = value ? `${value}${value.includes('?') ? '&' : '?'}v=${version}` : ''

  return (
    <Field label={label} hint={hint}>
      <div className={`flex gap-4 rounded-xl border border-navy-900/10 bg-navy-50/40 p-3 ${compact ? '' : 'sm:items-start'} flex-col sm:flex-row`}>
        <div className={`${compact ? 'h-20 w-28' : 'h-32 w-48'} shrink-0 overflow-hidden rounded-lg bg-navy-100`}>
          {src ? (
            <img src={src} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-xs font-medium text-navy-900/40">No image</div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input className={`${inputCls} text-xs`} value={value ?? ''} placeholder="Image URL (or upload below)" onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-navy-900 px-3 text-xs font-semibold text-white hover:bg-navy-800">
              {busy ? 'Uploading…' : 'Upload new'}
              <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            <Button size="sm" onClick={() => setPicker(true)}>Choose from library</Button>
            <Button
              size="sm"
              variant="danger"
              disabled={!value}
              onClick={() => {
                if (confirmAction('Delete this image from this section? (You can upload a replacement afterwards.)')) onChange('')
              }}
            >
              Delete image
            </Button>
          </div>
        </div>
      </div>
      {picker ? (
        <MediaPicker
          onClose={() => setPicker(false)}
          onPick={(item) => {
            onChange(item.url)
            setPicker(false)
          }}
        />
      ) : null}
    </Field>
  )
}

function MediaPicker({ onClose, onPick }: { onClose: () => void; onPick: (item: MediaItem) => void }) {
  const { media } = useAdmin()
  return (
    <Modal title="Choose an image from the media library" onClose={onClose}>
      {media.length === 0 ? (
        <Empty>The media library is empty. Upload an image first.</Empty>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {media.map((m) => (
            <button key={m.id} type="button" onClick={() => onPick(m)} className="group overflow-hidden rounded-xl border border-navy-900/10 text-left hover:border-gold-500">
              <img src={m.url} alt={m.alt} className="h-28 w-full object-cover" />
              <span className="block truncate px-2 py-1.5 text-xs text-navy-900/70 group-hover:text-navy-950">{m.alt || m.filename}</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

// ── String list ─────────────────────────────────────────────────────────────

export function StringList({ label, hint, value, onChange }: { label: string; hint?: string; value: string[]; onChange: (v: string[]) => void }) {
  const set = (i: number, v: string) => onChange(value.map((x, j) => (j === i ? v : x)))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  return (
    <Field label={label} hint={hint}>
      <div className="space-y-2">
        {value.map((item, i) => (
          <div key={i} className="flex gap-2">
            <textarea rows={Math.min(6, Math.max(2, Math.ceil(item.length / 90)))} className={inputCls} value={item} onChange={(e) => set(i, e.target.value)} />
            <div className="flex shrink-0 flex-col gap-1">
              <Button size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</Button>
              <Button size="sm" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">↓</Button>
              <Button size="sm" variant="danger" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">✕</Button>
            </div>
          </div>
        ))}
        <Button size="sm" onClick={() => onChange([...value, ''])}>+ Add paragraph / item</Button>
      </div>
    </Field>
  )
}

// ── Object list ─────────────────────────────────────────────────────────────

export function ObjectList({ def, value, onChange }: { def: FieldDef; value: Obj[]; onChange: (v: Obj[]) => void }) {
  const [open, setOpen] = useState<number | null>(null)
  const fields = def.itemFields ?? []
  const titleKey = def.itemTitleKey ?? fields[0]?.key ?? ''
  const fixed = !!def.fixed

  const setItem = (i: number, v: Obj) => onChange(value.map((x, j) => (j === i ? v : x)))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
    setOpen(j)
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-navy-900/60">{def.label}</p>
      {def.hint ? <p className="mb-2 text-xs text-navy-900/45">{def.hint}</p> : null}
      <div className="space-y-3">
        {value.map((item, i) => {
          const isOpen = open === i
          const heading = String(item[titleKey] ?? '').trim() || `Item ${i + 1}`
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-navy-900/10 bg-white">
              <div className="flex items-center gap-2 bg-navy-50/60 px-3 py-2">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(isOpen ? null : i)}>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-900 text-[11px] font-bold text-gold-300">{i + 1}</span>
                  <span className="truncate text-sm font-semibold text-navy-950">{heading}</span>
                  <span className="ml-auto text-xs text-navy-900/50">{isOpen ? 'Close' : 'Edit'}</span>
                </button>
                {!fixed ? (
                  <>
                    <Button size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</Button>
                    <Button size="sm" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">↓</Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (confirmAction(`Remove “${heading}”?`)) {
                          onChange(value.filter((_, j) => j !== i))
                          setOpen(null)
                        }
                      }}
                    >
                      Remove
                    </Button>
                  </>
                ) : null}
              </div>
              {isOpen ? (
                <div className="p-4">
                  <SchemaFields fields={fields} value={item} onChange={(v) => setItem(i, v)} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
      {!fixed ? (
        <Button
          className="mt-3"
          size="sm"
          onClick={() => {
            onChange([...value, blankItem(fields)])
            setOpen(value.length)
          }}
        >
          + Add {def.label.replace(/s$/, '').toLowerCase()}
        </Button>
      ) : null}
    </div>
  )
}

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-navy-950">{title}</h3>
        {description ? <p className="mt-1 text-sm text-navy-900/55">{description}</p> : null}
      </div>
      {children}
    </div>
  )
}

export function GalleryField({ label, hint, value, onChange }: { label: string; hint?: string; value: string[]; onChange: (urls: string[]) => void }) {
  const { notify } = useAdmin()
  const [busy, setBusy] = useState(false)
  const photos = Array.isArray(value) ? value.filter(Boolean) : []

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    try {
      const added: string[] = []
      for (const file of Array.from(files)) {
        const item = await uploadMedia(file, label)
        added.push(item.url)
      }
      onChange([...photos, ...added])
      notify(added.length === 1 ? 'Photo added.' : `${added.length} photos added.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Field label={label} hint={hint}>
      <div className="space-y-3 rounded-xl border border-navy-900/10 bg-navy-50/40 p-3">
        {photos.length === 0 ? (
          <p className="py-6 text-center text-xs text-navy-900/50">No photos yet. Add some below.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {photos.map((url, i) => (
              <div key={`${url}-${i}`} className="relative overflow-hidden rounded-lg border border-navy-900/10 bg-navy-100">
                <img src={url} alt="" className="h-28 w-full object-cover" />
                <button
                  type="button"
                  className="absolute right-1.5 top-1.5 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-red-600 shadow hover:bg-white"
                  onClick={() => {
                    if (confirmAction('Delete this photo from the gallery?')) onChange(photos.filter((_, j) => j !== i))
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-navy-800">
            {busy ? 'Uploading…' : 'Add photos'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                void onFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <span className="text-xs text-navy-900/50">{photos.length} photo{photos.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </Field>
  )
}
