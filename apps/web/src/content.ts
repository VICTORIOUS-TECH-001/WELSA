// Content loading + live updates.
//
// The site normally renders the *published* content. When the URL contains
// `?preview=1&token=…` (used by the Admin Studio's side preview panel), it
// renders the *draft* instead, so editors see their unsaved work immediately.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { DraftDoc, PublishedDoc } from '@walsa/shared'
import { eventsUrl, getDraftContent, getPublishedContent } from './api'

interface PreviewParams {
  preview: boolean
  token: string | null
}

export function readPreviewParams(search: string = window.location.search): PreviewParams {
  const params = new URLSearchParams(search)
  const token = params.get('token')
  return { preview: params.get('preview') === '1' && !!token, token }
}

export interface ContentState {
  content: PublishedDoc | DraftDoc | null
  loading: boolean
  error: string | null
  version: number | null
  updatedAt: string | null
  preview: boolean
  reload: () => Promise<void>
}

export function useContent(): ContentState {
  const initial = useRef(readPreviewParams())
  const [content, setContent] = useState<PublishedDoc | DraftDoc | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [preview] = useState(initial.current.preview)
  const tokenRef = useRef(initial.current.token)
  const generation = useRef(0)

  const load = useCallback(async () => {
    const myGen = ++generation.current
    setLoading(true)
    setError(null)
    try {
      const doc = tokenRef.current
        ? preview
          ? await getDraftContent(tokenRef.current)
          : await getPublishedContent(tokenRef.current)
        : await getPublishedContent()
      if (myGen !== generation.current) return
      setContent(doc)
    } catch (err) {
      if (myGen !== generation.current) return
      setError(err instanceof Error ? err.message : 'Could not load site content.')
    } finally {
      if (myGen === generation.current) setLoading(false)
    }
  }, [preview])

  useEffect(() => {
    void load()
  }, [load])

  // Live updates — no rebuild, no manual refresh.
  useEffect(() => {
    let source: EventSource | null = null
    let timer: number | undefined
    try {
      source = new EventSource(eventsUrl())
      const refresh = () => void load()
      source.addEventListener('content:published', refresh)
      source.addEventListener('content:draft', () => {
        if (preview) refresh()
      })
      source.onerror = () => {
        // EventSource retries on its own; nothing to do.
      }
    } catch {
      /* EventSource unsupported — the site still works, just without live refresh */
    }
    return () => {
      source?.close()
      if (timer) window.clearTimeout(timer)
    }
  }, [load, preview])

  return {
    content,
    loading,
    error,
    version: content && 'version' in content ? content.version : null,
    updatedAt: content?.updatedAt ?? null,
    preview,
    reload: load
  }
}
