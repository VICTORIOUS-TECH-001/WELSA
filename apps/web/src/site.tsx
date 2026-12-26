// Site-wide data context. Every page reads its words, images and lists from
// here, so anything edited in the Admin Studio appears on the website.

import { createContext, useContext } from 'react'
import type { DraftDoc, PublishedDoc, PageDef } from '@walsa/shared'

export type SiteDoc = PublishedDoc | DraftDoc

export const SiteContext = createContext<SiteDoc | null>(null)

export function useSite(): SiteDoc {
  const doc = useContext(SiteContext)
  if (!doc) throw new Error('useSite must be used inside SiteContext')
  return doc
}

/** Typed accessor for a page's editable content. */
export function usePage<T>(id: string): T {
  const doc = useSite()
  return (doc.pages[id] ?? {}) as T
}

export function formatDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export type { PageDef }
