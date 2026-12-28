// Shared state for the Admin Studio: draft content, autosave, publishing,
// media library and the live-preview panel.

import { createContext, useContext } from 'react'
import type { DraftDoc, MediaItem, User } from '@walsa/shared'

export type SaveState = 'saved' | 'dirty' | 'saving' | 'error'
export type NotifyKind = 'success' | 'error' | 'info'

export interface AdminCtx {
  user: User
  draft: DraftDoc | null
  media: MediaItem[]
  saveState: SaveState
  publishing: boolean
  publishedVersion: number | null
  previewPath: string
  previewKey: number
  setPreviewPath: (path: string) => void
  /** Apply an edit to settings/pages; autosaves to the draft. */
  updateContent: (fn: (d: DraftDoc) => DraftDoc) => void
  /** Reload the draft (after record edits made through their own endpoints). */
  refreshDraft: () => Promise<void>
  refreshMedia: () => Promise<void>
  reloadPreview: () => void
  publish: () => Promise<void>
  notify: (message: string, kind?: NotifyKind) => void
  logout: () => void
}

export const AdminContext = createContext<AdminCtx | null>(null)

export function useAdmin(): AdminCtx {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used inside AdminContext')
  return ctx
}
