// Site-wide settings: names, logo, navigation menu, contacts, social links, footer.

import { SETTINGS_SECTIONS, type SiteSettings } from '@walsa/shared'
import { useAdmin } from '../context'
import { Panel } from '../ui'
import { SchemaFields } from '../fields'

type Obj = Record<string, any>

export function SettingsEditor() {
  const { draft, updateContent } = useAdmin()
  if (!draft) return null
  const settings = draft.settings as SiteSettings & Obj

  return (
    <div className="space-y-8">
      {SETTINGS_SECTIONS.map((section) => {
        const sub: Obj = section.key ? (settings[section.key] as Obj) ?? {} : settings
        const setSub = (next: Obj) =>
          updateContent((d) => ({
            ...d,
            settings: section.key ? ({ ...d.settings, [section.key]: next } as SiteSettings) : ({ ...d.settings, ...next } as SiteSettings)
          }))
        return (
          <Panel key={section.label} title={section.label}>
            {section.description ? <p className="mb-5 -mt-1 text-sm text-navy-900/55">{section.description}</p> : null}
            <SchemaFields fields={section.fields} value={sub} onChange={setSub} />
          </Panel>
        )
      })}
    </div>
  )
}
