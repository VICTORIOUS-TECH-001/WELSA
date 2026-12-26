// Media library — upload, describe and delete images. Deleting removes the
// file; any page that still points at it will need a replacement image.

import { useState } from 'react'
import { deleteMedia, updateMedia, uploadMedia } from '../api'
import { useAdmin } from '../context'
import { Button, Empty, Panel, inputCls, confirmAction } from '../ui'

export function MediaView() {
  const { media, refreshMedia, draft, notify } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [alt, setAlt] = useState('')
  const haystack = draft ? JSON.stringify(draft) : ''

  async function onUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    try {
      for (const file of Array.from(files)) {
        await uploadMedia(file, alt || file.name.replace(/\.[^.]+$/, ''))
      }
      await refreshMedia()
      setAlt('')
      notify(`${files.length} image${files.length > 1 ? 's' : ''} uploaded. Use them from any image field.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Panel title="Upload images">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-900/60" htmlFor="alt">Description (alt text, optional)</label>
            <input id="alt" className={inputCls} value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Nwafor Ezichi Precious, International Chairperson" />
          </div>
          <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800">
            {busy ? 'Uploading…' : 'Choose images'}
            <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => void onUpload(e.target.files)} />
          </label>
        </div>
        <p className="mt-3 text-xs text-navy-900/50">JPEG, PNG, WebP or GIF — up to 15 MB each. Replace the placeholder photos with the official WALSA images.</p>
      </Panel>

      {media.length === 0 ? (
        <Empty>The media library is empty.</Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {media.map((m) => {
            const inUse = haystack.includes(m.url)
            return (
              <article key={m.id} className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-sm">
                <div className="relative h-44 bg-navy-100">
                  <img src={m.url} alt={m.alt} className="h-full w-full object-cover" />
                  <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${inUse ? 'bg-emerald-600 text-white' : 'bg-white/90 text-navy-900/60'}`}>
                    {inUse ? 'In use' : 'Unused'}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <MediaAlt id={m.id} initial={m.alt} onSaved={refreshMedia} />
                  <p className="truncate font-mono text-[11px] text-navy-900/45">{m.url}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void navigator.clipboard?.writeText(m.url).then(() => notify('Image link copied.'))}>
                      Copy link
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        const warning = inUse ? ' This image is still used on the site — that spot will show a broken picture until you replace it.' : ''
                        if (!confirmAction(`Delete “${m.alt || m.filename}” from the media library?${warning}`)) return
                        try {
                          await deleteMedia(m.id)
                          await refreshMedia()
                          notify('Image deleted.')
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Could not delete the image.', 'error')
                        }
                      }}
                    >
                      Delete image
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

function MediaAlt({ id, initial, onSaved }: { id: string; initial: string; onSaved: () => Promise<void> }) {
  const [value, setValue] = useState(initial)
  const { notify } = useAdmin()
  return (
    <input
      className={inputCls}
      value={value}
      aria-label="Image description"
      onChange={(e) => setValue(e.target.value)}
      onBlur={async () => {
        if (value === initial) return
        try {
          await updateMedia(id, value)
          await onSaved()
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Could not save the description.', 'error')
        }
      }}
    />
  )
}
