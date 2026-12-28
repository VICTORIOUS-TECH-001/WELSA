// Edits every word and image of one website page, section by section.

import { PAGE_DEF_MAP, pathForPage, type DraftDoc } from '@walsa/shared'
import { useAdmin } from '../context'
import { Panel, Button } from '../ui'
import { SchemaFields, Section } from '../fields'
import { Icon } from '../icon'

type Obj = Record<string, any>

export function PageEditor({ pageId }: { pageId: string }) {
  const { draft, updateContent } = useAdmin()
  const def = PAGE_DEF_MAP[pageId]
  if (!def || !draft) return null
  const page: Obj = (draft.pages[pageId] as Obj) ?? {}

  const setPage = (next: Obj) => updateContent((d: DraftDoc) => ({ ...d, pages: { ...d.pages, [pageId]: next } }))

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-950 p-5 text-white">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold-300">Editing page</p>
          <p className="mt-1 font-display text-lg font-bold">{def.title}</p>
          <p className="text-xs text-navy-300">Changes autosave to the draft. Use Publish to put them live.</p>
        </div>
        <a href={pathForPage(pageId)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
          <Icon name="external" size={14} /> Open page
        </a>
      </div>

      {def.sections.map((section) => {
        const sub: Obj = section.key ? (page[section.key] as Obj) ?? {} : page
        const setSub = (next: Obj) => setPage(section.key ? { ...page, [section.key]: next } : next)
        return (
          <Panel key={section.key || section.label} title={section.label}>
            {section.description ? <p className="mb-5 -mt-1 text-sm text-navy-900/55">{section.description}</p> : null}
            <Section title="">
              <SchemaFields fields={section.fields} value={sub} onChange={setSub} />
            </Section>
          </Panel>
        )
      })}

      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Back to top
        </Button>
      </div>
    </div>
  )
}
