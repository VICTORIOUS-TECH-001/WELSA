// API client for the Admin Studio. Every request carries the admin's JWT.

import type { DraftDoc, FormType, MediaItem, Person, Post, EventItem, Submission, User } from '@walsa/shared'

export const API_BASE: string = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
export const TOKEN_KEY = 'walsa-admin-token'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

interface RequestOpts {
  method?: string
  body?: unknown
  form?: FormData
  auth?: boolean
}

export async function api<T = any>(path: string, opts: RequestOpts = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (opts.auth !== false) {
    const token = getToken()
    if (token) headers.authorization = `Bearer ${token}`
  }
  let body: BodyInit | undefined
  if (opts.form) {
    body = opts.form
  } else if (opts.body !== undefined) {
    headers['content-type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }
  const res = await fetch(`${API_BASE}/api${path}`, {
    method: opts.method ?? (body ? 'POST' : 'GET'),
    headers,
    body
  })
  const text = await res.text()
  let data: any = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') setToken(null)
    const message = data && typeof data === 'object' && 'error' in data ? String(data.error) : `Request failed (${res.status})`
    throw new ApiError(message, res.status)
  }
  return data as T
}

// ── Auth ────────────────────────────────────────────────────────────────────
export const login = (email: string, password: string) =>
  api<{ token: string; user: User }>('/auth/login', { body: { email, password }, auth: false })
export const me = () => api<User>('/auth/me')
export const changePassword = (currentPassword: string, newPassword: string) =>
  api<{ ok: boolean }>('/auth/change-password', { body: { currentPassword, newPassword } })

// ── Content ─────────────────────────────────────────────────────────────────
export const getDraft = () => api<DraftDoc>('/content?stage=draft')
export const saveDraft = (partial: Partial<DraftDoc>) =>
  api<{ ok: boolean; updatedAt: string }>('/content/draft', { method: 'PUT', body: partial })
export const publishSite = () => api<{ ok: boolean; version: number; publishedAt: string }>('/content/publish', { method: 'POST' })

// ── Records (posts / events / people live in the draft until published) ─────
export const crud = {
  create: <T,>(collection: 'posts' | 'events' | 'people', body: Partial<T>) =>
    api<T>(`/${collection}`, { method: 'POST', body }),
  update: <T,>(collection: 'posts' | 'events' | 'people', id: string, body: Partial<T>) =>
    api<T>(`/${collection}/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  remove: (collection: 'posts' | 'events' | 'people', id: string) =>
    api<{ ok: boolean }>(`/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export type { Person, Post, EventItem }

// ── Media ───────────────────────────────────────────────────────────────────
export const listMedia = () => api<MediaItem[]>('/media')
export const uploadMedia = (file: File, alt: string) => {
  const form = new FormData()
  form.append('file', file)
  form.append('alt', alt)
  return api<MediaItem>('/media', { form })
}
export const updateMedia = (id: string, alt: string) => api<MediaItem>(`/media/${encodeURIComponent(id)}`, { method: 'PUT', body: { alt } })
export const deleteMedia = (id: string) => api<{ ok: boolean }>(`/media/${encodeURIComponent(id)}`, { method: 'DELETE' })

// ── Submissions ─────────────────────────────────────────────────────────────
export const listSubmissions = () => api<Submission[]>('/submissions')
export const setSubmissionRead = (id: string, read: boolean) =>
  api<Submission>(`/submissions/${encodeURIComponent(id)}`, { method: 'PATCH', body: { read } })
export const deleteSubmission = (id: string) => api<{ ok: boolean }>(`/submissions/${encodeURIComponent(id)}`, { method: 'DELETE' })
export const unreadCount = () => api<{ count: number }>('/submissions/unread-count')
export type { FormType }

// ── Member accounts (public visitors who sign up on the website) ───────────
export interface MemberSummary {
  id: string
  email: string
  name: string
  institution: string
  country: string
  createdAt: string
}
export const listMembers = () => api<MemberSummary[]>('/members')
export const removeMember = (id: string) => api<{ ok: boolean }>(`/members/${encodeURIComponent(id)}`, { method: 'DELETE' })

// ── Users ───────────────────────────────────────────────────────────────────
export const listUsers = () => api<User[]>('/users')
export const createUser = (body: { email: string; name: string; password: string; role: 'admin' | 'editor' }) =>
  api<User>('/users', { method: 'POST', body })
export const updateUser = (id: string, body: Partial<{ email: string; name: string; password: string; role: 'admin' | 'editor' }>) =>
  api<User>(`/users/${encodeURIComponent(id)}`, { method: 'PUT', body })
export const deleteUser = (id: string) => api<{ ok: boolean }>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' })
